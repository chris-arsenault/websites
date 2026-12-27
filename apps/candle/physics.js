import { solve, fuel } from './plume.js';
import { waxFlow, wickRate } from './wax.js';

// Hamins et al., Characterization of Candle Flames, Table 1 and Figs. 6–8.
// https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=101159
// Gas crosses the flame in about 0.1 s. Wax responds over many seconds.
// Interpolate quasi-steady solutions across the wick's operating range.
const solutions = Array.from({length:9}, (_,i) => solve(fuel.rate*(.96+i*.01)));

function combustion(rate) {
  const index = Math.max(0,Math.min(8,(rate/fuel.rate-.96)*100));
  const i = Math.min(7,Math.floor(index));
  const a = solutions[i], b = solutions[i+1], f = index-i;
  const blend = key => a[key] + f*(b[key]-a[key]);
  return {
    a, b, f, rate:blend('rate'), feedback:blend('feedback'), heat:blend('heat'),
    oxygen:blend('oxygen'), co2:blend('co2'), water:blend('water'),
    smoke:blend('smoke'), unburned:blend('unburned'),
    tip:blend('tip'), speed:blend('speed'), transit:blend('transit')
  };
}

const cycle = waxFlow(combustion);
export const duration = cycle.duration;

// Prescribed small fluctuations of the wick supply. Use the integrated
// flow as the time coordinate for the slow wax model.
const modes = [[.012,2.1],[.008,4.81],[.004,11.2]];
export function burn(t, exposure = 0) {
  let integral = t, feed = 1;
  for (const [a,f] of modes) {
    integral += a*(1-Math.cos(f*t))/f;
    feed += a*Math.sin(f*t)*Math.exp(-((f*exposure)**2)/24);
  }
  const state = cycle.sample(Math.min(integral,duration));
  const rate = wickRate(state.wax.temperature)*feed;
  if (integral >= duration) {
    return { ...state, heat:0, radiation:0, oxygen:0, co2:0, water:0, smoke:0, unburned:0, rate:0 };
  }
  const gas = combustion(rate);
  return { ...state, ...gas, radiation:gas.heat*fuel.radiation };
}
