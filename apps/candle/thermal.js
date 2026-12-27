// Specific enthalpy in units of the latent heat of fusion. Zero is solid
// at the melting point, one is liquid at the same temperature. Volumes
// are solid-equivalent mm³, so adding V*h conserves both mass and heat.
export class Material {
  constructor(stock) {
    this.stock=stock;
    this.fusion=stock.latent*stock.density*1e-9; // J per mm³
    this.solidCp=stock.cp/stock.latent;
    this.liquidCp=stock.liquidCp/stock.latent;
    this.ambient=this.enthalpy(20);
    // Capillary length squared times the advancing/receding contact
    // angle cosine difference (estimated for wax on wax).
    this.pin=.04*stock.tension*1e6/(stock.liquid*9.81);
  }

  liquidHeat(T) {
    return 1+(T-this.stock.melt)*this.liquidCp;
  }

  enthalpy(T) {
    const delta=T-this.stock.melt;
    return delta<=0 ? delta*this.solidCp : this.liquidHeat(T);
  }

  temperature(h) {
    return this.stock.melt + (h<0 ? h/this.solidCp : h>1 ? (h-1)/this.liquidCp : 0);
  }

  // Invert the enthalpy curve with an implicit heat flux G*(Tenv-T).
  // This can traverse both phase boundaries in a single time step
  // without overshooting the temperature of the surroundings.
  exchange(volume,energy,dt,conductance,source) {
    const g=dt*conductance/this.fusion;
    const e=energy+dt*source/this.fusion-g*this.stock.melt;
    if(e<0) return e/(1+g/(volume*this.solidCp));
    if(e>volume) return volume+(e-volume)/(1+g/(volume*this.liquidCp));
    return e;
  }

  // Discharge from a 1 mm cell. Capillary resistance acts at a
  // moving contact line, not throughout a continuous liquid layer.
  discharge(liquid,width,slope,wet,dt,mobility) {
    const head=wet ? slope : slope-this.pin*width/liquid;
    if(head<=0) return 0;
    const speed=mobility*head*(liquid/width)**2;
    return Math.min(.5*slope,liquid*(1-1/Math.sqrt(1+2*speed*dt)));
  }

  // Laminar film mobility for depth in mm and viscosity in mPa s.
  mobility(T) {
    const s=this.stock;
    const viscosity=s.viscosity*Math.exp(2400*(1/(273+T)-1/(296+s.melt)));
    return s.liquid*9.81/(3*viscosity);
  }
}

export const mobile=(volume,energy)=>Math.min(volume,Math.max(0,energy));


// Approximate the radiating plume by its centre of heat. The incident
// power on a horizontal face includes its projected area.
export function irradiance(f,h,r2) {
  return f.feedback*f.intercept*.78*Math.max(0,h)/(1.95*(r2+h*h)**1.5);
}
