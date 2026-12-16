// The controls live in the fishing panel. The simulated run belongs to the local iframe.
export function createBossControls(root, api, status, info) {
  const {engine:E,setup,state,redraw,restart,paintHold,turn}=api;
  const tabsRow=el(root,'nav','dbg-boss-tabs');
  tabsRow.setAttribute('aria-label','Boss controls');
  const panes=el(root,'div','dbg-boss-panes');
  const clamp=E.clamp;
  let active='Live', pending=null;
  const tabs={},fields=[];
  function el(parent,tag,cls='',text){
    const o=document.createElement(tag);o.className=cls;
    if(text!=null)o.textContent=text;
    parent.append(o);
    return o;
  }
  function btn(parent,text,fn,cls=''){
    const b=el(parent,'button',cls,text);b.type='button';b.onclick=fn;return b;
  }
  function select(parent,id,name,values){
    const box=el(parent,'select');box.id='dbg-boss-'+id;box.setAttribute('aria-label',name);
    for(const [key,label] of values)box.add(new Option(label,key));
    return box;
  }
  function title(parent,text){return el(parent,'h3','',text)}
  function row(parent){return el(parent,'div','dbg-pair dbg-actions')}
  function note(parent,text){return el(parent,'p','dbg-note',text)}
  function show(tab){
    active=tab;
    for(const [key,item] of Object.entries(tabs)){
      item.pane.hidden=key!==tab;
      item.button.setAttribute('aria-pressed',String(key===tab));
    }
    panes.scrollTop=0;sync();
  }
  for(const name of ['Live','Deck','Hold','Rules','Scene']){
    const pane=el(panes,'section');pane.hidden=name!==active;pane.setAttribute('aria-label',name);
    tabs[name]={pane,button:btn(tabsRow,name,()=>show(name))};
    tabs[name].button.setAttribute('aria-pressed',String(name===active));
  }
  const [live,deck,hold,rules,scene]=Object.values(tabs).map(x=>x.pane);
  function field(parent,id,label,read,lo,hi,apply) {
    const row=el(parent,'div','stepper'),l=el(row,'label','',label);
    const less=btn(row,'−',()=>change(read()-1));
    const input=el(row,'input');input.id='dbg-boss-'+id;l.htmlFor=input.id;
    const more=btn(row,'+',()=>change(read()+1));
    less.setAttribute('aria-label','Decrease '+label);more.setAttribute('aria-label','Increase '+label);
    input.type='number'; input.step=1;
    const value=v=>typeof v==='function'?v():v;
    function change(n) {
      if(Number.isFinite(n))apply(clamp(Math.round(n),value(lo),value(hi)));
      update();
    }
    function update(){
      input.min=value(lo);input.max=value(hi);
      input.value=read();less.disabled=read()<=value(lo);more.disabled=read()>=value(hi);
    }
    input.onchange=()=>change(input.valueAsNumber);
    input.onfocus=()=>input.select();
    input.onkeydown=e=>{if(e.key==='Enter')input.blur()};
    fields.push(update);return row;
  }
  function manual(){
    status.textContent='Sandbox';
    status.title='Manual edits are outside the verified starting deal.';
  }
  const mutating=fn=>{if(state().phase!=='player')return;manual();fn(state());redraw()};
  const liveField=(key,label,min,max)=>field(live,key,label,()=>state()[key],min,max,n=>mutating(s=>{
    s[key]=n;
    if(key==='moray')s.drawOnBlock=n?1:0;
    if(key==='ship')s.deep=Math.min(s.ship,s.deep);
    if(key==='turn'){s.override=null;s.sailed=0}
  }));
  const navigation=title(live,'Navigation');
  const space=el(navigation,'span');
  liveField('ship','Boat position',0,()=>state().rules.finish);
  liveField('deep','The Deep',-9999,()=>state().ship);
  liveField('turn','Turn',1,999);
  title(live,'Boat');
  liveField('hull','Hull HP',0,()=>state().rules.maxHull);
  liveField('energy','Energy',0,30);
  liveField('tarpon','Tarpon guard',0,99);
  liveField('moray','Moray guard',0,99);
  title(live,'Intent');
  const pick=select(live,'intent','Intent',Object.entries(E.intents).map(([id,it])=>[id,it.name]));
  const lock=el(live,'label','lock');
  const force=el(lock,'input');force.type='checkbox';force.id='dbg-boss-lock';
  lock.append('Repeat this intent');
  pick.onchange=()=>mutating(s=>{
    s.intent=pick.value;s.override=null;
    if(force.checked)setup.forced=s.forced=s.intent;
  });
  force.onchange=()=>mutating(s=>{setup.forced=s.forced=force.checked?s.intent:null});
  field(live,'move','Before wake',()=>E.threat(state()).advance,0,99,n=>mutating(s=>s.override=n));
  liveField('sailed','Sailed this turn',0,100);
  const resetIntent=btn(live,'Use base speed',()=>mutating(s=>s.override=null),'dbg-wide');

  const locked=el(panes,'p','frozen','Replay to edit a new encounter.');
  locked.hidden=true;
  title(deck,'Add a card');
  const choices=select(deck,'card','Choose a card',Object.values(E.cards).map(c=>[c.id,c.name]));
  const addRow=row(deck);
  btn(addRow,'To hand',()=>mutating(s=>s.hand.push(E.token(s,choices.value))));
  btn(addRow,'Top of draw',()=>mutating(s=>s.draw.push(E.token(s,choices.value))));
  btn(addRow,'Draw 1',()=>mutating(s=>E.draw(s,1)));
  note(deck,'Added cards are independent of the hold. Remove a card with ×.');
  const stacks=el(deck,'div');
  function listCards(s){
    stacks.replaceChildren();
    for(const [area,name] of [['hand','Hand'],['draw','Draw · next first'],['discard','Discard']]){
      const list=area==='draw'?[...s[area]].reverse():s[area];
      title(stacks,name+' ('+list.length+')');
      for(const c of list){
        const line=el(stacks,'div','dbg-boss-card');
        el(line,'span','',E.cards[c.id].name);
        el(line,'small','',c.source);
        const del=btn(line,'×',()=>mutating(g=>{g[area]=g[area].filter(k=>k.uid!==c.uid)}));
        del.setAttribute('aria-label','Remove '+E.cards[c.id].name+' from '+name);
      }
    }
  }

  title(hold,'Loadout');
  const preset=select(hold,'preset','Hold presets',[['current','Current hold'],...Object.keys(E.presets).map(n=>[n,n])]);
  const grid=el(hold,'div','dbg-boss-grid');
  const capacity=note(hold,'');
  const buildRow=row(hold),species=select(buildRow,'species','Add a fish',E.fish.map(f=>[f.id,f.name]));
  const add=btn(buildRow,'Add',()=>{
    pending??=state().cargo.map(p=>p.id);
    pending.push(species.value);previewHold();
  });
  const group=row(hold);
  btn(group,'Clear',()=>{pending=[];previewHold()});
  const start=btn(group,'Start with hold',()=>{
    const ids=pending?[...pending]:state().cargo.map(p=>p.id);
    if(!ids.length||!E.pack(ids))return;
    pending=null;preset.value='current';restart({ids,seed:seedValue()});
  },'dbg-main');
  note(hold,'Select a fish in this grid to remove it. Start with hold replays the seed with your new build.');
  function previewHold(){
    const ids=pending||state().cargo.map(p=>p.id);
    const pieces=E.pack(ids);
    if(!pieces)return;
    const size=ids.reduce((n,id)=>n+E.cards[id].shape.length,0);
    paintHold(grid,pieces.map((p,key)=>({...p,key})),p=>{
      pending=ids.filter((x,i)=>i!==p.key);previewHold();
    });
    capacity.textContent=size+' / 16 · '+pieces.length+' catches';
    start.disabled=!ids.length;
    const canAdd=E.pack([...ids,species.value]);
    add.disabled=!canAdd;
    if(!canAdd && size<16)capacity.textContent+=' · No fit';
  }
  preset.onchange=()=>{pending=preset.value==='current'?null:[...E.presets[preset.value]];previewHold()};
  species.onchange=previewHold;

  function rule(key,label,min,max){
    field(rules,'rule-'+key,label,()=>setup.rules[key],min,max,v=>{
      const s=state(),before=setup.rules[key];setup.rules[key]=v;
      if(s.phase==='player'){
        manual();
        s.rules[key]=v;
        if(key==='maxHull')s.hull=s.hull===before?v:Math.min(s.hull,v);
        if(key==='energy')s.energy=s.energy===before?v:Math.min(s.energy,v);
        if(key==='speed'||key==='cap'||key==='acceleration')s.override=null;
        redraw();
      }
    });
  }
  title(rules,'Crossing');
  rule('finish','Finish line',1,100);
  rule('headStart','Initial lead',0,50);
  rule('maxHull','Max Hull HP',1,100);
  rule('energy','Energy per turn',1,15);
  rule('draw','Cards per turn',1,15);
  title(rules,'The Deep');
  rule('speed','Base advance',0,30);
  rule('acceleration','Per turn increase',0,10);
  rule('cap','Base speed cap',0,50);
  rule('wake','Wake threshold',0,100);
  rule('wakeCap','Wake cap',0,100);
  rule('impact','Contact damage',0,30);
  title(rules,'Pushback');
  rule('push','Per Patience',0,10);
  rule('gift','Per hold cell',0,10);
  btn(rules,'Defaults & replay',()=>restart({rules:{...E.defaults},forced:null}),'dbg-wide');
  note(rules,'Initial lead applies on replay. Intent and wake add to the capped speed. Custom rules bypass deal checks.');
  title(scene,'Wave profiles');
  const gaps=el(scene,'div','dbg-boss-gaps');
  function cue(name,fn,parent=scene){return btn(parent,name,async()=>{
    if(state().phase!=='player'&&!await restart())return;
    manual();fn(state());
  },'cue')}
  for(const gap of [12,8,4,1]){
    const b=cue('Gap '+gap,s=>{s.deep=s.ship-gap;redraw()},gaps);
    b.dataset.gap=gap;
  }
  title(scene,'Stage a moment');
  cue('Contact',s=>{s.deep=s.ship;redraw()});
  cue('Contact & end turn',s=>{s.deep=s.ship-1;s.intent='pursuit';s.override=1;turn()});
  cue('Sinking',s=>{s.hull=0;redraw()});
  cue('Release all',s=>{for(const p of [...s.cargo])E.release(s,p.key);redraw()});
  cue('Reach port',s=>{s.ship=s.rules.finish;redraw()});
  note(scene,'Reach port uses the actual cargo. Replay keeps your loadout and seed.');
  const footer=el(root,'div','dbg-boss-seed');
  const seedLabel=el(footer,'label','','Seed');
  const seed=el(footer,'input');
  seed.id=seedLabel.htmlFor='dbg-boss-seed';
  Object.assign(seed,{type:'number',inputMode:'numeric',min:0,max:4294967295});
  function seedValue(){
    return Number.isFinite(seed.valueAsNumber)?clamp(Math.round(seed.valueAsNumber),0,4294967295):setup.seed;
  }
  seed.value=setup.seed;
  function playAgain(n){
    pending=null;preset.value='current';seed.value=n;restart({seed:n});
  }
  seed.onkeydown=e=>{if(e.key==='Enter')playAgain(seedValue())};
  btn(footer,'Replay',()=>playAgain(seedValue()),'dbg-main').id='dbg-boss-replay';
  btn(footer,'New seed',()=>playAgain(crypto.getRandomValues(new Uint32Array(1))[0])).id='dbg-boss-fresh';

  function sync(){
    const s=state(),liveTurn=s.phase==='player';
    space.textContent=E.gap(s)+' ahead';
    for (const b of gaps.children) b.setAttribute('aria-pressed',String(+b.dataset.gap===E.gap(s)));
    for(const update of fields)update();
    pick.value=s.intent;force.checked=!!setup.forced;
    resetIntent.hidden=s.override===null;
    for(const p of [live,deck])p.inert=!liveTurn;
    rules.inert=s.phase==='deep';
    locked.hidden=!['Deck','Live'].includes(active)||liveTurn;
    locked.textContent=s.phase==='deep'?'Resolving…':'Replay to edit a new encounter.';
    if(active==='Deck')listCards(s);
    if(active==='Hold')previewHold();
    info.textContent='Boss · T'+s.turn;
  }
  function deal(mode,detail) {
    status.textContent={
      checking:'Checking…',verified:'Verified',rerolled:'Rerolled',reserve:'Reserve',
      sandbox:'Sandbox',unverified:'Unverified',error:'Check failed'
    }[mode];
    status.title={
      verified:'A full-hold victory was verified before departure.',
      rerolled:'Seed '+detail+' was replaced. The displayed seed has a verified full-hold victory.',
      reserve:'Using a verified reserve deal for this hold.',
      sandbox:'Test hold, forced intent or custom rules. The starting deal is unchecked.',
      unverified:'The original deck was kept. No full-hold win was verified within the search budget.',
      error:detail
    }[mode] || '';
    if(mode!=='checking')seed.value=setup.seed;
  }
  return {sync,deal,busy(value){root.inert=value||!state()}};
}
