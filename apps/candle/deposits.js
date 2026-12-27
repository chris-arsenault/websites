import { mobile, irradiance } from './thermal.js';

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

// Finite volumes on a surface. Geometry supplies the downhill gradient,
// the adjoining material and any incident heat. Solid wax stays in its
// cell. Only the liquid portion transports enthalpy to the next cell.
class Film {
  constructor(count,material) {
    this.material=material;
    this.vol=new Float64Array(count);
    this.energy=new Float64Array(count);
    this.solid=new Float64Array(count);
    this.cold=new Float64Array(count);
  }

  // A film can run over cold solid wax. Resolve the two temperatures
  // separately, so mixing a drop into a thick deposit cannot freeze it
  // instantaneously. Energy and cold are the enthalpies of the liquid
  // and the underlying solid respectively.
  exchange(i,dt,area,support,incident=0) {
    const m=this.material, v=this.vol[i];
    const frozen=this.solid[i], wet=v-frozen;
    const air=15e-6*area;
    const k=m.stock.k*.001*area;
    let contact=0, T=20;
    if(support) {
      contact=k/(.5*(frozen || wet)/area+support.distance);
      T=support.T;
      if(support.volume) contact/=1+dt*contact/(support.volume*m.solidCp*m.fusion);
    }
    let cold=this.cold[i], energy=this.energy[i], returned, liquid;
    if(frozen && wet) {
      // The interface is at the melting point. Heat arrives from the
      // mobile layer and leaves through the colder solid. Their
      // difference pays the latent heat of the moving front.
      const coverage=Math.min(1,diameter(wet)/area);
      const intoFront=2*k*area*coverage**2/wet;
      const intoSolid=2*k*area*coverage/frozen;
      const exposed=air*(1-coverage);
      const melt=m.stock.melt;
      energy=m.exchange(wet,energy,dt,air*coverage+intoFront,
        (air*20+incident)*coverage+intoFront*melt);
      cold=m.exchange(frozen,cold,dt,exposed+contact+intoSolid,
        exposed*20+incident*(1-coverage)+contact*T+intoSolid*melt);
      const inner=m.temperature(cold/frozen);
      returned=dt*contact*(inner-T)/m.fusion;
      // Recover the phase change from the net boundary heat. This
      // avoids subtracting large fluxes when either layer is very thin.
      const outer=m.temperature(energy/wet);
      const surface=inner+(outer-inner)*coverage;
      const total=this.cold[i]+this.energy[i]+dt*(incident+air*(20-surface))/m.fusion-returned;
      const sensible=Math.max(0,energy-wet);
      cold=Math.min(0,cold);
      energy=total-cold;
      liquid=mobile(v,energy-sensible);
      if(liquid===0 || liquid===v) {
        liquid=mobile(v,total);
        cold=Math.min(0,total);
        energy=Math.max(0,total);
      }
    } else {
      const e=m.exchange(v,cold+energy,dt,air+contact,air*20+contact*T+incident);
      returned=dt*contact*(m.temperature(e/v)-T)/m.fusion;
      liquid=mobile(v,e);
      cold=Math.min(0,e);
      energy=Math.max(0,e);
    }
    // Freeze at the interface or transfer melted substrate back to
    // the mobile layer, including any remaining sensible heat.
    this.solid[i]=v-liquid;
    this.energy[i]=energy;
    this.cold[i]=cold;
    return returned;
  }

  flow(i,to,j,dt,slope,width) {
    const v=this.vol[i], e=this.energy[i];
    const liquid=v-this.solid[i];
    if(!liquid) return;
    const m=this.material;
    const speed=m.mobility(m.temperature(e/liquid));
    const amount=m.discharge(liquid,Math.min(width,diameter(liquid)),slope,to.energy[j]>0,dt,speed);
    const heat=amount*e/liquid;
    this.vol[i]-=amount;
    this.energy[i]-=heat;
    to.vol[j]+=amount;
    to.energy[j]+=heat;
  }
}

const diameter=area=>Math.sqrt(8*area/Math.PI);
const brass={distance:.5,T:20};

export class Trail extends Film {
  constructor({x,z,i},material) {
    super(84,material);
    this.x=x;
    this.z=z;
    this.i=i;
    this.inflow=0;
    const angle=Math.atan2(x,z);
    this.outlet=centre+Math.round(16*Math.sin(angle))+
      size*(centre+Math.round(16*Math.cos(angle)));
  }

  step(dt,wax,inflow,fires) {
    const rim=wax.surface[this.i];
    const top=Math.floor(rim);
    const steps=Math.ceil(dt*32), sub=dt/steps;
    // Incoming wax meets the free surface of the deposit. Buried
    // layers retain their mass and no longer carry the new stream.
    const landing=Math.ceil(floor[this.outlet]+wax.plate.vol[this.outlet]);
    const charge=this.material.liquidHeat(wax.temperature);
    // The rim is the inlet, not the extent of the deposit. Wax left
    // standing above it can receive radiation from the exposed flame.
    // Bottom to top keeps each transfer to one cell per substep.
    for(let n=0;n<steps;n++) {
      this.vol[top]+=inflow/steps;
      this.energy[top]+=inflow/steps*charge;
      for(let y=4;y<this.vol.length;y++) {
        if(!this.vol[y]) continue;
        const wall=wax.wall(this.i,y);
        const support=wall || (y<14 ? brass : null);
        let incident=0;
        if(y>rim) for(const f of fires) if(f.lit) {
          const r=Math.hypot(this.x-f.hotX,this.z-f.hotZ);
          const h=f.y+10-y;
          incident+=f.feedback*f.intercept*r/(1.95*(r*r+h*h)**1.5);
        }
        const width=Math.min(1.6,diameter(this.vol[y]));
        const heat=this.exchange(y,sub,width,support,incident*width);
        if(wall) wax.heat[wall.j]+=heat/wall.volume;
        if(this.energy[y]<=0) continue;
        if(y>landing) this.flow(y,this,y-1,sub,1,1.6);
        else this.flow(y,wax.plate,this.outlet,sub,1,1.6);
      }
    }
  }
}

const neighbours=[1,size,-1,-size,size+1,size-1,-size-1,1-size];

export class Plate extends Film {
  constructor(material) {
    super(floor.length,material);
    this.reverse=false;
  }

  step(dt,fires) {
    const passes=Math.ceil(dt*8);
    for(let pass=0;pass<passes;pass++) {
      this.reverse=!this.reverse;
      for(let n=0;n<basin.length;n++) {
        const i=basin[this.reverse ? basin.length-1-n : n];
        if(this.energy[i]<=0) continue;
        const level=floor[i]+this.vol[i];
        let low=i, slope=0;
        for(let k=0;k<neighbours.length;k++) {
          const j=i+neighbours[k];
          const gradient=(level-floor[j]-this.vol[j])*(k<4 ? 1 : Math.SQRT1_2);
          if(gradient>slope) {
            low=j;
            slope=gradient;
          }
        }
        if(low!==i) this.flow(i,this,low,dt/passes,slope,1);
      }
    }
    for(const i of basin) {
      if(!this.vol[i]) continue;
      const area=Math.min(1,diameter(this.vol[i]));
      const x=i%size-centre, z=Math.floor(i/size)-centre;
      let incident=0;
      for(const f of fires) if(f.lit) {
        const h=f.y+10-floor[i]-this.vol[i];
        const r2=(x-f.hotX)**2+(z-f.hotZ)**2;
        incident+=irradiance(f,h,r2);
      }
      this.exchange(i,dt,area,brass,incident*area);
    }
  }
}
