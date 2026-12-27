import { illuminate } from './optics.js';
import { air } from './plume.js';

// Optical projection of each solved annular section. Beer-Lambert
// absorption and Planck emission along the back and front halves of a
// ray. Exposure and the blue chemiluminescence term are display fits.
const scale = 9;
const samples = 10;
const half = 10*samples;
const image = document.createElement('canvas');
image.width = 96*scale;
image.height = 60*scale;
const ctx = image.getContext('2d');
const frame = ctx.createImageData(image.width,image.height);
const cache = new WeakMap();
const wavelengths = [650,550,450];
const balance = [1,.78,1.6];
const blue = [.038,.27,1];

function project(solution) {
  if (cache.has(solution)) return cache.get(solution);
  const rows = solution.rows.filter(row => row.z<=.0645);
  const height = rows.length;
  const data = new Float32Array(half*3*height);
  let offset = 0;
  for (const row of rows) {
    const r = row.radius;
    const limit = r.findIndex(value => value >= .010);
    const cells = limit<0 ? r.length-1 : limit;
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
        const impact = (x/(samples*1000))**2;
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
        data[offset+x*3+c] = near+through*far;
      }
    }
    offset+=half*3;
  }
  filterRays(data);
  const rays = {width:half,height,data,start:rows[0].z*1000,step:(rows[1].z-rows[0].z)*1000};
  cache.set(solution,rays);
  return rays;
}

// Smooth the steps between annular cells in linear light, once per
// profile. A symmetric binomial filter reflects across the flame axis.
function filterRays(data) {
  const stride=half*3;
  const row=new Float32Array(stride);
  const weights=[70,56,28,8,1]; // 8th-order binomial, sigma = 0.14 mm
  for(let p=0;p<data.length;p+=stride) {
    row.set(data.subarray(p,p+stride));
    for(let i=0;i<stride;i++) {
      let sum=weights[0]*row[i];
      for(let j=1;j<weights.length;j++) {
        const a=i-3*j, b=i+3*j;
        const inner=a<0 ? 2*(i%3)-a : a;
        sum+=weights[j]*(row[inner]+(b<stride ? row[b] : 0));
      }
      data[p+i]=sum/256;
    }
  }
}

// Each strip vertex carries its signed radius and height in table samples.
const strip = new Float32Array(8*(60*4+1));
function slice(state,h) {
  const path=state.path;
  const a=path[Math.floor(h)], b=path[Math.ceil(h)];
  const depth=a.z+(b.z-a.z)*(h%1);
  return Math.min(64,h+.18*(depth-state.z));
}
function axis(state,z) {
  const a=state.path[Math.floor(z)], b=state.path[Math.ceil(z)];
  return a.x+(b.x-a.x)*(z%1)-state.x;
}

export function flame(scene,state) {
  const {a,b,f} = state;
  const left = project(a), right = project(b);
  if(illuminate) {
    let count=0;
    for(let h=4;h<=64;h+=.25) {
      const z=slice(state,h);
      if(z<4) continue;
      const x=axis(state,z), v=(z-left.start)/left.step;
      const p=count++*8;
      strip[p]=x-10;
      strip[p+4]=x+10;
      strip[p+1]=strip[p+5]=h;
      strip[p+2]=-half;
      strip[p+6]=half;
      strip[p+3]=strip[p+7]=v;
    }
    illuminate(scene,[strip],count,left,right,f);
    return;
  }
  const pixels = frame.data;
  let min=image.width, max=0;
  pixels.fill(0);
  for (let y=0; y<image.height; y++) {
    const h = 64-(y+.5)/scale;
    const z = slice(state,h);
    if(z<4) continue;
    const base = 1-Math.exp(-(((z-4)/.95)**2));
    const v = Math.max(0,(z-left.start)/left.step);
    const i = Math.floor(v), fy = v-i;
    const center = image.width/2+axis(state,z)*scale;
    // Mix the profiles once per scanline, before horizontal filtering.
    for(let j=0;j<line.length;j++) {
      const k=i*line.length+j;
      const l=left.data[k]*(1-fy)+left.data[k+line.length]*fy;
      const r=right.data[k]*(1-fy)+right.data[k+line.length]*fy;
      line[j]=base*(l*(1-f)+r*f);
    }
    const start = Math.max(0,Math.floor(center-10*scale));
    const end = Math.min(image.width,Math.ceil(center+10*scale));
    min=Math.min(min,start);
    max=Math.max(max,end);
    for (let x=start; x<end; x++) {
      const u = Math.abs(x+.5-center)*samples/scale;
      if (u>=half-1) continue;
      const k = Math.floor(u), fx = u-k;
      const p = 4*(y*image.width+x);
      for (let c=0; c<3; c++) {
        const j = k*3+c;
        const light = line[j]*(1-fx)+line[j+3]*fx;
        pixels[p+c] = exposure[Math.min(65535,Math.round(light*8192))];
      }
      pixels[p+3] = 255;
    }
  }
  if(max<=min) return;
  ctx.putImageData(frame,0,0,min,0,max-min,image.height);
  scene.drawImage(image,min,0,max-min,image.height,min/scale-48,-64,(max-min)/scale,60);
}

// The display response saturates to white by eight units of radiance.
const line = new Float32Array(half*3);
const exposure = Uint8ClampedArray.from({length:65536},(_,i)=>255*Math.sqrt(-Math.expm1(-i/8192)));
