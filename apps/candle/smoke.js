import { curl } from './secrets.js?v=3';
import { illuminate } from './optics.js';

// Project two thin filaments of the aerosol onto the image. Each slice
// traces back to its release time using the travel time of the rising gas.
// Gaussian diffusion broadens the cross-section while conserving its mass.
const scale = 4;
const canvas = document.createElement('canvas');
const width = canvas.width = 96*scale;
const height = canvas.height = 108*scale;
const ctx = canvas.getContext('2d');
const frame = ctx.createImageData(width,height);

const axis = new Float32Array(height);
const strips = [new Float32Array(height*8),new Float32Array(height*8)];

function noise(n) {
  const hash = k => {
    k = Math.imul(k ^ (k>>>16),0x45d9f3b);
    return Math.imul(k ^ (k>>>15),0x27d4eb2d)/2147483648;
  };
  const i = Math.floor(n);
  const f = n-i;
  return hash(i)+(hash(i+1)-hash(i))*f*f*(3-2*f);
}

export function smoke(ctxScene, state, flow, clock, mark) {
  const {lit,cool:cooling}=state;
  const folding=lit && mark.wick===state && mark.strength>0;
  const z0 = lit ? state.tip-2 : 11;
  const tip = state.path[Math.round(state.tip)];
  let x0 = lit ? tip.x-state.x : state.wick.dx;
  let depth = lit ? tip.z : state.z+state.wick.dz;
  // The peripheral plume rises more slowly than the hot core.
  const speed = lit ? 1000*.21*state.speed : 83;
  if (!lit && cooling >= 8) return;
  const pixels = frame.data;
  if (!illuminate) pixels.fill(0);
  const origin=z0-.18*(lit ? tip.z-state.z : state.wick.dz);
  let count=0;
  for (let row=0; row<height; row++) {
    const z = (row+.5)/scale;
    const air = flow.sample(state.x+x0,state.source+z0+z,depth);
    const rise = Math.max(65,speed+air[1]);
    x0+=air[0]/(rise*scale);
    depth+=air[2]/(rise*scale);
    // Vertical speed decreases with dilution, u(z)=u0/(1+z/L).
    const age = (z+z*z/180)/speed;
    const emitted = clock-age;
    const spread = Math.sqrt(.32+2*3.1*age);
    // Longitudinal diffusion rounds the moving front after extinction.
    const front = .5+.5*Math.tanh((cooling-age)*speed/(spread*3));
    if (!lit && front < .001) continue;
    // Fading white aerosol from the cooling wick is a separate transient,
    // not part of the steady soot flux. Contrast is boosted for display.
    const flux = lit ? Math.min(.42,state.smoke*5.4e9+.04*air[7]) : .62*front*Math.exp(-Math.max(0,cooling-age)/1.38);
    const illumination = Math.exp(-z/(lit ? 34 : 69))*(1-Math.exp(-z/5));
    const ambient = noise(emitted*2.8+17);
    for (let sheet=0; sheet<2; sheet++) {
      // Weak lateral entrainment, sampled at emission, at mid-flight
      // and at arrival. This is a drift model, not room-scale turbulence.
      const side = 1-2*sheet;
      const drift = ambient + .79*noise(emitted*6.3+sheet*37) +
        .6*noise((clock-age*.5)*3.4+side*82)+.35*noise(clock*2+21);
      const center = 48 + x0 + (1-Math.exp(-z/31))*(8.9*drift + side*3.6);
      const sigma = spread*(sheet ? 1.45 : .83);
      let density = flux*illumination*(sheet ? .37 : .64)/sigma;
      if(folding && sheet===0) {
        axis[row]=center-48;
        density*=1-mark.fold*Math.exp(-(((z-18)/13)**4));
      }
      if (illuminate) {
        const strip=strips[sheet], p=count*8;
        strip[p]=center-48-3*sigma;
        strip[p+4]=center-48+3*sigma;
        strip[p+1]=strip[p+5]=origin+z;
        strip[p+2]=-3;
        strip[p+6]=3;
        strip[p+3]=strip[p+7]=density;
        continue;
      }
      const first = Math.max(0,Math.floor((center-3*sigma)*scale));
      const last = Math.min(width,(center+3*sigma)*scale);
      for (let i=first; i<last; i++) {
        const r = (i/scale-center)/sigma;
        const p = 4*((height-1-row)*width+i);
        pixels[p] = 197;
        pixels[p+1] = 195;
        pixels[p+2] = 192;
        pixels[p+3] += 255*density*Math.exp(-.5*r*r);
      }
    }
    count++;
  }
  ctxScene.save();
  ctxScene.globalCompositeOperation = 'screen';
  if (illuminate) illuminate(ctxScene,strips,count);
  else {
    ctx.putImageData(frame,0,0);
    ctxScene.drawImage(canvas,-48,-origin-108,96,108);
  }
  if(folding) curl(ctxScene,mark,axis,scale,origin);
  ctxScene.restore();
}
