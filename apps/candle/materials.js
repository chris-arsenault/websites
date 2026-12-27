import { bowl } from './deposits.js';
import { footprint } from './stock.js';
import { N,R } from './wax.js';

// Bake the solid surfaces once, at macro-view resolution. The projection
// looks slightly down at the melt pool and the turned brass holder.
const { sqrt, exp, sin, cos, abs, max, min } = Math;
const slope = .18;
const bell = x => exp(-x * x);
const clamp = x => min(1, max(0, x));

function surface(width, height, scale, top, shade) {
  const canvas = document.createElement('canvas');
  canvas.width = width * scale;
  canvas.height = height * scale;
  const context = canvas.getContext('2d');
  const image = context.createImageData(canvas.width, canvas.height);
  let seed = 607;
  function plot(i, j, r, g, b) {
    const index = j * canvas.width + i;
    const p = index * 4;
    seed = Math.imul(1664525, seed) + 1013904223 | 0;
    const grain = seed / 2147483648;
    image.data[p] = r + grain * 6;
    image.data[p+1] = g + grain * 5;
    image.data[p+2] = b + grain * 4;
    image.data[p+3] = 255;
  }
  for (let i = 0; i < canvas.width; i++) {
    const x = (i + .5) / scale - width / 2;
    for (let j = 0; j < canvas.height; j++) {
      const y = top - (j + .5) / scale;
      shade(plot, i, j, x, y);
    }
  }
  context.putImageData(image, 0, 0);
  return canvas;
}

function relief(x, d) {
  return .10 * sin(x * 2 + d * .6) * bell(d / 7) + .008 * sin(3*x + sin(d/3));
}

// A radial section through the holder, from the foot over the rolled
// outer edge, up the inside of the saucer and around the socket.
const profile = [
  [17,0],[19,.2],[19.4,.65],[19,1],[17,1.35],[19,1.6],
  [23,1.9],[28,2.8],[32,4.2],[35,5.8],[36.5,7.2],
  [36.9,7.8],[36.8,8.22],[36.5,8.52],...bowl,[14.1,4.5],[13.9,4.88],[13,5.25],[12.3,5.7],
  [11.85,6.7],[11.85,12.1],[12.1,12.35],[12.5,12.55],[12.6,13.05],
  [12.45,13.5],[12,13.8],[10.7,13.8],[10.55,13.5],[10.55,5],[0,5]
];

// Intersect a parallel viewing ray with each conical band of the lathe.
// Reflections approximate the window, dark room, and central light.
const bands = profile.slice(1).map(([r1,y1],k) => {
  const [r,y] = profile[k];
  const dr = r1-r, dy = y1-y;
  const norm = Math.hypot(dr,dy);
  return { r,y,dr,dy, outer: max(r,r1), nr:dy/norm, up:-dr/norm };
});

// Depth of the visible metal, for compositing wax inside the holder.
export const brassDepth=new Float32Array(76*28*12*12).fill(-Infinity);
function brassPixel(plot, i, j, x, y) {
  if (abs(x) > 36.9) return;
  let front = -Infinity, band;
  for (const face of bands) {
    const {r,y:bottom,dr,dy,outer} = face;
    if (abs(x) > outer || abs(y-bottom) > abs(dy) + outer*slope) continue;
    // y + slope*z = bottom + t*dy, x² + z² = (r + t*dr)².
    const q = bottom-y;
    const a = dy*dy - (slope*dr)**2;
    const b = dy*q - slope*slope*r*dr;
    const c = q*q + slope*slope*(x*x-r*r);
    const delta = b*b - a*c;
    if (delta < 0) continue;
    for (const sign of [-1,1]) {
      const t = (-b + sign*sqrt(delta))/a;
      if (t < 0 || t > 1) continue;
      const z = (q+t*dy)/slope;
      if (z > front) { front = z; band = face; }
    }
  }
  if (!band) return;
  brassDepth[j*76*12+i]=front;
  const r = Math.hypot(x,front);
  const u = x/r, v = front/r;
  const {nr,up} = band;
  const altitude = y + slope*front;
  const view = nr*v + up*slope;
  const reflected = 2*view*up - slope;
  const angle = Math.atan2(2*view*nr*u, 2*view*nr*v-1);
  const window = bell((angle+1.26)/.21) + .58*bell((angle+1.67)/.3);
  const warm = bell((angle-.82)/.43) + .31*bell((angle-2.58)/.55);
  const fire = bell((reflected - .89)/.13) * bell((u-.04)/.28);
  const edge = bell((reflected - .48)/.23);
  const wear = sin(x*9 + sin(y*8)) * sin(y*12 + v*27) + .6*cos(altitude*36) + sin(12*r);
  const patina = .93 + .035*wear + .05*sin(angle*16 + sin(r*3));
  const illumination = clamp((altitude-1) / 3) * clamp((r-11)/10 + altitude/16);
  const ambient = 23 + 34*max(0,up) + 5*wear;
  const spec = 180*window + 122*warm + 94*edge + 65*bell(u/.19);
  const intensity = (ambient + spec * (.33 + .67*max(0,reflected)) +
    86*max(0,up)**6 + 380*fire) * patina * (.29+.71*illumination);
  plot(i,j,intensity, intensity*.64+23*window, intensity*.28 + 58*window + 92*fire);
}

export const holder = surface(76, 28, 12, 21, brassPixel);

// Orthographic projection down onto the evolving surface. Cache the
// footprint rays, then resolve visibility from the front to the back.
export const resolution = 16;
const body = document.createElement('canvas');
body.width=28*resolution;
body.height=74*resolution;
const paint=body.getContext('2d');
const frame=paint.createImageData(body.width,body.height);
let rays, cast, updated, active;

function crossSection(config) {
  const rows=[];
  for(let i=0;i<body.width;i++) {
    const x=(i+.5)/resolution-14;
    const ray=[];
    for(let j=100;j>=-100;j--) {
      const z=j/8;
      if(!footprint(config,x,z)) continue;
      const u=x+R, v=z+R;
      const k=Math.floor(u)+Math.floor(v)*N;
      const a=u%1, b=v%1;
      ray.push({z,k,weights:[(1-a)*(1-b),a*(1-b),(1-a)*b,a*b]});
    }
    // Refine the near face for smooth normals between grid samples.
    if(ray.length) {
      let lo=ray[0].z, hi=lo+.125;
      for(let n=0;n<8;n++) {
        const mid=(lo+hi)/2;
        if(footprint(config,x,mid)) lo=mid;
        else hi=mid;
      }
      ray[0].z=lo;
    }
    rows.push({x,ray});
  }
  return rows;
}

// The wall's relief and diffuse shading are fixed by the cast. Only
// the transmission and rim highlight move with the pool and flame.
const wall=new Float32Array(frame.data.length);
function bakeWall(color) {
  for(let i=0;i<rays.length;i++) {
    const {x,ray}=rays[i];
    if(!ray.length) continue;
    const front=ray[0].z;
    const normal=((rays[i-4]?.ray[0]?.z??front)-(rays[i+4]?.ray[0]?.z??front))*resolution/8;
    for(let row=0;row<body.height;row++) {
      const y=84-(row+.5)/resolution;
      const h=relief(x,-y);
      const nx=normal-(relief(x+.04,-y)-h)/.04;
      const ny=-(relief(x,-y-.04)-h)/.04;
      const norm=sqrt(nx*nx+ny*ny+1);
      const diffuse=max(0,(-.77*nx+.32*ny+.54)/norm);
      const shine=max(0,(-.55*nx+.32*ny+.77)/norm)**38;
      const shade=(42+72*diffuse+3.3*front+35*shine+11*h)*(1-.28*bell((x-6)/5));
      const grain=4*sin(i*77.3+row*91.7+sin(i*row));
      const p=4*(row*body.width+i);
      wall[p]=(shade+17*bell((y-22)/8)+22*shine)*color[0]+grain;
      wall[p+1]=(.8*shade+22*shine)*color[1]+grain;
      wall[p+2]=(.52*shade+13*diffuse+22*shine)*color[2]+grain;
      wall[p+3]=exp((y-84)/13);
    }
  }
}

const corners=[0,1,N,N+1];

export function candle(state) {
  const {wax,config,fires}=state;
  const lit=state.lit;
  if(cast!==wax) {
    cast=wax;
    rays=crossSection(config);
    bakeWall(wax.stock.color);
  } else if(active===lit && wax.time-updated<.4) return body;
  updated=wax.time;
  active=lit;
  const color=wax.stock.color, pixels=frame.data;
  pixels.fill(0);
  // Keep the highest projected point in front of each wick. Sample the
  // same rays as the body so partial rims and recessed pools line up.
  for (const f of fires) {
    f.rim ??= new Float32Array(body.width);
    f.rim.fill(0);
  }
  for(let i=0;i<rays.length;i++) {
    const {x,ray}=rays[i];
    if (!ray.length) continue;
    const edge=42+28*cos(x);
    let bottom=body.height;
    let side=true;
    for(const {k,z,weights} of ray) {
      let top=0, liquid=0, sum=0;
      for(let n=0;n<4;n++) {
        const index=k+corners[n], w=weights[n];
        if(!wax.height[index]) continue;
        top+=wax.surface[index]*w;
        liquid+=wax.liquid[index]*w;
        sum+=w;
      }
      if(!sum) continue;
      const rim=top/sum-slope*z;
      for (const f of fires) if(z>=f.z && rim>f.rim[i]) f.rim[i]=rim;
      const stop=max(0,(84-rim)*resolution);
      if(stop>=bottom) continue;
      let glint=0, light=0;
      for(const f of fires) if(f.lit) {
        light+=exp(-((x-f.hotX)**2+(z-f.hotZ)**2)/330)*min(1.3,f.heat/70);
        glint+=bell((x-f.x-.55)/1.23)*bell((z-f.z-4)/2.4);
      }
      light=min(1.17,light*1.52);
      const wet=clamp(liquid/sum*5);
      const transmission=side ? light*exp((84-rim)/13) : 0;
      let row=Math.ceil(bottom);
      while(row>stop) {
        const y=84-(--row+.5)/resolution;
        const p=4*(row*body.width+i);
        const d=rim-y;
        let r,g,b;
        if(side) {
          const glow=transmission*wall[p+3];
          const spec=d<1.5 ? light*bell(d/.47)*edge : 0;
          r=wall[p]+(spec+207*glow)*color[0];
          g=wall[p+1]+(spec+132*glow)*color[1];
          b=wall[p+2]+(spec+33*glow)*color[2];
        } else {
          const spec=wet*(165*glint+62*bell((z+6)/.64)+46*bell((z-7)/1.2));
          const shade=light*(1-.36*wet*bell(z/5));
          const grain=4*sin(i*77.3+row*91.7+sin(i*row));
          r=(132+127*shade+spec)*color[0]+grain;
          g=(98+87*shade-45*wet+spec)*color[1]+grain;
          b=(61+43*shade-39*wet+spec)*color[2]+grain;
        }
        // Adjacent rays can share a pixel. Accumulate their visible
        // fractions, leaving partial coverage at the outer silhouette.
        const coverage=min(bottom,row+1)-max(row,stop);
        const prev=pixels[p+3]/255;
        if(prev) {
          const t=prev/(prev+coverage);
          r+=(pixels[p]-r)*t;
          g+=(pixels[p+1]-g)*t;
          b+=(pixels[p+2]-b)*t;
        }
        pixels[p]=r;
        pixels[p+1]=g;
        pixels[p+2]=b;
        pixels[p+3]=255*(prev+coverage);
      }
      bottom=stop;
      side=false;
    }
  }
  paint.putImageData(frame,0,0);
  return body;
}


// In world space, clip away everything hidden by the near side of the cup.
export function clipRim(ctx,f) {
  ctx.beginPath();
  ctx.moveTo(-100,0);
  for(let i=0;i<f.rim.length;i++) ctx.lineTo((i+.5)/resolution-14,-f.rim[i]);
  ctx.lineTo(100,0);
  ctx.lineTo(100,-220);
  ctx.lineTo(-100,-220);
  ctx.clip();
}
