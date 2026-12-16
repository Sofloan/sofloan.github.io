(() => {
  'use strict';

  function create({hand, drawPile, discardPile, stage, cardById, lineCost, onPlay, onPreview, onDealReady, onDraw}) {
    const scroll = document.createElement('div');
    scroll.className = 'tidal-scroll';
    const layer = document.createElement('div');
    layer.className = 'tidal-flights';
    layer.setAttribute('aria-hidden', 'true');
    stage.append(layer);
    hand.classList.add('tidal-hand');
    const scrollMark = document.createElement('span');
    scrollMark.className = 'tidal-scroll-mark';
    scrollMark.hidden = true;
    scrollMark.setAttribute('aria-hidden','true');
    const thumb = document.createElement('i');
    scrollMark.append(thumb);
    hand.replaceChildren(scroll,scrollMark);
    const table = hand.closest('.card-table');
    const leftPile = drawPile.closest('.pile');
    const rightPile = discardPile.closest('.pile');

    const still = window.matchMedia('(prefers-reduced-motion: reduce)');
    const flights = new Set();
    const pilePulses = new Map();
    const timing = {discard:375, pause:100, settle:430, draw:440, stagger:68, discardStagger:42,
      introDraw:220, read:280, sink:150, overlap:75, pan:115};
    let items = [], fightRef = null, available = () => false, playing = false;
    let opened = null, openedBy = null, touchPick = null, departing = null;
    let cardWidth = 136, sampledWave = null;
    let leftPileX = 0, rightPileX = 0;
    let sequence = null;
    let intro = null, hintTimer = null, selectedAt = 0;

    // Keep the deal independent from discard/reflow so a card that has already
    // settled can be inspected and played while its neighbours are arriving.
    function dismissIntro(notify = true) {
      if (!intro) return;
      clearTimeout(intro.timer);
      cancelAnimationFrame(intro.frame);
      intro.flight?.();
      intro = null;
      hand.classList.remove('is-dealing');
      for (const {slot} of items) {
        slot.classList.remove('is-presented','is-sinking','is-waiting');
        slot.inert = false;
      }
      if (notify) onDealReady?.();
    }

    function presentDeal() {
      const deal = intro = {};
      hand.classList.add('is-dealing');
      hand.style.setProperty('--sink-duration',timing.sink+'ms');
      for (const {slot} of items) {
        slot.inert = true;
        slot.classList.add('is-waiting');
      }
      const waiting = () => items.find(i=>i.slot.classList.contains('is-waiting'));
      function next() {
        if (intro !== deal) return;
        const item = waiting();
        if (!item) { dismissIntro(); return; }
        // Let the player finish looking at an earlier card before scrolling
        // it out of view on a narrow screen.
        const from = scroll.scrollLeft, to = scrollTarget(item);
        if (sequence || departing || (opened && Math.abs(to-from)>1)) {
          deal.timer = setTimeout(next,80);
          return;
        }
        const start = performance.now();
        function position(now) {
          if (intro !== deal) return;
          if (sequence || departing || opened) { next(); return; }
          const t = Math.min(1,Math.max(0,(now-start)/timing.pan));
          scroll.scrollLeft = from+(to-from)*t*t*(3-2*t);
          if (t < 1) deal.frame = requestAnimationFrame(position);
          else reveal();
        }
        function reveal() {
          item.slot.classList.replace('is-waiting','is-presented');
          deal.flight = fly(item,drawPile,true,0,true,visibleCardRect(item),land,timing.introDraw);
          if (!deal.flight) land();
        }
        function land() {
          deal.flight = null;
          deal.timer = setTimeout(lower,timing.read);
        }
        async function lower() {
          item.slot.classList.replace('is-presented','is-sinking');
          // Start the next flight during the descent. On a narrow rail use
          // the start of that descent to scroll the next slot into view.
          const following = waiting();
          if (following) {
            const pan = Math.abs(scrollTarget(following)-scroll.scrollLeft)>1 ? timing.pan : 0;
            deal.timer = setTimeout(next,Math.max(0,timing.sink-timing.overlap-pan));
          }
          // Wait for the real transition, including slow frames, before
          // enabling hover, focus and touch on this individual card.
          await Promise.allSettled(item.button.getAnimations().map(anim=>anim.finished));
          if (intro !== deal) return;
          item.slot.classList.remove('is-sinking');
          item.slot.inert = false;
          if (!following) dismissIntro();
        }
        if (Math.abs(to-from)>1) deal.frame = requestAnimationFrame(position);
        else reveal();
      }
      next();
    }

    function clearHint() {
      if (hintTimer === null) return;
      clearTimeout(hintTimer);
      hintTimer = null;
      for (const {slot} of items) slot.classList.remove('hint-wave','hint-lift');
    }

    function highlight(indices) {
      if (indices.length) clearHint();
      items.forEach(({slot},i)=>slot.classList.toggle('is-related',indices.includes(i)));
    }

    function hint(index = null) {
      clearHint();
      if (!playing || intro || sequence || departing || opened || !items.length) return;
      if (index == null) {
        for (const {slot} of items) slot.classList.add('hint-wave');
      } else {
        const item = items[index];
        if (!item || !available(index)) return;
        scrollToCard(item);
        item.slot.classList.add('hint-lift');
      }
      hintTimer = setTimeout(clearHint, index == null ? 850+items.length*90 : 1400);
    }

    function hintFatigue(indices) {
      if (intro || sequence || departing || opened || !playing) return;
      clearHint();
      for (const index of indices) items[index]?.slot.classList.add('hint-wave');
      hintTimer = setTimeout(clearHint,850+items.length*90);
    }

    function open(item, source) {
      if (item && (item.slot.inert || !playing || sequence || departing || !items.includes(item))) return;
      if (opened !== item) {
        opened?.slot.classList.remove('is-open', 'is-touch');
        opened = item;
        if (opened) {
          opened.slot.classList.add('is-open');
          clearHint();
          highlight([]);
        }
        onPreview?.(item ? items.indexOf(item) : null, source || openedBy);
      }
      openedBy = item ? source : null;
      if (item) item.slot.classList.toggle('is-touch',source === 'touch');
      if (source !== 'touch') touchPick = null;
    }

    function scrollTarget(item) {
      const gap = 3;
      const start = item.slot.offsetLeft - scroll.scrollLeft;
      const end = start + item.slot.offsetWidth;
      const shift = start < 0 ? start-gap : end > scroll.clientWidth ? end-scroll.clientWidth+gap : 0;
      return Math.max(0,Math.min(scroll.scrollWidth-scroll.clientWidth,scroll.scrollLeft+shift));
    }

    function scrollToCard(item) {
      scroll.scrollLeft = scrollTarget(item);
    }

    function makeItem(id) {
      const card = typeof cardById === 'function' ? cardById(id) : cardById.get(id);
      const slot = document.createElement('div');
      slot.className = 'tidal-slot';
      const button = window.FishingCards.render(card);
      const face = document.createElement('span');
      face.className = 'tidal-face';
      face.append(...button.childNodes);
      button.append(face);
      slot.append(button);
      const cost = button.querySelector('.fc-cost');
      const item = {id, card, button, face, slot, cost, baseCost:cost.cloneNode(true),
        label:button.getAttribute('aria-label'), x:0, tide:0};
      let touch = null;
      button.addEventListener('pointerdown', e => {
        touch = null;
        if (e.pointerType !== 'touch') return;
        touch = {x:e.clientX, y:e.clientY, cancelled:!e.isPrimary || !!sequence || !!departing ||
          (touchPick === item && performance.now()-selectedAt < 250)};
      });
      button.addEventListener('pointermove', e => {
        if (touch && Math.hypot(e.clientX-touch.x,e.clientY-touch.y)>10) touch.cancelled = true;
      });
      button.addEventListener('pointercancel', () => {
        if (touch) touch.cancelled = true;
        if (touchPick && !departing) open(null);
      });
      button.addEventListener('focus', () => {
        if (button.matches(':focus-visible')) {
          scrollToCard(item);
          open(item, 'keyboard');
        }
      });
      button.addEventListener('keydown', e => {
        if (departing) return;
        if (e.repeat && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); return; }
        const index = items.indexOf(item);
        const direction = {ArrowRight:1,ArrowLeft:-1}[e.key];
        if (direction) {
          e.preventDefault();
          const next = items[Math.min(items.length-1, Math.max(0,index+direction))];
          if (next && !next.slot.inert) {scrollToCard(next);next.button.focus({preventScroll:true});open(next,'keyboard');}
        } else if (e.key === 'Escape') {
          open(null);
          document.getElementById('end-turn')?.focus({preventScroll:true});
        }
      });
      button.addEventListener('click', async e => {
        if (slot.inert || !playing || sequence || departing || !items.includes(item)) return;
        const tapping = e.detail !== 0 && touch;
        if (tapping?.cancelled) return;
        if (tapping && touchPick !== item) {
          touchPick = item;
          selectedAt = performance.now();
          scrollToCard(item);
          open(item, 'touch');
          return;
        }
        const index = items.indexOf(item);
        if (!available(index)) return;
        clearHint();
        const play = departing = {item, keyboard:e.detail === 0};
        try {
          // The first card's recoil can delay the render. Keep the token, even
          // among duplicates, until its own discard animation has begun.
          const result = onPlay(index,button);
          if (result?.then) await result;
        } finally {
          if (departing === play) departing = null;
        }
      });
      return item;
    }

    function measure() {
      if (!fightRef) return;
      const bounds = table.getBoundingClientRect();
      if (!bounds.width) {
        scrollMark.hidden = true;
        return;
      }
      const board = stage.getBoundingClientRect();
      const left = scroll.getBoundingClientRect().left - board.left;
      const halfPile = leftPile.offsetWidth / 2;
      // Short hands retain just over half of the unused four-card span.
      const fourCardSpan = Math.min(board.width * .94, 740);
      const spread = Math.max(0, fourCardSpan - bounds.width) * .55 / 2;
      leftPileX = bounds.left - board.left + halfPile - spread;
      rightPileX = bounds.right - board.left - halfPile + spread;
      if (items.length && !sequence) cardWidth = items[0].slot.getBoundingClientRect().width;
      const {scrollLeft,scrollWidth,clientWidth} = scroll;
      for (const item of items) item.x = left + item.slot.offsetLeft - scrollLeft + item.slot.offsetWidth/2;
      const spreadPx = spread.toFixed(2) + 'px';
      if (table.style.getPropertyValue('--pile-spread') !== spreadPx) table.style.setProperty('--pile-spread',spreadPx);
      scrollMark.hidden = scrollWidth<=clientWidth+1;
      if (!scrollMark.hidden) {
        thumb.style.width = (clientWidth/scrollWidth*100)+'%';
        thumb.style.left = (scrollLeft/scrollWidth*100)+'%';
      }
      if (sampledWave) wave(sampledWave);
    }

    function wave(sample) {
      sampledWave = sample;
      if (!fightRef) return;
      function setWave(node,key,n) {
        const value = (Math.round(n*4)/4)+'px';
        if (node.style.getPropertyValue(key) !== value) node.style.setProperty(key,value);
      }
      setWave(leftPile,'--pile-tide',sample(leftPileX));
      setWave(rightPile,'--pile-tide',sample(rightPileX));
      for (const item of items) {
        const centre = sample(item.x);
        item.tide = centre;
        setWave(item.slot,'--tide',centre);
        setWave(item.slot,'--wave-left',sample(item.x - cardWidth/2)-centre);
        setWave(item.slot,'--wave-right',sample(item.x + cardWidth/2)-centre);
      }
    }

    function visibleCardRect(item) {
      if (still.matches || !Element.prototype.animate) return null;
      const button = item.button.getBoundingClientRect();
      const viewport = scroll.getBoundingClientRect();
      return button.width && button.right>viewport.left && button.left<viewport.right ? button : null;
    }

    function pulsePile(pile) {
      pilePulses.get(pile)?.cancel();
      const pulse = pile.animate([
        {transform:'scale(1)'},
        {transform:'scale(1.075,.925)',offset:.24},
        {transform:'scale(.966,1.034)',offset:.54},
        {transform:'scale(1.012,.988)',offset:.77},
        {transform:'scale(1)'}
      ], {duration:255, easing:'ease-in-out'});
      pilePulses.set(pile,pulse);
      pulse.finished.then(() => {
        if (pilePulses.get(pile) === pulse) pilePulses.delete(pile);
      }, () => {});
    }

    function fly(item, pile, drawing, delay=0, pulse=false, button=visibleCardRect(item), landed,
      duration=drawing ? timing.draw : timing.discard) {
      if (!button) return;
      const place = pile.getBoundingClientRect();
      if (!place.width) return;
      const board = stage.getBoundingClientRect();
      const w = button.width, h = w*1.25;
      const visibleHeight = rect => Math.min(rect.height, item.slot.getBoundingClientRect().bottom-8-rect.top);
      const liftedHeight = visibleHeight(button);
      const card = {x:button.left+w/2-board.left, y:button.top+h/2-board.top, scale:1};
      const stack = {x:place.left+place.width/2-board.left, y:place.top+place.height/2-board.top, scale:Math.min(1,place.width/w)};
      const [a,b] = drawing ? [stack,card] : [card,stack];
      const ghost = document.createElement('span'), back = document.createElement('span');
      ghost.className = 'tidal-flight';back.className = 'tidal-back';
      ghost.style.width=w+'px';ghost.style.height=h+'px';ghost.style.setProperty('--card-h',h+'px');ghost.style.setProperty('--peek','40px');
      const front = item.face.cloneNode(true);
      ghost.append(back,front);
      layer.append(ghost);
      const start = performance.now() + delay;
      let frame = 0;
      ghost.hidden = true;
      if (drawing) item.slot.classList.add('is-arriving');
      function finish() {
        if (!flights.delete(finish)) return;
        cancelAnimationFrame(frame);
        ghost.remove();
        item.slot.classList.remove('is-arriving');
      }
      function travel(now) {
        if (now < start) { frame = requestAnimationFrame(travel); return; }
        if (ghost.hidden && drawing && pulse) pulsePile(pile);
        ghost.hidden = false;
        const t = Math.min(1,(now-start)/duration);
        // Follow the moving destination while preserving the original lift-off point.
        const target = (drawing ? item.button : pile).getBoundingClientRect();
        const scene = stage.getBoundingClientRect();
        b.x = target.left + target.width/2 - scene.left;
        b.y = target.top + (drawing ? h : target.height)/2 - scene.top;
        const ease = t*t*(3-2*t);
        const arc = Math.sin(Math.PI*ease);
        const landing = Math.max(0,(t-.67)/.33);
        const spring = Math.sin(2*Math.PI*landing)*(1-landing)*(1-landing);
        const x = a.x + (b.x-a.x)*ease;
        const y = a.y + (b.y-a.y)*ease - Math.min(56,h*.31)*arc + 7*spring;
        const scale = a.scale + (b.scale-a.scale)*ease;
        const rotation = (drawing ? -1 : 1)*(5*arc + 2.8*spring);
        ghost.style.transform = 'translate('+x+'px,'+y+'px) translate(-50%,-50%) rotate('+rotation+'deg) scale('+scale+')';
        const cardHeight = drawing ? visibleHeight(target) : liftedHeight;
        const cut = Math.max(0,(h-cardHeight)/h*100);
        const face = drawing ? ease : 1-ease;
        ghost.style.clipPath = 'inset(0 0 '+(cut*Math.max(0,2*face-1))+'% 0)';
        front.style.opacity = String(Math.max(0,Math.min(1,(face-.24)/.43)));
        if (t < 1) { frame = requestAnimationFrame(travel); return; }
        if (!drawing && pulse) pulsePile(pile);
        finish();
        landed?.();
      }
      flights.add(finish);
      travel(performance.now());
      return finish;
    }

    function settleLayout(move) {
      cancelAnimationFrame(move.frame);
      for (const item of move.exits) item.slot.remove();
      for (const item of move.additions) item.slot.classList.remove('is-new-slot');
      for (const animation of move.widths) animation.cancel();
      move.widths = [];
    }

    function finishSequence(restore = true) {
      const move = sequence;
      if (!move) return;
      clearTimeout(move.timer);
      settleLayout(move);
      for (const finish of [...flights]) if (finish !== intro?.flight) finish();
      for (const item of move.additions) item.slot.classList.remove('is-waiting');
      sequence = null;
      measure();
      if (restore && playing && move.additions.length) onDraw?.(move.additions);
      if (restore && move.focus && document.activeElement === document.body) {
        move.focus.focus({preventScroll:true});
      }
      if (restore && playing) {
        const focused = items.find(item => item.button === document.activeElement && item.button.matches(':focus-visible'));
        if (focused) { scrollToCard(focused); open(focused,'keyboard'); }
      }
      if (restore) move.done?.();
      if (restore) move.pendingRender?.();
      if (move.afterSettle) queueMicrotask(() => afterSettle(move.afterSettle));
    }

    function clear() {
      dismissIntro(false);
      clearHint();
      departing = null;
      finishSequence(false);
      for (const finish of [...flights]) finish();
      for (const pulse of pilePulses.values()) pulse.cancel();
      pilePulses.clear();
      open(null);
      items=[];
      playing=false;
      fightRef=null;
      scroll.replaceChildren();
      scroll.scrollLeft=0;
      scrollMark.hidden=true;
    }

    function startSequence(exits, additions, focus = null, done = null) {
      const move = {exits, additions, focus, done, widths:[]};
      sequence = move;
      open(null);
      for (const [i,item] of exits.entries()) {
        if (!(departing?.item === item && item.card.effect.stoneRate)) {
          fly(item, discardPile, false, Math.min(i,7)*timing.discardStagger, i === exits.length-1);
        }
        item.slot.classList.add('is-leaving');
        item.slot.inert = true;
      }
      for (const item of additions) {
        item.slot.classList.add('is-new-slot','is-waiting');
        scroll.append(item.slot);
      }
      return move;
    }

    function finishPlay(done) {
      // The final card still reaches the discard before the reward or loss screen.
      dismissIntro(false);
      if (!departing || still.matches || !Element.prototype.animate) { done(); return; }
      playing = false;
      const move = startSequence([departing.item], [], null, done);
      move.timer = setTimeout(finishSequence, timing.discard + timing.pause);
    }

    function dealAdditions(move) {
      settleLayout(move);
      measure();
      if (!move.additions.length) { finishSequence(); return; }
      move.timer = setTimeout(() => {
        for (const [i,item] of move.additions.entries()) {
          item.slot.classList.remove('is-waiting');
          fly(item, drawPile, true, i*timing.stagger, i === 0);
        }
        move.timer = setTimeout(finishSequence, timing.draw + (move.additions.length-1)*timing.stagger + 20);
      }, timing.pause);
    }

    function closeGaps(move) {
      const slotWidth = (fraction,offset) => ({
        flexBasis:cardWidth*fraction+'px', marginInlineStart:2.5*fraction+'px',
        marginInlineEnd:2.5*fraction+'px', offset, easing:'ease-in-out'
      });
      const settings = {duration:timing.settle, fill:'both'};
      // Share a small rebound across a batch so that a full hand never recoils by a whole card.
      const rebound = .055/Math.max(1,move.exits.length,move.additions.length);
      const closing = [slotWidth(1,0),slotWidth(0,.74),slotWidth(rebound,.87),slotWidth(0,1)];
      const opening = [slotWidth(0,0),slotWidth(1+rebound,.74),slotWidth(1-rebound/3,.89),slotWidth(1,1)];
      for (const item of move.exits) move.widths.push(item.slot.animate(closing,settings));
      for (const item of move.additions) move.widths.push(item.slot.animate(opening,settings));
      // The outer piles follow the hand's intrinsic width; sample the wave under each moving card.
      function follow() {
        measure();
        move.frame = requestAnimationFrame(follow);
      }
      follow();
      move.timer = setTimeout(() => dealAdditions(move), timing.settle);
    }

    function render(fight,{playing:active,canPlay,introDeal=false}) {
      const firstDeal = fight !== fightRef;
      if (!firstDeal) {
        if (!active) dismissIntro(false);
        clearHint();
        highlight([]);
      }
      if (!firstDeal && sequence && !active) {
        playing = false;
        sequence.pendingRender = () => render(fight,{playing:active,canPlay});
        return;
      }
      if (firstDeal) { clear(); fightRef=fight; }
      else finishSequence(false);
      available=canPlay; playing=active;
      const playedAt = departing ? items.indexOf(departing.item) : -1;
      const exits = playedAt >= 0 ? items.splice(playedAt,1) : [];
      // A drawn duplicate is a new card even if it matches the one just played.
      const firstChange = items.findIndex((item,i) => fight.hand[i] !== item.id);
      const kept = firstChange < 0 ? items.length : firstChange;
      exits.push(...items.splice(kept));
      const additions = fight.hand.slice(kept).map(makeItem);
      items.push(...additions);
      items.forEach((item,i) => {
        item.slot.style.setProperty('--deal-index',i);
        item.button.setAttribute('aria-disabled',String(!active || !canPlay(i)));
        const current = window.FishingCards.effectText(item.card, fight);
        const effect = item.face.querySelector('.fc-effect');
        if (effect.textContent !== current) effect.textContent = current;
        const hp = lineCost(item.card, fight);
        if (hp > 0) {
          const price = fight.energy + ' Energy + ' + hp + ' Line HP';
          item.cost.classList.add('stone-price');
          item.cost.textContent = (fight.energy ? fight.energy + ' E + ' : '') + hp + ' HP';
          item.cost.title = price;
          item.button.setAttribute('aria-label', item.label + ' Current cost: ' + price + '.');
        } else if (item.cost.classList.contains('stone-price')) {
          item.cost.replaceWith(item.baseCost.cloneNode(true));
          item.cost = item.button.querySelector('.fc-cost');
          item.button.setAttribute('aria-label', item.label);
        }
      });
      const focus = departing?.keyboard && active
        ? items[Math.min(playedAt,items.length-1)]?.button || document.getElementById('end-turn') : null;
      if ((exits.length || (!firstDeal && additions.length)) && !still.matches && Element.prototype.animate) {
        const move = startSequence(exits, additions, focus);
        if (exits.length) {
          move.timer = setTimeout(() => closeGaps(move), timing.discard + Math.min(exits.length-1,7)*timing.discardStagger + timing.pause);
        } else {
          closeGaps(move);
        }
        return;
      }
      // With reduced motion a new card can receive keyboard focus synchronously.
      if (playedAt >= 0) departing = null;
      if (opened && (!active || !items.includes(opened) || !canPlay(items.indexOf(opened)))) open(null);
      for (const item of exits) item.slot.remove();
      for (const item of additions) scroll.append(item.slot);
      measure();
      if (firstDeal && active && introDeal && !still.matches && Element.prototype.animate) {
        presentDeal();
      } else if (additions.length && !still.matches && Element.prototype.animate) {
        const move = {exits:[], additions, focus, widths:[]};
        sequence = move;
        for (const [i,item] of additions.entries()) fly(item,drawPile,true,i*timing.stagger,i === 0);
        move.timer = setTimeout(finishSequence,timing.draw+(additions.length-1)*timing.stagger+20);
      } else if (active && additions.length) {
        onDraw?.(additions);
        if (firstDeal && introDeal) onDealReady?.();
      }
      focus?.focus({preventScroll:true});
    }

    stage.addEventListener('pointermove', e=>{
      if (e.pointerType!=='mouse' || !playing || sequence || departing || !items.length) return;
      const b=hand.getBoundingClientRect();
      if (e.clientX<b.left || e.clientX>b.right) {
        if (openedBy==='mouse')open(null);
        return;
      }
      const x=e.clientX-stage.getBoundingClientRect().left;
      const item=items.find(i=>Math.abs(i.x-x)<cardWidth/2+2.5);
      if (!item || item.slot.inert) { if(openedBy==='mouse')open(null);return; }
      const depth = b.top+item.tide - e.clientY;
      const reach = openedBy==='mouse' && opened ? cardWidth*1.25+21 :
        hintTimer !== null ? Math.max(68,b.top+item.tide-item.button.getBoundingClientRect().top) : 68;
      // Re-entering the visible face while it folds should restore the preview.
      // The first deal still gates each slot with inert until it has settled.
      if (depth>=-4 && (depth<=reach || item.button.contains(e.target))) open(item,'mouse');
      else if(openedBy==='mouse') open(null);
    });
    stage.addEventListener('pointerleave',()=>{if(!departing && openedBy==='mouse')open(null);});
    document.addEventListener('pointerdown',e=>{if(!departing && !hand.contains(e.target))open(null);},true);
    hand.addEventListener('focusout',e=>{if(!departing && openedBy==='keyboard'&&!hand.contains(e.relatedTarget))open(null);});
    scroll.addEventListener('wheel',e=>{
      if (e.ctrlKey || e.shiftKey || Math.abs(e.deltaX)>=Math.abs(e.deltaY)) return;
      const max = scroll.scrollWidth-scroll.clientWidth;
      if (max<=1 || (e.deltaY<0 && scroll.scrollLeft<=0) || (e.deltaY>0 && scroll.scrollLeft>=max-1)) return;
      e.preventDefault();
      scroll.scrollLeft+=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?scroll.clientWidth:1);
    },{passive:false});
    scroll.addEventListener('scroll',measure,{passive:true});
    const sizeObserver = new ResizeObserver(measure);
    sizeObserver.observe(hand);
    sizeObserver.observe(stage);
    still.addEventListener('change',() => {
      if (!still.matches) return;
      dismissIntro();
      clearHint();
      finishSequence();
      for (const finish of [...flights]) finish();
      for (const pulse of pilePulses.values()) pulse.cancel();
      pilePulses.clear();
    });
    function afterSettle(callback) {
      if (sequence) sequence.afterSettle = callback;
      else callback();
    }
    return {render,clear,wave,finishPlay,afterSettle,highlight,hint,hintFatigue,clearHint,
      isMoving:()=>!!(intro || sequence || departing),
      closePreview:()=>{ if (opened && !departing) open(null); }};
  }
  window.FishingHand={create};
})();
