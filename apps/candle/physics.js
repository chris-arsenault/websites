import { solve } from './plume.js';
import { Wax } from './wax.js';
import { feed } from './stock.js';
import { Flow } from './flow.js';
import { centre, floor, size } from './deposits.js';

const clamp = (x,low,high)=>Math.max(low,Math.min(x,high));
const reference = 1.75e-6;
export const gasStep = 1/60;
const fields = ['rate','feedback','heat','oxygen','co2','water','smoke','unburned','tip','speed','transit'];

// The flame crosses many gas cells before the melt front moves a single
// voxel. Interpolate steady inner flame solutions at the local supply.
function chemistry(f,rate,stock,library) {
  const index = clamp((rate/reference-.3)*10,0,12);
  const i = Math.min(11,Math.floor(index));
  const solution = n => library[n] ??= solve(reference*(.3+n*.1),stock);
  f.a = solution(i);
  f.b = solution(i+1);
  f.f = index-i;
  for(const key of fields) f[key] = f.a[key]+f.f*(f.b[key]-f.a[key]);
}

// Approximate the wax-filled core as a cylinder, with a radial
// conduction distance of half its radius (C/G = rho cp R² / 4k).
function heatWick(f,config,dt,wax) {
  const {density,cp,k}=wax.stock;
  const thermalTime=density*cp*(config.diameter*.0005)**2/(4*k);
  const transfer=-Math.expm1(-dt/thermalTime);
  f.wick.temperature+=transfer*(wax.wickTemperature(f)-f.wick.temperature);
}

// Track the fibre's remaining length, including the portion buried in
// wax. Only the exposed end chars. The burn-back law is empirical:
// longer, hotter tips reach more oxygen and oxidise faster.
function updateWick(f,config,dt,wax) {
  const w=f.wick;
  if (dt && f.lit) {
    const oxidation = .008*(f.heat/70)*(1.5/config.diameter)*f.air;
    w.end-=dt*oxidation*Math.exp(clamp((w.length-12)/2.5,-4,3));
  }
  w.length=Math.max(0,w.end-f.y);
  if(f.lit) w.charred=w.length;
  shapeWick(f,config.diameter,wax);
  // Place the vapour source relative to the burning end of the wick.
  f.source=f.y+w.rise-11;
  if(w.length<1) f.lit=false;
}

// Approximate a braid buckling under its own weight. The critical
// unsupported length scales as (EI / weight per length)^(1/3). The
// stiffness is an estimate for a warm wax-coated wick. Use arc length
// throughout, including fibre exposed by a neighbouring flame.
function shapeWick(f,diameter,wax) {
  const w=f.wick, stem=Math.max(0,w.length-8);
  const critical=10*(diameter/1.5)**(2/3);
  const load=Math.max(0,stem-critical)/w.radius;
  // The bending moment falls toward the free end. Once the fibre
  // hangs vertically its weight no longer increases the curvature.
  const curvature=-1.75*Math.expm1(-load*load)/w.radius;
  const u=Math.cos(w.azimuth), v=Math.sin(w.azimuth);
  const points=w.points??=[];
  points.length=0;
  let r=0, y=f.y, angle=0;
  for(let start=0;start<w.length;) {
    const end=Math.min(start+.6,start<stem ? stem : w.length);
    const ds=end-start;
    const bend=start<stem ? curvature*(1-start/w.length) : 1/w.radius;
    const next=Math.min(Math.PI,angle+ds*bend);
    const mid=(angle+next)/2;
    const length=next===angle ? ds : 2*ds*Math.sin((next-angle)/2)/(next-angle);
    let dr=length*Math.sin(mid), dy=length*Math.cos(mid);
    if(dy<0) {
      const x=f.x+(r+dr)*u, z=f.z+(r+dr)*v;
      const d=Math.hypot(x,z);
      const i=centre+Math.round(x)+size*(centre+Math.round(z));
      const base=d<14 ? 14 : d<=36 ? floor[i]+wax.plate.vol[i] : 0;
      const surface=Math.max(wax.at(x,z),Number.isFinite(base) ? base : 0);
      // Contact redirects the remaining length along the surface.
      if(y+dy<surface+diameter/2) {
        dy=clamp(surface+diameter/2-y,-ds,ds);
        dr=Math.sqrt(Math.max(0,ds*ds-dy*dy));
      }
    }
    r+=dr;
    y+=dy;
    angle=next;
    points.push({x:r*u,z:r*v,y:y-f.y,angle:Math.atan2(dr,dy),s:end});
    start=end;
  }
  w.dx=r*u;
  w.dz=r*v;
  w.rise=y-f.y;
  w.bent=curvature>0;
}

function usable(f) {
  return !f.spent && f.y>=18 && f.wick.length>=1 && f.wick.rise>0;
}

export class Simulation {
  constructor(config) {
    this.config = config;
    this.flow = new Flow();
    this.wax = new Wax(config);
    this.library = [];
    this.time = this.elapsed = this.pending = 0;
    this.strokes = [];
    this.fires = config.points.map(([x,z],id)=>{
      const y=this.wax.at(x,z);
      const radius={flat:6.8,square:8,round:10}[config.braid];
      const rings=this.wax.intake(x,z);
      const f={
        id,x,z,y,rings,contact:rings.slice(0,2).flat(),lit:true,cool:0,
        wick:{end:y+12,radius,temperature:20,azimuth:Math.PI/4},path:Array.from({length:72},()=>({x,z}))
      };
      updateWick(f,config,0,this.wax);
      this.flame(f,1);
      return f;
    });
    this.flow.sources(this.wax,this.fires,0);
  }

  get lit() { return this.fires.some(f=>f.lit); }
  get canLight() { return this.fires.some(usable); }
  total(key) { return this.fires.reduce((sum,f)=>f.lit ? sum+f[key] : sum,0); }

  relight() {
    this.flow = new Flow();
    this.strokes.length=0;
    for (const f of this.fires) {
      f.lit=usable(f);
      if (f.lit) {
        f.cool=0;
        this.flame(f,1);
      }
    }
    this.flow.sources(this.wax,this.fires,0);
  }

  fuelSupply(f) {
    const {wax,config} = this;
    const supply = feed(config,wax.stock,f.wick.temperature,f.wick.length);
    chemistry(f,supply*f.entrainment,wax.stock,this.library);
  }

  flame(f,dt) {
    const {flow,config,time} = this;
    const core = flow.sample(f.x,f.y+8,f.z);
    const wind = Math.hypot(core[0],core[2],Math.min(0,core[1]));
    // Blow-off when the cross-flow removes the hot gas from the wick
    // faster than it can ignite fresh vapour. Empirical stretch limit.
    if(wind>750*Math.sqrt(config.diameter/1.5)) {
      f.lit=false;
      f.cool=0;
      return;
    }
    const hot = core[3], rich = core[4];
    const tip=flow.sample(f.x+f.wick.dx,f.y+f.wick.rise,f.z+f.wick.dz);
    f.air=clamp(1-tip[5]/.232,0,1);
    let deficit=0;
    for(const side of [-1,1]) deficit+=flow.sample(f.x+6*side,f.y+9,f.z)[5]/2;
    const entrainment = clamp(1-.42*deficit/.232-.55*rich+.025*hot/1200,.55,1.03);
    const flicker = 1+.012*Math.sin(2.1*time)+.008*Math.sin(4.81*time)+.004*Math.sin(11.2*time);
    // The gas already in the reaction zone is replaced over the
    // transit time computed by the plume solver.
    const incoming=entrainment*flicker;
    if(f.transit) f.entrainment+=(incoming-f.entrainment)*-Math.expm1(-dt/f.transit);
    else f.entrainment=incoming;
    this.fuelSupply(f);
    // Follow the moving stream tube out from the curved wick. The axial
    // speed includes the inner buoyant jet and the outer vertical flow.
    let x=f.x, z=f.z;
    const response = 1-Math.exp(-dt*36);
    for (let h=4; h<f.path.length; h++) {
      const u = flow.sample(x,f.source+h,z);
      const axial = Math.max(130,f.a.rows[(h-4)*4].speed*1000+.35*u[1]);
      const adhere = clamp((h-4)/6,0,1);
      const curl=.080*Math.exp(-(h-4)/7);
      x+=curl*f.wick.dx+adhere*clamp(u[0]/axial,-1.25,1.25);
      z+=curl*f.wick.dz+adhere*clamp(u[2]/axial,-1,1);
      const sway=(h/42)**2*(.49*Math.sin(2.6*time)+.22*Math.sin(5.3*time));
      const p=f.path[h];
      p.x+=response*(x+sway-p.x);
      p.z+=response*(z-p.z);
    }
    f.hotX=f.path[12].x;
    f.hotZ=f.path[12].z;
    f.intercept=1/(1+((f.hotX-f.x)**2+(f.hotZ-f.z)**2)/230);
  }

  step(seconds,rate) {
    const dt = Math.min(seconds,gasStep);
    this.time+=seconds;
    for(const stroke of this.strokes) this.flow.gust(...stroke);
    this.strokes.length=0;
    for (const f of this.fires) {
      if(f.lit) this.flame(f,dt);
      else f.cool+=seconds;
    }
    // Time lapse applies to the burn and thermal mass. Keep gestures and
    // short-lived smoke on the wall clock at every playback speed.
    let remaining=seconds*(this.lit ? rate : 1);
    while(remaining>0) {
      // The wick exchanges heat even between bulk wax updates.
      const delta=Math.min(.75-this.pending,remaining);
      for(const f of this.fires) heatWick(f,this.config,delta,this.wax);
      remaining-=delta;
      this.pending+=delta;
      if(this.pending<.08) break;
      const tick=this.pending;
      this.pending=0;
      if(this.lit) this.elapsed+=tick;
      this.wax.step(tick,this.fires);
      // At high playback speeds the wick can heat up and start drawing
      // melt within one rendered frame. Re-evaluate supply on wax time.
      for(const f of this.fires) {
        f.y=this.wax.at(f.x,f.z);
        updateWick(f,this.config,tick,this.wax);
        if(f.lit) this.fuelSupply(f);
      }
    }
    this.flow.sources(this.wax,this.fires,dt);
    return dt;
  }
}
