(() => {
  const game = window.PortfolioFishing, motion = window.PortfolioMotion, water = window.PortfolioWater;
  const dock = document.getElementById('paper-boat');
  if (!game || !motion || !water || !dock) return;

  const waterY = 100;
  const sceneHeight = 272;
  const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
  const scene = dock.querySelector('.fishing-scene');
  const boat = scene.querySelector('.paper-boat'), effects = scene.querySelector('.fishing-effects');
  const ctx = boat.getContext('2d');
  const ship = window.FishingVessel.create({onReady:()=>render()});
  const halfWidth=boat.width/4, halfHeight=boat.height/4;
  const line = effects.querySelector('.fishing-line'), fish = effects.querySelector('.fishing-fish');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const state = game.create(dock.clientWidth || dock.parentElement.clientWidth);
  let surface = {width:state.width, time:0, phase:0, amplitude:0};
  let visible = false, frame = 0, last = 0;
  const available = () => visible && !document.hidden && dock.dataset.expanded !== 'true' && !dock.closest('[inert]');
  const sea = x => motion.wavePoint({...surface, x, y:waterY}).y;
  const foam = window.ShipWater.create(sea);

  function render(dt=0) {
    water.setBoat(state.x);
    const pose = ship.pose(state.x, state.width, sea), cast = state.cast;
    const tug = cast && !reduced.matches ? Math.sin(clamp((cast.age-.35)/.6,0,1)*Math.PI)*3 : 0;
    pose.y-=tug;
    const left=state.x-halfWidth, top=pose.y-halfHeight;
    if (ctx) {
      // Draw in scene coordinates so droplets keep their position as the canvas moves.
      ctx.setTransform(2,0,0,2,-2*left,-2*top);
      ctx.clearRect(left,top,2*halfWidth,2*halfHeight);
      ship.draw(ctx,state.x,pose.y,pose.slope,pose.scale);
      if (!reduced.matches) foam.draw(ctx,state.x,pose,ship.turn,dt,tug/3);
    }
    boat.style.transform = `translate3d(${left.toFixed(2)}px,${top.toFixed(2)}px,0)`;
    scene.dataset.boatX = clamp(state.x/Math.max(1,state.width),0,1).toFixed(4);
    scene.dataset.heading = ship.direction;
    scene.dataset.turn = ship.turn.toFixed(4);
    line.style.opacity = cast && cast.age < .8 ? .8 : 0;
    fish.style.opacity = 0;
    if (!cast) return;
    const x = pose.lineX, y = sea(x);
    const depth = 8+Math.sin(Math.min(cast.age/.72,1)*Math.PI)*14;
    const wobble = Math.sin(cast.age*9)*1.2;
    line.setAttribute('d',`M${x} ${y-4}C${x+wobble} ${y+depth*.2} ${x-wobble} ${y+depth*.65} ${x} ${y+depth}`);
    if (cast.age >= .4 && cast.age < 1.2) {
      const t = (cast.age-.4)/.8, jump = Math.sin(t*Math.PI)*42;
      fish.setAttribute('transform',`translate(${x+Math.sin(t*Math.PI)*12*ship.direction} ${y-jump+t*12}) scale(${.7*ship.direction} .7) rotate(${-25+65*t})`);
      fish.style.opacity=Math.min(1,t*8,(1-t)*5);
    }
  }

  function tick(now) {
    frame=0;
    if (!available() || reduced.matches) return;
    const dt=Math.min((now-last)/1000,.05); last=now;
    game.advance(state,dt);
    if (Math.abs(state.velocity)>2) ship.face(state.velocity);
    ship.advance(dt);
    render(dt);
    frame=requestAnimationFrame(tick);
  }
  function refresh() {
    const active = available();
    if (!active || reduced.matches) foam.reset();
    if (reduced.matches) ship.face(0,true);
    if (active) render();
    if (active && !reduced.matches) {
      if (!frame) { last=performance.now(); frame=requestAnimationFrame(tick); }
    } else if (frame) {
      cancelAnimationFrame(frame);
      frame=0;
    }
  }
  document.addEventListener('visibilitychange',refresh);
  reduced.addEventListener('change',refresh);
  const observer = new MutationObserver(refresh);
  observer.observe(dock,{attributes:true,attributeFilter:['data-expanded','inert']});
  observer.observe(dock.closest('main'),{attributes:true,attributeFilter:['inert']});
  new IntersectionObserver(([entry]) => { visible=entry.isIntersecting; refresh(); }).observe(scene);
  new ResizeObserver(() => {
    if (!dock.clientWidth || state.width === dock.clientWidth) return;
    game.resize(state,dock.clientWidth);
    foam.reset();
    effects.setAttribute('viewBox',`0 0 ${state.width} ${sceneHeight}`);
    refresh();
  }).observe(dock);
  water.subscribe(value => { surface=value; if (available() && !frame) render(); });
  effects.setAttribute('viewBox',`0 0 ${state.width} ${sceneHeight}`);
  render();
})();
