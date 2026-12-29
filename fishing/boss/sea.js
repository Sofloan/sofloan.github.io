(() => {
  'use strict';

  const paper = '#f3f1ed';
  const water = '#252a3d';
  const abyss = '#181c2b';
  const cream = '#f2eee8';
  const tau = 2 * Math.PI;
  const floorWaveScale = .75;
  const waterRate = .8; // Only the surface and its foam use the slower clock.
  const clamp = (x, low, high) => Math.min(high, Math.max(low, x));
  const mix = (a,b,t) => a+(b-a)*t;
  function ease(value) {
    const t = clamp(value, 0, 1);
    return t * t * (3 - 2 * t);
  }

  // The boat, water displacement, eyes and hand boundary follow the portfolio renderer.
  window.createSea = function(canvas, {onFrame}) {
    const ctx = canvas.getContext('2d');
    const depths = window.frameElement?.connectDepths?.(canvas);
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let width=0, height=0, ratio=1, sailingWidth=0, boat=.6;
    let waterLevel=.30, deepLevel=.82, deepY=0, floorY=0, amplitude=0;
    let phase='player', phaseStart=0, time=0, lastTime=null, frame=0, visible=true;
    let departure=null;
    const crest=new ChaseCrest();
    const vessel=FishingVessel.create({direction:1,onReady:()=>paint()});
    const hud=document.getElementById('vessel-hud');
    let hudWidth=232, hudHeight=32, shipWidth=96;
    let from=0,target=0,changed=0,duration=0,cargoCount=0;
    let crossingFrom=0,crossingTo=0,sailStart=0;
    let pointer=null, lastGaze=0, wave=null;
    const fluid=new OceanSurface();
    let primed=false, impactSent=false;
    let speed=104, seaScale=1, skyLimit=100, nextBowRipple=0;
    let lastPaint=0;
    const stage=canvas.parentElement;
    const crossing=stage.querySelector('#crossing');
    const railClearance=50; // At contact the eye and gap sit below the same tick.
    function sailingX(fraction) {
      return width / 2 + (fraction - .5) * sailingWidth;
    }

    // Let the intent ride the long swell without transmitting the small ripples to the text.
    function intentOffset(x) {
      return fluid.swellAt(x)*.27;
    }

    function proximity(){
      return duration?mix(from,target,ease((time-changed)/duration)):target;
    }
    function crossingProgress(){
      return mix(crossingFrom,crossingTo,ease((time-sailStart)/1.4));
    }
    function swell(boatX,targetX,scene) {
      const ending=phase==='perfect'||phase==='return';
      const progress=motion.matches?1:ease((time-phaseStart)/.94);
      const retreat=scene?1-scene.rise:ending?progress:0;
      const sinking=phase==='lost'?ChaseCrest.sinking(time-phaseStart):null;
      const base=height*(scene?mix(departure.shore.waterLevel,waterLevel,scene.camera):waterLevel);
      // Size the rise in the final framing. Otherwise the camera and the ship
      // both damp it a second time when the last catch was near the left edge.
      const room=height*waterLevel-skyLimit;
      const limit=width-hudWidth-12-Math.min(50,room*.24);
      const front=Math.max(0,Math.min(boatX-shipWidth*.83-6,limit));
      const riseWidth=Math.max(0,Math.min(targetX-shipWidth*.83-6,limit));
      crest.update({
        proximity:proximity()*(scene?.rise??1),front,riseWidth,room:Math.max(30,room-8),
        time,retreat,sinking,boatX,shipWidth,width
      });
      const distance=crossingProgress();
      const energy=(.67+.22*ease((distance-.2)/.8))*(scene?.sea??1);
      return {base,boatX,storm:scene?.rain??1-retreat,energy,sinking,scene,ashore:ending&&progress===1};
    }
    // Only the vessel and its spray sample the open water to the right of the curl.
    function surface(x){
      const ring=wave.scene?EscapeDeparture.ripple(x-wave.boatX,wave.scene.age,seaScale):0;
      return wave.base+wave.energy*fluid.at(x)+ring;
    }
    function drawSea(){
      if(wave.scene && !crest.high)return fillBelow(surface,water,Math.ceil(width/2));
      const left=crest.x[0];
      ctx.fillStyle=water;
      ctx.beginPath();ctx.moveTo(0,surface(0));
      for(let x=2;x<left;x+=2)ctx.lineTo(x,surface(x));
      crest.trace(ctx);
      for(let x=crest.end+2;x<width;x+=2)ctx.lineTo(x,surface(x));
      ctx.lineTo(width,surface(width));ctx.lineTo(width,height);
      ctx.lineTo(0,height);ctx.closePath();ctx.fill();
    }

    // Thin wind-driven streaks in the sky, occluded by the same surface as the hull.
    const rain=[];
    let rainSeed=173;
    function rainRandom(){
      rainSeed=(Math.imul(rainSeed,1664525)+1013904223)>>>0;
      return rainSeed/4294967296;
    }
    function sizeRain(){
      const count=Math.ceil((width+14)*(height*waterLevel+42)/1850);
      if(rain.length>count)rain.length=count;
      while(rain.length<count){
        const depth=rainRandom();
        rain.push({x:rainRandom(),y:rainRandom(),length:5+11*depth,
          fall:310+235*depth,alpha:.069+.079*rainRandom()});
      }
    }
    function drawRain(gaugeLeft,gaugeBottom){
      if(!wave.storm)return;
      const span=width+14, depth=height*waterLevel+42;
      ctx.save();
      ctx.strokeStyle=water;
      ctx.lineWidth=1;
      for(const drop of rain){
        const fall=time*drop.fall;
        const x=span-((drop.x*span+fall*.76)%span)-14;
        const y=(drop.y*depth+fall)%depth;
        const midY=y-drop.length*.5;
        // Soften the rain behind the readings and the course markers.
        const gauge=Math.max(Math.abs(x+drop.length*.38-gaugeLeft-hudWidth/2)-hudWidth/2,
          Math.abs(midY-gaugeBottom+15)-15);
        const rail=Math.abs(midY-(skyLimit-railClearance));
        ctx.globalAlpha=wave.storm*drop.alpha*ease(gauge/16)*(.26+.74*ease(rail/22));
        ctx.beginPath();
        ctx.moveTo(x,y);
        ctx.lineTo(x+drop.length*.76,y-drop.length);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Both the painted edge and the card rail sample this curve, in stage pixels.
    function waveAt(x) {
      if (depths) return depths.waveAt(x);
      const u = x / (width || 1);
      return amplitude * (.65 * Math.sin(u * 11.7 - time * .43)
        + .29 * Math.sin(u * 24.4 + time * .29) + .15 * Math.sin(u * 43.2 - time * .31));
    }

    function floorWaveAt(x) {
      return floorWaveScale * waveAt(x + width * .055);
    }

    function disc(x, y, radius, colour) {
      ctx.fillStyle = colour;
      ctx.beginPath(); ctx.arc(x, y, radius, 0, tau); ctx.fill();
    }

    function fillBelow(atY, colour, samples) {
      ctx.fillStyle = colour;
      ctx.beginPath(); ctx.moveTo(0, atY(0));
      for (let i = 1; i <= samples; i++) {
        const x = width * i / samples;
        ctx.lineTo(x, atY(x));
      }
      ctx.lineTo(width, height); ctx.lineTo(0, height); ctx.closePath(); ctx.fill();
    }

    const makeEye=born=>({born,blinkEvery:2.5+Math.random()*2.3,
      blinkOffset:Math.random()*2,gazeX:0,gazeY:0});
    // Each eye has a stable place in the moving body and opens at its own distance.
    const eyes = [
      [.595,.55,1,-1],[.31,.45,.48,-1],[.816,.39,.39,-1],[.46,.805,.38,.26],[.731,.74,.47,.74],
      [.18,.29,.32,1.09],[.43,.24,.64,1.4],[.868,.62,.44,1.61],[.64,.18,.33,1.88],
      [.235,.715,.49,2.13],[.78,.245,.31,2.44],[.565,.86,.27,2.68]
    ].map(([x,y,size,start],i)=>({x,y,size,start,...makeEye(.08*i)}));
    const visibleEyes=[];
    function eyeAt(clientX,clientY,touch=false){
      const bounds=canvas.getBoundingClientRect();
      const x=(clientX-bounds.left)*width/bounds.width;
      const y=(clientY-bounds.top)*height/bounds.height;
      let nearest=null,best=Infinity;
      for(const eye of visibleEyes){
        const d=Math.hypot(x-eye.cx,y-eye.cy);
        if(d<=Math.max(touch?22:9,eye.r+3)&&d<best){nearest=eye;best=d}
      }
      return nearest;
    }

    // Reserve the entire height of a lifted hand, even while only the card titles show.
    const protectedUI=[...stage.querySelectorAll('#intent,#cargo')];
    const dialogs=Array.from(document.querySelectorAll('dialog'));
    let underwater=[],nextEye=1+Math.random()*1.8,blocked=[],dirty=true,eyeFloor=0;
    function measureClearances() {
      const bounds=stage.getBoundingClientRect();
      const face=stage.querySelector('.tidal-face');
      eyeFloor=deepY-(face?.offsetHeight||193)-19;
      blocked=protectedUI.map(el=>{
        const r=el.getBoundingClientRect();
        return {left:r.left-bounds.left-12,right:r.right-bounds.left+12,
          top:r.top-bounds.top-16,bottom:r.bottom-bounds.top+16};
      });
      dirty=false;
    }
    const invalidate=()=>{dirty=true};
    const uiObserver=new ResizeObserver(invalidate);
    for(const node of protectedUI)uiObserver.observe(node);
    window.addEventListener('scroll',invalidate,{passive:true});
    function isClear(x,y,r) {
      return x>r+10 && x<width-r-10 && y>height*waterLevel+78+r && y<eyeFloor-r &&
        !blocked.some(b=>x+r>b.left && x-r<b.right && y+r>b.top && y-r<b.bottom);
    }
    function visitBelow() {
      if(departure || motion.matches || (phase!=='player' && phase!=='deep') || dialogs.some(dialog=>dialog.open)){
        underwater.length=0;
        return;
      }
      if(dirty)measureClearances();
      underwater=underwater.filter(e=>time-e.born<e.life && isClear(e.x,e.y,e.radius));
      if(time<nextEye||underwater.length>=(width<700?1:2))return;
      const upper=height*waterLevel+78;
      for(let i=0;i<72;i++){
        const radius=(4.5+Math.random()*5.5)*seaScale;
        const x=width*Math.random(),y=mix(upper,eyeFloor,Math.random());
        if(!isClear(x,y,radius+4)||underwater.some(e=>Math.hypot(e.x-x,e.y-y)<155))continue;
        const paired=width>=700 && !underwater.length && Math.random()<.14;
        underwater.push({...makeEye(time),radius,x,y,life:2.35+Math.random()*1.55});
        nextEye=time+(paired?1.4:5.9+Math.random()*5.6);
        return;
      }
      nextEye=time+.85;
    }

    function drawEyes(boatX,boatY) {
      visitBelow();
      const still=motion.matches;
      visibleEyes.length=0;
      const maxRadius=Math.min(18,crest.high*.102+2,crest.high*.16);
      if(maxRadius<1)return;
      const track=pointer && phase==='player';
      const bounds=track && canvas.getBoundingClientRect();
      const aimX=track?(pointer.x-bounds.left)*width/bounds.width:boatX;
      const aimY=track?(pointer.y-bounds.top)*height/bounds.height:boatY;
      const follow=still?1:1-Math.exp(-14*(time-lastGaze));
      lastGaze=time;
      function gaze(eye,x,y,radius,reveal=1) {
        if(reveal<.01)return;
        // Only eyes on the moving crest are debug targets. The ones below are scenery.
        if(eye.start!==undefined && reveal>.21){
          eye.cx=x;eye.cy=y;eye.r=radius;visibleEyes.push(eye);
        }
        const age=time-eye.born;
        const left=eye.life===undefined?Infinity:eye.life-age;
        const blinkAge=(age+eye.blinkOffset)%eye.blinkEvery;
        const blink=blinkAge<.04?1-ease(blinkAge/.04):ease((blinkAge-.04)/.10);
        const opening=(still?1:ease((age-.08)/.27)*blink*ease((left-.14)/.2))*ease((reveal-.21)/.79);
        const length=(still?1:ease(age/.08)*ease(left/.14))*ease(reveal/.25);
        const dx = aimX - x, dy = aimY - y;
        const distance = Math.hypot(dx, dy);
        const reach = Math.min(Math.max(0,radius * .72 - .8), distance * .18) / (distance || 1);
        eye.gazeX += (dx * reach - eye.gazeX) * follow;
        eye.gazeY += (dy * reach - eye.gazeY) * follow;
        ctx.save();
        ctx.translate(x, y); ctx.scale(length, Math.max(.045, opening));
        disc(0, 0, radius, cream);
        if (opening > .13) disc(eye.gazeX, eye.gazeY, radius * .28, abyss);
        ctx.restore();
      }
      for(const eye of eyes) {
        const reveal=ease((crest.pose-eye.start)/.27)*wave.storm*(wave.sinking?.eyes??1)
          *(wave.scene?ease((wave.scene.rise-.17-.34*eye.start/3)/.45):1);
        if(!reveal)continue;
        const h=crest.high*(eye.y+.009*Math.sin(time*1.35+eye.blinkOffset));
        // The lower eyes stay on the body while the narrow lip rolls past them.
        const edge=crest.side(h,true);
        const right=wave.sinking && eye.y<.5 ? Math.min(edge,boatX-.5*shipWidth) : edge;
        const x=mix(crest.side(h,false),right,eye.x)
          +2*seaScale*Math.sin(time*1.12+eye.blinkOffset*5);
        const swell=(surface(x)-wave.base)*(1-.59*ease(h/crest.high));
        const y=wave.base-h+1.5*seaScale*Math.cos(time*1.04+eye.blinkOffset)
          +swell*mix(.94,.24,ease(crest.high/90));
        gaze(eye,x,y,maxRadius*eye.size,reveal);
      }
      for(const eye of underwater)gaze(eye,eye.x,eye.y+1.6*Math.sin(time*1.1+eye.born),eye.radius);
    }

    function trackPointer(event) {
      pointer = event.pointerType === 'touch' ? null : {x:event.clientX, y:event.clientY};
      if (motion.matches && visible && !document.hidden) paint();
    }

    function releasePointer() {
      pointer = null;
      if (motion.matches && visible && !document.hidden) paint();
    }

    const spray=[];
    let bowHeight=null, sprayCredit=0;
    function clearFoam(){
      spray.length=0;bowHeight=null;sprayCredit=0;
    }

    // Stem and transom of Ship.png, in sprite pixels relative to the waterline.
    function contact(x,y,scale,slope,side) {
      const cs=Math.cos(slope)*scale, sn=Math.sin(slope)*scale;
      const stern=side<0;
      let a=0,b=1;
      for(let i=0;i<7;i++) {
        const t=(a+b)*.5;
        const dx=stern?-286-t*88:221+t*135,dy=84-(stern?155:254)*t;
        if(y+sn*dx+cs*dy>surface(x+cs*dx-sn*dy))a=t;
        else b=t;
      }
      return x+cs*(stern?-286-88*a:221+135*a)-sn*(84-(stern?155:254)*a);
    }

    const flecks=Array.from({length:15},(_,i)=>({
      life:.59+.15*Math.sin(i*2.33), depth:2.6+1.65*Math.sin(i*4.09),
      thickness:1.15+.62*Math.cos(i*2.8), length:3+1.9*Math.sin(i*1.77)
    }));
    function drawWake(stern,scale,strength) {
      const length=clamp(speed*.76,55,115);
      ctx.save();
      ctx.globalAlpha=strength;
      ctx.lineCap='round';
      // The short filament and its broken flecks ride exactly the same profile as the hull.
      const foam=ctx.createLinearGradient(stern,0,stern-length,0);
      foam.addColorStop(0,'rgba(243,241,237,.84)');
      foam.addColorStop(.38,'rgba(243,241,237,.38)');
      foam.addColorStop(1,'rgba(243,241,237,0)');
      ctx.strokeStyle=foam;
      ctx.lineWidth=1.95*scale;
      ctx.beginPath();
      for(let d=0;d<=length;d+=2){
        const x=stern-d;
        ctx.lineTo(x,surface(x)+scale*2.6);
      }
      ctx.stroke();
      for(let i=0;i<flecks.length;i++) {
        const {life,depth,thickness,length:baseLength}=flecks[i];
        const u=(time*waterRate/life+i*.618)%1;
        const x=stern-u*speed*life;
        const z=scale*(2+depth*(1+u*1.1));
        ctx.globalAlpha=strength*.85*(1-u)**1.42;
        ctx.lineWidth=scale*thickness;
        ctx.strokeStyle=cream;
        ctx.beginPath();
        const len=(baseLength+4*(1-u))*scale;
        for(let d=0;d<len;d+=1.3)ctx.lineTo(x-d,surface(x-d)+z);
        ctx.stroke();
      }
      ctx.restore();
    }

    function drawSpray(bow,scale,dt,strength) {
      const waterY=surface(bow);
      const rising=dt>0&&bowHeight!==null?(bowHeight-waterY)/dt:0;
      bowHeight=waterY;
      const impact=clamp((rising+6)/42+(waterY-surface(bow+9*scale))*.09,0,1);
      // A hard contact displaces a little water. Let the previous ripple leave the hull first.
      if(dt>0 && impact>.68 && time>=nextBowRipple){
        fluid.disturb(bow+4*scale,14*seaScale,1.65*scale,.21);
        nextBowRipple=time+.54;
      }
      // Crests drive the emission rate and launch speed. Gravity brings drops back to the surface.
      sprayCredit+=dt*strength*(2.2+impact*impact*30);
      while(sprayCredit>=1) {
        sprayCredit--;
        spray.push({x:bow+Math.random()*1.8,y:waterY+1,
          vx:(25+Math.random()*60)*scale,vy:-(43+Math.random()*38+impact*68)*scale,
          age:0,r:(.72+Math.random()*1.58)*scale});
      }
      ctx.save();
      for(let i=spray.length-1;i>=0;i--){
        const p=spray[i];
        p.age+=dt;
        p.x+=p.vx*dt;p.y+=p.vy*dt+225*scale*dt*dt;
        p.vx-=speed*1.64*dt;
        p.vy+=450*scale*dt;
        const level=surface(p.x);
        if((p.vy>0&&p.y>=level)||p.age>.64){spray.splice(i,1);continue}
        ctx.globalAlpha=strength*(1-ease((p.age-.21)/.43));
        disc(p.x,p.y,p.r,p.y<level?water:cream);
      }
      ctx.globalAlpha=1;
      for(let i=0;i<6;i++){
        const t=(time*(1.9+i*.11)+i*.62)%1;
        const x=bow+scale*(2-t*(9+i));
        ctx.globalAlpha=strength*(.4+.55*impact)*(1-t);
        disc(x,surface(x)+(1.2+5*t)*scale,scale*(1.7-t),cream);
      }
      ctx.restore();
    }

    function paint() {
      if(!width||!height)return;
      const dt=time-lastPaint;
      lastPaint=time;
      const elapsed=departure && (motion.matches?Infinity:time-departure.start);
      const scene=departure?.shore?EscapeDeparture.sample(elapsed):null;
      const cues=scene || (departure && EscapeDeparture.presentation(elapsed));
      const targetX=sailingX(boat);
      const boatX=scene?mix(departure.shore.boatX*width,targetX,scene.sail):targetX;
      if(scene?.sail>0){
        vessel.face(1,motion.matches);
        vessel.advance(dt);
      }
      wave=swell(boatX,targetX,scene);
      const {sinking}=wave;
      const pursuing=phase==='player'||phase==='deep';
      if(sinking?.impact && !impactSent){
        impactSent=true;
        if(!sinking.done)fluid.disturb(boatX+shipWidth*.81,25*seaScale,10*seaScale,.24);
      }
      // Start mid-swell, with ripples already travelling through the water.
      fluid.advance(primed?dt*waterRate:1.5,crest.centre,pursuing?Math.min(1,crest.high/70):0);
      primed=true;
      crest.displace(wave.base,surface,mix(skyLimit,16,sinking?.lean||0));
      const {y:boatY,slope,scale}=vessel.pose(boatX,width,surface);
      const headroom=scale*502+10;
      const clear=crest.lipX+crest.high*.18*crest.growth+10;
      const gaugeLeft=clamp(Math.max(boatX-hudWidth/2,clear),6,width-hudWidth-6);
      const hudX=gaugeLeft+hudWidth/2;
      const hudY=Math.max(skyLimit-12+hudHeight,boatY-headroom);
      deepY=height*(scene?mix(departure.shore.deepLevel,deepLevel,scene.camera):deepLevel);
      const floor=scene?mix(departure.shore.floor*height,floorY,scene.camera):floorY;
      amplitude=Math.min(7,height*.008)*.96*(scene?.sea??1);
      ctx.setTransform(ratio,0,0,ratio,0,0);
      ctx.fillStyle=paper;
      ctx.fillRect(0,0,width,height);
      drawRain(gaugeLeft,hudY);
      const dive=sinking?.dive||0;
      if(dive<1){
        // The hull stays afloat under the overhang until the lip drops on it.
        const recoil=scene?.kick??0;
        const pitch=slope+.37*dive-.08*(sinking?.lean||0)-.16*recoil;
        vessel.draw(ctx,boatX+dive*shipWidth*.19,boatY+scale*605*dive-11*seaScale*recoil,pitch,scale);
      }
      drawSea();
      ctx.save();ctx.clip();drawEyes(boatX,boatY);
      if(scene)EscapeDeparture.drawKnock(ctx,boatX,wave.base,scene.age,seaScale);
      ctx.restore();
      ctx.fillStyle=water;
      crest.drawTeeth(ctx,time);
      const wake=scene?.sail??1;
      if(!motion.matches && pursuing && wake>0){
        const foamScale=shipWidth/100;
        // The wake ends at the foot of the wave, even at point blank range.
        ctx.save();
        ctx.beginPath();ctx.rect(crest.end,0,width,height);ctx.clip();
        drawWake(contact(boatX,boatY,scale,slope,-1),foamScale,wake);
        drawSpray(contact(boatX,boatY,scale,slope,1),foamScale,dt,wake);
        ctx.restore();
      }
      if (depths) depths.reveal(ctx,deepY,width,height);
      else {
        fillBelow(x=>deepY+waveAt(x),abyss,160);
        fillBelow(x=>floor+floorWaveAt(x),water,160);
      }
      if(cues)EscapeDeparture.reveal(stage,cues);
      onFrame({boatX,boatY,hudX,hudY,deepY,waveAt,intentOffset,ended:wave.ashore||sinking?.done});
      if(cues?.done){
        const finish=departure.finish;
        departure=null;
        delete stage.dataset.departing;
        finish();
      }
    }

    function measureRail(){
      if(crossing.offsetHeight)skyLimit=crossing.offsetTop+crossing.offsetHeight/2+railClearance;
    }
    function resize(){
      width=canvas.clientWidth; height=canvas.clientHeight;
      sailingWidth=Math.min(width,1440);
      shipWidth=FishingVessel.widthFor(width);
      hudWidth=hud.offsetWidth||hudWidth;
      hudHeight=hud.offsetHeight||hudHeight;
      boat=width<620?.67:.60;
      speed=clamp(width*.097,68,146); // How quickly foam leaves the stern.
      seaScale=clamp(width/860,.69,1.08);
      fluid.resize(width,seaScale);
      measureRail();
      dirty=true;
      clearFoam();
      ratio=Math.min(2,window.devicePixelRatio||1);
      canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
      const style=getComputedStyle(canvas);
      waterLevel=parseFloat(style.getPropertyValue('--water-level'));
      sizeRain();
      deepLevel=parseFloat(style.getPropertyValue('--deep-level'));
      const bandHeight=parseFloat(style.getPropertyValue('--deep-band-height'));
      floorY=Math.min(height*deepLevel+bandHeight,height-24);
      paint();
    }
    function queue() {
      if(!frame && visible && !document.hidden && !motion.matches)frame=requestAnimationFrame(tick);
    }
    function tick(now) {
      frame=0;
      time+=lastTime===null?0:Math.min(.05,(now-lastTime)/1000);
      lastTime=now;paint();queue();
    }
    function reschedule(){
      cancelAnimationFrame(frame);frame=0;lastTime=null;
      if(motion.matches){
        duration=0;clearFoam();
        if(phase==='lost')phaseStart=-Infinity;
      }
      paint();queue();
    }
    const observer=new ResizeObserver(resize);observer.observe(canvas);
    const visibility=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;reschedule()});
    visibility.observe(canvas);
    window.addEventListener('pointermove',trackPointer,{passive:true});
    window.addEventListener('pointerdown',trackPointer,{passive:true});
    document.documentElement.addEventListener('pointerleave',releasePointer);
    window.addEventListener('blur',releasePointer);
    document.addEventListener('visibilitychange',reschedule);
    motion.addEventListener('change',reschedule);
    resize();queue();
    return {
      eyeAt,
      ready:document.readyState==='complete'?Promise.resolve():new Promise(resolve=>window.addEventListener('load',resolve,{once:true})),
      depart(shore,finish){
        clearFoam();
        if(shore)vessel.face(shore.heading,true);
        stage.dataset.departing='';
        departure={shore,finish,start:time};
        paint();queue();
      },
      update(state,instant=false){
        const nextPhase=state.phase==='death'?'lost':state.phase;
        if(instant || !['player','deep'].includes(nextPhase)){
          underwater.length=0;nextEye=time+1+Math.random()*1.8;
          clearFoam();
        }
        dirty=true;
        if(instant||nextPhase!==phase){
          if(instant && nextPhase==='player')measureRail();
          phaseStart=motion.matches && nextPhase==='lost' ? -Infinity : time;
          impactSent=false;
        }
        phase=nextPhase;
        const next=ChaseCrest.proximity(state.ship-state.deep);
        const release=state.cargo.length<cargoCount;
        cargoCount=state.cargo.length;
        if(target!==next||instant){
          from=proximity();target=next;changed=time;
          duration=instant||motion.matches ? 0 : phase==='deep' ? .94 : release ? 1.32 : .78+.21*Math.abs(next-from);
        }
        const sailed=state.ship/state.rules.finish;
        if(crossingTo!==sailed||instant){
          crossingFrom=instant||motion.matches?sailed:crossingProgress();
          crossingTo=sailed;sailStart=time;
        }
        paint();
      }
    };
  };
})();
