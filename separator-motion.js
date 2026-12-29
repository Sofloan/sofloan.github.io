(() => {
  const motion = window.PortfolioMotion;
  if (!motion) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const waterListeners = new Set();
  let waterSurface = null, boatFocus = null, seaUnrest = 0, seaBite = 0, toothSeed = 0, stormTime = 0;
  const dock = document.getElementById('paper-boat');
  let depthSurface;
  window.PortfolioWater = Object.freeze({
    footerOffset(x) { return depthSurface ? motion.wavePoint({...depthSurface,x,y:0}).y : 0; },
    trackDepths(x,y) { pointer.x=x; pointer.y=y; pointer.active=true; },
    setBoat(x, unrest = 0, bite = 0, seed = 0, storm = 0) { boatFocus = x; seaUnrest = unrest; seaBite = bite; toothSeed=seed; stormTime=storm; },
    subscribe(listener) {
      waterListeners.add(listener);
      if (waterSurface) listener(waterSurface);
      return () => waterListeners.delete(listener);
    }
  });
  const entries = new Map(), ns = 'http://www.w3.org/2000/svg';
  let frame = 0, last = 0, elapsed = 0;
  const pointer={x:0,y:0,active:false};
  window.addEventListener('pointermove',event=>{pointer.x=event.clientX;pointer.y=event.clientY;pointer.active=event.pointerType!=='touch';},{passive:true});
  document.documentElement.addEventListener('pointerleave',()=>{pointer.active=false;});
  window.addEventListener('blur',()=>{pointer.active=false;});
  const eligible = item => item.visible && (!item.depths||(item.decorVisible&&!document.body.classList.contains('panel-open'))) && item.host.isConnected && !item.host.closest('[aria-hidden="true"], [inert], [hidden]');
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const ease=t=>{t=clamp(t,0,1);return t*t*t*(t*(t*6-15)+10);};
  const random=(i,salt)=>{const n=Math.sin(i*12.9898+salt*78.233)*43758.5453;return n-Math.floor(n);};
  const decorations=new WeakMap();
  const decorVisibility=new IntersectionObserver(changes=>{for(const change of changes){const item=decorations.get(change.target);if(item)item.decorVisible=change.isIntersecting;}update();});
  function drawDepths(item,surface,time) {
    depthSurface=surface;
    const playing=dock?.dataset.expanded==='true';
    const bounds=pointer.active?item.svg.getBoundingClientRect():null;
    const gazeBlend=1-Math.exp(-Math.max(0,time-(item.gazeTime??time))*14);item.gazeTime=time;
    let teeth='';
    const count=item.width<620?10:24;
    for(let i=0;i<count;i++){
      const period=11+random(i,2)*8, age=(time+random(i,3)*period)%period;
      const grow=reduced.matches?0:ease(age/1.8)*(1-ease((age-4.2)/1.6));
      const x=12+(i+.2+random(i,4)*.6)/count*(item.width-24);
      const p=motion.wavePoint({...surface,x,y:56});
      const length=(12+18*random(i,5)**1.4)*grow;
      if(length>.05)teeth+=motion.fang({x,y:p.y+.7,slope:p.slope,spread:(.9+random(i,6)*.55)*Math.sqrt(grow),length,lean:(random(i,7)-.5)*.28})+' ';
    }
    item.teeth.setAttribute('d',teeth);
    const eyeCount=item.width<620?2:4;
    item.eyes.forEach((eye,i)=>{
      const start=1+i*2.3, age=time-start, period=13+i*1.3;
      // Overlap appearances during play so an eye remains available to double-tap.
      const watching=playing ? (reduced.matches ? i===0 : (time+i*4)%(eyeCount*4)<5.4)
                             : !reduced.matches&&age>=0&&age%period<5.2;
      const presence=i<eyeCount&&watching?1:0;
      const blinkAge=(time+i*.73)%(3.3+i*.4);
      const blink=blinkAge<.035?1-.975*ease(blinkAge/.035):blinkAge<.11?.025+.975*ease((blinkAge-.035)/.075):1;
      const visual=motion.eyeFrame(eye.visual,presence,time,blink,reduced.matches);
      const normal=(i+.6)/eyeCount*item.width, centre=item.width/2;
      const compact=dock?.hasAttribute('data-turn') && item.width>=620 && innerHeight<=540;
      const keepClear=Math.min(compact?170:98,item.width*.29);
      const x=playing && Math.abs(normal-centre)<keepClear ? centre+Math.sign(normal-centre)*keepClear : normal;
      const p=motion.wavePoint({...surface,x,y:56});
      const y=p.y+30+(i%2)*25, radius=9+i%3*1.3;
      eye.node.dataset.state=visual.phase;eye.node.style.opacity=(visual.opacity*.78).toFixed(3);
      eye.node.setAttribute('transform',`translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(1 ${visual.blink.toFixed(3)})`);
      eye.white.setAttribute('r',radius);eye.pupil.setAttribute('r',radius*.28);
      const offset=radius*.72-.8;
      const dx=bounds?(pointer.x-bounds.left)*item.width/bounds.width-x:0;
      const dy=bounds?(pointer.y-bounds.top)*item.height/bounds.height-y:-100;
      const distance=Math.hypot(dx,dy),reach=Math.min(offset,distance*.18);
      const targetX=distance?dx/distance*reach:0,targetY=distance?dy/distance*reach:0;
      eye.gazeX+=(targetX-eye.gazeX)*gazeBlend;eye.gazeY+=(targetY-eye.gazeY)*gazeBlend;
      eye.pupil.setAttribute('cx',eye.gazeX.toFixed(2));eye.pupil.setAttribute('cy',eye.gazeY.toFixed(2));
    });
  }
  // Sample one closed rounded perimeter. The periodic wave and spline share the
  // same seam, so the four sides and their corners never animate independently.
  function framePoints(width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2), q = Math.PI * r / 2;
    const w = width - 2 * r, h = height - 2 * r;
    const segments = [
      {length:w, x:r, y:0, dx:1, dy:0}, {length:q, cx:width-r, cy:r, angle:-Math.PI/2},
      {length:h, x:width, y:r, dx:0, dy:1}, {length:q, cx:width-r, cy:height-r, angle:0},
      {length:w, x:width-r, y:height, dx:-1, dy:0}, {length:q, cx:r, cy:height-r, angle:Math.PI/2},
      {length:h, x:0, y:height-r, dx:0, dy:-1}, {length:q, cx:r, cy:r, angle:Math.PI}
    ];
    const perimeter = 2*w + 2*h + 4*q, count = Math.max(32, Math.ceil(perimeter/10));
    return Array.from({length:count}, (_, i) => {
      let distance = i / count * perimeter;
      let segment = segments[0];
      for (const candidate of segments) {
        segment = candidate;
        if (distance <= candidate.length) break;
        distance -= candidate.length;
      }
      if ('angle' in segment) {
        const angle = segment.angle + distance/r;
        return {x:segment.cx+r*Math.cos(angle), y:segment.cy+r*Math.sin(angle), nx:Math.cos(angle), ny:Math.sin(angle)};
      }
      return {x:segment.x+distance*segment.dx, y:segment.y+distance*segment.dy, nx:segment.dy, ny:-segment.dx};
    });
  }
  function drawFrame(item, time) {
    const base = item.borderPoints;
    if (!base?.length) return;
    const cycles = Math.max(3, Math.round((item.width+item.height)*2/400));
    const points = base.map((p,i) => {
      const phase = i/base.length * Math.PI*2*cycles;
      const offset = reduced.matches ? 0 : 2.2*(.75*Math.sin(phase-time*.85)+.25*Math.sin(phase*2+time*.55));
      return {x:p.x+p.nx*offset, y:p.y+p.ny*offset};
    });
    const at = i => points[(i+points.length)%points.length];
    const pair = p => `${p.x.toFixed(2)} ${p.y.toFixed(2)}`;
    let d = `M ${pair(points[0])}`;
    for (let i=0;i<points.length;i++) {
      const a=at(i-1), b=at(i), c=at(i+1), e=at(i+2);
      d += ` C ${pair({x:b.x+(c.x-a.x)/6,y:b.y+(c.y-a.y)/6})} ${pair({x:c.x-(e.x-b.x)/6,y:c.y-(e.y-b.y)/6})} ${pair(c)}`;
    }
    item.path.setAttribute('d',d+' Z');
  }
  function draw(item, time) {
    if (!item.width) return;
    if (item.border) { drawFrame(item,time); return; }
    if(item.depths)time=reduced.matches?0:item.time;
    const amplitude = item.sea ? Math.min(12, Math.max(6, item.width * .018)) : 2.2;
    const surface = { width: item.width, time, phase: item.phase, amplitude: reduced.matches ? 0 : amplitude,
      focus: item.sea ? boatFocus : null, unrest: item.sea ? seaUnrest : 0, bite: item.sea ? seaBite : 0, toothSeed, stormTime };
    const shape = motion.waterShape({...surface, y:item.depths?56:item.height/2});
    let d = shape.line;
    if (item.sea) {
      item.sky.setAttribute('d',shape.line+` L ${item.width} 0 L 0 0 Z ${shape.cavity}`);
      item.teeth.setAttribute('d',shape.teeth);
      item.skyClip.setAttribute('width',item.width);
    }
    if (item.fill) {
      const edge = item.edge === 'top' ? 0 : item.height;
      d += ` L ${item.width} ${edge} L 0 ${edge} Z`;
      if (item.sea) d += ' '+shape.cavity;
    }
    item.path.setAttribute('d', d);
    if(item.depths)drawDepths(item,surface,time);
    if (item.host.id === 'profile' && item.edge === 'bottom') {
      waterSurface = surface;
      waterListeners.forEach(listener => listener(surface));
    }
  }
  function update() {
    if (reduced.matches) entries.forEach(items => items.forEach(item => draw(item, 0)));
    const run = !document.hidden && !reduced.matches && [...entries.values()].some(items => items.some(eligible));
    if (run && !frame) { last = performance.now(); frame = requestAnimationFrame(tick); }
    else if (!run && frame) { cancelAnimationFrame(frame); frame = 0; }
  }
  function tick(time) {
    const dt=Math.min((time-last)/1000,.04);elapsed += dt; last = time;
    entries.forEach(items => items.filter(eligible).forEach(item => {item.time+=dt;draw(item, elapsed);}));
    frame = requestAnimationFrame(tick);
  }
  const visibility = new IntersectionObserver(changes => {
    changes.forEach(change => (entries.get(change.target) || []).forEach(item => { item.visible = change.isIntersecting; }));
    update();
  });
  const sizes = new ResizeObserver(changes => {
    changes.forEach(change => (entries.get(change.target) || []).forEach(item => {
      item.width = change.target.clientWidth;
      if (item.border) {
        item.height = change.target.clientHeight;
        const radius = parseFloat(getComputedStyle(item.host).borderTopLeftRadius) || 28;
        item.borderPoints = framePoints(item.width,item.height,radius);
      }
      item.svg.setAttribute('viewBox', `0 0 ${item.width} ${item.height}`);
      draw(item, elapsed);
    }));
  });
  function register() {
    entries.forEach((items, host) => {
      if (!host.isConnected) { visibility.unobserve(host); sizes.unobserve(host);items.forEach(item=>decorVisibility.unobserve(item.svg)); entries.delete(host); }
    });
    document.querySelectorAll('[data-wave-lines], [data-wave-fill], [data-wave-frame]').forEach(host => {
      if (entries.has(host)) return;
      const border = host.hasAttribute('data-wave-frame');
      const fill = host.dataset.waveFill;
      const edges = border ? ['frame'] : (host.dataset.waveLines || host.dataset.waveEdges || 'bottom').split(' ');
      const items = edges.map((edge, i) => {
        const sea = host.id === 'profile' && edge === 'bottom';
        const depths=host.id==='contact'&&edge==='top';
        const svg = document.createElementNS(ns, 'svg'), path = document.createElementNS(ns, 'path');
        svg.setAttribute('class', 'wave-edge wave-edge-' + edge + (fill ? ' wave-filled' : '') + (sea ? ' wave-sea' : '')+(depths?' wave-depths':''));
        if (border) { svg.classList.add('wave-frame'); host.classList.add('has-wave-frame'); }
        svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
        if (fill) svg.style.color = `var(--${fill})`;
        let sky=null, teeth=null, skyClip=null;
        if(sea) {
          const defs=document.createElementNS(ns,'defs'), clip=document.createElementNS(ns,'clipPath');
          clip.id='portfolio-sea-air-clip'; skyClip=document.createElementNS(ns,'rect');
          skyClip.setAttribute('x','0');skyClip.setAttribute('y','120');skyClip.setAttribute('height','120');
          clip.append(skyClip);defs.append(clip);svg.append(defs);
          sky=document.createElementNS(ns,'path');sky.setAttribute('class','wave-air');
          sky.setAttribute('fill-rule','evenodd');
          sky.setAttribute('clip-path','url(#portfolio-sea-air-clip)');
          teeth=document.createElementNS(ns,'path');teeth.setAttribute('class','wave-teeth');
          path.setAttribute('fill-rule','evenodd');svg.append(sky);
        }
        svg.append(path);if(teeth)svg.append(teeth);
        const eyes=[];
        if(depths){
          teeth=document.createElementNS(ns,'path');teeth.setAttribute('class','footer-teeth');svg.append(teeth);
          for(let j=0;j<4;j++){
            const node=document.createElementNS(ns,'g'),white=document.createElementNS(ns,'circle'),pupil=document.createElementNS(ns,'circle');
            node.setAttribute('class','footer-eye');white.setAttribute('class','eye-white');pupil.setAttribute('class','eye-pupil');
            node.append(white,pupil);svg.append(node);eyes.push({node,white,pupil,gazeX:0,gazeY:-5,visual:motion.createEye()});
          }
        }
        host.append(svg);
        const item={ host, svg, path, sky, teeth, skyClip, fill, edge, sea, depths, border, eyes, time:0, decorVisible:false, height: sea ? 240 : depths?168:12, width: 0, visible: false, phase: entries.size * 1.27 + i };
        if(depths){decorations.set(svg,item);decorVisibility.observe(svg);}
        return item;
      });
      entries.set(host, items); visibility.observe(host); sizes.observe(host);
    });
    update();
  }
  new MutationObserver(register).observe(document.body, { childList: true, subtree: true });
  new MutationObserver(update).observe(document.body, { attributes: true, subtree: true, attributeFilter: ['inert', 'aria-hidden', 'hidden'] });
  reduced.addEventListener('change', update);
  document.addEventListener('visibilitychange', update);
  register();
})();
