// Representative blends, not certificates for a particular supplier.
// SI except melt (°C), viscosity (mPa s) and colour. Oxygenated fuels
// use ester, hydrogenated triglyceride and fatty-acid surrogates.
// Paraffin reference: Hamins et al., Characterization of Candle Flames,
// https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=101159
export const stocks = {
  paraffin: {
    formula:[24,50,0], density:847, liquid:768, melt:60, latent:155e3,
    cp:2604, liquidCp:2981, k:.23, viscosity:5, tension:.025,
    heat:43.8e6, vaporization:800e3, radiation:.17, soot:.024, color:[1,.95,.86]
  },
  beeswax: {
    formula:[46,92,2], density:960, liquid:820, melt:64, latent:180e3,
    cp:2450, liquidCp:2700, k:.25, viscosity:8.5, tension:.030,
    heat:40.4e6, vaporization:860e3, radiation:.16, soot:.020, color:[1,.68,.25]
  },
  soy: {
    formula:[57,110,6], density:910, liquid:835, melt:50, latent:145e3,
    cp:2200, liquidCp:2580, k:.19, viscosity:7.1, tension:.029,
    heat:37.5e6, vaporization:920e3, radiation:.15, soot:.014, color:[1,.99,.91]
  },
  stearin: {
    formula:[18,36,2], density:940, liquid:844, melt:62, latent:192e3,
    cp:2080, liquidCp:2390, k:.26, viscosity:5.8, tension:.027,
    heat:39.2e6, vaporization:870e3, radiation:.16, soot:.018, color:[1,1,1]
  }
};

export const defaults = {
  stock:'paraffin', shape:'round', wick:'cotton', braid:'flat', diameter:1.5,
  points:[[0,0]], outline:[]
};

export function footprint({shape,outline},x,z) {
  if (shape === 'round') return Math.hypot(x,z) <= 10.5;
  const u = .94*x+.341*z, v = .94*z-.341*x;
  if (shape === 'square') return Math.max(Math.abs(u),Math.abs(v)) <= 9;
  if (shape === 'hexagon') return Math.max(Math.abs(x),.5*Math.abs(x)+.866*Math.abs(z)) <= 10;
  if (shape === 'star') return Math.hypot(x,z) <= 9.7+2.6*Math.cos(5*Math.atan2(z,x));
  let inside = false;
  for (let i=0,j=outline.length-1; i<outline.length; j=i++) {
    const [a,b] = outline[i], [c,d] = outline[j];
    if ((b>z)!==(d>z) && x < a+(z-b)*(c-a)/(d-b)) inside = !inside;
  }
  return inside;
}

// Capillary supply scales with pore pressure, permeability, wick area
// and inverse viscosity. A thermal limit bounds vaporisation at the tip.
// Only the molten fraction of the exposed wick can flow and evaporate.
export function feed(config, wax, temperature, length, molten) {
  const bore = config.diameter/1.5;
  const braid = {flat:1, square:1.17, round:.92}[config.braid];
  const fibre = {cotton:1, linen:1.12, hemp:.88}[config.wick];
  const mu = wax.viscosity*Math.exp(2400*(1/(273+temperature)-1/(296+wax.melt)));
  const capacity = 1.75e-6*bore*bore*braid*fibre*(wax.tension/.025)*(5/mu)*(12/length);
  const energyLimit = 1.75e-6*bore*800e3/wax.vaporization*(length/12)*molten;
  return 1/Math.sqrt(.35/capacity**2+.65/energyLimit**2);
}
