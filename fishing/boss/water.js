(() => {
  'use strict';
  const tau = 2 * Math.PI;
  const step = 1 / 120;

  // Long swells disperse with wavelength. Each group can build up or cancel locally.
  // Wavelength, amplitude, phase and direction relative to the water (+1 goes left).
  const swells = [
    [493, 13.6,  .85,  1],
    [307,  7.8, 3.57,  1],
    [226,  4.5, 1.63, -1],
    [675,  4.7, 5.29, -1],
    [157,  2.6, 4.30,  1]
  ];

  function sample(field, at) {
    at=Math.max(1,Math.min(field.length-3,at));
    const index = Math.floor(at), t = at - index;
    const a=field[index-1], b=field[index], c=field[index+1], d=field[index+2];
    return b + .5*t*((c-a)+t*((2*a-5*b+4*c-d)+t*(3*(b-c)+d-a)));
  }

  class OceanSurface {
    constructor() {
      this.clock = 0;
      this.seed = 7919; // independent of gameplay and particle emission
      this.pending = 0;
      this.pressures = [];
    }
    random() {
      this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;
      return this.seed/4294967296;
    }
    resize(width, scale) {
      if (!width || (width === this.width && scale === this.scale)) return;
      this.width = width;
      this.scale = scale;
      this.span = Math.max(.56,Math.min(1.14,width/1000));
      this.dx = 4.4*scale;
      this.c = 78*Math.sqrt(this.span);
      // In the boat's frame even the returning ripples trail behind the bow.
      this.current = 102*Math.sqrt(this.span);
      this.offset = 0;
      this.pad = Math.ceil(175*scale/this.dx);
      const n = Math.ceil(width/this.dx)+2*this.pad+1;
      this.height = new Float32Array(n);
      this.velocity = new Float32Array(n);
      this.force = new Float32Array(n);
      this.long = new Float32Array(n);
      this.line = new Float32Array(n);
      this.damping = new Float32Array(n);
      for(let i=0;i<n;i++) {
        const edge = Math.max(0,1-Math.min(i,n-1-i)/this.pad);
        this.damping[i] = Math.exp(-(1.58+12*edge*edge)*step);
      }
      this.modes = [];
      for(const [length,amp,phase,direction] of swells) {
        for(const [ratio,weight,offset] of [[1,.81,0],[.73,.29,2.3],[1.32,.23,-1.7]]) {
          const k = tau*ratio/(length*this.span);
          const omega = this.current*k + direction*Math.sqrt(72*k);
          const sin = new Float32Array(n), cos = new Float32Array(n);
          for(let i=0;i<n;i++) {
            const angle=k*(i-this.pad)*this.dx + phase + offset;
            sin[i]=Math.sin(angle)*amp*weight*scale;
            cos[i]=Math.cos(angle)*amp*weight*scale;
          }
          this.modes.push({omega,sin,cos});
        }
      }
      this.pressures.length=0;
      this.nextGust=this.nextCrown=this.clock;
      this.pending=0;
    }

    // A pressure pulse lifts the centre and lowers the shoulders by the same volume.
    // Once its short impulse is spent, only the water's velocity and tension remain.
    disturb(x, radius, lift, duration) {
      const centre=this.pad+this.offset+x/this.dx;
      const sigma=radius/this.dx;
      const first=Math.max(1,Math.floor(centre-4*sigma));
      const last=Math.min(this.height.length-2,Math.ceil(centre+4*sigma));
      if(first>last)return;
      const profile=new Float32Array(last-first+1);
      const impulse=3.94*this.c*lift/radius;
      for(let i=first;i<=last;i++) {
        const q=((i-centre)/sigma)**2;
        profile[i-first]=impulse*(q-1)*Math.exp(-q*.5);
      }
      this.pressures.push({first,profile,duration,age:0});
    }

    simulate(crown, strength) {
      this.clock+=step;
      const {height:h,velocity:v,force,damping}=this;
      // Move the simulation grid with the current. Recycle a column only when
      // it exits, so pressure, velocity and height travel together without smearing.
      this.offset+=this.current*step/this.dx;
      if(this.offset>=1){
        this.offset-=1;
        h.copyWithin(1,2);
        v.copyWithin(1,2);
        for(const p of this.pressures)p.first--;
      }
      if(this.clock>=this.nextGust) {
        const r=(18+this.random()*15)*this.scale;
        const x=this.random()*(this.width+2*r)-r;
        const lift=(3.4+this.random()*3.95)*(this.random()<.32?-1:1);
        this.disturb(x,r,lift*this.scale,.30+this.random()*.21);
        this.nextGust=this.clock+(.18+this.random()*.28)*Math.min(1.65,1030*this.scale/this.width);
      }
      if(this.clock>=this.nextCrown) {
        const x=crown+(this.random()-.5)*95*this.scale;
        if(strength>0)this.disturb(x,(24+this.random()*12)*this.scale,(6+this.random()*5)*this.scale*strength,.51);
        this.nextCrown=this.clock+1.29+this.random()*1.44;
      }
      for(let i=this.pressures.length-1;i>=0;i--) {
        const p=this.pressures[i];
        const f=2*step/p.duration*Math.sin(Math.PI*p.age/p.duration)**2;
        for(let j=Math.max(0,1-p.first);j<p.profile.length;j++)v[p.first+j]+=f*p.profile[j];
        p.age+=step;
        if(p.age>=p.duration)this.pressures.splice(i,1);
      }
      // Fixed-step damped wave equation with a little viscosity and absorbing ends.
      const k=step*(this.c/this.dx)**2;
      for(let i=1;i<h.length-1;i++) {
        force[i]=k*(h[i-1]+h[i+1]-2*h[i])+.025*(v[i-1]+v[i+1]-2*v[i]);
      }
      for(let i=1;i<h.length-1;i++) {
        v[i]=(v[i]+force[i])*damping[i];
        h[i]+=step*v[i];
      }
    }

    advance(dt, crown, strength) {
      this.pending+=dt;
      while(this.pending+1e-10>=step){
        this.simulate(crown,strength);
        this.pending-=step;
      }
      const {long,line,height,velocity}=this;
      long.fill(0);
      for(const mode of this.modes) {
        const phase=mode.omega*(this.clock+this.pending);
        const s=Math.sin(phase), c=Math.cos(phase);
        for(let i=0;i<long.length;i++)long[i]+=mode.sin[i]*c+mode.cos[i]*s;
      }
      const drift=this.offset+this.current*this.pending/this.dx;
      for(let i=0;i<long.length;i++) {
        // Reserve headroom for ripples even in the deepest part of a trough.
        // Saturating the sum instead would iron out everything at the same time.
        const limit=(long[i]>0?18.5:30)*this.scale;
        const swell=limit*Math.tanh(long[i]/limit);
        const ripple=sample(height,i+drift)+sample(velocity,i+drift)*this.pending;
        const room=ripple>0 ? 21*this.scale-swell : 34*this.scale+swell;
        line[i]=swell+room*Math.tanh(ripple/room);
      }
    }
    at(x) { return sample(this.line,this.pad+x/this.dx); }
    swellAt(x) { return sample(this.long,this.pad+x/this.dx); }
  }
  if(typeof module!=='undefined')module.exports=OceanSurface;
  else window.OceanSurface=OceanSurface;
})();
