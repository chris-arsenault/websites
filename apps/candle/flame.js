import { air } from './plume.js';

// Optical projection of each solved annular section. Beer-Lambert
// absorption and Planck emission along the back and front halves of a
// ray. Exposure and the blue chemiluminescence term are display fits.
const scale = 6;
const half = 10*scale;
const image = document.createElement('canvas');
image.width = 2*half;
image.height = 44*scale;
const ctx = image.getContext('2d');
const frame = ctx.createImageData(image.width,image.height);
const cache = new WeakMap();
const wavelengths = [650,550,450];
const balance = [1,.78,1.6];
const blue = [.038,.27,1];

function project(solution) {
  if (cache.has(solution)) return cache.get(solution);
  const rows = solution.rows;
  const rays = [];
  for (const row of rows) {
    if (row.z > .0485) break;
    const r = row.radius;
    const light = new Float32Array(half*3);
    const cells = r.findIndex(value => value >= .010);
    const edge = new Float64Array(cells);
    for (let i=0; i<cells; i++) edge[i] = ((r[i]+r[i+1])*.5)**2;
    for (let c=0; c<3; c++) {
      const nm = wavelengths[c];
      const absorption = new Float64Array(cells);
      const source = new Float64Array(cells);
      const band = new Float64Array(cells);
      for (let i=0; i<cells; i++) {
        const T = row.temperature[i];
        const sootVolume = row.soot[i]*air.density*air.temperature/T/1800;
        absorption[i] = 4.7*sootVolume/(nm*1e-9);
        source[i] = balance[c]*4.3e9*(650/nm)**5/Math.expm1(1.4388e7/(nm*T));
        band[i] = blue[c]*row.reaction[i]*18*Math.exp(-row.time/.033)*(1-Math.exp(-row.time/.007));
      }
      for (let x=0; x<half; x++) {
        const impact = (x/(scale*1000))**2;
        let depth = 0, near = 0, far = 0, through = 1;
        for (let i=0; i<cells; i++) {
          if (edge[i]<=impact) continue;
          const next = Math.sqrt(edge[i]-impact);
          const ds = next-depth;
          const alpha = -Math.expm1(-absorption[i]*ds);
          const contribution = source[i]*alpha + band[i]*ds;
          far += contribution*through;
          near = near*(1-alpha)+contribution;
          through *= 1-alpha;
          depth = next;
        }
        light[x*3+c] = near+through*far;
      }
    }
    rays.push(light);
  }
  cache.set(solution,rays);
  return rays;
}

// Small lateral displacement above the curved wick in otherwise still air.
export function axis(z,t,exposure) {
  const sway = (a,w) => a*Math.sin(t*w)*Math.exp(-((exposure*w)**2)/24);
  return 2.2*(1-Math.exp(-(z-4)/7))+(z/42)**2*(sway(.49,2.6)+sway(.22,5.3));
}

export function flame(state,t,exposure) {
  const {a,b,f} = state;
  const left = project(a), right = project(b);
  const pixels = frame.data;
  pixels.fill(0);
  for (let y=0; y<image.height; y++) {
    const z = 48-(y+.5)/scale;
    const v = Math.max(0,(z*.001-a.rows[0].z)/(a.rows[1].z-a.rows[0].z));
    const i = Math.floor(v), fy = v-i;
    const center = half+axis(z,t-a.rows[i].time,exposure)*scale;
    for (let x=0; x<image.width; x++) {
      const u = Math.abs(x-center);
      if (u>=half-1) continue;
      const k = Math.floor(u), fx = u-k;
      const p = 4*(y*image.width+x);
      for (let c=0; c<3; c++) {
        const j = k*3+c;
        const sample = row => row[j]*(1-fx)+row[j+3]*fx;
        const l = sample(left[i])*(1-fy)+sample(left[i+1])*fy;
        const r = sample(right[i])*(1-fy)+sample(right[i+1])*fy;
        pixels[p+c] = 255*Math.sqrt(-Math.expm1(-(l*(1-f)+r*f)));
      }
      pixels[p+3] = 255;
    }
  }
  ctx.putImageData(frame,0,0);
  return image;
}
