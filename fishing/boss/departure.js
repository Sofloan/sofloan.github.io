(() => {
  'use strict';
  const clamp=value=>Math.max(0,Math.min(1,value));
  const ease=value=>{
    const t=clamp(value);
    return t*t*(3-2*t);
  };
  const lerp=(a,b,t)=>a+(b-a)*t;
  const firstKnock=.62, beat=2, secondKnock=firstKnock+beat;
  // One leading front and two close echoes, all gone before the next knock.
  const fronts=[
    {delay:0,   fade:1.94, strength:.85, width:2.45},
    {delay:.19, fade:1.89, strength:.50, width:1.55},
    {delay:.27, fade:1.84, strength:.29, width:1.55}
  ];
  // A slow start, then a longer, softer deceleration as the crest settles.
  // The speed is proportional to t (1-t)² and vanishes at both ends.
  function rise(value){
    const t=clamp(value);
    return t*t*(6-8*t+3*t*t);
  }
  // The standalone encounter joins the same timeline at the settled crest.
  function presentation(t) {
    return {
      course:ease((t-1)/.65),
      port:ease((t-1.8)/.5),
      ship:ease((t-2.08)/.46),
      gap:ease((t-2.6)/.55),
      gauges:ease((t-3.4)/.55),
      intent:ease((t-4)/.6),
      done:t>=4.8
    };
  }
  // All cues use the water clock. No wall timers continue behind a hidden tab.
  function sample(t) {
    const age=t-(t<secondKnock?firstKnock:secondKnock);
    const kick=age>=0&&age<1.6?Math.sin(17*age)*Math.exp(-5.4*age):0;
    const chase=t-secondKnock-beat;
    const sail=.5-.5*Math.cos(Math.PI*clamp(chase/3.65));
    return {
      age, kick,
      camera:sail, sail,
      rain:ease(chase/2.95), sea:ease(chase/3.45),
      rise:rise(chase/4.15),
      ...presentation(chase-4.15)
    };
  }

  // A finite packet radiates from the keel. The short waves travel
  // more slowly and arrive after the initial displacement of the surface.
  function ripple(x,age,unit){
    if(age<=0 || age>=beat)return 0;
    const d=Math.abs(x)/unit;
    const travel=age*238;
    if(d>travel+125)return 0;
    const falloff=ease(age/.055)*(1-ease((age-.54)/(beat-.54)))/Math.sqrt(1+d/68);
    const bell=(centre,spread)=>Math.exp(-.5*((d-centre)/spread)**2);
    return unit*falloff*(
      -17*bell(travel,15+age*7) + 10*bell(travel*.79-20,14+age*5)
      -7.5*bell(travel*.65-34,12+age*4) + 4*bell(travel*.51-42,13)
    );
  }

  // Extend both tips through the waterline so the sea clip can trim them.
  const arc=Array.from({length:121},(_,i)=>{
    const angle=-.16+(Math.PI+.32)*i/120;
    return {angle,x:Math.cos(angle),y:.76*Math.sin(angle)};
  });
  function drawFront(ctx,r,age){
    // Two travelling swells, kept small near the hull and bounded as the ring grows.
    const amplitude=5.6*r/(r+76)*ease(age/.24);
    ctx.beginPath();
    for(let i=0;i<arc.length;i++){
      const {angle,x,y}=arc[i];
      const offset=amplitude*(.74*Math.sin(7*angle-4.3*age)+.32*Math.sin(12*angle+3.1*age+.7));
      const radius=r+offset;
      if(i===0)ctx.moveTo(x*radius,y*radius);
      else ctx.lineTo(x*radius,y*radius);
    }
    ctx.stroke();
  }

  function drawKnock(ctx,x,y,age,unit) {
    if(age<=0 || age>=beat)return;
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(unit,unit);
    ctx.lineCap='round';
    // Submerged arcs share the same centre as the two crests above them.
    // The sea clip lets their endpoints follow the disturbed surface.
    ctx.strokeStyle='#f3f1ed';
    for(const {delay,fade,strength,width} of fronts){
      const a=age-delay;
      if(a<=0)continue;
      const r=16+237*a/(1+.24*a);
      const alpha=ease(a/.07)*(1-ease(a/(fade-delay)));
      if(!alpha)continue;
      ctx.globalAlpha=alpha*strength;
      ctx.lineWidth=width/(1+1.6*a);
      drawFront(ctx,r,a);
    }
    // Let the word turn gently under the keel as the rings expand past it.
    const fade=ease((age-.78)/.78);
    const ink=ease(age/.085)*(1-fade);
    if(ink>0){
      const pop=.89+.15*ease(age/.24)-.21*fade;
      ctx.translate(0,26+6*age);
      ctx.rotate(-.07+.10*age);
      ctx.scale(pop,pop);
      ctx.globalAlpha=ink;
      ctx.font='700 22px Orkney, sans-serif';
      ctx.textAlign='center';
      ctx.textBaseline='middle';
      ctx.fillStyle='#fff';
      ctx.letterSpacing='2px';
      ctx.fillText('KNOCK',0,0);
    }
    ctx.restore();
  }

  // Keep markers on their actual ticks while the separate groups appear.
  function reveal(stage,scene){
    for(const id of ['course','port','ship','gap','gauges','intent']){
      const key='--enter-'+id, value=String(scene[id]);
      if(stage.style.getPropertyValue(key)!==value)stage.style.setProperty(key,value);
    }
  }

  const api={sample,presentation,ripple,drawKnock,reveal};
  if(typeof module!=='undefined')module.exports=api;
  else window.EscapeDeparture=api;
})();
