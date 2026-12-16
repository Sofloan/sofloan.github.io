// Presentation only. All choices, card costs and predictions come from the live game.
(() => {
  'use strict';
  const ui = id => document.getElementById(id);
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const touch = matchMedia('(pointer: coarse)');
  const motion = () => !still.matches && !!Element.prototype.animate;

  function create({stage, game, cards, ocean, hand, updateReadings, syncOcean}) {
    const hint = ui('first-hint');
    const routes = ui('routes');
    const end = ui('end-turn');
    const gauge = {energy:ui('energy-meter'), line:ui('line-meter'),
      fatigue:ui('fatigue-info').parentElement.querySelector('.fatigue-track'),
      patience:ui('patience-readout')};
    let firstEncounter, firstPlay, firstPreview, inspected, help, inspection;
    let landed, learnedEnd, learnedFatigue, fatigueSeen, deepAction, impending;
    let opening, pendingDeal, generation=0, visible=false, mode, delay, elapsed, step, last, timer;
    const entrances = new Set();
    const prompts = new Set();
    function animate(el, frames, options, collection=entrances) {
      if (!el || !motion()) return;
      const animation = el.animate(frames, options);
      collection.add(animation);
      animation.onfinish = animation.oncancel = () => collection.delete(animation);
      return animation;
    }
    function cancel(animations) {
      for (const animation of animations) animation.cancel();
      animations.clear();
    }
    function appear(el, delay, duration=420, lift=5) {
      // Hidden only until its cue. As soon as an element appears it is interactive.
      animate(el, [
        {opacity:0,translate:'0 '+lift+'px',visibility:'hidden'},
        {opacity:1,translate:'0 0',visibility:'visible'}
      ], {duration,delay,fill:'backwards',easing:'cubic-bezier(.2,.8,.2,1)'});
    }
    function pulse(el, delay=0, collection=entrances) {
      if (!motion()) return;
      animate(el, [{scale:1},{scale:1.09,offset:.36},{scale:1}],
        {duration:485,delay,easing:'ease-in-out'},collection);
    }
    function message(text, location) {
      hint.dataset.at = location;
      hint.textContent = text;
      hint.hidden = false;
      if (location === 'fatigue') {
        const fish = ui('fatigue-info').getBoundingClientRect();
        const box = stage.getBoundingClientRect();
        const pad = hint.offsetWidth/2+6;
        const x = Math.max(pad,Math.min(box.width-pad,fish.left-box.left+fish.width/2));
        hint.style.setProperty('--hint-x',x+'px');
        const below = gauge.patience.getBoundingClientRect().bottom - box.top + 21;
        const y = box.width <= 740 && fish.top-box.top > 165 ? fish.top-box.top-63 : below;
        hint.style.setProperty('--hint-y',y+'px');
      }
      if (location === 'touch') {
        const button = ui('hand').querySelector('.is-open button');
        if (!button) { hint.hidden = true; return; }
        const rect = button.getBoundingClientRect(), box = stage.getBoundingClientRect();
        const pad = hint.offsetWidth/2 + 6;
        const x = Math.max(pad,Math.min(box.width-pad,rect.left-box.left+rect.width/2));
        hint.style.setProperty('--hint-x',x+'px');
        hint.style.setProperty('--hint-y',(rect.top-box.top-10)+'px');
      }
      animate(hint,[{opacity:0},{opacity:1}],{duration:380,easing:'ease-out'},prompts);
    }
    function hideHint() {
      hint.hidden = true;
      cancel(prompts);
      hand.clearHint();
    }
    function stopHints() {
      clearInterval(timer);
      mode = null;
      hideHint();
    }
    function reset() {
      generation++;
      clearTimeout(pendingDeal);
      clearTimeout(deepAction);
      impending = null;
      landed = learnedEnd = learnedFatigue = fatigueSeen = false;
      end.removeAttribute('data-no-play');
      stage.removeAttribute('data-turn-preview');
      clearCardPreview();
      opening = null;
      firstEncounter = firstPlay = firstPreview = true;
      inspected = false;
      help = inspection = null;
      stopHints();
      cancel(entrances);
      delete stage.dataset.playingCard;
      end.disabled = false;
    }
    reset();

    // Measure visible idle time only. In an embedded game the outer portfolio
    // may be scrolled away while the document itself is still visible.
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio >= .4;
      last = performance.now();
    }, {threshold:[0,.4]});
    observer.observe(stage);
    document.addEventListener('visibilitychange', () => { last = performance.now(); });
    function tick() {
      const now = performance.now(), dt = now-last;
      last = now;
      if (!visible || document.hidden || help || stage.inert || stage.hasAttribute('data-turn-preview') ||
          (mode !== 'touch' && hand.isMoving()) || document.querySelector('dialog[open]')) return;
      elapsed += dt;
      if (elapsed < delay) return;
      if (mode === 'spots') {
        if (step === 0) { ocean.promptSpots(); delay += 4000; }
        else if (step === 1) {
          for (const el of routes.querySelectorAll('[data-kind=fishing] .status-picto')) pulse(el,0,prompts);
          delay += 6000;
        } else message('Choose a spot.', 'spots');
      } else if (mode === 'hand') {
        if (step === 0) { hand.hint(null); delay += 4000; }
        else if (step === 1) {
          const index = game.state.fight.hand.findIndex((_,i)=>game.canPlay(i));
          if (index >= 0) hand.hint(index);
          delay += 5000;
        } else message(touch.matches ? 'Tap a card.' : 'Hover over a card.', 'hand');
      } else if (mode === 'touch') {
        message('Tap again to play.', 'touch');
      } else if (mode === 'fatigue') {
        if (step === 0) { pulse(gauge.fatigue,0,prompts); delay += 4000; }
        else if (step === 1) {
          // Teach the purpose of Fatigue once, never suggest a way out of danger.
          const fight = game.state.fight;
          if (fight.line>5 && Number(gauge.patience.dataset.turns)>2 && !game.previewEndTurn().outcome)
            hand.hintFatigue(fatigueCards(fight));
          delay += 5000;
        } else {
          message('Fill the Fatigue bar to catch the fish.', 'fatigue');
          learnedFatigue = true;
        }
      } else if (mode === 'end') {
        if (step === 0) {
          animate(end,[{boxShadow:'0 0 0 0 #ffad9b80'},{boxShadow:'0 0 0 10px #ffad9b00'}],
            {duration:840,easing:'ease-out'},prompts);
          delay += 4000;
        } else {
          message('End your turn to draw new cards.', 'end');
          clearInterval(timer);
        }
      }
      step++;
      if (step === 3 || mode === 'touch') clearInterval(timer);
    }
    function assist(kind, after) {
      stopHints();
      mode = kind;
      elapsed = step = 0;
      delay = after;
      last = performance.now();
      timer = setInterval(tick, 160);
    }
    function leaveStory(story, finish) {
      if (!motion()) return finish();
      const ticket = generation;
      story.inert = true;
      const fade = story.querySelector('.story-layout').animate([{opacity:1},{opacity:0}],
        {duration:540,easing:'ease-in-out'});
      fade.onfinish = () => {
        story.inert = false;
        if (ticket === generation) finish();
      };
    }
    function depart(quick) {
      const stagger = 170, start = motion() ? (quick ? 345 : 1460) : 0;
      const speed = quick ? .32 : 1;
      appear(stage.querySelector('.manifest-head'), 80*speed, 440*speed);
      appear(stage.querySelector('.hold-grid'), 160*speed, 440*speed);
      stage.querySelectorAll('.hold-cell').forEach((el,i) => appear(el,(215+i*35)*speed,320*speed,3));
      appear(ui('capacity'), 850*speed, 380*speed);
      appear(ui('objective'), 890*speed, 510*speed);
      appear(ui('deck-pile'), 980*speed, 470*speed);
      appear(stage.querySelector('.anger-readout'), 1100*speed, 530*speed);
      ocean.openSpots(start,stagger);
      [...routes.children].forEach((el,i)=>appear(el,start+i*stagger,460,9));
      assist('spots', 4000 + (motion() ? start+(routes.childElementCount-1)*stagger+460 : 0));
      const first = routes.firstElementChild;
      const focus = () => {
        if (first?.isConnected && document.activeElement === document.body && game.state.phase === 'route')
          first.focus({preventScroll:true});
      };
      if (start) setTimeout(focus,start+40);
      else focus();
    }
    function selectSpot(button) {
      stopHints();
      const currentOpacity = [...routes.children].map(spot=>getComputedStyle(spot).opacity);
      cancel(entrances);
      for (const [i,spot] of [...routes.children].entries()) {
        spot.disabled = true;
        if (!motion()) { spot.hidden = spot !== button; continue; }
        const selected = spot === button;
        spot.animate([{opacity:currentOpacity[i],scale:1},{opacity:0,scale:selected ? .72 : .9,translate:'0 8px'}],
          {duration:selected?390:290,fill:'forwards',easing:'ease-in'});
      }
    }
    function pointAtSpot(el) {
      if (!el || game.state.phase !== 'route') return;
      stopHints();
      ocean.highlightSpot([...routes.children].indexOf(el));
    }
    routes.addEventListener('pointerover',e=>{
      if (e.pointerType === 'mouse') pointAtSpot(e.target.closest('.route'));
    });
    routes.addEventListener('pointerdown', e=>pointAtSpot(e.target.closest('.route')));
    routes.addEventListener('pointerout',e=>{
      if (!e.relatedTarget?.closest?.('.route')) ocean.highlightSpot(-1);
    });
    routes.addEventListener('keydown',()=>stopHints());

    function encounter(fight, deal) {
      if (opening === fight) return;
      if (!firstEncounter) { deal(false); return; }
      firstEncounter = false;
      opening = fight;
      const begin = () => {
        if (opening !== fight || game.state.fight !== fight || game.state.phase !== 'player') return;
        opening = null;
        deal(true);
        end.hidden = false;
        end.disabled = false;
        appear(end,240,500);
        highlight(help);
      };
      if (!motion()) { begin(); return; }
      end.disabled = true;
      // Keep the button out of focus order until the cards can be used.
      end.hidden = true;
      appear(stage.querySelector('.hooked-fish'),480,330,3);
      appear(stage.querySelector('.fish-target .gauge-label'),735);
      appear(stage.querySelector('.fish-gauge'),735);
      appear(ui('fatigue-info'),735);
      animate(stage.querySelector('.fatigue-track'), [
        {backgroundPosition:'140% 0'}, {backgroundPosition:'-40% 0'}
      ], {duration:780,delay:820,easing:'ease-in-out'});
      appear(gauge.line,965);
      appear(ui('line-info'),965);
      appear(stage.querySelector('.fish-status'),1190);
      appear(gauge.energy,1440);
      appear(ui('energy-info'),1440);
      [...ui('energy-track').children].forEach((el,i)=>appear(el,1470+i*100,300,0));
      for (const pile of stage.querySelectorAll('#battle .pile')) appear(pile,1710,410);
      pendingDeal = setTimeout(begin,1920);
    }
    function phaseChange(phase) {
      clearTimeout(deepAction);
      delete stage.dataset.resolving;
      end.removeAttribute('data-no-play');
      if (phase === 'catch') landed = true;
      if (phase === 'deep') learnedEnd = true;
      if (phase !== 'player') {
        clearTimeout(pendingDeal);
        opening = null;
        cancel(entrances);
        stopHints();
        inspection = null;
      }
    }
    function dealReady() {
      if (game.state.phase === 'player' && firstPlay && !inspected) assist('hand',3000);
    }
    function fatigueCards(fight) {
      const indices = [];
      fight.hand.forEach((_,i)=>{
        const next = game.previewPlay(i);
        if (next && next.anger === game.state.anger &&
            (next.fatigue>fight.fatigue || next.fishWard<fight.fishWard)) indices.push(i);
      });
      return indices;
    }
    function coach() {
      if (landed || help || inspection != null || stage.hasAttribute('data-turn-preview') ||
          game.state.phase !== 'player' || opening || firstPlay) return;
      const fight = game.state.fight;
      if (!fight.hand.some((_,i)=>game.canPlay(i))) {
        if (!learnedEnd && !game.previewEndTurn().outcome) assist('end',4000);
      } else if (!learnedFatigue && fatigueCards(fight).length) assist('fatigue',4000);
    }
    function playerTurn(fight,previousPhase) {
      const noPlay = !fight.hand.some((_,i)=>game.canPlay(i));
      end.toggleAttribute('data-no-play',noPlay);
      if (previousPhase === 'deep') {
        [...ui('energy-track').children].forEach((el,i)=>pulse(el,i*70));
        if (fight.fishWard) pulse(ui('fish-ward'));
        if (gauge.patience.dataset.turns === '2') pulse(gauge.patience);
      }
      if (noPlay && !landed && !game.previewEndTurn().outcome) pulse(end,150);
      if (!firstPlay) coach();
    }
    function highlight(key) {
      const indices = [];
      const {fight,phase} = game.state;
      if (phase === 'player' && key) {
        fight.hand.forEach((id,i)=>{
          const next = game.previewPlay(i);
          if (!next) return;
          if (key === 'energy' ||
              key === 'fatigue' && (next.fatigue>fight.fatigue || next.fishWard<fight.fishWard) ||
              key === 'line' && (next.line>fight.line || next.guard>fight.guard || next.sharedGuard>fight.sharedGuard) ||
              key === 'patience' && next.patience>fight.patience) indices.push(i);
        });
      }
      hand.highlight(indices);
    }
    function inspectMeter(key) {
      help = key;
      if (key === 'fatigue') learnedFatigue = true;
      if (key) hideHint();
      highlight(key);
      if (!key && mode && inspection == null) {
        if (step >= 3) assist(mode,mode === 'spots'?4000:3000);
        else last = performance.now();
      }
      if (!key && !firstPlay && !stage.hasAttribute('data-playing-card')) coach();
    }
    function preview(index,source,projected) {
      inspection = index;
      if (mode !== 'spots') stopHints();
      clearCardPreview();
      if (index == null) { coach(); return; }
      inspected = true;
      const fight = game.state.fight;
      const card = cards.get(fight.hand[index]);
      if (!projected) {
        if (card && !card.effect.unplayable && card.cost>fight.energy) {
          const short = ui('energy-short');
          short.textContent = fight.whisperingStone ? 'Not enough Line HP.' : 'Needs '+card.cost+' Energy.';
          short.hidden = false;
          pulse(fight.whisperingStone ? gauge.line : gauge.energy,0,prompts);
        }
        return;
      }
      const catchNow = projected.fatigue >= fight.fatigueLimit;
      if (catchNow) {
        stage.dataset.catchPreview = '';
        ocean.previewCatch(true);
        glint();
      } else if (projected.line <= 0) risk();
      else if (card.effect.repair && fight.line === fight.maxLine) ui('line-full').hidden = false;
      if (!firstPlay) return;
      if (firstPreview) {
        firstPreview = false;
        let delay = 0;
        for (const key of ['energy','line','fatigue','patience']) {
          if (fight[key] !== projected[key]) {
            pulse(gauge[key],delay,prompts);
            delay += 105;
          }
        }
      }
      if (source === 'touch') {
        mode = 'touch';
        step = elapsed = 0;
        delay = 3000;
        last = performance.now();
        timer = setInterval(tick,160);
      }
    }
    function clearCardPreview() {
      if (stage.hasAttribute('data-catch-preview')) {
        delete stage.dataset.catchPreview;
        ocean.previewCatch(false);
      }
      ui('line-full').hidden = ui('line-risk').hidden = ui('energy-short').hidden = true;
    }
    function glint() {
      animate(gauge.fatigue,[{backgroundPosition:'140% 0'},{backgroundPosition:'-40% 0'}],
        {duration:670,easing:'ease-in-out'},prompts);
    }
    function shake(el) {
      animate(el, [{translate:'0px'},{translate:'-3px'},{translate:'2px'},
        {translate:'-1px'},{translate:'0px'}],{duration:280,easing:'ease-out'});
    }
    function risk() {
      ui('line-risk').hidden = false;
      shake(gauge.line);
    }
    function forecastTurn(projection) {
      stage.toggleAttribute('data-turn-preview',!!projection);
      ui('line-risk').hidden = true;
      if (!projection) {
        cancel(prompts);
        if (!firstPlay) coach();
        else if (mode) assist(mode,mode==='hand'?3000:delay);
        return;
      }
      hideHint();
      pulse(ui('fish-effects').querySelector('.status-disc'),0,prompts);
      if (!projection.line) risk();
    }
    function cardFeedback(previous,fight) {
      if (fight.line < previous.line) {
        shake(gauge.line);
        ocean.react(fight.line<=5?'warning':'damage');
      } else if (fight.line > previous.line) {
        pulse(gauge.line);
        ocean.react('repair');
      }
      if (fight.patience !== previous.patience) pulse(gauge.patience);
      if (fight.fishWard < previous.fishWard) pulse(ui('fish-ward'));
    }
    function outcome(fight,caught) {
      stage.dataset.resolving = caught ? 'caught' : 'escaped';
      ocean.react(caught ? 'caught' : fight.line <= 0 ? 'snap' : 'release');
    }
    function failure() {
      pulse(ui('anger').querySelectorAll('.is-filled')[game.state.anger-1]);
    }
    function beforeEnd() {
      impending = game.previewEndTurn();
      learnedEnd = true;
    }
    function deepTurn(fight,forecast) {
      const next = impending;
      impending = null;
      if (!next || !motion()) return;
      // Play inside the existing enemy turn, without holding back the next hand.
      pulse(ui('fish-effects'),125);
      if (fight.intentId === 'theDeepWatches') ocean.react('watch');
      deepAction = setTimeout(()=>{
        if (game.state.fight !== fight || game.state.phase !== 'deep') return;
        if (fight.intentId === 'undertow') ocean.react('current');
        if (fight.intentId === 'tangledTackle') shake(stage.querySelector('.draw-pile .pile-back'));
        if (forecast.restored) pulse(gauge.fatigue);
        if (forecast.lineLost) { ocean.react(next.line<=5?'warning':'damage'); shake(gauge.line); }
        if (forecast.incoming && !forecast.lineLost) pulse(ui('boat-effects').querySelector('.status-disc'));
        const shown = {...fight,...next,energy:fight.energy,intentAmount:0};
        updateReadings(shown);
        syncOcean('deep',shown);
        pulse(gauge.patience,95);
        if (next.outcome) outcome(shown,false);
      },440);
    }
    function play(index,button,commit) {
      const before = game.state.fight;
      const previous = {...before,draw:before.draw.slice(),discard:before.discard.slice()};
      const preview = firstPlay ? game.previewPlay(index) : null;
      if (!game.play(index)) return;
      const initial = firstPlay;
      const pull = before.fatigue > previous.fatigue || before.fishWard < previous.fishWard;
      if (before.fatigue > previous.fatigue) {
        if (fatigueSeen) learnedFatigue = true;
        fatigueSeen = true;
      }
      firstPlay = false;
      inspection = null;
      inspected = true;
      stopHints();
      cancel(entrances);
      clearCardPreview();
      if (!initial || !motion()) {
        if (pull) ocean.react('pull');
        cardFeedback(previous,before);
        return commit();
      }
      // Resolve the card once. Replay only the readings, never a second game action.
      const ticket = generation;
      const current = () => generation === ticket && game.state.fight === before;
      stage.dataset.playingCard = '';
      end.disabled = true;
      animate(button,[{scale:1},{scale:.95,offset:.2},{scale:1,translate:'0 -8px',offset:.65},{scale:1,translate:'0 -4px'}],
        {duration:410,easing:'ease-out'});
      return new Promise(resolve=>{
        function at(delay, action) { setTimeout(()=>{if (current()) action();}, delay); }
        at(135,()=>{previous.energy=before.energy;updateReadings(previous,preview);pulse(gauge.energy);});
        if (pull) at(215,()=>ocean.react('pull'));
        at(290,()=>{
          cardFeedback(previous,before);
          previous.line=before.line;
          updateReadings(previous,preview);
        });
        at(360,()=>syncOcean('player'));
        setTimeout(()=>{
          if (generation === ticket) delete stage.dataset.playingCard;
          if (current()) {
            commit();
            if (game.state.phase === 'player') glint();
          }
          resolve();
        },410);
      });
    }
    function bite() {
      if (opening) ocean.firstBite();
    }
    return {reset, leaveStory, depart, selectSpot, phaseChange, encounter, dealReady, bite,
      inspectMeter, preview, clearCardPreview, play, forecastTurn, beforeEnd, deepTurn,
      playerTurn, failure, outcome};
  }
  window.FishingOnboarding = {create};
})();
