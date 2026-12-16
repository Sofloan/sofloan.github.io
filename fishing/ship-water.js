// The dock and the fishing board move the boat across the screen. Unlike the
// chase, water left behind must stop following the boat when it turns.
(() => {
  'use strict';
  const unit = n => Math.min(1, Math.max(0, n));
  const flecks = Array.from({length:15}, (_,i) => ({
    life:.59+.15*Math.sin(i*2.33), depth:2.6+1.65*Math.sin(i*4.09),
    weight:1.15+.62*Math.cos(i*2.8), length:3+1.9*Math.sin(i*1.77)
  }));

  function create(surface) {
    const drops = [];
    let lastX, lastBow, direction, speed, credit, clock, kick, index;
    function reset() {
      drops.length=0;
      lastX=lastBow=null;
      speed=credit=clock=kick=index=0;
      direction=0;
    }
    reset();

    // Same stem and transom as the chase, mirrored in the sprite's local
    // coordinates. Intersect the actual crest instead of using a flat offset.
    function contact(x, pose, beam, stern) {
      const cs=Math.cos(pose.slope)*pose.scale, sn=Math.sin(pose.slope)*pose.scale;
      let a=0, b=1, edge;
      for(let i=0;i<7;i++) {
        const t=(a+b)*.5;
        const dx=beam*(stern ? -286-88*t : 221+135*t);
        const dy=84-(stern?155:254)*t;
        edge=x+cs*dx-sn*dy;
        if(pose.y+sn*dx+cs*dy>surface(edge))a=t;
        else b=t;
      }
      return edge;
    }
    function trail(ctx, stern, scale, force) {
      const length=scale*(24+Math.min(89,speed*.7));
      const foam=ctx.createLinearGradient(stern,0,stern-direction*length,0);
      foam.addColorStop(0,'rgba(243,241,237,.84)');
      foam.addColorStop(.38,'rgba(243,241,237,.38)');
      foam.addColorStop(1,'rgba(243,241,237,0)');
      ctx.strokeStyle=foam;
      ctx.globalAlpha=force;
      ctx.lineWidth=1.95*scale;
      ctx.lineCap='round';
      ctx.beginPath();
      for(let d=0;d<=length;d+=2){
        const x=stern-direction*d;
        ctx.lineTo(x,surface(x)+scale*2.6);
      }
      ctx.stroke();
      ctx.strokeStyle='#f2eee8';
      for(let i=0;i<flecks.length;i++){
        const f=flecks[i], u=(clock/f.life+i*.618)%1;
        const x=stern-direction*u*length;
        const depth=scale*(2+f.depth*(1+u*1.1));
        ctx.globalAlpha=force*.85*(1-u)**1.42;
        ctx.lineWidth=scale*f.weight;
        ctx.beginPath();
        ctx.moveTo(x,surface(x)+depth);
        const end=x-direction*(f.length+4*(1-u))*scale;
        ctx.lineTo(end,surface(end)+depth);
        ctx.stroke();
      }
    }

    function draw(ctx,x,pose,turn,dt,jerk=0) {
      const facing=Math.sign(turn);
      const dx=lastX==null?0:x-lastX;
      lastX=x;
      if(facing!==direction || Math.abs(dx)>25){
        direction=facing;
        speed=credit=0;
        lastBow=null;
      }
      const forward=dt>0 && Math.abs(dx)<=25 ? Math.max(0,dx*direction/dt) : 0;
      if(dt>0){
        speed+=(forward-speed)*(1-Math.exp(-dt*(forward>speed?14:7)));
        clock+=dt;
      }
      const scale=pose.scale*7.74;
      const heading=Math.sin(turn*Math.PI/2);
      const beam=direction*Math.sqrt(.09+.91*heading*heading);
      const force=unit(Math.sqrt(Math.max(0,speed-2)/80))*heading*heading;
      const burst=unit(Math.abs(jerk));
      if(burst>.46 && kick<=0) {
        credit+=3;
        kick=.42;
      }
      kick=Math.max(0,kick-dt);
      if(!force && !drops.length && credit<1 && !burst){lastBow=null;return}

      ctx.save();
      if(force)trail(ctx,contact(x,pose,beam,true),scale,force);
      const bow=contact(x,pose,beam,false), level=surface(bow);
      const rising=dt>0 && lastBow!=null ? (lastBow-level)/dt : 0;
      lastBow=level;
      const impact=unit((rising+6)/42+(level-surface(bow+direction*9*scale))*.09);
      credit+=dt*force*(5+impact*impact*25);
      while(credit>=1){
        credit--;
        // A separate visual sequence never consumes a draw from the game RNG.
        const n=++index, u=(n*.618034)%1, v=(n*.414214)%1;
        drops.push({x:bow+direction*u*2,y:level+.6,
          // Launch at the hull's velocity, then let air drag separate the spray.
          vx:direction*(forward+(36+v*59)*scale),
          vy:-(46+u*32+impact*55+burst*26)*scale,
          age:0,r:(.8+1.45*v)*scale});
      }
      for(let i=drops.length-1;i>=0;i--){
        const p=drops[i];
        p.age+=dt;
        p.x+=p.vx*dt;
        p.vx*=Math.exp(-1.6*dt);
        p.y+=p.vy*dt+225*scale*dt*dt;
        p.vy+=450*scale*dt;
        const y=surface(p.x);
        if((p.vy>0 && p.y>=y)||p.age>.64){drops.splice(i,1);continue}
        ctx.globalAlpha=unit((.64-p.age)/.4);
        ctx.fillStyle=p.y<y?'#252a3d':'#f2eee8';
        ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill();
      }
      ctx.fillStyle='#f2eee8';
      for(let i=0;i<6;i++){
        const t=(clock*(1.9+i*.11)+i*.62)%1;
        const px=bow+direction*scale*(2-t*(9+i));
        ctx.globalAlpha=Math.max(force,burst)*(.4+.55*impact)*(1-t);
        ctx.beginPath();ctx.arc(px,surface(px)+(1.2+5*t)*scale,scale*(1.7-t),0,Math.PI*2);ctx.fill();
      }
      ctx.restore();
    }
    return {draw,reset};
  }
  window.ShipWater={create};
})();
