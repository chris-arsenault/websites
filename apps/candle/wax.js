import { footprint, stocks } from './stock.js';

// A column contains 2 mm deep finite volumes of 1 mm² area. Store
// specific enthalpy as an equivalent temperature, including the latent
// interval at the melt point. Mobile liquid is a free surface above it.
export const N = 27, R = (N-1)/2, plane = N*N;
const layers = 34, depth = 2, base = 14;
const index = (x,z) => Math.round(x)+R + (Math.round(z)+R)*N;
const neighbours = [-1,1,-N,N];
const clamp = (n,a,b) => Math.max(a,Math.min(b,n));

export class Wax {
  constructor(config) {
    const stock = this.stock = stocks[config.stock];
    this.density = stock.density*1e-9; // kg per mm³
    this.latent = stock.latent/stock.cp;
    this.heat = new Float32Array(plane*layers);
    this.temp = new Float32Array(plane*layers);
    this.height = new Float64Array(plane);
    this.surface = new Float64Array(plane);
    this.liquid = new Float64Array(plane);
    this.columns = [];
    this.edge = [];
    this.dish = this.burned = this.time = 0;
    this.trails = [];
    this.temperature = 20;
    this.heat.fill(20);
    this.temp.fill(20);
    // Solid priming wax in the pores of each exposed 12 mm wick.
    // Estimate 65% void fraction and track the charge separately in mm³.
    const radius = config.diameter/2;
    this.charge = .65*Math.PI*radius**2*12;
    this.contact = 8*radius**2; // Gaussian contact area scale, mm²
    this.reserves = config.points.map(()=>this.charge);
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
  get hasPool() { return this.liquid.some(depth=>depth>0); }
  wickTemperature(f) {
    // Average the surface touching the wick so exposing a new cold
    // voxel under its centre cannot abruptly chill the entire wick.
    let total=0;
    const count=Math.min(f.intake.length,5);
    for (let n=0; n<count; n++) {
      const i=f.intake[n];
      const k=Math.max(0,Math.ceil((this.height[i]-base)/depth)-1);
      total+=this.liquid[i]>0 ? this.temperature : Math.min(this.stock.melt,this.heat[i+k*plane]);
    }
    return total/count;
  }
  phase(i,k) {
    if (base+depth*k >= this.height[i]) return 0;
    return clamp((this.heat[i+k*plane]-this.stock.melt)/this.latent,0,1);
  }

  // Thermal diffusion between all six neighbouring faces. A substep
  // keeps the explicit conduction stencil inside its stability bound.
  conduct(dt) {
    const {heat,temp,height,stock:s} = this;
    const alpha = s.k/(s.density*s.cp)*1e6;
    for (const {i} of this.columns) {
      const end = i+plane*Math.ceil((height[i]-base)/depth);
      for (let j=i; j<end; j+=plane)
        temp[j] = Math.min(s.melt,heat[j]);
    }
    for (const {i} of this.columns) {
      for (let k=0; k*depth<height[i]-base; k++) {
        const j=i+k*plane, T=temp[j], y=base+k*depth;
        let flux = 0;
        for (let n=0; n<4; n++) {
          const d = neighbours[n];
          flux += height[i+d]>y ? temp[j+d]-T : .014*(20-T);
        }
        if (k) flux += (temp[j-plane]-T)/4;
        if (y+depth<height[i]) flux += (temp[j+plane]-T)/4;
        heat[j] += dt*alpha*flux;
      }
    }
  }

  step(dt, fires) {
    const {stock:s, height, liquid, density, heat} = this;
    this.time += dt;
    this.conduct(dt);
    let free = 0, net = 0, melted = 0;
    for (const {i,x,z} of this.columns) {
      let power = 0, contact = 0;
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
        const rise = Math.max(0,this.surface[i]-f.y);
        const h = Math.max(7,10-rise);
        const wall = clamp((rise-1)*.43,0,3);
        power += f.feedback*f.intercept*(.78+wall*.48)*h/(1.95*(dx*dx+dz*dz+h*h)**1.5);
      }
      const water = liquid[i];
      const T = water>0 ? this.temperature :
        height[i]>base ? this.temp[i+(Math.ceil((height[i]-base)/depth)-1)*plane] : 20;
      const loss = 1e-6*(9*(T-20)+.9*5.67e-8*((T+273)**4-293**4));
      const toSolid = water>0 ? Math.max(0,this.temperature-s.melt)*s.k*.001/(water+.9) : power-loss;
      if (water>0) net += power-loss-toSolid;
      // A partially melted cell retains its latent heat until the front
      // reaches the exposed surface. Move mobile melt into the pool.
      if (height[i]>base) {
        const k = Math.ceil((height[i]-base)/depth)-1;
        const j = i+k*plane;
        const mass = height[i]-base-k*depth;
        heat[j] += dt*(contact+toSolid)/(density*s.cp*mass);
        const amount = mass*this.phase(i,k);
        if (amount>0) {
          net += Math.max(0,heat[j]-s.melt-this.latent)*mass*density*s.cp/dt;
          heat[j] = s.melt;
          height[i] = Math.max(base,height[i]-amount);
          liquid[i] += amount;
          melted += amount;
        }
      }
      free += liquid[i];
    }
    // The wick burns its priming charge until capillary uptake from
    // the melt can sustain it. Surplus uptake replenishes the charge.
    for (const f of fires) {
      if (!f.lit) continue;
      const demand = f.rate*dt/density;
      let need = demand + (this.charge-this.reserves[f.id]);
      let uptake = 0;
      for (const i of f.intake) {
        const take = Math.min(need,liquid[i]);
        liquid[i] -= take;
        need -= take;
        uptake += take;
        if (need<=0) break;
      }
      free -= uptake;
      const available = this.reserves[f.id]+uptake;
      this.burned += Math.min(available,demand);
      this.reserves[f.id] = Math.max(0,available-demand);
      if (available<demand || this.at(f.x,f.z)<18) {
        f.lit=false;
        f.spent=true;
      }
    }
    const capacity = Math.max(25,free)*density*s.liquidCp;
    const sensible = Math.max(0,this.temperature-s.melt)*Math.max(0,capacity-melted*density*s.liquidCp)+net*dt;
    this.temperature = s.melt + clamp(sensible/capacity,0,52);
    if (sensible<0 && free>0) {
      const freeze = Math.min(1,-sensible/(free*density*s.latent));
      for (const {i} of this.columns) {
        const amount = Math.min(liquid[i]*freeze,base+depth*layers-height[i]);
        if (amount<=0) continue;
        const start = Math.floor((height[i]-base)/depth);
        height[i]+=amount;
        liquid[i]-=amount;
        for(let k=start; k*depth<height[i]-base; k++) heat[i+k*plane]=s.melt;
      }
    }

    // Shallow gravity flow with a no-flux solid boundary. Sweeping in
    // alternate directions lets separate basins meet when a ridge melts.
    const relax = Math.min(.5,dt*18/s.viscosity);
    for (let n=0;n<5;n++) {
      const sign = n%2===0 ? 1 : -1;
      for (const {i} of this.columns) {
        for (let d=sign; Math.abs(d)<=N; d*=N) {
          const j=i+d;
          if (!height[j]) continue;
          const transfer = clamp((height[i]+liquid[i]-height[j]-liquid[j])*relax,-liquid[j],liquid[i]);
          liquid[i] -= transfer;
          liquid[j] += transfer;
        }
      }
    }
    this.updateSurface();
    this.runoff(dt);
    if (!this.hasPool) this.temperature=20;
  }

  intake(x,z) {
    return this.columns.filter(c=>Math.hypot(c.x-x,c.z-z)<5)
      .sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z)).map(c=>c.i);
  }

  runoff(dt) {
    const {stock:s,liquid,height} = this;
    const pin = .15*s.tension/.025;
    const lip = this.edge.reduce((a,b)=>liquid[b.i]>liquid[a.i]?b:a);
    if (liquid[lip.i] > pin && !this.channel) {
      // A spill only drains the connected basin above its sill.
      const intake=[lip.i], visited=new Set(intake);
      for(const i of intake) for (const d of neighbours) {
        const j=i+d;
        if(liquid[j]>0 && !visited.has(j)) {
          visited.add(j);
          intake.push(j);
        }
      }
      this.channel = { ...lip, intake, origin:this.surface[lip.i],
        height:this.surface[lip.i],film:.42*s.viscosity/5,bead:0,volume:0,wet:1,dish:0 };
      this.trails.push(this.channel);
    }
    const run = this.channel;
    if (run) {
      const viscosity = s.viscosity*.001*Math.exp(2400*(1/(273+this.temperature)-1/(296+s.melt)));
      // Gravity-driven laminar film. Contact angle hysteresis pins the
      // lip again once the available liquid no longer feeds the film.
      const thickness = Math.min(.2,liquid[run.i]*1.8);
      const rate = s.liquid*9.81*(thickness*.001)**3*.0016/(3*viscosity)*1e9;
      const sill = height[run.i]+pin*.37;
      const available = i=>Math.min(liquid[i],Math.max(0,this.surface[i]-sill));
      let supply = 0;
      for (const i of run.intake) supply+=available(i);
      const fraction = supply>0 ? Math.min(1,rate*dt/supply) : 0;
      for (const i of run.intake) liquid[i]-=fraction*available(i);
      run.volume+=fraction*supply;
      const head = 8*s.tension/.025;
      run.height = Math.max(3.6,run.origin-Math.max(0,run.volume-head)/run.film);
      const film = (run.origin-run.height)*run.film;
      run.bead = Math.min(head,Math.max(0,run.volume-film));
      if (run.height<=3.6) {
        this.dish += run.volume-film-run.dish;
        run.dish = run.volume-film;
        run.bead = 0;
      }
      if (supply<=rate*dt || liquid[run.i]<=pin*.37) {
        delete run.intake;
        this.channel = null;
      }
      this.updateSurface();
    }
    for (const trail of this.trails) {
      if (trail!==run) trail.wet *= Math.exp(-dt/12);
      // The receding rim reclaims solidified wax on its way down.
      const cut = Math.min(trail.origin-trail.height,Math.max(0,trail.origin-this.surface[trail.i]));
      if ((trail!==this.channel || trail.height<trail.origin) && this.surface[trail.i]<trail.origin) {
        const reclaimed = this.surface[trail.i]<=trail.height
          ? trail.volume-trail.dish : cut*trail.film;
        trail.volume -= reclaimed;
        trail.origin -= cut;
        liquid[trail.i] += reclaimed;
      }
      trail.onWall = trail.volume-trail.dish;
    }
    this.trails=this.trails.filter(t=>t===this.channel || t.volume>0);
    this.updateSurface();
  }
}
