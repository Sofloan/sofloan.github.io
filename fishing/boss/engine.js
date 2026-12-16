(() => {
  'use strict';
  const catalog = typeof module === 'undefined' ? ESCAPE_CATALOG : require('./catalog.js');
  const cards = Object.fromEntries(catalog.cards.map(c => [c.id, c]));
  const fish = catalog.cards.filter(card => card.shape);
  const starter = catalog.cards.flatMap(c => Array(c.copies || 0).fill(c.id));
  const defaults = {
    finish:30, headStart:3, wake:catalog.bossWake.threshold, wakeCap:catalog.bossWake.cap,
    maxHull:10, energy:3, draw:4,
    speed:4, acceleration:1, cap:8, impact:4, push:2, gift:2
  };
  const presets = {
    Balanced:['turbot','tarpon','seaBass','herring','schoolOfSprats','herring'],
    Rush:['rockfish','rockfish','turbot','turbot'],
    Defense:['morayEel','seaBass','tarpon','herring','turbot'],
    Shoal:['turbot','seaBass','schoolOfSprats','herring','schoolOfSprats','herring','sprat'],
    'Last catch':['sprat']
  };
  const intents = {
    pursuit:{name:'Pursuit', icon:'the_deep_watches', delta:0, since:1},
    surge:{name:'Surge', icon:'growing_impatience', delta:2, since:2},
    crush:{name:'Crushing Tide', icon:'undertow', delta:-2, extra:2, since:3},
    tow:{name:'Undertow', icon:'tangled_tackle', delta:-1, drawLoss:catalog.bossIntents.tow.drawLoss, since:2},
    watch:{name:'The Deep Watches', icon:'the_deep_watches', idle:true, since:1},
    rip:{name:'Riptide', icon:'fray_the_line', delta:1, extra:catalog.bossIntents.rip.contact-defaults.impact, since:3}
  };
  const clamp = (n,lo,hi) => Math.max(lo,Math.min(hi,n));
  const occupied = s => s.cargo.reduce((sum,p)=>sum+cards[p.id].shape.length,0);
  const gap = s => s.ship - s.deep;
  const ending = s => ['perfect','return','death'].includes(s.phase);

  // The debugger packs fish in the same 4×4 grid as the run. Rotations, never reflections.
  const positions = new Map();
  function bounds(shape) {
    return {w:1+Math.max(...shape.map(p=>p[0])), h:1+Math.max(...shape.map(p=>p[1]))};
  }
  const rotate=(shape,h)=>shape.map(([x,y])=>[h-1-y,x]);
  const footprint=(shape,x,y)=>shape.reduce((m,[a,b])=>m | (1 << (4*(y+b)+x+a)),0);
  function poses(id) {
    if (positions.has(id)) return positions.get(id);
    let shape = cards[id].shape;
    const all = new Map();
    for (let turn=0;turn<4;turn++) {
      const {w,h}=bounds(shape);
      for(let y=0;y<=4-h;y++) for(let x=0;x<=4-w;x++) {
        const mask=footprint(shape,x,y);
        if (!all.has(mask)) all.set(mask,{x,y,w,h,turn,mask});
      }
      shape=rotate(shape,h);
    }
    positions.set(id,[...all.values()]);
    return positions.get(id);
  }

  function pack(ids) {
    if(ids.some(id=>!cards[id]?.shape) || ids.reduce((n,id)=>n+cards[id].shape.length,0)>16) return null;
    const order=ids.map((id,i)=>({id,i})).sort((a,b)=>cards[b.id].shape.length-cards[a.id].shape.length);
    const out=[], failed=new Set();
    function tryNext(n,filled) {
      if(n===order.length) return true;
      const key=n*65536+filled;
      if(failed.has(key)) return false;
      const {id,i}=order[n];
      for(const pos of poses(id)) if(!(pos.mask & filled)) {
        out[i]={id,...pos};
        if(tryNext(n+1,filled|pos.mask)) return true;
      }
      failed.add(key);
      return false;
    }
    return tryNext(0,0) ? out : null;
  }

  // Fishing already has a legal arrangement. Preserve even visually significant
  // turns of symmetric shapes, which pack() would collapse into a single pose.
  function placedHold(ids,placements) {
    if(!Array.isArray(placements)||placements.length!==ids.length)return null;
    const cargo=[],seen=new Set();
    let filled=0;
    for(let i=0;i<ids.length;i++){
      const id=ids[i],p=placements[i];
      let shape=cards[id]?.shape;
      if(!p||!shape||(p.id!=null&&p.id!==id))return null;
      const {x,y,cargoId}=p,turn=p.turn??p.turns;
      if(![x,y,turn].every(Number.isInteger)||turn<0||turn>3)return null;
      if(cargoId!=null&&seen.has(cargoId))return null;
      seen.add(cargoId);
      for(let j=0;j<turn;j++)shape=rotate(shape,bounds(shape).h);
      const {w,h}=bounds(shape);
      if(x<0||y<0||x+w>4||y+h>4)return null;
      const mask=footprint(shape,x,y);
      if(filled&mask)return null;
      filled|=mask;
      cargo.push({id,cargoId,x,y,w,h,turn,mask});
    }
    return cargo;
  }

  // Replay uses separate random streams for the deck and the boss. The sea uses neither.
  function random(s,key) {
    s[key]=(Math.imul(s[key],1664525)+1013904223)>>>0;
    return s[key]/4294967296;
  }
  function shuffle(s,pile) {
    // A reserve deal fixes permutations at launch, never the cards a player
    // will see. If the pile size changes, continue with the seeded shuffle.
    if(s.deal) {
      const positions=s.deal.shuffles[s.shuffleIndex++];
      if(positions?.length===pile.length) {
        const order=positions.map(i=>pile[i]);
        pile.splice(0,pile.length,...order);
        return pile;
      }
    }
    for(let i=pile.length-1;i>0;i--) {
      const j=Math.floor(random(s,'deckSeed')*(i+1));
      [pile[i],pile[j]]=[pile[j],pile[i]];
    }
    return pile;
  }
  function token(s,id,source='extra',owner=null) {
    if(!cards[id]) throw new Error('Unknown card '+id);
    return {uid:++s.counter,id,source,owner};
  }
  function draw(s,count) {
    for(let n=0;n<count;n++) {
      if(!s.draw.length) {
        if(!s.discard.length) break;
        s.draw=shuffle(s,s.discard);
        s.discard=[];
      }
      s.hand.push(s.draw.pop());
    }
  }
  function chooseIntent(s) {
    if(s.forced) return s.forced;
    if(s.turn===1) return 'pursuit';
    if(s.deal?.intents[s.turn-1])return s.deal.intents[s.turn-1];
    const choices=Object.keys(intents).filter(k=>intents[k].since<=s.turn && k!==s.intent);
    return choices[Math.floor(random(s,'enemySeed')*choices.length)];
  }
  function threat(s, sailed=s.sailed) {
    const r=s.rules,it=intents[s.intent];
    const base=Math.min(r.cap,r.speed+r.acceleration*(s.turn-1));
    const advance=s.override ?? (it.idle ? 0 : Math.max(0,base+it.delta));
    const wake=it.idle ? 0 : clamp(sailed-r.wake,0,r.wakeCap);
    return {...it,advance,wake,move:advance+wake,contact:r.impact+(it.extra||0)};
  }
  function startTurn(s,bonus=0) {
    s.phase='player'; s.turn++;
    s.energy=s.rules.energy;
    s.sailed=0;
    s.moray=s.tarpon=s.drawOnBlock=s.markSpent=0;
    s.repaired=false;
    s.override=null;
    draw(s,Math.max(1,s.rules.draw+bonus));
    s.intent=chooseIntent(s);
  }
  function create({seed=2217,ids=presets.Balanced,placements=null,deck=starter,rules={},forced=null,deal=null}={}) {
    const cargo=placements==null?pack(ids):placedHold(ids,placements);
    if(placements!=null&&!cargo)throw new RangeError('Invalid fishing hold layout.');
    if(!cargo?.length) throw new RangeError('Choose a hold that fits at least one fish.');
    const r={...defaults,...rules};
    const s={
      seed:seed>>>0,deckSeed:seed>>>0,enemySeed:(seed^0x9e3779b9)>>>0,rules:r,forced,
      counter:0,turn:0,ship:0,deep:-r.headStart,hull:r.maxHull,offerings:0,stone:0,
      deal,shuffleIndex:0,
      cargo,hand:[],draw:[],discard:[],lastHit:null
    };
    s.draw=deck.map(id=>token(s,id,cards[id].copies?'starter':'extra'));
    for(const piece of cargo) {
      piece.key=++s.counter;
      s.draw.push(token(s,piece.id,'hold',piece.key));
    }
    shuffle(s,s.draw); startTurn(s);
    return s;
  }
  function handEffect(s,key) {
    return s.hand.reduce((n,c)=>n+(cards[c.id].effect[key]||0),0);
  }
  function damage(s,n,source) {
    let remaining=n;
    if(source==='deep') {
      const blocked=Math.min(s.moray,remaining);
      remaining-=blocked; s.moray-=blocked;
      if(blocked) s.extraDraw=s.drawOnBlock;
    }
    if(source==='deep' || source==='rustyHook') {
      const blocked=Math.min(s.tarpon,remaining);
      remaining-=blocked; s.tarpon-=blocked;
    }
    s.hull=Math.max(0,s.hull-remaining);
  }
  function finish(s) {
    if(s.ship>=s.rules.finish) {
      s.ship=s.rules.finish;
      // Rockfish can pull both markers past the lighthouse on the winning play.
      s.deep=Math.min(s.deep,s.ship);
      s.phase=occupied(s)===16?'perfect':'return';
    } else if(s.hull<=0) s.phase='death';
    else if(!s.cargo.length) s.phase='return';
    return ending(s);
  }
  function release(s,key) {
    if(s.phase!=='player') return false;
    const i=s.cargo.findIndex(p=>p.key===key);
    if(i===-1) return false;
    const [piece]=s.cargo.splice(i,1);
    // Only the original associated copy leaves. Event rewards have no owner.
    for(const zone of ['draw','hand','discard']) s[zone]=s[zone].filter(c=>c.owner!==key);
    s.deep-=s.rules.gift*cards[piece.id].shape.length;
    finish(s);
    return true;
  }
  function payment(s,id) {
    return Math.max(0,cards[id].cost-s.energy)*s.stone;
  }
  function canPlay(s,c) {
    if(!c || s.phase!=='player') return false;
    const card=cards[c.id];
    return !card.effect.unplayable && card.cost!=null &&
      (card.cost<=s.energy || (s.stone>0 && payment(s,c.id)<=s.hull));
  }
  function pushValue(s,id) {
    const e=cards[id].effect;
    let value=e.patience||0;
    if(e.repeatAtCells!=null && occupied(s)>=e.repeatAtCells && s.offerings) value=e.repeatPatience;
    // Each School gets the flat bonus once, regardless of Sprat count or push
    // multiplier. Only a Sprat in the hold activates it.
    const bonus=e.pushWithSprat && s.cargo.some(p=>p.id==='sprat') ? e.pushWithSprat : 0;
    return value*s.rules.push+bonus;
  }
  function play(s,uid) {
    const i=s.hand.findIndex(c=>c.uid===uid);
    if(!canPlay(s,s.hand[i])) return false;
    const [c]=s.hand.splice(i,1);
    const card=cards[c.id], e=card.effect;
    const push=pushValue(s,c.id);
    damage(s,payment(s,c.id),'stone');
    s.energy=Math.max(0,s.energy-card.cost);
    // Paying the last HP may carry the ship across the line, but cannot fund a repair.
    const advance=(s.hull===s.rules.maxHull?e.fullLineFatigue:null) ?? e.fatigue ?? 0;
    s.ship+=advance;
    s.sailed+=advance;
    if(e.lineDamage) damage(s,e.lineDamage,c.id);
    if(card.type==='Attack') {
      const marks=handEffect(s,'firstAttackLineLoss');
      damage(s,Math.max(0,marks-s.markSpent),'curse');
      s.markSpent=marks;
    }
    if(e.repair && s.hull>0) {
      const hp=Math.min(s.rules.maxHull-s.hull,Math.max(0,e.repair-handEffect(s,'repairPenalty')));
      s.hull+=hp;
      if(hp>0) s.repaired=true;
    }
    s.deep=Math.min(s.ship,s.deep-push);
    if(e.repeatAtCells!=null) s.offerings++;
    if(e.guard) {s.moray+=e.guard;s.drawOnBlock=e.drawOnBlock||0;}
    if(e.sharedGuard) s.tarpon+=e.sharedGuard;
    if(e.stoneRate) s.stone=e.stoneRate;
    if(!finish(s)) {
      if(e.draw) draw(s,e.draw);
      if(e.discardCopies && !(s.repaired && e.skipCopyAfterRepair))
        for(let n=0;n<e.discardCopies;n++) s.discard.push(token(s,c.id,'copy'));
    }
    if(!e.stoneRate) s.discard.push(c);
    return true;
  }
  function attack(s) {
    if(s.phase!=='player') return false;
    const it=threat(s);
    const penalty=handEffect(s,'endTurnPatienceLoss')*s.rules.push;
    s.extraDraw=0;
    const hp=s.hull;
    s.discard.push(...s.hand); s.hand=[];
    s.deep=Math.min(s.ship,s.deep+it.move+penalty);
    const contact=gap(s)===0;
    // All incoming hull damage is resolved at contact after movement.
    const raw=contact?it.contact:0;
    damage(s,raw,'deep');
    // Undertow applies even on a miss. Report the net draw change after a
    // possible Moray block, including the one-card floor in custom setups.
    const change=Math.max(1-s.rules.draw,s.extraDraw-(it.drawLoss||0));
    s.lastHit={contact,raw,damage:hp-s.hull,move:it.move+penalty,wake:it.wake,penalty,change};
    s.phase='deep';
    finish(s);
    return true;
  }
  function nextTurn(s) {
    if(s.phase!=='deep') return false;
    startTurn(s,s.lastHit.change);
    return true;
  }
  // The forecast resolves exactly the same actions on an isolated copy, including shuffle.
  function preview(s,kind,key) {
    const copy=structuredClone(s);
    const ok=kind==='play'?play(copy,key):kind==='release'?release(copy,key):kind==='end'?attack(copy):false;
    return ok?copy:null;
  }
  function forecast(s) {
    if(s.phase!=='player') return null;
    const copy=preview(s,'end');
    return {...copy.lastHit,deep:copy.deep,hull:copy.hull};
  }
  const api={cards,fish,starter,defaults,presets,intents,clamp,occupied,gap,ending,pack,token,draw,threat,create,
    finish,release,payment,canPlay,pushValue,play,attack,nextTurn,preview,forecast,endings:catalog.endings};
  if(typeof module!=='undefined') module.exports=api;
  else globalThis.EscapeEngine=api;
})();
