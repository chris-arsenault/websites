import { air, fuel } from './plume.js';

// Volumes in mm³ of solid-equivalent paraffin. Thermal properties are
// representative values from Table 1 in Hamins et al. (2005).
const density = 847e-9; // kg/mm³
const face = Math.PI*10.5**2;
const poolArea = 235; // mm²
const meltingPoint = 333;
const fusion = 155e3 + 2604*(meltingPoint-air.temperature); // J/kg, heating + fusion
const liquidCp = 2981;
// Small empirical correction about the reference wick operating point.
export const wickRate = T => fuel.rate*(1+.003*(T-356));
const full = 360;
const initial = full - .55;
const bottom = 3.6;
const head = 8; // volume held by surface tension at the leading bead
// Local defects in the lip. Position across the face, volume released
// before repinning, and film cross section left on the way down.
const outlets = [
  [-6.2, 78, .44], [3.8, 25, .64], [8.5, 63, .49],
  [-3.8, 15, .72], [7.3, 19, .73], [-8.6, 32, .55]
];

// Evaluate a run from its cumulative discharge. The meniscus must build
// a bead before it can travel. Wax behind the bead adheres to the wall.
// As the rim recedes it melts the tops of old trails back into the pool.
function run(event, time, top) {
  const { start, x, volume, film, origin, rate } = event;
  const released = Math.min(volume, (time - start) * rate);
  const height = Math.max(bottom, origin - Math.max(0, released - head) / film);
  const coating = (origin - height) * film;
  const excessTime = Math.max(0, time - start - volume / rate);
  const arriving = height === bottom ? Math.max(0, released - coating - head) + excessTime*rate : 0;
  const bead = Math.min(released, Math.max(0, head - arriving),
    time < start + volume / rate ? head : Math.max(0, (top - height) * 6));
  const onWall = Math.max(0, top - height) * film + bead;
  const dish = height === bottom ? released - coating - bead : 0;
  return { x, height, film, bead, onWall, dish, wet: Math.exp(-excessTime / 12) };
}

// Falling-film flux per unit width is rho*g*thickness³/(3*viscosity).
// The outlet width and thickness are estimates for this lip. Convert
// liquid volume back to solid-equivalent volume for the mass balance.
function drainage(T) {
  const viscosity = .005*Math.exp(2800*(1/T-1/356));
  return 768*9.81*.0002**3*.0016/(3*viscosity)*768/density;
}

// Integrate the slow thermal history once so jumping to a later time or
// changing playback speed cannot skip a spill. The pool is well mixed.
export function waxFlow(combustion, dt = .25) {
  const events = [];
  const history = [];
  function deposits(t, top, trails) {
    let dish = 0, wall = 0;
    for (const event of events) {
      if (event.start > t) break;
      const trail = run(event, t, top);
      wall += trail.onWall;
      dish += trail.dish;
      if (trails) trails.push(trail);
    }
    return { wall, dish };
  }

  let time = 0, melted = 0, consumed = 0, T = 356;
  let pool = initial;
  const total = face*60*density;
  while (melted < total) {
    history.push({ consumed, melted, T });
    const top = 78 - melted/(density*face);
    const { wall,dish } = deposits(time,top);
    const previous = pool;
    pool = initial + (melted-consumed)/density - wall - dish;
    if (pool >= full && previous < full) {
      const start = time - dt*(pool-full)/(pool-previous);
      const [x, volume, dryFilm] = outlets[events.length % outlets.length];
      const lined = events.some(e => e.x === x && e.volume > head + (e.origin-bottom)*e.film);
      const film = lined ? dryFilm/Math.sqrt(1+Math.floor(events.length/outlets.length)) : dryFilm;
      const event = { start, origin:top, x, volume, film, rate:drainage(T) };
      events.push(event);
      pool -= (time-start)*event.rate;
    }

    const flame = combustion(wickRate(T));
    const area = poolArea*1e-6;
    const depth = .00082 + pool*847/768/poolArea*.001;
    // One-phase Stefan balance at the moving wax front. Sensible heat
    // brought up from ambient is included in the effective fusion cost.
    const conduction = .23*area*Math.max(0,T-meltingPoint)/depth;
    const meltRate = conduction/fusion;
    const loss = area*(9*(T-air.temperature)+.9*5.67e-8*(T**4-air.temperature**4));
    // Estimate the fraction of incident radiation absorbed by the pool.
    const power = .69*flame.feedback - loss - conduction - meltRate*liquidCp*(T-meltingPoint);
    const step = Math.min(dt,(total-melted)/meltRate);
    T += power*step/(pool*density*liquidCp);
    consumed += flame.rate*step;
    melted = step < dt ? total : melted + meltRate*step;
    time += step;
  }
  history.push({ consumed, melted, T });

  function sample(t) {
    const i = Math.min(history.length-2, Math.floor(t/dt));
    const fraction = (t-i*dt)/(Math.min(time,(i+1)*dt)-i*dt);
    const lerp = key => history[i][key]*(1-fraction) + history[i+1][key]*fraction;
    const consumed = lerp('consumed'), melted = lerp('melted');
    const length = Math.max(0,(total-melted)/(density*face));
    const trails = [];
    const { wall,dish } = deposits(t,length+18,trails);
    const pool = initial+(melted-consumed)/density-wall-dish;
    const wax = { pool, wall, dish, trails, temperature:lerp('T'), level:(pool-full)/poolArea };
    return { length, consumed, wax };
  }
  return { duration:time, sample };
}
