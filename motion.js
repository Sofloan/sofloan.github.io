// Shared movement for headings and skill labels: the same drift and spring response.
window.PortfolioMotion = (() => {
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  function step(node, time, dt, pointer, forceLimit = 12, driftScale = 1) {
    let dx = node.tx + Math.sin(time * .5 + node.phase) * 4 * driftScale - node.x;
    let dy = node.ty + Math.cos(time * .4 + node.phase) * 2.4 * driftScale - node.y;
    if (pointer.active) {
      const px = node.tx - pointer.x, py = node.ty - pointer.y;
      // Measure proximity to the label, so a long headline reacts along its full width.
      const edgeX = px - clamp(px, -node.w / 2, node.w / 2);
      const edgeY = py - clamp(py, -node.h / 2, node.h / 2);
      const distance = Math.hypot(edgeX, edgeY), direction = Math.hypot(px, py);
      if (distance < 130 && direction > .1) {
        const force = (1 - distance / 130) ** 2 * forceLimit;
        dx += px / direction * force;
        dy += py / direction * force;
      }
    }
    node.vx = (node.vx + dx * .035 * dt) * .77 ** dt;
    node.vy = (node.vy + dy * .035 * dt) * .77 ** dt;
    node.x += node.vx * dt;
    node.y += node.vy * dt;
  }

  function connector({ sx, sy, tx, ty, startAxis = 'y', endAxis = 'y', time = 0, phase = 0, amplitude = 2.2 }) {
    const startTravel = Math.abs(startAxis === 'y' ? ty - sy : tx - sx);
    const stub = clamp(startTravel * .18, 7, 18);
    const p0 = { x: sx + (startAxis === 'x' ? stub : 0), y: sy + (startAxis === 'y' ? stub : 0) };
    const bendStart = clamp(Math.abs(startAxis === 'y' ? ty - p0.y : tx - p0.x) * .42, 8, 90);
    const bendEnd = clamp(Math.abs(endAxis === 'y' ? ty - p0.y : tx - p0.x) * .42, 8, 90);
    const c1 = { x: p0.x + (startAxis === 'x' ? bendStart : 0), y: p0.y + (startAxis === 'y' ? bendStart : 0) };
    const c2 = { x: tx - (endAxis === 'x' ? bendEnd : 0), y: ty - (endAxis === 'y' ? bendEnd : 0) };
    const end = { x: tx, y: ty }, points = [], segments = 16;
    for (let i = 0; i <= segments; i++) {
      const t = i / segments, u = 1 - t;
      const x = u ** 3 * p0.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t ** 3 * tx;
      const y = u ** 3 * p0.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t ** 3 * ty;
      const vx = 3 * u * u * (c1.x - p0.x) + 6 * u * t * (c2.x - c1.x) + 3 * t * t * (tx - c2.x);
      const vy = 3 * u * u * (c1.y - p0.y) + 6 * u * t * (c2.y - c1.y) + 3 * t * t * (ty - c2.y);
      const length = Math.hypot(vx, vy) || 1;
      // Zero displacement and zero wave slope at both ends keep the links attached.
      const wave = amplitude * Math.sin(time * 1.35 + phase - t * Math.PI * 3) * Math.sin(Math.PI * t) ** 2;
      points.push({ x: x - vy / length * wave, y: y + vx / length * wave });
    }
    const format = p => p.x.toFixed(2) + ' ' + p.y.toFixed(2);
    let path = 'M ' + sx.toFixed(2) + ' ' + sy.toFixed(2) + ' L ' + format(p0);
    for (let i = 0; i < segments; i++) {
      const a = points[i], b = points[i + 1], prev = points[Math.max(0, i - 1)], next = points[Math.min(segments, i + 2)];
      const control1 = i === 0
        ? { x: p0.x + (c1.x - p0.x) / segments, y: p0.y + (c1.y - p0.y) / segments }
        : { x: a.x + (b.x - prev.x) / 6, y: a.y + (b.y - prev.y) / 6 };
      const control2 = i === segments - 1
        ? { x: end.x - (end.x - c2.x) / segments, y: end.y - (end.y - c2.y) / segments }
        : { x: b.x - (next.x - a.x) / 6, y: b.y - (next.y - a.y) / 6 };
      path += ' C ' + format(control1) + ' ' + format(control2) + ' ' + format(b);
    }
    return path;
  }
  // Zero velocity and acceleration at either end of each deformation phase.
  const smooth = t => { t=clamp(t,0,1); return t*t*t*(t*(t*6-15)+10); };
  function swallowProgress(t) {
    // Slow build-up, accelerating closure, a short heavy fall, then settling.
    const keys=[[0,0,.8],[.17,.18,.7],[.59,.48,1],[.75,.94,.45],[1,1,0]];
    t=clamp(t,0,1);
    const end=Math.max(1,keys.findIndex(key=>key[0]>=t));
    const [x0,y0,m0]=keys[end-1],[x1,y1,m1]=keys[end],span=x1-x0,u=(t-x0)/span;
    return (2*u**3-3*u*u+1)*y0+(u**3-2*u*u+u)*span*m0+(-2*u**3+3*u*u)*y1+(u**3-u*u)*span*m1;
  }
  function wavePoint({ width, x, time = 0, phase = 0, amplitude = 2.2, y = 0, focus = null, unrest = 0, bite = 0, stormTime = null }) {
    // Three complete waves at every screen width, including a narrow phone.
    const frequency = Math.PI * 6 / Math.max(1, width);
    const angle = x * frequency - time * 1.35 + phase;
    let height = amplitude * Math.sin(angle), slope = amplitude * frequency * Math.cos(angle);
    if (focus != null && amplitude > 0) {
      // Layered swells with a smooth envelope travelling with the boat.
      const radius = clamp(width * .13, 65, 190), distance = x - focus;
      const envelope = Math.exp(-distance * distance / (2 * radius * radius));
      const envelopeSlope = -distance / (radius * radius) * envelope;
      const b = x * frequency * 1.73 - time * 1.03 + phase * 1.4;
      const c = x * frequency * 3.1 + time * .62 + phase * 2.1;
      const swell = (Math.sin(angle) + .25 * Math.sin(b) + .12 * Math.sin(c)) / 1.37;
      const derivative = frequency * (Math.cos(angle) + .4325 * Math.cos(b) + .372 * Math.cos(c)) / 1.37;
      const breath = .86 + .14 * Math.sin(time * .48 + phase);
      const local = .22 + .78 * envelope;
      height = amplitude * breath * local * swell;
      slope = amplitude * breath * (local * derivative + .78 * envelopeSlope * swell);
      const pullRadius = clamp(width * .07, 42, 95);
      const pull = Math.exp(-distance * distance / (2 * pullRadius * pullRadius));
      height += 18 * unrest * pull;
      slope -= 18 * unrest * distance / (pullRadius * pullRadius) * pull;
      if (bite > 0 && bite < 1) {
        // The warning travels outwards across the entire shore, before the mouth opens.
        const warning=smooth(bite/.035)*(1-smooth((bite-.90)/.10));
        const impact=smooth((bite-.77)/.055)*(1-smooth((bite-.86)/.14));
        const spread=Math.sqrt(distance*distance+(width*.025)**2);
        const ripple=spread*frequency-(stormTime??bite*4.4)*5.3;
        // The whole sea stays rough throughout the bite. Hold the centre slightly
        // steadier so the deep cavity and the boat remain legible in the swell.
        const hold=.45*smooth((bite-.18)/.20), force=clamp(width*.075,21,34)*warning;
        const strength=force*(1-hold*envelope)+7*impact, strengthSlope=-force*hold*envelopeSlope;
        const turbulence=.82*Math.sin(ripple)+.18*Math.sin(ripple*1.7+.8);
        height+=strength*turbulence;
        slope+=strength*(.82*Math.cos(ripple)+.306*Math.cos(ripple*1.7+.8))*frequency*distance/spread+strengthSlope*turbulence;
      }
    }
    return { y: y + height, slope, angle: Math.atan(slope) * 180 / Math.PI };
  }
  function wave({ width, time = 0, phase = 0, amplitude = 2.2, y = 6, focus = null, unrest = 0, bite = 0, stormTime = null }) {
    const segments = focus == null ? 48 : 80;
    const point = x => wavePoint({ width, x, time, phase, amplitude, y, focus, unrest, bite, stormTime });
    const at = x => point(x).y;
    const slope = x => point(x).slope;
    let path = 'M 0 ' + at(0).toFixed(3);
    for (let i = 0; i < segments; i++) {
      const a = i * width / segments, b = (i + 1) * width / segments, third = (b - a) / 3;
      path += ` C ${(a + third).toFixed(3)} ${(at(a) + slope(a) * third).toFixed(3)} ${(b - third).toFixed(3)} ${(at(b) - slope(b) * third).toFixed(3)} ${b.toFixed(3)} ${at(b).toFixed(3)}`;
    }
    return path;
  }
  function waterShape(options) {
    const {width, focus = width / 2, bite = 0, y = 6, time = 0, toothSeed = 0} = options;
    const point = x => wavePoint({...options, x, y});
    const center = clamp(focus == null ? width/2 : focus, 0, width);
    const base = point(center).y;
    if (bite <= .18 || bite >= .94) return {line:wave(options), cavity:'', teeth:'', boatY:base, boatAngle:point(center).angle, stage:bite>=.94?'settling':bite>0?'warning':'calm'};
    const grow=smooth((bite-.18)/.34), close=smooth((bite-.48)/.22);
    const closed=bite>=.70, fall=smooth((bite-.72)/.20), crush=smooth((bite-.70)/.17);
    const radius=Math.min(clamp(width*.20,76,158),Math.max(32,Math.min(center,width-center)*1.1));
    const height=clamp(width*.18,48,70), depth=clamp(width*.22,64,86);
    // Compensate for the rounding at the lips so the softened crests actually meet.
    const size=1-fall, gap=closed?0:radius*(.50*(1-close)-.04*close**4);
    const crestX=radius*(.78-.20*close), top=base-height*size;
    // Broad tops turn into rounded inward lips. Their rounding contracts as they meet,
    // leaving a continuous flat roof, rather than a pointed apex at the centre.
    const lipDrop=height*(.22+.32*Math.sqrt(1-close));
    const pocket=1-crush, half=radius*(.32+.16*grow)*pocket**.35;
    const bottom={x:center,y:base+depth};
    const roofStart=top+height*.22*size;
    const roof=roofStart+(bottom.y-roofStart)*crush;
    const roundRoof=smooth((bite-.70)/.055), shoulderY=top+height*.14*size*roundRoof;
    const leftCrest={x:center-crestX,y:shoulderY}, rightCrest={x:center+crestX,y:shoulderY};
    const leftLip={x:center-gap,y:closed?roof:top+lipDrop};
    const rightLip={x:center+gap,y:leftLip.y};
    const wallY=leftLip.y+(bottom.y-leftLip.y)*.54;
    const leftWall={x:center-half,y:wallY}, rightWall={x:center+half,y:wallY};
    const bend=(bottom.y-leftLip.y)*.28;
    const roundedPocket=smooth((bite-.63)/.07);
    const left=[
      [leftLip,{x:leftLip.x-half*.70*roundedPocket,y:leftLip.y+bend*(1-roundedPocket)}, {x:leftWall.x,y:wallY-bend},leftWall],
      [leftWall,{x:leftWall.x,y:wallY+bend},{x:center-half*.72,y:bottom.y},bottom]
    ];
    const right=[
      [bottom,{x:center+half*.72,y:bottom.y},{x:rightWall.x,y:wallY+bend},rightWall],
      [rightWall,{x:rightWall.x,y:wallY-bend},{x:rightLip.x+half*.70*roundedPocket,y:rightLip.y+bend*(1-roundedPocket)},rightLip]
    ];
    const at=(curve,t)=>{
      const u=1-t,[a,b,c,d]=curve;
      return {
        x:u**3*a.x+3*u*u*t*b.x+3*u*t*t*c.x+t**3*d.x,
        y:u**3*a.y+3*u*u*t*b.y+3*u*t*t*c.y+t**3*d.y,
        dx:3*u*u*(b.x-a.x)+6*u*t*(c.x-b.x)+3*t*t*(d.x-c.x),
        dy:3*u*u*(b.y-a.y)+6*u*t*(c.y-b.y)+3*t*t*(d.y-c.y)
      };
    };
    const format=p=>p.x.toFixed(3)+' '+p.y.toFixed(3);
    // A uniform cubic B-spline makes every internal join C2-continuous: no corners,
    // even where a crest curls back towards the cavity. Teeth use these same curves.
    const rounded=(parts,loop=false)=>{
      const samples=parts.flatMap(curve=>[0,.25,.5,.75].map(t=>at(curve,t)));
      if(!loop){
        samples.push(parts.at(-1)[3]);
        const first=samples[0],last=samples.at(-1);
        samples[1].y=first.y+point(first.x).slope*(samples[1].x-first.x);
        samples.at(-2).y=last.y+point(last.x).slope*(samples.at(-2).x-last.x);
      }
      const size=samples.length;
      const sample=i=>{
        if(loop)return samples[(i+size)%size];
        if(i<0)return {x:2*samples[0].x-samples[1].x,y:2*samples[0].y-samples[1].y};
        if(i>=size)return {x:2*samples.at(-1).x-samples.at(-2).x,y:2*samples.at(-1).y-samples.at(-2).y};
        return samples[i];
      };
      const mix=(a,b,c,wa,wb,wc)=>({x:(a.x*wa+b.x*wb+c.x*wc)/6,y:(a.y*wa+b.y*wb+c.y*wc)/6});
      return Array.from({length:loop?size:size-1},(_,i)=>{
        const a=sample(i-1),b=sample(i),c=sample(i+1),d=sample(i+2);
        return [mix(a,b,c,1,4,1),mix(a,b,c,0,4,2),mix(b,c,d,2,4,0),mix(b,c,d,1,4,1)];
      });
    };
    const a=Math.max(0,center-radius*1.45), b=Math.min(width,center+radius*1.45);
    const section=(from,to)=>{
      const segments=Math.max(1,Math.ceil((to-from)/width*80));
      let d='';
      for(let i=0;i<segments;i++){
        const x=from+(to-from)*i/segments, z=from+(to-from)*(i+1)/segments, third=(z-x)/3;
        const p=point(x),q=point(z);
        d+=` C ${(x+third).toFixed(3)} ${(p.y+p.slope*third).toFixed(3)} ${(z-third).toFixed(3)} ${(q.y-q.slope*third).toFixed(3)} ${z.toFixed(3)} ${q.y.toFixed(3)}`;
      }
      return d;
    };
    const curves=parts=>parts.map(curve=>' C '+curve.slice(1).map(format).join(' ')).join('');
    // Blend the entire open outline in from the undisturbed water, including its slope.
    const blend=p=>({x:p.x,y:point(p.x).y*(1-grow)+p.y*grow});
    const outerLeft=[{x:a,y:point(a).y},{x:a+(leftCrest.x-a)*.55,y:point(a).y},{x:Math.max(a,leftCrest.x-radius*.22),y:shoulderY},leftCrest];
    const outerRight=[rightCrest,{x:Math.min(b,rightCrest.x+radius*.22),y:shoulderY},{x:b-(b-rightCrest.x)*.55,y:point(b).y},{x:b,y:point(b).y}];
    const capLeft=[leftCrest,{x:leftCrest.x+(leftLip.x-leftCrest.x)*.50,y:top},{x:leftLip.x,y:top+lipDrop*.25},leftLip];
    const capRight=[rightLip,{x:rightLip.x,y:top+lipDrop*.25},{x:rightCrest.x-(rightCrest.x-rightLip.x)*.50,y:top},rightCrest];
    let outline, cavity='';
    if (closed) {
      const crown={x:center,y:top-height*.06*size*roundRoof};
      outline=[outerLeft,
        [leftCrest,{x:center-crestX*.48,y:shoulderY},{x:center-crestX*.40,y:crown.y},crown],
        [crown,{x:center+crestX*.40,y:crown.y},{x:center+crestX*.48,y:shoulderY},rightCrest],outerRight];
    } else outline=[outerLeft,capLeft,...left,...right,capRight,outerRight];
    // As the water falls, its broad cap relaxes into the live sea without snapping.
    const relax=smooth((bite-.86)/.08);
    const settle=p=>{
      const side=p.x<center?center-a:b-center;
      const dome=point(p.x).y-height*size*Math.cos(clamp((p.x-center)/side,-1,1)*Math.PI/2)**4;
      return {x:p.x,y:p.y*(1-roundRoof)+dome*roundRoof};
    };
    outline=outline.map(curve=>curve.map(p=>{
      const shaped=(closed?settle:blend)(p);
      // A low, travelling ripple keeps the rising mass gently alive as it changes shape.
      const envelope=Math.sin(Math.PI*clamp((p.x-a)/(b-a),0,1))**2;
      shaped.y+=2.6*grow*(1-fall)*envelope*Math.sin((p.x-center)/radius*3.2-time*1.2);
      return shaped;
    }));
    outline=rounded(outline);
    if(closed && relax>0){
      // Settle onto the live wave with matching tangents, rather than snapping from
      // a smoothed approximation to the normal shore at the end of the animation.
      const midpoint=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
      const subdivide=curve=>{
        if(curve[3].x-curve[0].x<=Math.max(3,width/80))return [curve];
        const [a,b,c,d]=curve,ab=midpoint(a,b),bc=midpoint(b,c),cd=midpoint(c,d);
        const abc=midpoint(ab,bc),bcd=midpoint(bc,cd),middle=midpoint(abc,bcd);
        return [...subdivide([a,ab,abc,middle]),...subdivide([middle,bcd,cd,d])];
      };
      outline=outline.flatMap(subdivide).map(curve=>{
        const a=point(curve[0].x),b=point(curve[3].x);
        const target=[a.y,a.y+a.slope*(curve[1].x-curve[0].x),b.y-b.slope*(curve[3].x-curve[2].x),b.y];
        return curve.map((p,i)=>({x:p.x,y:p.y+(target[i]-p.y)*relax}));
      });
    }
    const gums=closed?rounded([...left,...right],true):outline.slice(8,24);
    if(closed&&pocket>.001) cavity='M '+format(gums[0][0])+curves(gums)+' Z';
    const line='M 0 '+point(0).y.toFixed(3)+section(0,a)+curves(outline)+section(b,width);
    let teeth='';
    const arc=[{distance:0,p:at(gums[0],0)}];
    for(const curve of gums)for(let j=1;j<=6;j++){
      const p=at(curve,j/6),previous=arc.at(-1);
      arc.push({distance:previous.distance+Math.hypot(p.x-previous.p.x,p.y-previous.p.y),p});
    }
    const perimeter=arc.at(-1).distance;
    const onGum=distance=>{
      const end=arc.findIndex(item=>item.distance>=distance);
      const b=arc[Math.max(1,end)],a=arc[Math.max(1,end)-1],t=(distance-a.distance)/(b.distance-a.distance||1);
      return {x:a.p.x+(b.p.x-a.p.x)*t,y:a.p.y+(b.p.y-a.p.y)*t,dx:b.p.dx,dy:b.p.dy};
    };
    // Seeded once per visit: uneven gaps and long fine fangs without frame-to-frame flicker.
    const random=(i,salt)=>{const value=Math.sin(toothSeed*.001+i*12.9898+salt*78.233)*43758.5453;return value-Math.floor(value);};
    const toothCount=44;
    for(let i=0;i<toothCount;i++){
        const distance=(i+.16+random(i,1)*.68)/toothCount*perimeter;
        const spread=Math.min(perimeter/toothCount*(.12+random(i,2)*.055),.90+random(i,3)*.55);
        const first=onGum(distance-spread),last=onGum(distance+spread),middle=onGum(distance);
        const length=Math.hypot(middle.dx,middle.dy)||1;
        const tooth=(12+18*random(i,4)**1.4)*grow*Math.sqrt(pocket)*Math.min(1,radius/75);
        const lean=(random(i,5)-.5)*.28;
        const tip={x:middle.x+(middle.dy+middle.dx*lean)/length*tooth,y:middle.y+(-middle.dx+middle.dy*lean)/length*tooth};
        if(tooth>.05) teeth+=' M '+format(first)+' L '+format(tip)+' L '+format(last)+' Z';
    }
    const floorY=Math.max(...arc.map(sample=>sample.p.y));
    return {line,cavity,teeth,boatY:base+(floorY-base)*smooth((bite-.20)/.12),boatAngle:point(center).angle*(1-grow),stage:closed?'collapse':close>0?'closing':'opening'};
  }
  const createEye=()=>({amount:0,phase:'hidden',since:0,blink:.025,closeFrom:1});
  function eyeFrame(eye,presence,time,blink=1,reduced=false) {
    presence=clamp(presence,0,1);
    if(reduced){eye.amount=presence;eye.phase=presence?'watching':'hidden';eye.blink=1;return {phase:eye.phase,blink:1,amount:presence,opacity:presence*.85};}
    if(eye.phase==='hidden' && presence>0){eye.phase='opening';eye.since=time;eye.amount=Math.max(.6,presence);}
    if(eye.phase!=='hidden' && eye.phase!=='closing'){
      if(presence>0)eye.amount=Math.max(eye.amount,presence);
      else {eye.phase='closing';eye.since=time;eye.closeFrom=eye.blink;}
    }
    const age=time-eye.since;let fade=1;
    if(eye.phase==='opening'){
      fade=smooth(age/.12);blink=.025+.975*smooth((age-.12)/.24);
      if(age>=.36)eye.phase='watching';
    }else if(eye.phase==='closing'){
      blink=eye.closeFrom+(.025-eye.closeFrom)*smooth(age/.085);
      fade=1-smooth((age-.20)/.32);
      if(age>=.52){eye.phase='hidden';eye.amount=0;}
    }
    eye.blink=blink;
    return {phase:eye.phase,blink,amount:eye.amount,opacity:eye.amount*fade*.85};
  }
  function fang({x,y,slope=0,spread=1,length=20,lean=0}){
    const n=Math.hypot(1,slope),tx=1/n,ty=slope/n;
    return `M ${(x-spread*tx).toFixed(3)} ${(y-spread*ty).toFixed(3)} L ${(x+(ty+tx*lean)*length).toFixed(3)} ${(y+(-tx+ty*lean)*length).toFixed(3)} L ${(x+spread*tx).toFixed(3)} ${(y+spread*ty).toFixed(3)} Z`;
  }
  return Object.freeze({ step, connector, wave, wavePoint, waterShape, swallowProgress, createEye, eyeFrame, fang });
})();
