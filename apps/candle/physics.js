import { solve } from './plume.js';
import { Wax } from './wax.js';
import { feed } from './stock.js';
import { Flow } from './flow.js';

const clamp = (x,low,high)=>Math.max(low,Math.min(x,high));
const reference = 1.75e-6;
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

export class Simulation {
  constructor(config) {
    this.config = config;
    this.flow = new Flow();
    this.wax = new Wax(config);
    this.library = [];
    this.time = this.elapsed = this.pending = 0;
    this.strokes = [];
    this.fires = config.points.map(([x,z],id)=>({
      id,x,z,y:this.wax.at(x,z),intake:this.wax.intake(x,z),lit:true,cool:0,
      path:Array.from({length:72},()=>({x,z}))
    }));
    for (const fire of this.fires) this.flame(fire,1);
    this.flow.sources(this.wax,this.fires,0);
  }

  get lit() { return this.fires.some(f=>f.lit); }
  get canLight() { return this.fires.some(f=>!f.spent && f.y>=18); }
  total(key) { return this.fires.reduce((sum,f)=>f.lit ? sum+f[key] : sum,0); }

  relight() {
    this.flow = new Flow();
    this.strokes.length=0;
    for (const f of this.fires) {
      f.lit = !f.spent && f.y>=18;
      if (f.lit) {
        f.cool=0;
        this.flame(f,1);
      }
    }
    this.flow.sources(this.wax,this.fires,0);
  }

  fuelSupply(f) {
    const {wax,config} = this;
    const supply = feed(config,wax.stock,wax.wickTemperature(f));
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
    let deficit=0;
    for(const side of [-1,1]) deficit+=flow.sample(f.x+6*side,f.y+9,f.z)[5]/2;
    const entrainment = clamp(1-.42*deficit/.232-.55*rich+.025*hot/1200,.55,1.03);
    const flicker = 1+.012*Math.sin(2.1*time)+.008*Math.sin(4.81*time)+.004*Math.sin(11.2*time);
    f.entrainment = entrainment*flicker;
    this.fuelSupply(f);
    // Follow the moving stream tube out from the curved wick. The axial
    // speed includes the inner buoyant jet and the outer vertical flow.
    let x=f.x, z=f.z;
    const response = 1-Math.exp(-dt*36);
    for (let h=4; h<f.path.length; h++) {
      const u = flow.sample(x,f.y+h,z);
      const axial = Math.max(130,f.a.rows[(h-4)*4].speed*1000+.35*u[1]);
      const adhere = clamp((h-4)/6,0,1);
      x+=.32*Math.exp(-(h-4)/7)+adhere*clamp(u[0]/axial,-1.25,1.25);
      z+=adhere*clamp(u[2]/axial,-1,1);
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
    const dt = Math.min(seconds,.025);
    this.time+=seconds;
    for(const stroke of this.strokes) this.flow.gust(...stroke);
    this.strokes.length=0;
    for (const f of this.fires) {
      if(f.lit) this.flame(f,dt);
      else f.cool+=seconds;
    }
    // Time lapse applies to the burn and thermal mass. Keep gestures and
    // short-lived smoke on the wall clock at every playback speed.
    this.pending+=seconds*(this.lit ? rate : 1);
    while(this.pending>=.08) {
      const tick=Math.min(.75,this.pending);
      this.pending-=tick;
      if(this.lit) this.elapsed+=tick;
      this.wax.step(tick,this.fires);
      // At high playback speeds the wick can heat up and start drawing
      // melt within one rendered frame. Re-evaluate supply on wax time.
      for(const f of this.fires) {
        f.y=this.wax.at(f.x,f.z);
        if(f.lit) this.fuelSupply(f);
      }
    }
    this.flow.sources(this.wax,this.fires,dt);
    return dt;
  }
}
