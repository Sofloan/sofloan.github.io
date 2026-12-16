(() => {
  'use strict';
  const E=window.EscapeEngine,$=id=>document.getElementById(id);
  const stage=$('stage'), vessel=$('vessel-hud'), boatEffects=$('boat-effects');
  const ui=$;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const params=new URLSearchParams(location.search);
  const inRun=window.parent!==window && params.get('run')==='1';
  const origin=location.protocol==='file:'?'*':location.origin;
  const notify=(type,info={})=>window.parent.postMessage({type,...info},origin);
  if (['EscapeEngine','FishArt','FishingCards','FishingHand','OceanSurface','FishingVessel',
       'ChaseCrest','EscapeDeparture','createSea','EscapeGuide','FishingStory','FishingRecap']
       .some(name=>!window[name])) {
    if(inRun)notify('boss:failed');
    else {
      const retry=document.createElement('button');
      retry.textContent='The crossing couldn’t load. Try again';
      retry.onclick=()=>location.reload();
      document.body.replaceChildren(retry);
    }
    return;
  }
  let summary=null, endingSettled=false;
  const guide=window.EscapeGuide;
  const node=(tag,cls,text)=>{
    const el=document.createElement(tag);
    if(cls)el.className=cls;
    if(text!=null)el.textContent=text;
    return el;
  };
  const button=(cls,label,fn)=>{
    const el=node('button',cls,label);
    el.type='button';
    el.onclick=fn;
    return el;
  };
  const build=params.get('build');
  const initial=Object.hasOwn(E.presets,build)?E.presets[build]:E.presets.Balanced;
  const setup={seed:2217,ids:[...initial],deck:[...E.starter],rules:{...E.defaults},forced:null};
  let s,debug=null,selected=null,offering=null;
  let delay=null;
  function animate(el,frames,duration=320) {
    if(!motion.matches)el.animate(frames,{duration,easing:'cubic-bezier(.25,.74,.3,1)'});
  }
  function wait(ms,call) {
    clearTimeout(delay);
    delay=setTimeout(call,motion.matches?0:ms);
  }
  const descriptions={
    rustyHook:'Advance 3. Lose 2 Hull HP.',
    bloodKnot:'Repair 4 Hull HP.',
    seaBass:'Repair 2 Hull HP.',
    turbot:'Advance 4, or 8 at full Hull HP.',
    tarpon:'Block 4 damage from Rusty Hook or The Deep this turn.',
    morayEel:'Block 4 from The Deep. If you block damage, draw 1 extra next turn.',
    sprat:'Unplayable. With a Sprat in the hold, each School of Sprats pushes The Deep back '+E.cards.schoolOfSprats.effect.pushWithSprat+'.',
    coldMark:'Unplayable. Your first attack this turn costs 1 Hull HP.',
    saltInTheReel:'Unplayable. Repair 1 less while in hand.',
    whisperingStone:'Pay 3 Hull HP per missing Energy for this escape.'
  };
  function copy(id) {
    const n=s.rules.push;
    switch(id){
      case 'putridOffering':return 'Push The Deep back '+E.pushValue(s,id)+' spaces.'+
        (E.occupied(s)>=8&&!s.offerings?' Then '+n+' on later plays.':'');
      case 'herring':return 'Push The Deep back '+n+(n===1?' space.':' spaces.')+' Draw 1 card.';
      case 'rockfish':return 'Advance 9. The Deep advances '+(2*n)+'.';
      case 'schoolOfSprats':{
        const bonus=E.pushValue(s,id);
        return 'Lose 1 Hull HP. Draw 2. '+
          (s.repaired?'No copy after repair.':'Copy to discard unless you repaired this turn.')+
          (bonus?' +'+bonus+' gap from Sprat.':'');
      }
      case 'theLastCount':return 'In hand at turn end, The Deep gains '+n+'. Play to discard.';
      default:return descriptions[id];
    }
  }
  // Pass actual tokens to the portfolio hand. Duplicate fish keep their own identity.
  function cardFace(id) {
    return {...E.cards[id],get text(){return copy(id)}};
  }
  const handView=FishingHand.create({
    hand:$('hand'),drawPile:$('draw').querySelector('i'),discardPile:$('discard').querySelector('i'),
    stage,cardById:token=>cardFace(token.id),lineCost:card=>E.payment(s,card.id),
    onDealReady(){
      delete stage.dataset.firstHand;
      guide.dealt();
    },
    onPreview(index) {
      if(index===null) {
        if(selected?.kind==='play')clearSelection();
      } else if(s.hand[index])inspect('play',s.hand[index].uid);
    },
    onPlay(index) {
      if(!s.hand[index]||!E.play(s,s.hand[index].uid))return;
      guide.inspect('play');
      if(!E.ending(s)){render();return}
      $('end-turn').disabled=true;
      $('hold').inert=true;
      readings();
      debug?.sync();
      handView.finishPlay(render);
    }
  });
  let baseline, guardWidth=0, guardRight=0, guardLeft=0, intentX=0;
  function anchors(){
    const width=stage.clientWidth;
    const reserve=width>740;
    guardRight=reserve?$('cargo').offsetLeft-4:width-4;
    guardLeft=reserve?$('intent').offsetLeft+$('intent').offsetWidth+4:4;
    intentX=$('intent').offsetLeft+20;
  }
  anchors();
  new ResizeObserver(anchors).observe(stage);
  const sea=createSea($('ocean'),{
    onFrame({boatX,boatY,hudX=boatX,hudY,deepY,waveAt,intentOffset,ended}){
      if(ended && $('ending').hidden) {
        endingSettled=true;
        if(!inRun || summary)showEnding();
      }
      if(deepY!==baseline){
        stage.style.setProperty('--deep-y',deepY+'px');
        baseline=deepY;
      }
      vessel.style.setProperty('--boat-x',hudX+'px');vessel.style.top=hudY+'px';
      if(!boatEffects.hidden){
        const x=boatX+24+guardWidth<=guardRight?boatX+24:boatX-100-guardWidth;
        boatEffects.style.setProperty('--guard-x',Math.min(guardRight-guardWidth,Math.max(guardLeft,x))+'px');
        boatEffects.style.top=boatY+2+'px';
      }
      $('intent').style.setProperty('--surface-swell',intentOffset(intentX).toFixed(2)+'px');
      handView.wave(waveAt);
    }
  });

  let paintedCargo=[];
  function paintHold(root,cargo,onSelect,preview=false) {
    // Crew and layout stay fixed during a turn. Keep the existing images and
    // focus targets until a release or a fresh deal changes the pieces.
    if(preview && cargo.length===paintedCargo.length && cargo.every((p,i)=>p===paintedCargo[i])){
      for(const cell of root.querySelectorAll('button')){
        cell.classList.remove('highlight');
        if(cell.disabled!==(s.phase!=='player'))cell.disabled=s.phase!=='player';
      }
      return;
    }
    if(preview)paintedCargo=cargo.slice();
    const content=document.createDocumentFragment();
    for(const piece of cargo) {
      const {x,y,w,h,turn,mask,id,key}=piece;
      const draw=node('div','piece');
      Object.assign(draw.style,{left:x*25+'%',top:y*25+'%',width:w*25+'%',height:h*25+'%'});
      const img=node('img');
      img.alt='';img.draggable=false;img.src=new URL('assets/fish/'+id+'.webp',document.baseURI).href;
      const ratio=turn%2?h/w:1;
      Object.assign(img.style,{width:ratio*100+'%',height:100/ratio+'%',rotate:turn*90+'deg'});
      draw.append(img);content.append(draw);
      const label=E.cards[id].name;
      let first=true;
      for(let j=0;j<16;j++)if(mask&(1<<j)) {
        const cell=button('cell',null,()=>onSelect(piece));
        cell.style.left=j%4*25+'%';cell.style.top=Math.floor(j/4)*25+'%';
        cell.tabIndex=first?0:-1;
        cell.dataset.piece=key;
        cell.setAttribute('aria-label',(preview?'Release ':'Remove ')+label+' '+String.fromCharCode(65+j%4)+(1+Math.floor(j/4)));
        if(preview) {
          cell.disabled=s.phase!=='player';
          cell.onpointerenter=ev=>{
            if(ev.pointerType==='mouse' && ev.relatedTarget?.dataset?.piece!==String(key))inspect('release',key);
          };
          cell.onpointerleave=ev=>{
            if(ev.pointerType==='mouse' && ev.relatedTarget?.dataset?.piece!==String(key))clearSelection();
          };
          cell.onfocus=()=>{if(cell.matches(':focus-visible'))inspect('release',key)};
          cell.onblur=()=>{if(selected?.kind==='release'&&selected.key===key)clearSelection()};
        }
        first=false;content.append(cell);
      }
    }
    root.replaceChildren(content);
  }
  function offer(piece) {
    if(s.phase!=='player'||$('offer').open)return;
    handView.close();
    offering=piece;
    inspect('release',piece.key);
    $('offer-name').textContent='Release '+E.cards[piece.id].name+'?';
    $('offer').showModal();
    debug?.busy(true);
  }
  function closeOffer() {
    $('offer').close();
    offering=null;clearSelection();
  }
  $('cancel').onclick=closeOffer;
  $('offer').oncancel=e=>{e.preventDefault();closeOffer()};
  $('release').onclick=event=>{
    const piece=offering;
    const index=s.cargo.indexOf(piece);
    closeOffer();
    if(!piece || !E.release(s,piece.key))return;
    render();
    if(event.detail===0 && s.phase==='player') {
      const buttons=$('hold').querySelectorAll('button[tabindex="0"]');
      buttons[Math.min(index,buttons.length-1)]?.focus({preventScroll:true});
    }
  };
  function seePile(id) {
    if(s.phase!=='player')return;
    clearSelection();
    const entries=[...s[id]];
    if(id==='draw')entries.sort((a,b)=>a.id.localeCompare(b.id));
    $('pile-name').textContent=(id==='draw'?'Draw pile':'Discard pile')+' · '+entries.length;
    $('contents').replaceChildren(...entries.map(c=>{
      const face=FishingCards.render(cardFace(c.id),{preview:true});
      face.className='tidal-face';
      return face;
    }));
    if(!entries.length)$('contents').append(node('p','','Empty'));
    $('collection').showModal();
    debug?.busy(true);
  }
  $('draw').onclick=()=>seePile('draw');
  $('discard').onclick=()=>seePile('discard');
  $('close-pile').onclick=()=>$('collection').close();

  let openHelp=null;
  const helpButtons = [...document.querySelectorAll('[data-help]')];
  const helpPanels = [...new Set(helpButtons.map(button => ui(button.getAttribute('aria-controls'))))];
  let pinnedHelp = false;
  let closeTimer;
  function describeThreat() {
    const panelId = openHelp?.getAttribute('aria-controls');
    for (const panel of helpPanels) panel.hidden = panel.id !== panelId;
    for (const button of helpButtons) {
      button.setAttribute('aria-expanded', String(button === openHelp));
      if (button === openHelp) button.setAttribute('aria-describedby', panelId);
      else button.removeAttribute('aria-describedby');
    }
  }
  function showHelp(button, pin = false) {
    clearTimeout(closeTimer);
    openHelp = button;
    pinnedHelp = pin;
    describeThreat();
  }
  function leaveHelp() {
    if (!pinnedHelp && !openHelp?.matches(':focus-visible')) {
      closeTimer = setTimeout(() => showHelp(null), 150);
    }
  }
  for (const button of helpButtons) {
    button.addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse') showHelp(button, openHelp === button && pinnedHelp);
    });
    button.addEventListener('pointerleave', event => { if (event.pointerType === 'mouse') leaveHelp(); });
    button.addEventListener('focus', () => { if (button.matches(':focus-visible')) showHelp(button); });
    button.addEventListener('blur', () => { if (openHelp === button) showHelp(null); });
    button.addEventListener('click', () => {
      if (openHelp === button && pinnedHelp) showHelp(null);
      else showHelp(button, true);
    });
  }
  for (const panel of helpPanels) {
    panel.addEventListener('pointerenter', () => clearTimeout(closeTimer));
    panel.addEventListener('pointerleave', event => { if (event.pointerType === 'mouse') leaveHelp(); });
  }
  document.addEventListener('pointerdown', event => {
    if (openHelp && !event.target.closest('[data-help], [role="tooltip"]')) showHelp(null);
  });
  document.addEventListener('keydown', event => {
    if (openHelp && event.key === 'Escape') showHelp(null);
  });

  function reading(id, current, predicted, max) {
    const changed = predicted != null && predicted !== current;
    const node = ui(id);
    node.classList.toggle('forecast-value', changed);
    node.textContent = (predicted ?? current) + ' / ' + max;
  }

  function meterText(value, max, predicted) {
    const actual = value + ' of ' + max;
    return predicted != null && predicted !== value ? actual + ', would become ' + predicted : actual;
  }

  function previewRange(id, value, max, predicted) {
    const range = ui(id);
    range.hidden = predicted == null || value === predicted;
    if (range.hidden) return;
    range.style.left = (100 * Math.min(value, predicted) / max) + '%';
    range.style.width = (100 * Math.abs(predicted - value) / max) + '%';
    range.classList.toggle('is-gain', predicted > value);
  }

  function effectBadge(id, points) {
    const button = ui(id);
    button.hidden = !points;
    if (!points) {
      if (openHelp === button) showHelp(null);
      return;
    }
    const tip = ui(button.getAttribute('aria-controls'));
    button.querySelector('b').textContent = points;
    tip.querySelector('[data-points]').textContent = points;
    button.setAttribute('aria-label', tip.querySelector('strong').textContent + ', ' + points + ' remaining');
  }

  function updateActiveEffects(view) {
    const changed=boatEffects.hidden;
    boatEffects.hidden=!view.moray&&!view.tarpon&&!view.stone;
    const stone=$('stone-effect');
    stone.hidden=!view.stone;
    if(stone.hidden&&openHelp===stone)showHelp(null);
    effectBadge('moray-guard',view.moray);
    effectBadge('tarpon-guard',view.tarpon);
    guardWidth=44*boatEffects.querySelectorAll('.status-inspect:not([hidden])').length;
    if(changed&&!boatEffects.hidden)anchors();
  }

  let energyCells = [];
  function updateReadings(view, forecast, baseline) {
    const {energy, hull, rules} = s;
    const {energy: capacity, maxHull} = rules;
    // The preview state already includes any card or release. Simulate the
    // response once, after those costs, repairs, movement and guards.
    const expectedHull = forecast?.hull ?? view.hull;
    if (energyCells.length !== capacity) {
      energyCells = Array.from({length: capacity}, () => node('i'));
      ui('energy-track').replaceChildren(...energyCells);
    }
    reading('energy', energy, view.energy, capacity);
    reading('line-hp', hull, expectedHull, maxHull);
    ui('energy-meter').setAttribute('aria-valuenow', energy);
    ui('energy-meter').setAttribute('aria-valuemax', capacity);
    ui('line-meter').setAttribute('aria-valuenow', hull);
    ui('line-meter').setAttribute('aria-valuemax', maxHull);
    ui('energy-meter').setAttribute('aria-valuetext', meterText(energy, capacity, view.energy));
    ui('line-meter').setAttribute('aria-valuetext', meterText(hull, maxHull, expectedHull));
    ui('line-fill').style.transform = 'scaleX(' + hull / maxHull + ')';
    // On release the saved segment is relative to the incoming hit, not a repair.
    const avoided=baseline && expectedHull>baseline.hull;
    ui('line-hp').classList.toggle('release-safe',!!avoided);
    previewRange('line-preview', avoided?baseline.hull:hull, maxHull, expectedHull);
    energyCells.forEach((cell, i) => {
      cell.classList.toggle('charged', i < energy);
      cell.classList.toggle('is-spent', i >= view.energy && i < energy);
    });
  }

  const rail=$('rail'), shipMarker=$('boat-marker'), eyeMarker=$('eye-marker');
  let race=null;
  function layoutRace() {
    const width=rail.clientWidth;
    if(!race||!width)return;
    const {ship,deep,actual,finish,next}=race;
    // Keep a little extra room before zero for the starting gap on narrow screens.
    const zero=E.clamp(60/width*100,12,26);
    const pos=n=>n<0?zero*Math.exp(n/3.5):zero+(100-zero)*E.clamp(n/finish,0,1);
    const shipX=pos(ship), deepX=pos(deep), actualX=pos(actual);
    const needed=(shipMarker.offsetWidth+eyeMarker.offsetWidth)/2+10;
    rail.classList.toggle('tight',(shipX-deepX)*width/100<needed);
    rail.style.setProperty('--zero',zero+'%');
    shipMarker.style.left=shipX+'%';
    eyeMarker.style.left=deepX+'%';
    $('completed').style.width=actualX-zero+'%';
    $('projection').style.left=actualX+'%';
    $('projection').style.width=Math.max(0,shipX-actualX)+'%';
    $('next-marker').hidden=next==null||next===deep;
    if(next!=null)$('next-marker').style.left=pos(next)+'%';
    const trail=$('wake-trail');
    trail.hidden=race.wakeFrom==null || race.wakeFrom>=next;
    if(!trail.hidden){
      trail.style.left=pos(race.wakeFrom)+'%';
      trail.style.width=(pos(next)-pos(race.wakeFrom))+'%';
    }
  }
  new ResizeObserver(layoutRace).observe(rail);

  function markers(view,forecast) {
    const {finish}=s.rules, gap=E.gap(view);
    if($('ticks').childElementCount!==finish+1) {
      $('ticks').replaceChildren(...Array.from({length:finish+1},(_,i)=>node('i',i%5===0?'major':'')));
    }
    $('progress').replaceChildren(String(view.ship),node('span','',' / '+finish));
    $('gap').replaceChildren(node('span','','Gap '),String(gap));
    rail.classList.toggle('preview',view!==s);
    rail.setAttribute('aria-valuenow',view.ship);
    rail.setAttribute('aria-valuemax',finish);
    rail.setAttribute('aria-valuetext',view.ship+' of '+finish+'. Gap '+gap+'.');
    race={ship:view.ship,deep:view.deep,actual:s.ship,finish,next:forecast?.deep};
    const cardPreview=selected?.kind==='play' && view!==s;
    $('port').classList.toggle('is-reachable',cardPreview && view.ship>=finish);
    if(cardPreview && forecast?.wake){
      const extra=forecast.wake-E.threat(s).wake;
      // Isolate just the extra advance from this card, capped at contact.
      if(extra>0)race.wakeFrom=view.deep+forecast.move-extra;
    }
    layoutRace();
  }

  function readings(view=s, baseline=null) {
    const forecast=E.forecast(view);
    updateReadings(view,forecast,baseline);
    updateActiveEffects(view);
    markers(view,forecast);
    // End-turn previews and the enemy animation have already resolved the attack.
    const resolved=view.phase==='deep'||(selected?.kind==='end'&&view!==s);
    const hit=resolved?view.lastHit:forecast;
    const intent=E.threat(view);
    $('intent-name').textContent=intent.name;
    const trigger=$('intent-move');
    trigger.hidden=!hit;
    if(!hit&&openHelp===trigger)showHelp(null);
    trigger.classList.toggle('preview',!!hit && view!==s && !resolved && hit.move!==E.forecast(s)?.move);
    $('intent-text').textContent=hit?.move?'Advances '+hit.move:'Holds position';
    $('intent-wake').hidden=!hit?.wake;
    $('intent-wake').textContent=hit?.wake?hit.wake+' from wake':'';
    if(race.wakeFrom!=null)guide.wake(s.rules.wake,s.rules.wakeCap);
    const wakeNote=intent.idle?'The Deep ignores your wake this turn.':
      'After '+s.rules.wake+' spaces this turn, each extra space adds 1 to The Deep’s advance, up to +'+s.rules.wakeCap+' total. Resets next turn.';
    const intentNote=intent.drawLoss?' Undertow reduces your next draw by '+intent.drawLoss+' even if The Deep misses.':
      view.intent==='rip'&&hit?.damage?' Riptide deals '+hit.raw+' damage on contact before guards.':'';
    $('wake-note').textContent=wakeNote+intentNote;
    $('intent-damage').hidden=!hit?.damage;
    $('intent-damage').textContent=hit?.damage?hit.damage+' damage':'';
    const change=view.hull>0 && forecast?.hull!==0 ? hit?.change : 0;
    $('intent-draw').hidden=!change;
    $('intent-draw').textContent=change?'Draw '+Math.abs(change)+(change>0?' extra':' fewer')+' next turn':'';
    return forecast;
  }
  function holdInfo(view=s,key=null,hit=null,base=null) {
    const note=$('hold-note'),count=$('filled');
    count.textContent=E.occupied(view)+' / 16';
    count.classList.toggle('preview',key!=null);
    $('hand').querySelectorAll('[data-owner]').forEach(el=>
      el.classList.toggle('release-card',Number(el.dataset.owner)===key));
    if(key==null) {
      note.replaceChildren();
      return;
    }
    const push=s.deep-view.deep, lead=hit?view.ship-hit.deep:0;
    const zone=['hand','draw','discard'].find(z=>s[z].some(c=>c.owner===key));
    const pile={hand:'hand',draw:'draw pile',discard:'discard pile'}[zone];
    const result=!hit?'Hold empty':lead>0?lead+' ahead':!hit.hull?'Hull lost':hit.damage?hit.damage+' damage':'Blocked';
    const saved=hit?hit.hull-base.hull:0;
    const effect=saved>0?saved+' HP saved':result;
    note.replaceChildren(node('strong','', '+'+push+' gap · '+effect),node('br'),pile?'−1 card from '+pile:'No linked card');
    const summary=node('strong','outcome',hit?'At turn end':'Last fish · Hold empty');
    if(hit)summary.append(node('br'),result+' · Hull '+hit.hull+'/'+view.rules.maxHull);
    const info=$('offer-info');
    info.replaceChildren(node('p','','Push The Deep back '+push+(push===1?' space.':' spaces.')+
      (pile?' Remove this card from your '+pile+' for the rest of the escape.':'')),summary);
    if(hit?.hull && (hit.change||base?.change)) {
      const draw=Math.max(1,view.rules.draw+hit.change);
      info.append(node('p','','Draw '+draw+(draw===1?' card':' cards')+' next turn.'));
    }
    if(hit && E.occupied(s)>=8 && E.occupied(view)<8 && s.rules.push &&
        [...view.hand,...view.draw,...view.discard].some(c=>c.id==='putridOffering'))
      info.append(node('p','','Putrid Offering now pushes '+E.pushValue(view,'putridOffering')+' on every play.'));
    const schoolBonus=E.pushValue(s,'schoolOfSprats');
    if(hit && schoolBonus && !E.pushValue(view,'schoolOfSprats') &&
        [...view.hand,...view.draw,...view.discard].some(c=>c.id==='schoolOfSprats')) {
      note.append(node('br'),node('strong','','School loses +'+schoolBonus+' gap'));
      info.append(node('p','','This is your last Sprat. School of Sprats will no longer push The Deep back.'));
    }
    if(E.occupied(s)===16)info.append(node('p','tradeoff','A perfect return will no longer be possible.'));
  }
  function inspect(kind,key) {
    if(!s||s.phase!=='player'||stage.inert)return;
    selected={kind,key};
    guide.inspect(kind);
    $('hold').querySelectorAll('button').forEach(el=>el.classList.toggle('highlight',kind==='release'&&Number(el.dataset.piece)===key));
    const view=E.preview(s,kind,key);
    if(kind==='release'&&view) {
      const base=E.forecast(s);
      holdInfo(view,key,readings(view,base),base);
    } else {
      holdInfo();
      readings(view||s);
    }
  }
  function clearSelection() {
    if(!selected||offering)return;
    selected=null;
    guide.inspect(null);
    $('hold').querySelectorAll('.highlight').forEach(el=>el.classList.remove('highlight'));
    holdInfo();
    readings();
  }
  function handRender(introDeal=false) {
    for(const id of ['draw','discard']) {
      const pile=$(id);
      pile.querySelector('strong').textContent=s[id].length;
      pile.classList.toggle('is-empty',s[id].length===0);
      pile.disabled=s.phase!=='player';
    }
    handView.render(s,{playing:s.phase==='player',canPlay:i=>E.canPlay(s,s.hand[i]),introDeal});
  }
  function firstHand() {
    stage.inert=false;
    stage.dataset.ready='';
    stage.dataset.firstHand='';
    handRender(true);
    $('battle').focus({preventScroll:true});
  }
  function showEnding() {
    window.FishingStory.show({
      story:$('ending'),key:s.phase,frames:E.endings[s.phase],
      lastLabel:inRun?'View results':'Replay',
      finish:()=>inRun?window.FishingRecap.show($('ending'),summary,()=>notify('boss:leave')):restart()
    });
  }
  function render({instant=false}={}) {
    selected=null;
    const finished=E.ending(s);
    delete stage.dataset.story;
    stage.dataset.phase=s.phase;
    $('ending').hidden=true;
    $('end-turn').textContent=s.phase==='deep'?'The Deep’s turn':'End turn '+s.turn;
    $('end-turn').disabled=s.phase!=='player';
    holdInfo();
    $('hold').inert=s.phase!=='player';
    paintHold($('hold'),s.cargo,offer,true);
    if(finished) {
      guide.stop();
      if(inRun && !summary) {
        const {phase,cargo,ship,hull}=s;
        notify('boss:finish',{result:{phase,cargo,ship,hull}});
      }
      handView.clear();
      stage.dataset.story=s.phase==='death'?'death':'return';
      // The canvas clock pauses with the tab. Wait for the water to settle
      // before revealing the ending and its controls.
    } else {
      guide.board(readings());
      if(stage.hasAttribute('data-ready'))handRender();
    }
    sea.update(s,instant);
    debug?.sync();
  }
  function turn(){
    if(!E.attack(s))return;
    const current=s,lethal=E.ending(s);
    if(lethal)s.phase='deep';
    render();
    wait(1050,()=>handView.afterSettle(()=>{
      if(current!==s||s.phase!=='deep')return;
      if(lethal)s.phase='death';
      else E.nextTurn(s);
      render();
    }));
  }
  // The verifier runs once per departure, away from the animation loop.
  // Keep the accepted seed for Replay. No search runs during the chase.
  let verifier;
  async function checkDeal(options) {
    if(!window.EscapeDeals) {
      try {
        verifier??=new Worker('deals.js?v=wake4cap');
        return await new Promise((resolve,reject)=>{
          verifier.onmessage=e=>resolve(e.data);
          verifier.onerror=e=>{e.preventDefault();reject(e)};
          verifier.postMessage(options);
        });
      } catch {
        verifier?.terminate();
        verifier=null;
        // Classic scripts also work in the offline, file-based prototype.
        for(const src of ['reserves.js?v=wake1','deals.js?v=wake4cap']){
          await new Promise((resolve,reject)=>{
            const script=document.createElement('script');
            script.src=src;script.onload=resolve;script.onerror=reject;
            document.head.append(script);
          });
        }
      }
    }
    return window.EscapeDeals.prepare(options);
  }
  async function restart(options={}) {
    if(stage.inert)return false;
    clearTimeout(delay);
    stage.inert=true;
    stage.setAttribute('aria-busy','true');
    debug?.busy(true);
    debug?.deal('checking');
    const request={...setup,...options};
    try {
      const result=await checkDeal(request);
      if(result.error)throw new Error(result.error);
      const {seed,deal,mode}=result;
      const next=E.create({...request,seed,deal});
      handView.clear();showHelp(null);
      Object.assign(setup,request,{seed});
      s=next;
      debug?.deal(mode,request.seed);
      delete stage.dataset.firstHand;
      const immediate=!!debug && (!inRun || stage.hasAttribute('data-ready'));
      stage.toggleAttribute('data-ready',immediate);
      if(immediate)guide.stop();
      else guide.prepare();
      render({instant:true});
      if(!inRun && !debug)sea.depart(null,firstHand);
      anchors();
      return true;
    } catch (error) {
      console.error(error);
      debug?.deal('error',error.message);
      return false;
    } finally {
      stage.inert=!stage.hasAttribute('data-ready') && !!s;
      debug?.busy(false);
      stage.setAttribute('aria-busy','false');
    }
  }
  function debugRender() {
    clearTimeout(delay);
    E.finish(s);
    render();
  }
  // Only the same-origin fishing game can supply controls for its own boss.
  if (window.parent !== window && ['http:','https:'].includes(location.protocol) &&
      (location.origin === 'https://sofloan.github.io' || ['localhost','127.0.0.1','[::1]'].includes(location.hostname)) &&
      window.frameElement?.id === (inRun?'escape-frame':'dbg-boss-frame')) {
    debug=window.frameElement.connectBoss?.({
      engine:E,setup,state:()=>s,redraw:debugRender,restart,paintHold,turn,
      eyeAt:(x,y,touch)=>sea.eyeAt(x,y,touch)
    });
    for (const modal of document.querySelectorAll('dialog')) {
      modal.addEventListener('close',()=>debug?.busy(stage.inert || !!document.querySelector('dialog[open]')));
    }
  }
  $('end-turn').onclick=turn;
  $('end-turn').onpointerenter=e=>{if(e.pointerType==='mouse')inspect('end')};
  $('end-turn').onpointerleave=clearSelection;
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){handView.close();clearSelection()}});
  if(inRun){
    document.documentElement.classList.add('in-run');
    let status='waiting';
    window.addEventListener('message',async event=>{
      if(event.source!==window.parent || (origin!=='*' && event.origin!==origin))return;
      const m=event.data;
      if(m?.type==='fishing:deal' && status==='waiting'){
        status='preparing';
        const {ids,deck,placements,seed}=m.setup;
        const ok=await restart({ids,deck,placements,seed});
        if(!ok){notify('boss:failed');return}
        await Promise.all([document.fonts.ready,sea.ready]);
        status='prepared';
        notify('boss:prepared');
      }else if(m?.type==='fishing:depart' && status==='prepared'){
        status='departing';
        sea.depart(m.shore,()=>{
          status='playing';
          firstHand();
        });
        notify('boss:running');
      }else if(m?.type==='fishing:recap' && status==='playing' && E.ending(s)){
        summary=m.summary;
        if(endingSettled && $('ending').hidden)showEnding();
      }
    });
    notify('boss:loaded');
  }else restart();
})();
