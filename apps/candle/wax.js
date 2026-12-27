import { Material, mobile, irradiance } from './thermal.js';
import { Plate, Trail } from './deposits.js';
import { footprint, stocks } from './stock.js';

// A column contains 2 mm deep finite volumes of 1 mm² area. The free
// surface is a well-mixed liquid layer above the solid enthalpy grid.
export const N = 27, R = (N-1)/2, plane = N*N;
const layers = 34, depth = 2, base = 14;
const index = (x,z) => Math.round(x)+R + (Math.round(z)+R)*N;
const neighbours = [-1,1,-N,N];
const clamp = (n,a,b) => Math.max(a,Math.min(b,n));

// Natural convection and thermal radiation to a 20 °C room, W/mm².
export const roomLoss = T => 1e-6*(9*(T-20)+.9*5.67e-8*((T+273)**4-293**4));
// Voxel faces overstate the area of a wall. Averaged over direction, a
// stepped outline is 4/pi times as long as the outline it follows.
const wallArea = Math.PI/4;

export class Wax {
  constructor(config) {
    const stock = this.stock = stocks[config.stock];
    this.density = stock.density*1e-9; // kg per mm³
    this.material = new Material(stock);
    this.heat = new Float32Array(plane*layers);
    this.temp = new Float32Array(plane*layers);
    this.height = new Float64Array(plane);
    this.surface = new Float64Array(plane);
    this.liquid = new Float64Array(plane);
    this.flux = new Float64Array(plane);
    this.columns = [];
    this.edge = [];
    this.burned = this.time = 0;
    this.plate = new Plate(this.material);
    this.trails = [];
    this.temperature = 20;
    this.heat.fill(this.material.ambient);
    this.temp.fill(20);
    // Solid priming wax in the pores of each exposed 12 mm wick.
    // Estimate 65% void fraction and track the charge separately in mm³.
    const radius = config.diameter/2;
    this.charge = .65*Math.PI*radius**2*12;
    this.contact = 8*radius**2; // Gaussian contact area scale, mm²
    this.reserves = config.points.map(()=>this.charge);
    this.uptake = config.points.map(()=>0); // melt drawn in the last step, mm³
    for (let z=-R+1; z<R; z++) for (let x=-R+1; x<R; x++) {
      if (!footprint(config,x,z)) continue;
      const i = index(x,z);
      this.columns.push({i,x,z});
      this.height[i] = 78;
    }
    for (const c of this.columns) {
      if (neighbours.some(d=>!this.height[c.i+d])) this.edge.push(c);
    }
    this.updateSurface();
    this.initial = this.volume();
  }

  updateSurface() {
    for (const {i} of this.columns) this.surface[i] = this.height[i]+this.liquid[i];
  }
  at(x,z) { return Math.abs(x)>=R || Math.abs(z)>=R ? 0 : this.surface[index(x,z)]; }
  volume() {
    return this.columns.reduce((sum,{i})=>sum+this.height[i]-base+this.liquid[i],0)
      + this.reserves.reduce((sum,v)=>sum+v,0);
  }
  get hasPool() { return this.liquid.some((depth,i)=>this.height[i]+depth>this.height[i]); }
  wickTemperature(f) {
    // Average the surface touching the wick so exposing a new cold
    // voxel under its centre cannot abruptly chill the entire wick.
    let total=0;
    for (const i of f.contact) {
      const k=Math.max(0,Math.ceil((this.height[i]-base)/depth)-1);
      total+=this.liquid[i]>0 ? this.temperature : this.material.temperature(this.heat[i+k*plane]);
    }
    return total/f.contact.length;
  }
  // Heat absorbed from the outside film goes into the adjoining voxel.
  wall(i,y) {
    if(y<base || y>=this.height[i]) return null;
    const k=Math.floor((y-base)/depth), j=i+k*plane;
    const volume=Math.min(depth,this.height[i]-base-k*depth);
    return {j,volume,distance:.5,T:this.material.temperature(this.heat[j])};
  }

  // Thermal diffusion between all six neighbouring faces. Each face
  // passes the same heat out of one cell and into the other, including
  // partly filled cells at the melt front. Bare wall loses heat to air.
  conduct(dt) {
    const {heat,temp,height,stock:s} = this;
    const fusion=this.material.fusion, k0=s.k*.001;
    // Conductance between stacked cells per unit k, for the volume of
    // the upper one. Its limit keeps a vanishing cell stable.
    const stacked=v=>Math.min(2/(v+depth),4*v);
    for (const {i} of this.columns) {
      const end = i+plane*Math.ceil((height[i]-base)/depth);
      for (let j=i; j<end; j+=plane)
        temp[j] = this.material.temperature(heat[j]);
    }
    for (const {i} of this.columns) {
      for (let k=0; k*depth<height[i]-base; k++) {
        const j=i+k*plane, T=temp[j], y=base+k*depth;
        const volume=Math.min(depth,height[i]-y);
        let flux = 0, bare = 0;
        for (let n=0; n<4; n++) {
          const d = neighbours[n];
          const shared = clamp(height[i+d]-y,0,volume);
          if (shared) flux += shared*(temp[j+d]-T);
          bare += volume-shared;
        }
        if (k) flux += stacked(volume)*(temp[j-plane]-T);
        const above=height[i]-y-depth;
        if (above>0) flux += stacked(Math.min(depth,above))*(temp[j+plane]-T);
        heat[j] += dt*(k0*flux-bare*wallArea*roomLoss(T))/(volume*fusion);
      }
    }
  }

  step(dt, fires) {
    const {stock:s, height, liquid, density, heat} = this;
    this.time += dt;
    this.conduct(dt);
    const m=this.material;
    const charge=m.liquidHeat(this.temperature);
    let free=0, energy=0;
    for (const {i,x,z} of this.columns) {
      let power = 0, contact = 0, side = 0;
      for (const f of fires) {
        if (!f.lit) continue;
        // Local heat transfer from the burning wick. Spread a small
        // fraction of its heat over the contact area. Liquid separates
        // the wick from the solid front as the pool deepens.
        const r2 = (x-f.x)**2+(z-f.z)**2;
        if (r2<64) contact += .016*f.heat*Math.exp(-r2/this.contact)/(this.contact*Math.PI*(1+liquid[i]*4));
        const dx = x-f.hotX, dz = z-f.hotZ;
        // Project radiative feedback over the actual footprint. A tilted
        // plume moves the hot spot and reduces the intercepted flux.
        const y=this.surface[i], source=f.y+10, h=source-y;
        const r2hot=dx*dx+dz*dz;
        power+=irradiance(f,h,r2hot);
        // Integrate the same source over the exposed vertical faces.
        // A tall rim intercepts heat along its inner wall even when
        // the flame is below its top. Collapse melt into this column.
        for (const d of neighbours) {
          const toward=Math.sign(d)*(Math.abs(d)===1 ? -dx : -dz);
          if(toward<=0 || !height[i+d]) continue;
          const bottom=Math.max(f.y,this.surface[i+d]);
          if(bottom>=y) continue;
          const b=source-bottom;
          side+=f.feedback*f.intercept/1.95*toward/r2hot*
            (b/Math.sqrt(r2hot+b*b)-h/Math.sqrt(r2hot+h*h));
        }
      }
      // The liquid layer intercepts a fraction of the incident light.
      // A vanishing film must approach the dry boundary continuously.
      const film=liquid[i];
      const coverage=-Math.expm1(-film/.1);
      const dry=height[i]>base ? this.temp[i+(Math.ceil((height[i]-base)/depth)-1)*plane] : 20;
      const T=dry+coverage*(this.temperature-dry);
      const loss=roomLoss(T);
      // A colder newly exposed voxel can draw latent heat out of the
      // last film. Limit the exchange to the energy actually present.
      const conduction=(this.temperature-dry)*s.k*.001/(film+.9);
      const toPool=Math.max(-film*charge*m.fusion/dt,coverage*(power-loss-conduction));
      const toSolid=power-loss-toPool+side;
      energy+=film*charge+dt*toPool/m.fusion;
      // A partially melted cell retains its latent heat until the front
      // reaches the exposed surface. Move mobile melt into the pool.
      if (height[i]>base) {
        const k = Math.ceil((height[i]-base)/depth)-1;
        const j = i+k*plane;
        const mass = height[i]-base-k*depth;
        const e=mass*heat[j]+dt*(contact+toSolid)/m.fusion;
        const amount=mobile(mass,e);
        heat[j]=amount>0 ? 0 : e/mass;
        if(amount>0) {
          energy+=e;
          height[i]=Math.max(base,height[i]-amount);
          liquid[i]+=amount;
        }
      }
      free += liquid[i];
    }
    // The wick burns its priming charge until capillary uptake from
    // the melt can sustain it. Surplus uptake replenishes the charge.
    this.uptake.fill(0);
    for (const f of fires) {
      if (!f.lit) continue;
      const demand = f.rate*dt/density;
      let need = demand + (this.charge-this.reserves[f.id]);
      let uptake = 0;
      // Draw evenly at equal distances from the wick. Emptying the
      // first cell in a ring first makes the melt follow storage order.
      for (const ring of f.rings) {
        let supply=0;
        for (const i of ring) supply+=liquid[i];
        if(!supply) continue;
        const take=Math.min(need,supply);
        for (const i of ring) liquid[i]*=1-take/supply;
        uptake+=take;
        need-=take;
        if(need<=0) break;
      }
      if(free>0) energy-=uptake*energy/free;
      free -= uptake;
      this.uptake[f.id] = uptake;
      const available = this.reserves[f.id]+uptake;
      this.burned += Math.min(available,demand);
      this.reserves[f.id] = Math.max(0,available-demand);
      if (available<demand || this.at(f.x,f.z)<18) {
        f.lit=false;
        f.spent=true;
      }
    }
    this.temperature=free>0 ? m.temperature(Math.max(1,energy/free)) : 20;
    if(energy<free && free>0) {
      const freeze=1-mobile(free,energy)/free;
      for (const {i} of this.columns) {
        const amount = Math.min(liquid[i]*freeze,base+depth*layers-height[i]);
        if (amount<=0) continue;
        const start=Math.floor((height[i]-base)/depth);
        const old=height[i];
        height[i]+=amount;
        liquid[i]-=amount;
        for(let k=start; k*depth<height[i]-base; k++) {
          const bottom=base+k*depth, j=i+k*plane;
          const v=Math.min(depth,height[i]-bottom), prior=Math.max(0,old-bottom);
          heat[j]=(prior*heat[j]+(v-prior)*Math.min(0,energy/free))/v;
        }
      }
    }

    this.runoff(dt,fires);
    if (!this.hasPool) this.temperature=20;
  }

  intake(x,z) {
    const rings=[];
    for(const c of this.columns) {
      const r2=(c.x-x)**2+(c.z-z)**2;
      if(r2<25) (rings[r2]??=[]).push(c.i);
    }
    return rings.filter(Boolean);
  }

  runoff(dt,fires=[]) {
    const {stock:s,liquid,height,flux}=this;
    const mobility=this.material.mobility(this.temperature);
    // Compute all face fluxes from the same surface before moving any
    // liquid. Up to four neighbours can draw from each cell in a pass.
    const passes=10, relax=Math.min(.25,dt*9/s.viscosity);
    for(let n=0;n<passes;n++) {
      flux.fill(0);
      for(const {i} of this.columns) {
        for(let d=1;d<=N;d*=N) {
          const j=i+d;
          if(!height[j]) continue;
          const head=height[i]+liquid[i]-height[j]-liquid[j];
          const transfer=clamp(head*relax,-liquid[j]*.25,liquid[i]*.25);
          flux[i]-=transfer;
          flux[j]+=transfer;
        }
      }
      for(const {i} of this.columns) liquid[i]+=flux[i];
      // Feed a spill from the edge cell as neighbours refill it. A
      // wet connection alone cannot pull wax across an entire pool.
      for(const edge of this.edge) {
        const i=edge.i;
        if(!liquid[i]) continue;
        const y=Math.floor(height[i]+liquid[i]);
        const wet=edge.trail?.energy[y]>0;
        const amount=this.material.discharge(liquid[i],1,1,wet,dt/passes,mobility);
        if(!amount) continue;
        liquid[i]-=amount;
        if(!edge.trail) {
          edge.trail=new Trail(edge,this.material);
          this.trails.push(edge.trail);
        }
        edge.trail.inflow+=amount;
      }
    }
    this.updateSurface();
    if(!this.trails.length) return;
    for(const trail of this.trails) {
      trail.step(dt,this,trail.inflow,fires);
      trail.inflow=0;
    }
    this.plate.step(dt,fires);
  }
}
