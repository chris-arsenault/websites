// Steady axisymmetric boundary-layer model, SI units. March upward along
// stream tubes. Each cell carries a known mass flux, so its radius changes
// with thermal expansion and buoyant acceleration. No axial diffusion.
export const fuel = {
  mass: 24*12.011 + 50*1.008,
  heat: 43.8e6, rate: .000105/60, radiation: .17
};
export const air = { oxygen: .232, temperature: 293, density: 1.204 };
const oxygenRatio = 36.5*31.998 / fuel.mass;
const carbonOxygen = 31.998/12.011;
const carbonHeat = 32.8e6;
const cp = 1680; // effective heat capacity of the hot mixture
const inlet = .15;
const dr = .00025;
const dz = .00025;
const count = 72;
const vector = () => new Float64Array(count);

export function solve(rate) {
  const mass = vector(), radius = vector(), density = vector();
  const vapor = vector(), oxygen = vector(), soot = vector(), energy = vector();
  const conductance = vector(), upper = vector(), inverse = vector();
  const fields = [vapor,oxygen,soot,energy];
  const rows = [];
  let speed = inlet, time = 0, feedback = 0;
  for (let i=0; i<count; i++) {
    mass[i] = Math.PI*dr*dr*(2*i+1)*air.density*speed;
    oxygen[i] = air.oxygen;
  }

  const sourceSteps = Math.round(.008/dz);
  const sourceCells = Math.round(.001/dr);
  for (let step=0; step<Math.round(.076/dz); step++) {
    const z = .004+(step+1)*dz;
    // The curved wick supplies hot vapour along its exposed 8 mm.
    if (step < sourceSteps) {
      for (let i=0; i<sourceCells; i++) {
        const added = rate/sourceSteps*(2*i+1)/sourceCells**2;
        const previous = mass[i];
        mass[i] += added;
        for (const f of fields) f[i] *= previous/mass[i];
        vapor[i] += added/mass[i];
        energy[i] += added/mass[i]*cp*(650-air.temperature);
      }
    }
    let area = 0;
    for (let i=0; i<count; i++) {
      const temperature = air.temperature+energy[i]/cp;
      density[i] = air.density*air.temperature/temperature;
      const inner = Math.sqrt(area/Math.PI);
      area += mass[i]/(speed*density[i]);
      radius[i] = (inner + Math.sqrt(area/Math.PI))/2;
      if (i>0) {
        // Molecular diffusivity increases with temperature. A single
        // effective diffusivity (Lewis number one) mixes all four fields.
        const rho = (density[i]+density[i-1])/2;
        const D = 1.66e-5 * (air.density/rho)**1.65;
        conductance[i-1] = 2*Math.PI*inner*dz*rho*D/(radius[i]-radius[i-1]);
      }
    }

    // Conservative backward Euler radial diffusion. Factor the tridiagonal
    // matrix once per section. No flux at the axis or the far boundary.
    let left = 0;
    for (let i=0; i<count; i++) {
      const right = conductance[i];
      inverse[i] = 1/(mass[i]+right+left*(i ? 1-upper[i-1] : 1));
      upper[i] = right*inverse[i];
      left = right;
    }
    for (const f of fields) {
      f[0] *= mass[0]*inverse[0];
      for (let i=1; i<count; i++) f[i] = (mass[i]*f[i]+conductance[i-1]*f[i-1])*inverse[i];
      for (let i=count-2; i>=0; i--) f[i] += upper[i]*f[i+1];
    }

    const dt = dz/speed;
    time += dt;
    // Empirical induction time and temperature window for soot inception.
    const inception = Math.max(0,Math.min(1,(time-.026)/.023));
    let enthalpy = 0, force = 0;
    const temperature = vector(), reaction = vector();
    for (let i=0; i<count; i++) {
      const T = air.temperature + energy[i]/cp;
      // Mixing-limited partial oxidation. Reserve carbon in hot, rich
      // cells. Its oxygen demand and heat are deferred until it oxidises.
      const rich = Math.exp(-oxygen[i]/.015);
      const yieldC = .024*rich*inception**2*Math.max(0,Math.min(1,(T-850)/400));
      const demand = oxygenRatio-carbonOxygen*yieldC;
      const reacted = Math.min(vapor[i],oxygen[i]/demand);
      vapor[i] -= reacted;
      oxygen[i] = Math.max(0, oxygen[i]-reacted*demand);
      soot[i] += reacted*yieldC;
      const oxidation = 1800*Math.exp(11500*(1/1500-1/T))*oxygen[i]/.03;
      const carbon = Math.min(oxygen[i]/carbonOxygen, soot[i]*(-Math.expm1(-oxidation*dt)));
      soot[i] -= carbon;
      oxygen[i] -= carbon*carbonOxygen;
      const heat = reacted*fuel.heat + (carbon-reacted*yieldC)*carbonHeat;
      energy[i] += heat*(1-fuel.radiation);
      temperature[i] = air.temperature + energy[i]/cp;
      reaction[i] = reacted/dt;
      // Solid angle subtended by the candle face from this source.
      const distance = Math.hypot(z,radius[i]);
      const view = .5*(1-distance/Math.hypot(distance,.0105))*z/distance;
      feedback += mass[i]*heat*fuel.radiation*view;
      enthalpy += energy[i]*mass[i];
      force += energy[i]*mass[i]*(1-air.temperature/temperature[i]);
    }
    rows.push({ z, time, speed, radius:radius.slice(), temperature, reaction, soot:soot.slice(), vapor:vapor.slice(), oxygen:oxygen.slice() });
    // Enthalpy-weighted buoyancy, with a momentum loss to entrained air.
    const acceleration = 9.81*force/Math.max(1e-15,enthalpy) - .36*speed**2/z;
    speed = Math.sqrt(speed**2+2*dz*acceleration);
  }
  const tip = rows.findLast(row => row.reaction.some(rate => rate > .01));
  let smoke = 0, unburned = 0;
  for (let i=0; i<count; i++) {
    smoke += soot[i]*mass[i];
    unburned += vapor[i]*mass[i];
  }
  const oxidized = rate-unburned;
  return {
    rate, rows, feedback, smoke, unburned, tip:tip.z*1000, speed:tip.speed, transit:tip.time,
    heat: oxidized*fuel.heat-smoke*carbonHeat,
    oxygen: oxidized*oxygenRatio-smoke*carbonOxygen,
    co2: (oxidized*24/fuel.mass-smoke/12.011)*44.009,
    water: oxidized*25*18.015/fuel.mass
  };
}
