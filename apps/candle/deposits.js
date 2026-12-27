// Cross-section shared with the brass renderer, from the rim to the socket.
export const bowl = [
  [36,8.55],[35.7,8.18],[35.5,7.55],[33,5.85],[30,4.7],
  [26,3.7],[21,3.15],[17,3.1],[15,3.4],[14,3.92]
];
export const size=75, centre=(size-1)/2;
export const floor=new Float64Array(size*size).fill(Infinity);
const basin=[];
for(let i=0;i<floor.length;i++) {
  const r=Math.hypot(i%size-centre,Math.floor(i/size)-centre);
  if(r<14 || r>36) continue;
  for(let j=1;j<bowl.length;j++) {
    const [a,h]=bowl[j-1], [b,k]=bowl[j];
    if(r<b) continue;
    floor[i]=h+(k-h)*(a-r)/(a-b);
    basin.push(i);
    break;
  }
}

// Solid-equivalent mm³. Energy is relative to frozen wax at its melt
// point and divided by the latent heat per mm³. Thus 0 < E < V is a
// mixture containing E mm³ of mobile liquid. Fresh hot wax can remelt it.
class Film {
  constructor(count) {
    this.vol=new Float64Array(count);
    this.energy=new Float64Array(count);
  }

  cool(i,dt,s,conductance) {
    const v=this.vol[i], e=this.energy[i];
    if(e<=0) return;
    // The frozen layer insulates the mobile film from the colder
    // substrate. Resolve heat loss through both resistances in series.
    const frozen=Math.max(0,v-e);
    const resistance=1/conductance+frozen*.001/s.k;
    const temperature=s.melt+s.latent*Math.max(0,e-v)/(s.liquidCp*v);
    const loss=dt*(temperature-20)*1e3/(resistance*s.density*s.latent);
    this.energy[i]=Math.max(0,e-loss);
  }

  move(i,to,j,amount) {
    // Emptying a cell transfers its entire heat content, including
    // superheat. Leaving a rounding residual here can heat an empty cell.
    const heat=amount===this.vol[i] ? this.energy[i]
      : amount*Math.max(1,this.energy[i]/this.vol[i]);
    this.vol[i]-=amount;
    this.energy[i]-=heat;
    to.vol[j]+=amount;
    to.energy[j]+=heat;
  }
}

// A vertical 1 mm mesh per drainage path. Solid deposits remain attached
// at their world height. Later spills at this outlet traverse the same film.
export class Trail extends Film {
  constructor({x,z,i}) {
    super(84);
    this.x=x;
    this.z=z;
    this.i=i;
    this.inflow=0;
    const angle=Math.atan2(x,z);
    this.outlet=centre+Math.round(16*Math.sin(angle))+
      size*(centre+Math.round(16*Math.cos(angle)));
  }

  step(dt,wax,inflow) {
    const {stock:s,surface,liquid,plate}=wax;
    const top=Math.floor(surface[this.i]);
    // Wax above the receding lip is returned to the melt.
    for(let y=top+1;y<this.vol.length;y++) {
      if(!this.vol[y]) continue;
      liquid[this.i]+=this.vol[y];
      this.vol[y]=this.energy[y]=0;
    }
    if(!inflow && !this.mobile) return;
    const charge=1+(wax.temperature-s.melt)*s.liquidCp/s.latent;
    // Split the inflow and advection so the falling film never skips a
    // cell. The wall film law uses mean speed rho*g*d²/(3*viscosity).
    const speed=s.liquid*9.81/(3*s.viscosity);
    // Keep the fastest film below half a cell per substep. Integrate
    // contact cooling on that same clock, even during time lapse.
    const steps=Math.ceil(dt*speed*.21**2*2);
    const sub=dt/steps;
    for(let n=0;n<steps;n++) {
      this.vol[top]+=inflow/steps;
      this.energy[top]+=inflow/steps*charge;
      this.mobile=false;
      for(let y=4;y<=top;y++) {
        const wet=Math.min(this.vol[y],this.energy[y]);
        if(wet<=0) continue;
        this.mobile=true;
        const thickness=Math.min(.21,wet/1.6);
        const amount=wet*speed*thickness**2*sub;
        if(y>4) this.move(y,this,y-1,amount);
        else this.move(y,plate,this.outlet,amount);
        // A receding filament touches less than a full millimetre of wall.
        const width=Math.min(1,2*Math.sqrt(2*wet/Math.PI));
        this.cool(y,sub,s,28*width);
      }
    }
  }
}

const neighbours=[1,size,-1,-size,size+1,size-1,-size-1,1-size];

export class Plate extends Film {
  constructor() {
    super(floor.length);
    this.reverse=false;
  }

  step(dt,s) {
    // Thin surface flow across the dish. The driving head includes the
    // brass contour and all previously deposited wax, solid and liquid.
    const passes=Math.ceil(dt*8);
    const mobility=Math.min(.45,dt/passes*18/s.viscosity);
    const pin=.025*(s.tension/.025);
    for(let pass=0;pass<passes;pass++) {
      this.reverse=!this.reverse;
      for(let n=0;n<basin.length;n++) {
        const i=basin[this.reverse ? basin.length-1-n : n];
        if(this.energy[i]<=0) continue;
        // Route thin incoming sheets down the steepest gradient. A
        // fixed neighbour order otherwise sends all the available melt
        // in one direction before it can reach a lower adjacent cell.
        const level=floor[i]+this.vol[i];
        let low=i, slope=pin;
        for(let k=0;k<neighbours.length;k++) {
          const j=i+neighbours[k];
          const gradient=(level-floor[j]-this.vol[j])*(k<4 ? 1 : Math.SQRT1_2);
          if(gradient>slope) {
            low=j;
            slope=gradient;
          }
        }
        if(low!==i) this.move(i,this,low,Math.min(this.vol[i],this.energy[i],mobility*(slope-pin)));
      }
    }
    for(const i of basin) if(this.vol[i]>0) this.cool(i,dt,s,32);
  }
}
