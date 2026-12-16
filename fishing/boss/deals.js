// Runs in a worker before the first hand. This module has no access to the
// live game. It can select a seed and initial permutations, never edit a turn.
(() => {
  'use strict';
  const worker=typeof importScripts==='function';
  const node=typeof module!=='undefined';
  if(worker)importScripts('catalog.js?v=wake4cap','engine.js?v=wake4cap','reserves.js?v=wake1');
  const E=node?require('./engine.js'):globalThis.EscapeEngine;
  const reserves=node?require('./reserves.js'):globalThis.EscapeReserves;
  const END=-1;
  const codes=Object.fromEntries(Object.keys(E.cards).map((id,i)=>[id,String.fromCharCode(65+i)]));
  const encode=pile=>pile.map(c=>codes[c.id]).join('');

  // Only cards already in hand and the end-turn action are legal in a proof.
  // Replay from a fresh deal so the search cannot certify an invalid shortcut.
  function verify(options,line) {
    if(!line)return false;
    const s=E.create(options);
    for(const slot of line) {
      if(slot===END) {
        if(!E.attack(s)||!E.nextTurn(s))return false;
      } else {
        const card=s.hand[slot];
        if(!card||!E.play(s,card.uid))return false;
      }
    }
    return s.phase==='perfect'&&E.occupied(s)===16;
  }

  function branch(s) {
    // No releases during verification. Tokens, cargo and rules are immutable.
    return {...s,hand:s.hand.slice(),draw:s.draw.slice(),discard:s.discard.slice()};
  }

  function rank(s) {
    // Prefer progress while keeping alternatives that can survive the next hit.
    const hp=s.hull,gap=E.gap(s),left=s.rules.finish-s.ship;
    let moves=0,guard=0,push=0,draw=0;
    for(const card of s.hand) {
      const e=E.cards[card.id].effect;
      moves+=(hp===s.rules.maxHull?e.fullLineFatigue:null)??e.fatigue??0;
      guard+=e.guard||e.sharedGuard||0;
      push+=E.pushValue(s,card.id);
      draw+=e.draw||0;
    }
    // A burst can widen the lead again once the turn's wake reaches its cap.
    const it=E.threat(s,s.sailed+moves);
    const contact=gap+moves+push<=it.move;
    const danger=contact?Math.max(0,it.contact-guard):0;
    return 1.35*s.ship+1.2*Math.min(hp,Math.max(3,2+left/2))+
      .75*Math.min(4,hp)+Math.min(7,gap)+.15*Math.min(12,gap)+
      .4*Math.min(moves,left,9)+.5*Math.min(3,draw)-.6*danger+
      (moves>=left?12:0);
  }

  // Bounded beam search. A miss means "unverified", not "impossible".
  function findLine(options,budget) {
    let frontier=[{state:E.create(options),path:[]}],answer=null;
    const start=budget.left;
    for(let turn=1;turn<=25&&frontier.length;turn++) {
      const pool=[],seen=new Set();
      function visit(s,path) {
        if(s.phase==='perfect'){answer=path;return}
        if(s.phase!=='player'||--budget.left<0||start-budget.left>7000)return;
        const end=branch(s);
        E.attack(end);
        if(E.nextTurn(end)) {
          const key=[end.ship,end.deep,end.hull,!!end.offerings,end.stone,end.deckSeed,
            encode(end.hand),encode(end.draw),encode(end.discard)].join('|');
          if(!seen.has(key)) {
            seen.add(key);
            pool.push({state:end,path:path.concat(END),score:rank(end)});
          }
        }
        for(let i=0;i<s.hand.length;i++) {
          const card=s.hand[i];
          if(s.hand[i-1]?.id===card.id||!E.canPlay(s,card))continue;
          const next=branch(s);
          E.play(next,card.uid);
          visit(next,path.concat(i));
          if(answer||budget.left<=0||start-budget.left>7000)return;
        }
      }
      for(const row of frontier) {
        visit(row.state,row.path);
        if(answer||budget.left<=0||start-budget.left>7000)return answer;
      }
      pool.sort((a,b)=>b.score-a.score);
      // Vary the health, distance and hand represented by the eight survivors.
      frontier=[];
      const kinds=new Set();
      for(const row of pool) {
        const s=row.state,key=[s.ship,s.deep,s.hull,encode(s.hand)].join('|');
        if(kinds.has(key))continue;
        kinds.add(key);frontier.push(row);
        if(frontier.length===8)break;
      }
      for(const row of pool) {
        if(frontier.length===8)break;
        if(!frontier.includes(row))frontier.push(row);
      }
    }
    return null;
  }

  // Convert a reference draw to plain indices before the player sees it.
  // A different order of plays changes the discard contents, not these indices.
  function reserve(options) {
    const labels={rustyHook:'R',bloodKnot:'K',putridOffering:'P',coldMark:'C',theLastCount:'L'};
    let discard=[...options.deck,...options.ids].map(id=>labels[id]||'_');
    const count=c=>discard.filter(x=>x===c).length;
    const recipe=reserves[[count('C'),count('L'),count('_')].join('/')];
    if(!recipe)return null;
    const orders=recipe[0].split(' '),turns=recipe[1].split('/');
    const draw=[],line=[],deal={shuffles:[],intents:[]};
    for(let t=0;t<turns.length;t++) {
      deal.intents.push(!t?'pursuit':t%2?'watch':'crush');
      if(draw.length<4) {
        const order=orders.shift();
        if(order?.length!==discard.length)return null;
        const permutation=[];
        for(const label of order) {
          const index=discard.indexOf(label);
          if(index<0)return null;
          discard[index]=null;
          permutation.push(index);
          draw.push(label);
        }
        deal.shuffles.push(permutation.reverse()); // The engine draws with pop().
        discard=[];
      }
      const hand=draw.splice(0,4);
      for(const code of turns[t]) {
        const index=hand.indexOf(code);
        if(index<0)return null;
        line.push(index);
        discard.push(...hand.splice(index,1));
      }
      discard.push(...hand);
      if(t<turns.length-1)line.push(END);
    }
    return verify({...options,deal},line)?{seed:options.seed,deal,line,mode:'reserve'}:null;
  }

  function nextSeed(seed,i) {
    let x=((seed^Math.imul(i,0x632be5ab))+0x9e3779b9)>>>0;
    x=Math.imul(x^(x>>>16),0x85ebca6b);
    x=Math.imul(x^(x>>>13),0xc2b2ae35);
    return (x^(x>>>16))>>>0;
  }
  function prepare(input={}) {
    const opts={ids:E.presets.Balanced,deck:E.starter,seed:2217,...input,deal:null};
    const full=opts.ids.reduce((n,id)=>n+E.cards[id].shape.length,0)===16;
    // Explicit sandbox setups (e.g. Last catch, forced intents) keep their exact seed.
    if(!full||opts.forced||Object.entries(opts.rules||{}).some(([k,v])=>v!==E.defaults[k]))
      return {seed:opts.seed,mode:'sandbox'};
    const budget={left:36000};
    for(let i=0;i<24&&budget.left>0;i++) {
      const seed=i===0?opts.seed:nextSeed(opts.seed,i);
      const candidate={...opts,seed};
      const line=findLine(candidate,budget);
      if(verify(candidate,line))return {seed,line,mode:i?'rerolled':'verified'};
    }
    const result=reserve(opts);
    if(result)return result;
    // Repeated encounters may leave a real deck outside the reserve table.
    // Keep that deck intact and allow the crossing without claiming a proof.
    if(opts.placements)return {seed:opts.seed,mode:'unverified'};
    throw new Error('No verified crossing for this loadout.');
  }

  if(node)module.exports={prepare,verify,reserve};
  else if(worker)self.onmessage=({data})=>{
    try {
      const {seed,mode,deal}=prepare(data);
      self.postMessage({seed,mode,deal});
    } catch(error) { self.postMessage({error:error.message}); }
  };
  else globalThis.EscapeDeals={prepare};
})();
