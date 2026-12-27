import { centre, floor, size } from './deposits.js';
import { brassDepth } from './materials.js';

const { sin, cos, sqrt, min, max, PI } = Math;

// Drain over the collar, then spread along the flare of the socket.
function position(x, height, z) {
  const u = Math.atan2(x,z);
  const flare = min(1,max(0,(7-height)/3.4));
  const collar = min(1,max(0,(15-height)/1.5));
  const radius = Math.hypot(x,z)*(1-collar) + 12.3*collar + 4.1*flare;
  const depth=radius*cos(u);
  return [radius*sin(u),-height+depth*.18,depth];
}

// Accumulate the wax in a height field. Surface normals from adjacent
// samples let the solidifying film merge into the shading of the wall.
const scale = 12;
const layer = document.createElement('canvas');
const width = layer.width = 36*scale;
const height = layer.height = 84*scale;
const paint = layer.getContext('2d');
const image = paint.createImageData(width,height);
const relief = new Float32Array(width*height);
const coverage = new Float32Array(width*height);
const wetness = new Float32Array(width*height);

function rivulet(trail) {
  const {x,z,vol,solid}=trail;
  // Reconstruct a rounded cross-section from local volume per mm.
  // Each row has its own liquid fraction, width and surface relief.
  const start=max(1,Math.floor((84-vol.findLastIndex(v=>v>0)-1+.18*z)*scale));
  for(let j=start;j<height-1;j++) {
    const y=(j+.5)/scale-84;
    const h=-y+(position(x,-y,z)[1]-y);
    if(h<3 || h>=vol.length-1) continue;
    const k=Math.floor(h), t=h-k;
    const area=(1-t)*vol[k]+t*vol[k+1];
    if(area<.001) continue;
    const liquid=max(0,area-((1-t)*solid[k]+t*solid[k+1]));
    const wet=min(1,sqrt(liquid/min(area,PI*1.6**2/8)));
    const side=x/(Math.hypot(x,z)||1);
    // The cross-section is a half disc of the simulated area. Seen
    // edge-on, only its outward half projects past the silhouette.
    const radius=sqrt(2*area/PI);
    const [u,,depth]=position(x,h,z);
    const center=u+side*radius*.5;
    const row=Math.floor((21+y)*res);
    const w=radius*(1-.5*side*side);
    const left=max(0,(center-w+18)*scale);
    const right=min(width,(center+w+18)*scale);
    for(let i=Math.floor(left);i<right;i++) {
      // Sample at the midpoint of the covered part of this pixel.
      const a=max(i,left), b=min(i+1,right);
      const dx=((a+b)*.5/scale-18-center)/w;
      const value=radius*sqrt(max(0,1-dx*dx));
      // The same camera ray may hit a nearer deposit in the dish.
      const col=Math.floor(((i+.5)/scale+20)*res);
      if(row>=0 && dishDepth[row*dish.width+col]>depth+value) continue;
      const p=j*width+i;
      if(value>relief[p]) {
        relief[p]=value;
        coverage[p]=b-a;
        wetness[p]=wet;
      }
    }
  }
}

function projectTrails(top,wax) {
  const {trails:runs,stock:{color:tint}}=wax;
  relief.fill(0);
  for (const run of runs) if (run.z>=0) rivulet(run);
  const pixels = image.data;
  pixels.fill(0);
  for (let k = width; k < relief.length-width; k++) {
    const h = relief[k];
    if (h < .008) continue;
    const dx = (relief[k+1]-relief[k-1])*scale*.5;
    const dy = (relief[k+width]-relief[k-width])*scale*.5;
    const norm = Math.hypot(dx,dy,1);
    const shine = max(0,(.43*dx+.46*dy+.776)/norm)**28;
    const wet = wetness[k];
    const y = 84 - Math.floor(k/width)/scale;
    const socket = min(1,max(0,13-y));
    const transmission = Math.exp(-max(0,top-y)/13);
    const shade = (dx*.76+dy*.44)/norm;
    const spec = shine*(35+180*wet);
    const base = 146 + 79*shade + 26*socket + 23*wet + spec;
    const p = 4*k;
    pixels[p] = base + 130*transmission;
    pixels[p+1] = tint[1]*(base*.81 + 86*transmission);
    pixels[p+2] = tint[2]*(base*.57 + 40*transmission) + .45*spec;
    pixels[p+3] = 255*coverage[k]*min(1,h*7)*min(1,.78+.18*wet+.22*socket+.36*Math.abs(shade));
  }
  paint.putImageData(image,0,0);
}

// Project the changing film from the back of the dish to the front.
// Compare with the same brass rays used for the holder, so the socket
// and front lip hide wax farther from the camera.
const dish=document.createElement('canvas');
const res=6;
dish.width=76*res;
dish.height=28*res;
const dishDepth=new Float32Array(dish.width*dish.height);
const brush=dish.getContext('2d');
const frame=brush.createImageData(dish.width,dish.height);
const corners=[0,1,size,size+1];
const gradientX=new Float32Array(floor.length);
const gradientZ=new Float32Array(floor.length);
let lastPlate, lastTime;
function projectDish(wax) {
  const {vol,solid}=wax.plate;
  const tint=wax.stock.color;
  // Interpolate vertex normals across the film, including the slope
  // of the underlying metal and the edge of the deposit.
  for(let i=0;i<floor.length;i++) {
    if(!Number.isFinite(floor[i])) continue;
    const level=j=>Number.isFinite(floor[j]) ? floor[j]+vol[j] : floor[i];
    gradientX[i]=(level(i+1)-level(i-1))*.5;
    gradientZ[i]=(level(i+size)-level(i-size))*.5;
  }
  dishDepth.fill(-Infinity);
  const pixels=frame.data;
  pixels.fill(0);
  for(let i=0;i<dish.width;i++) {
    const x=(i+.5)/res-38+centre;
    if(x<0 || x>=size-1) continue;
    const a=x%1;
    for(let v=0;v<(size-1)*3;v++) {
      const z=v/3, b=z%1;
      const k=Math.floor(x)+Math.floor(z)*size;
      if(vol[k]+vol[k+1]+vol[k+size]+vol[k+size+1]<.01) continue;
      let base=0, h=0, wet=0, sum=0, dx=0, dz=0;
      for(const d of corners) {
        const n=k+d;
        if(!Number.isFinite(floor[n])) continue;
        const u=d%size ? a : 1-a;
        const w=d>=size ? b : 1-b;
        const weight=u*w;
        sum+=weight;
        base+=weight*floor[n];
        h+=weight*vol[n];
        wet+=weight*(vol[n]-solid[n]);
        dx+=weight*gradientX[n];
        dz+=weight*gradientZ[n];
      }
      if(h<.006 || sum<.5) continue;
      wet=min(1,wet/h);
      const depth=z-centre;
      const bottom=base/sum-.18*depth;
      const top=bottom+h/sum;
      dx/=sum;
      dz/=sum;
      const norm=sqrt(1+dx*dx+dz*dz);
      const light=max(0,(.53*dx+.64-.55*dz)/norm);
      const glint=max(0,(.2*dx+.89-.41*dz)/norm)**32;
      const bounce=Math.exp(-((x-centre)**2+depth**2)/850);
      const reflection=Math.exp(-(((x-centre)/6)**2))*max(0,1-dz)**2;
      const first=max(0,Math.floor((21-top)*res));
      const end=min(dish.height,Math.ceil((21-bottom)*res));
      for(let j=first;j<end;j++) {
        if(brassDepth[(2*j+1)*dish.width*2+2*i+1]>depth+.1) continue;
        dishDepth[j*dish.width+i]=depth;
        const p=4*(j*dish.width+i);
        const distance=top-21+(j+.5)/res;
        const shine=(glint*(48+125*wet)+reflection*20)*Math.exp(-max(0,distance)*2);
        const shade=(101+134*light+30*bounce-37*wet)*(.57+.43*Math.exp(-max(0,distance)));
        pixels[p]=(shade+22*bounce)*tint[0]+shine;
        pixels[p+1]=shade*.83*tint[1]+shine;
        pixels[p+2]=shade*.59*tint[2]+shine;
        pixels[p+3]=255*min(1,h*6)*(1-.19*wet);
      }
    }
  }
  brush.putImageData(frame,0,0);
}

// Compare a world-space point to both visible surfaces of the holder.
export function behindHolder(x,y,z,wax) {
  const u=x+38, v=21-y+.18*z;
  if(u<0 || u>=76 || v<0 || v>=28) return false;
  return brassDepth[Math.floor(v*12)*76*12+Math.floor(u*12)]>z ||
    (wax.plate===lastPlate && dishDepth[Math.floor(v*res)*dish.width+Math.floor(u*res)]>z);
}

export function drawWax(ctx,top,wax) {
  if(!wax.trails.length) return;
  if(lastPlate!==wax.plate || wax.time-lastTime>=.08) {
    projectDish(wax);
    projectTrails(top,wax);
    lastPlate=wax.plate;
    lastTime=wax.time;
  }
  ctx.drawImage(dish,-38,-21,76,28);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-36,-90);
  for (let x = -36; x <= 36; x++) ctx.lineTo(x,-8.16+.18*sqrt(36**2-x*x));
  ctx.lineTo(36,-90);
  ctx.clip();
  ctx.drawImage(layer,-18,-84,36,84);
  ctx.restore();
}
