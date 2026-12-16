(() => {
  'use strict';
  // The hand-drawn chase, in the coordinates of the approved 940 px study.
  // Each anchor is [x, height above water, tangent in degrees, in, out].
  // The two handles share a tangent, including where the crest curls back in x.
  const shapes = [
    [6, 1.14, [
      [0,0,0,0,24],[56,10,37,18,18],[105,42,18,21,15],[155,51,0,16,16],
      [193,37,-34,14,8],[207,24,-55,8,6],[216,11,-46,6,5],[230,4,-9,6,11],[285,0,0,23,0]
    ]],
    [16, 1.13, [
      [0,0,0,0,37],[94,12,25,31,34],[181,63,24,28,21],[239,76,0,25,33],
      [305,63,-26,20,13],[326,36,-68,12,5],[335,16,-56,6,6],[354,4,-9,9,21],[452,0,0,32,0]
    ]],
    [56, 1.15, [
      [0,0,0,0,48],[92,28,47,26,34],[174,108,32,28,28],[255,131,0,35,28],
      [305,119,-26,14,16],[327,83,-90,14,14],[324,45,-90,14,10],[336,24,-32,9,27],[467,0,0,45,0]
    ]],
    [144, 1.245, [
      [0,0,0,0,67],[103,66,85,32,28],[142,133,33,23,27],[232,153,0,51,32],
      [305,145,-20,22,17],[330,109,-90,16,19],[307,63,-110,16,10],[304,29,-90,11,21],[368,0,0,40,0]
    ]]
  ].map(([offset, scale, points]) => points.map(([x,h,a,l,r]) =>
    [offset+x*scale,h*scale,a*Math.PI/180,l*scale,r*scale]));
  const peak = shapes[3][3][1], tip = shapes[3][5][0];
  const steps = 42, crown = 3*steps, last = 8*steps;
  // Positions down the front edge, length and angle towards the stern.
  const teeth = [[5.2,.17,.48],[5.83,.207,.04],[6.34,.174,-.18],[6.92,.17,-.37],[7.37,.135,-.69]];
  const clamp = x => Math.max(0, Math.min(1,x));
  const ease = x => clamp(x)**2 * (3-2*clamp(x));
  const mix = (x,y,f) => x + (y-x)*f;

  // Sample the same cubic contour for the chase and the breaking wave. Keeping
  // the sample indices aligned lets the lip roll back over the air pocket.
  function sample(nodes,x,h) {
    for(let k=0;k<8;k++){
      const [ax,ay,ar,,out]=nodes[k], [dx,dy,dr,into]=nodes[k+1];
      const bx=ax+out*Math.cos(ar),by=ay+out*Math.sin(ar);
      const cx=dx-into*Math.cos(dr),cy=dy-into*Math.sin(dr);
      for(let j=0;j<steps+(k===7?1:0);j++){
        const u=j/steps,v=1-u,A=v*v*v,B=3*u*v*v,C=3*u*u*v,D=u*u*u;
        const n=k*steps+j;
        x[n]=A*ax+B*bx+C*cx+D*dx;
        h[n]=A*ay+B*by+C*cy+D*dy;
      }
    }
  }
  // Local to the ship, with the waterline at height 0 and the crown at 100.
  function breaker(points) {
    const x=new Float64Array(last+1), h=new Float64Array(last+1);
    sample(points.map(([a,b,angle,l,r])=>[a,b,angle*Math.PI/180,l,r]),x,h);
    return {x,h};
  }
  const curl=breaker([
    [-238,0,0,0,56],[-166,48,88,26,23],[-142,91,20,19,19],[-52,100,0,40,40],
    [29,93,-17,20,25],[62,47,-97,17,4],[6,39,-171,20,22],[-37,18,-90,12,16],[57,0,0,70,0]
  ]);
  const crash=breaker([
    [-222,0,0,0,54],[-145,45,65,21,21],[-111,83,31,17,23],[-30,100,0,31,35],
    [43,80,-44,17,28],[69,10,-87,23,4],[45,5,-177,13,9],[27,2,-90,2,2],[125,0,0,72,0]
  ]);
  const dome=breaker([
    [-199,0,0,0,51],[-122,42,49,22,20],[-79,80,31,18,24],[-11,100,0,25,24],
    [39,82,-38,17,15],[67,42,-66,15,12],[82,16,-42,10,9],[105,5,-14,8,11],[144,0,0,14,0]
  ]);

  class ChaseCrest {
    constructor() {
      this.nodes = shapes[0].map(() => new Float64Array(5));
      this.x = new Float64Array(last+1);
      this.h = new Float64Array(last+1);
      this.y = new Float64Array(last+1);
    }
    static proximity(gap) {
      // Four poses at 12, 8, 4 and 1 space(s). A final lean at actual contact.
      return gap>=4 ? Math.max(0,(12-gap)/4) : gap>=1 ? 2+(4-gap)/3 : 3+.15*clamp(1-gap);
    }
    static sinking(seconds) {
      // The leading edge drops first. The mass behind it keeps moving forward
      // before spreading out, losing height and rejoining the travelling swell.
      const t=seconds;
      return {
        close:ease(t/.39), lean:ease((t-.23)/.77),
        fall:ease((t-.97)/.32), round:ease((t-1.22)/.34),
        dive:ease((t-1.01)/.36), eyes:1-ease((t-.91)/.31),
        spread:ease((t-1.31)/1.17), settle:ease((t-1.46)/1.36),
        impact:t>=1.26, done:t>=2.82
      };
    }
    update({proximity, front, room, riseWidth=front, time, retreat=0, sinking=null, boatX, shipWidth, width}) {
      const pose = this.pose = mix(proximity,3.15,sinking?.close||0);
      const q = Math.min(3,pose), i = Math.min(2,Math.floor(q)), t = q-i;
      const scaleY = Math.min(room/peak, riseWidth/tip, 1.15);
      const scaleX = Math.min(scaleY*1.14,front/tip);
      const extra = (front-tip*scaleX)*(.32+.68*q/3);
      const advance = Math.max(0, pose-3)*64*scaleY;
      const breath = .016*Math.sin(time*1.41)+.009*Math.sin(time*2.12+.7);
      const height = scaleY*(1+breath)*(1-retreat);
      // Interpolate the anchors and both handles together, even across a skipped pose.
      for(let k=0;k<this.nodes.length;k++){
        const a=shapes[Math.max(0,i-1)][k],b=shapes[i][k],c=shapes[i+1][k],d=shapes[Math.min(3,i+2)][k];
        for(let j=0;j<5;j++)this.nodes[k][j]=b[j]+.5*t*(c[j]-a[j]+t*(2*a[j]-5*b[j]+4*c[j]-d[j]+t*(3*(b[j]-c[j])+d[j]-a[j])));
      }
      this.high = this.nodes[3][1]*height;
      sample(this.nodes,this.x,this.h);
      for(let n=0;n<=last;n++){
        const h=this.h[n]*=height;
        const sway=ease(h/Math.max(1,this.high))*(2.5*Math.sin(time*1.15)+1.2*Math.sin(h*.048-time*1.85));
        this.x[n]=extra+advance+(this.x[n]+sway)*scaleX;
      }
      if(sinking?.lean)this.breakOverShip(sinking,boatX,shipWidth,width);
      this.centre = this.x[crown];
      this.lipX = this.x[5*steps];
      this.end = this.x[last];
      this.growth = ease((pose-2.36)/.64)*(1-retreat)*(1-(sinking?.lean||0));
    }
    breakOverShip({lean,fall,round,spread,settle},boatX,shipWidth,width) {
      const unit=shipWidth*1.33;
      const left=Math.min(unit*(1+.32*spread),boatX/2.38)/100;
      const right=Math.min(unit*(1+.36*spread),(width-boatX)/1.44)/100;
      const lift=Math.max(this.high*1.08,shipWidth*1.55)*(1-.18*round)*(1-settle)**1.62/100;
      for(let i=0;i<=last;i++){
        const x=mix(mix(curl.x[i],crash.x[i],fall),dome.x[i],round);
        const h=mix(mix(curl.h[i],crash.h[i],fall),dome.h[i],round);
        this.x[i]=mix(this.x[i],boatX+x*(x<0?left:right),lean);
        this.h[i]=lean===1?h*lift:mix(this.h[i],h*lift,lean);
      }
      this.high=this.h[crown];
    }
    // One contour from the left shore to the right, with the same travelling
    // water at both feet. Reduce the swell at the top to preserve the outline.
    displace(base,surface,limit) {
      for(let n=0;n<=last;n++){
        const h=this.h[n], u=ease(h/Math.max(1,this.high));
        const y=base-h+(surface(this.x[n])-base)*(1-.59*u);
        this.y[n]=y<limit+9 ? limit+9*Math.exp((y-limit)/9-1) : y;
      }
    }
    // Get the two sides at one height in the undisturbed body. This keeps
    // the eyes inside the curl without making them jitter on small ripples.
    side(height,right) {
      let a=right?last:0, b=crown;
      while(Math.abs(b-a)>1){
        const m=(a+b)>>1;
        if(this.h[m]<height)a=m;else b=m;
      }
      return mix(this.x[a],this.x[b],clamp((height-this.h[a])/Math.max(.00001,this.h[b]-this.h[a])));
    }
    trace(ctx){
      for(let i=0;i<=last;i++)ctx.lineTo(this.x[i],this.y[i]);
    }
    drawTeeth(ctx,time) {
      if(!this.growth)return;
      // Follow the moving edge rather than a fixed row in screen space.
      for(const [t,length,angle] of teeth){
        const i=Math.round(t*steps), x=this.x[i], y=this.y[i];
        const dx=this.x[i+2]-this.x[i-2],dy=this.y[i+2]-this.y[i-2];
        const scale=this.high*this.growth;
        const radius=scale*.029/Math.max(.01,Math.hypot(dx,dy));
        const reach=scale*length*(1+.045*Math.sin(time*2.1+t*10));
        const tx=x+reach*Math.cos(angle),ty=y+reach*Math.sin(angle);
        const a=dx*radius,b=dy*radius;
        ctx.beginPath();
        ctx.moveTo(x-a,y-b);
        ctx.quadraticCurveTo(mix(x,tx,.44)-a*.27,mix(y,ty,.44)-b*.27,tx,ty);
        ctx.quadraticCurveTo(mix(x,tx,.44)+a*.43,mix(y,ty,.44)+b*.43,x+a,y+b);
        ctx.lineTo(x-2*b,y+2*a);
        ctx.closePath();ctx.fill();
      }
    }
  }
  if(typeof module!=='undefined')module.exports=ChaseCrest;
  else window.ChaseCrest=ChaseCrest;
})();
