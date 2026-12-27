import { excess, waxFlow } from './wax.js';

// Hamins et al., Characterization of Candle Flames, Figs. 6–8 and 11.
// https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=101159
// Steady, self-trimming wick. The room is an open reservoir of still air.
// SI units except for lengths at the rendering boundary (mm).
const wax = {
  carbon: 24, hydrogen: 50, density: 847, heat: 43.8e6, radiativeFraction: .17
};
const air = { oxygen: .232, temperature: 293, density: 1.204 };
const reference = { diameter: .021, rate: .000105 / 60, height: .042 };
const area = Math.PI * (reference.diameter / 2) ** 2;
// Burned fuel and molten overflow both leave the solid core.
const regression = reference.rate * (1 + excess) / (area * wax.density);
const initialLength = .060; // usable length above the socket
export const duration = initialLength / regression;
const flow = waxFlow(reference.rate * 1e9 / wax.density, regression * 1000, duration);

// Complete oxidation of the surrogate alkane. Soot is an intermediate
// within the luminous region, assumed fully oxidized at the exhaust.
const { carbon: c, hydrogen: h } = wax;
const molarMass = c * 12.011 + h * 1.008;
const oxygenRatio = (c + h / 4) * 31.998 / molarMass;
const stoichiometric = air.oxygen / (air.oxygen + oxygenRatio);

// Small prescribed fluctuations of wick supply around the measured mean.
// Integrate analytically so fuel loss is independent of the frame rate.
const modes = [[.012, 2.1], [.008, 4.81], [.004, 11.2]];
// Gaussian shutter average prevents fast-forward from aliasing the small
// fluctuations into a strobe. It does not change integrated mass loss.
function oscillation(t, frequency, exposure) {
  const sigma = exposure / Math.sqrt(12);
  return Math.sin(t * frequency) * Math.exp(-.5 * (frequency * sigma) ** 2);
}

function supply(t, exposure) {
  let flow = 1;
  for (const [amplitude, frequency] of modes) flow += amplitude * oscillation(t, frequency, exposure);
  return flow;
}

export function burn(t, exposure = 0) {
  let integral = t;
  for (const [a, f] of modes) integral += a * (1 - Math.cos(f * t)) / f;
  const spent = Math.min(integral, duration);
  const rate = spent < duration ? reference.rate * supply(t, exposure) : 0;
  const heat = rate * wax.heat;
  return {
    length: (duration - spent) * regression * 1000,
    consumed: spent * reference.rate,
    wax: flow(spent),
    heat, radiation: heat * wax.radiativeFraction,
    oxygen: rate * oxygenRatio,
    co2: rate * c * 44.009 / molarMass,
    water: rate * h / 2 * 18.015 / molarMass
  };
}

// Axisymmetric laminar plume. Assume a uniform hot-gas velocity on each
// section. Buoyant acceleration with entrainment losses gives u²=u0²+2az.
// A Gaussian mixture fraction Z(r)=Z0 exp(-r²/b²) conserves axial fuel
// flux when Z0 = m_dot / (pi rho u b²). Z=Z_st locates the flame sheet.
const density = air.density * air.temperature / 1550;
const acceleration = .62 * 9.81 * (1 - density / air.density);
const initialSpeed = .12;
const base = .004;
const velocity = z => Math.sqrt(initialSpeed ** 2 + 2 * acceleration * (z - base));
const transit = z => (velocity(z) - initialSpeed) / acceleration;
const initialWidth = .0018;
// b² grows by 4 D dt under radial diffusion. Fit effective diffusivity
// to closure of the stoichiometric surface at the measured mean tip.
const tipWidth2 = reference.rate / (Math.PI * density * velocity(reference.height) * stoichiometric);
const diffusion = (tipWidth2 - initialWidth ** 2) / (4 * transit(reference.height));

export function section(mm, t, exposure = 0) {
  const z = mm / 1000;
  const age = transit(z);
  const width2 = initialWidth ** 2 + 4 * diffusion * age;
  // Vapour enters over the exposed, heated 8 mm of the curved wick.
  const released = Math.min(1, (z - base) / .008);
  const flux = reference.rate * released * supply(t - age, exposure);
  const center = flux / (Math.PI * density * velocity(z) * width2);
  // Small displacement following the bend in the wick and the rising gas.
  const offset = 2.2 * (1 - Math.exp(-(mm - 4) / 7)) + (mm / 42) ** 2 *
    (.49 * oscillation(t - age, 2.6, exposure) + .22 * oscillation(t - age, 5.3, exposure));
  return { width2: width2 * 1e6, ratio: center / stoichiometric, offset };
}
