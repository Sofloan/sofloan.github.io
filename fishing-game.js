// The fishing rules are independent of rendering, so timing and lifecycle can be tested.
window.PortfolioFishing = (() => {
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const margin = 38;
  const sinkingDuration = 4.4;
  const feedbackDuration = feedback => feedback.hit ? .78 : .35;
  const limit = (state, x) => clamp(x, margin, Math.max(margin, state.width - margin));
  const returnX = state => limit(state,state.width*.14);
  const fishingReach = state => clamp(state.width*.045,20,30);
  const waterFocus = (state, displayX=state.x) => {
    if(state.life==='sinking')return state.deathX;
    if(state.life!=='waiting')return displayX;
    const t=clamp(state.lifeAge/2.2,0,1), blend=t*t*t*(t*(t*6-15)+10);
    return state.deathX+(returnX(state)-state.deathX)*blend;
  };
  const onScreen = (state, spot) => state.width >= 620 || state.spots.indexOf(spot) < 2;
  const isOpen = (state, spot) => !!spot && onScreen(state, spot) && !spot.caught && spot.age >= 0 && spot.age < spot.life;
  const needle = trial => { const t = (trial.age * trial.speed) % 2; return t <= 1 ? t : 2 - t; };
  // Hunger rises gently with successful player catches, then caps after 20 fish.
  const hungerRate = state => 3.4 + Math.min(state.score,20) * .10;
  const levels = [
    {size:.36, speed:.52, reward:24},
    {size:.25, speed:.72, reward:34},
    {size:.17, speed:.93, reward:44}
  ];
  function makeSpot(position, delay = 0) { return {position, age:-delay, life:24, caught:false}; }
  function create(width, random = Math.random) {
    return {
      width, random, x:width * .16, velocity:0, target:null, priority:false, anchor:null,
      engaged:false, playing:false, satiety:100, attempts:0, catches:0, score:0,
      trial:null, cast:null, feedback:null, fed:0, wake:0,
      life:'afloat', lifeAge:0, deathX:0, mouthSeed:0, idleWait:8, wander:.42, wanderWait:5,
      spots:[makeSpot(.34), makeSpot(.73, .7), makeSpot(.52, 1.8)]
    };
  }
  function resize(state, width) {
    const ratio = width / Math.max(1, state.width);
    state.x *= ratio; state.deathX *= ratio; state.velocity *= ratio;
    for (const item of [state.cast, state.feedback]) if (item) item.x *= ratio;
    state.width = width; state.x = limit(state, state.x);
    // Preserve a selected shoal through a desktop-to-mobile rotation.
    const selected = state.target || state.trial?.spot;
    if (selected && !onScreen(state, selected)) {
      const i = state.spots.indexOf(selected);
      [state.spots[1], state.spots[i]] = [state.spots[i], state.spots[1]];
    }
  }
  function respawn(state, spot, delay = .8) {
    const others = state.spots.filter(other => other !== spot && onScreen(state, other));
    const distance = position => Math.min(...others.map(other => Math.abs(position - other.position)));
    let position = .14 + state.random() * .72;
    if (distance(position) < Math.min(.24, 76 / state.width)) {
      position = [.16, .32, .5, .68, .84].sort((a, b) => distance(b) - distance(a))[0];
    }
    spot.position = position; spot.age = -delay - state.random() * .8;
    spot.life = 18 + state.random() * 8; spot.caught = false;
  }
  function select(state, index) {
    const spot = state.spots[index];
    if (state.life !== 'afloat' || !isOpen(state, spot)) return false;
    if (state.trial?.spot === spot) return false;
    if (state.trial) {
      respawn(state, state.trial.spot, 2);
      state.trial = null;
    }
    state.target = spot; state.priority = true; state.engaged = true;
    state.feedback = null;
    return true;
  }
  function prepare(state) {
    const level = state.attempts === 0 ? 0 : Math.min(2, Math.floor(state.random() * 3));
    const setting = levels[level];
    state.trial = {spot:state.target, age:0, level, ...setting,
      start:.12 + state.random() * (.76 - setting.size)};
    state.anchor=state.target.position;
    state.target = null; state.priority = false;
  }
  function startCast(state, spot, hit, manual, reward = 0) {
    spot.caught = true;
    state.cast = {spot, age:0, x:state.x, hit, manual, reward, rewarded:false};
    state.anchor=spot.position;
  }
  function strike(state) {
    if (state.life !== 'afloat' || !state.trial || state.cast) return null;
    const trial = state.trial, position = needle(trial);
    const hit = position >= trial.start && position <= trial.start + trial.size;
    const awakened = !state.playing;
    if (awakened) { state.playing = true; state.satiety = 97; state.wake = 1.8; }
    state.attempts++;
    state.feedback = {...trial, needle:position, age:0, hit, x:limit(state,trial.spot.position*state.width)};
    startCast(state, trial.spot, hit, true, trial.reward);
    state.trial = null;
    return {hit, awakened, reward:hit ? trial.reward : 0};
  }
  function lose(state) {
    state.satiety = 0; state.life = 'sinking'; state.lifeAge = 0; state.deathX = state.x;
    state.mouthSeed = Math.floor(state.random()*2147483647);
    state.trial = null; state.cast = null; state.target = null;
    state.feedback = null; state.velocity = 0; state.anchor=null;
  }
  function beginReturn(state) {
    state.life = 'rising'; state.lifeAge = 0;
    state.x = returnX(state); state.anchor=null;
    state.engaged = false; state.playing = false; state.satiety = 100;
    state.attempts = 0; state.catches = 0; state.score = 0; state.fed = 0; state.wake = 0;
    state.priority = false; state.idleWait = 8; state.wander = .42; state.wanderWait = 5;
    state.spots = [makeSpot(.34), makeSpot(.73, .7), makeSpot(.52, 1.8)];
  }
  function advance(state, seconds, reduced = false) {
    const dt = clamp(seconds, 0, .05), events = [];
    state.fed = Math.max(0, state.fed - dt); state.wake = Math.max(0, state.wake - dt);
    if (state.life !== 'afloat') {
      state.lifeAge += dt;
      if (state.life === 'sinking' && state.lifeAge >= sinkingDuration) {
        state.life = 'waiting'; state.lifeAge = 0;
      } else if (state.life === 'waiting' && state.lifeAge >= 2.2) {
        beginReturn(state); events.push('returning');
      } else if (state.life === 'rising' && state.lifeAge >= 1.7) {
        state.life = 'afloat'; state.lifeAge = 0; events.push('returned');
      }
      return events;
    }
    for (const spot of state.spots) {
      if (spot === state.target || spot === state.trial?.spot || spot === state.cast?.spot) continue;
      if (!reduced || spot.age < 0 || state.engaged) spot.age += dt;
      if (spot.age > spot.life) respawn(state, spot);
    }
    if (state.feedback) { state.feedback.age += dt; if (state.feedback.age > feedbackDuration(state.feedback)) state.feedback = null; }
    if (state.trial) state.trial.age += dt;
    if (!state.cast && !state.trial) {
      if (!state.engaged && !reduced && !state.target) {
        state.idleWait -= dt; state.wanderWait -= dt;
        if (state.wanderWait <= 0) {
          state.wander = .14 + state.random() * .72; state.wanderWait = 4 + state.random() * 4;
        }
        if (state.idleWait <= 0) {
          const candidates = state.spots.filter(spot => isOpen(state, spot));
          candidates.sort((a,b) => Math.abs(a.position * state.width - state.x) - Math.abs(b.position * state.width - state.x));
          state.target = candidates[0] || null;
        }
      }
    }
    const destinationSpot=state.cast?.spot || state.trial?.spot || state.target;
    if(destinationSpot || (state.engaged && state.anchor!=null) || (!state.engaged && !reduced)) {
        const position=destinationSpot?.position ?? (state.engaged?state.anchor:state.wander);
        const destination = limit(state,position*state.width);
        const manual=state.cast?state.cast.manual:!!state.trial || state.priority || state.engaged;
        const speed = manual ? clamp(state.width * .26, 135, 340) : clamp(state.width * .055, 24, 70);
        // The game opens within casting reach. The hull keeps its momentum and
        // finishes the same damped approach while the player is already fishing.
        const smoothTime=manual ? .56 : 1.05, omega=2/smoothTime;
        const change=clamp(state.x-destination,-speed*smoothTime,speed*smoothTime);
        const temporary=(state.velocity+omega*change)*dt, decay=Math.exp(-omega*dt);
        const next=state.x-change+(change+temporary)*decay;
        state.velocity=reduced?0:(state.velocity-omega*temporary)*decay;
        state.x=reduced?destination:limit(state,next);
        if (!state.cast && !state.trial && state.target && Math.abs(destination - state.x) <= fishingReach(state)) {
          if (state.priority) { prepare(state); events.push('ready'); }
          else { startCast(state, state.target, true, false); state.target = null; }
        }
    }
    if (state.cast) {
      const action = state.cast;
      action.x=state.x;
      action.age += dt;
      if (action.hit && !action.rewarded && action.age >= .72) {
        action.rewarded = true; state.catches++;
        if (action.manual) {
          state.score++;
          state.satiety = Math.min(100, state.satiety + action.reward);
          state.fed = .85; events.push('fed');
        }
      }
      if (action.age >= (action.hit ? 1.25 : .4)) {
        respawn(state, action.spot, action.hit ? .9 : 2);
        state.cast = null;
        state.idleWait = 10 + state.random() * 6;
        state.wander = .14 + state.random() * .72; state.wanderWait = 5;
      }
    }
    if (state.playing) {
      state.satiety = Math.max(0, state.satiety - dt * hungerRate(state));
      if (state.satiety === 0) { lose(state); events.push('lost'); }
    }
    return events;
  }
  return Object.freeze({create, resize, select, strike, advance, isOpen, needle, hungerRate, sinkingDuration, feedbackDuration, fishingReach, waterFocus});
})();
