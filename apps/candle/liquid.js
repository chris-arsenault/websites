import { rimHeight } from './materials.js';

const { sin, cos, sqrt, min, max, PI } = Math;

function ellipse(ctx, x, y, rx, ry, fill) {
  ctx.beginPath();
  ctx.ellipse(x,y,rx,ry,0,0,2*PI);
  ctx.fillStyle = fill;
  ctx.fill();
}

// Look down into the pool through the opening behind the near lip.
function surface(ctx, top, level, light) {
  ctx.save();
  ctx.translate(0,-top);
  ctx.beginPath();
  ctx.moveTo(-10.5,-4);
  for (let i = -84; i <= 84; i++) ctx.lineTo(i/8,-rimHeight(i/8));
  ctx.lineTo(10.5,-4);
  ctx.clip();
  ctx.translate(0,-level);
  const r = 9.6 + level * 3.7;
  const sheen = ctx.createLinearGradient(0,-1.8,0,1.8);
  sheen.addColorStop(0,'#ffda84');
  sheen.addColorStop(.22,'#d67922');
  sheen.addColorStop(.57,'#9c4113');
  sheen.addColorStop(.85,'#ffb839');
  sheen.addColorStop(1,'#fff6c9');
  ellipse(ctx,0,0,r,r*.18,sheen);
  ctx.lineWidth = .1;
  ctx.strokeStyle = '#ffeaaa';
  ctx.stroke();
  ellipse(ctx,0,0,1.3,.26,'#6a2e11');
  if (light) {
    const x = .46 + 3*(light-1);
    ellipse(ctx,x,.8,1.52,.64,'#ffbf40aa');
    ellipse(ctx,x,.86,.8,.46,'#fff8ca');
    ellipse(ctx,-4,-1.12,1.84,.09,'#ffe8a9');
  }
  ctx.restore();
}

// Drain over the collar, then spread along the flare of the socket.
function position(x, height) {
  const angle = Math.asin(x/10.5);
  const flare = min(1,max(0,(7-height)/3.4));
  const collar = min(1,max(0,(15-height)/1.5));
  const radius = 10.5 + 1.8*collar + 4.1*flare;
  const u = angle*(1-flare) + Math.sign(x)*flare*1.24;
  return [radius*sin(u) + .15*sin(height*.63+x) + .17*cos(height*.32+x),
    -height + radius*cos(u)*.18];
}

// Accumulate the wax in a height field. Surface normals from adjacent
// samples let the solidifying film merge into the shading of the wall.
const scale = 7;
const layer = document.createElement('canvas');
const width = layer.width = 36*scale;
const height = layer.height = 84*scale;
const paint = layer.getContext('2d');
const image = paint.createImageData(width,height);
const relief = new Float32Array(width*height);
const wetness = new Float32Array(width*height);

function rivulet(top, trail) {
  const {x,height:tip,film,bead,wet} = trail;
  const radius = Math.cbrt(3*bead/(4*PI));
  const rim = -top-rimHeight(x)-.35;
  const [bx,by] = position(x,tip);
  // A bead elongates as it descends, then rounds off when it cools.
  const tail = radius*(1.63+.24*wet);
  const start = Math.floor((84 + rim)*scale);
  const end = Math.ceil((84 + by + tail)*scale);
  for (let j=start; j<=end; j++) {
    const y = j/scale - 84;
    const dy = y-by;
    // Correct for depth in the shallow downward view.
    const projected = position(x,-y)[1];
    const center = dy >= 0 ? bx : position(x,min(top,-y + (projected-y)))[0];
    const widthFactor = 1 + .14*sin(.7*y+x) + .2*cos(.23*y-x) + .75*Math.exp(-(y-rim)/2);
    const w = sqrt(film)*widthFactor;
    const cap = max(0,1-(dy/(tail||.01))**2);
    const limit = max(2*w,1.3*radius);
    const left = max(0,Math.floor((center-limit+18)*scale));
    const right = min(width-1,(center+limit+18)*scale);
    for (let i=left; i<=right; i++) {
      const dx = i/scale-18-center;
      const profile = (dx*dx + max(0,dy)**2)/(w*w);
      const strip = film/(1.77*w) * Math.exp(-profile);
      const drop = sqrt(max(0,radius*radius*cap-dx*dx));
      const k = j*width+i;
      const value = max(strip,drop)*min(1,max(0,(y-rim)*1.45));
      relief[k] += value;
      if (value > .01) wetness[k] = max(wetness[k],wet);
    }
  }
}

function trails(ctx,top,runs) {
  if (!runs.length) return;
  relief.fill(0);
  wetness.fill(0);
  for (const run of runs) if (run.onWall > 0) rivulet(top,run);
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
    pixels[p+1] = base*.77 + 82*transmission;
    pixels[p+2] = base*.49 + 34*transmission + .45*spec;
    pixels[p+3] = 255*min(1,h*5)*min(1,.46+.38*wet+.5*socket+.36*Math.abs(shade));
  }
  paint.putImageData(image,0,0);
  ctx.drawImage(layer,-18,-84,36,84);
}

// Wax spreads into a low mound on either side of the socket. Project the
// contact patch onto the saucer and mask its front edge behind the rim.
function puddle(ctx, side, volume, wet) {
  if (!volume) return;
  const r = Math.cbrt(volume/(PI*.19));
  const h = .19*r;
  const x = 15.4 + .5*r;
  ctx.save();
  ctx.scale(side,1);
  const color = ctx.createLinearGradient(0,-3.15-h,0,-1.9);
  color.addColorStop(0,'#ffdc9e');
  color.addColorStop(.48,'#dfaf77');
  color.addColorStop(1,'#865026');
  ellipse(ctx,x,-2.7,r*1.18,.31*r,'#34150991');
  const patch = new Path2D();
  for (let i=0; i<=80; i++) {
    const a = 2*PI*i/80;
    const extent = r*(1+.09*cos(a*3+side)+.055*sin(a*6+side)+.03*cos(a*11));
    patch.lineTo(x+extent*cos(a),-2.83-h+.18*extent*sin(a));
  }
  ctx.save();
  ctx.translate(0,h*.58);
  ctx.fillStyle = color;
  ctx.fill(patch);
  ctx.restore();
  const sheen = ctx.createRadialGradient(x-r*.35,-3-h,0,x,-2.8-h,r);
  sheen.addColorStop(0,'#ffdda0');
  sheen.addColorStop(.7,wet ? '#e9a950' : '#deac74');
  sheen.addColorStop(1,'#f9d599');
  ctx.fillStyle = sheen;
  ctx.fill(patch);
  ctx.clip(patch);
  ellipse(ctx,x-.28*r,-2.82-h*1.4,r*.44,.037*r,'#fff6cb');
  ellipse(ctx,x+.59*r,-2.82-h*.56,r*.21,.024*r,'#fff6cb');
  ctx.restore();
}

export function drawWax(ctx, top, wax, light) {
  surface(ctx,top,wax.level,light);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-36,-90);
  for (let x = -36; x <= 36; x++) ctx.lineTo(x,-8.16+.18*sqrt(36**2-x*x));
  ctx.lineTo(36,-90);
  ctx.clip();
  trails(ctx,top,wax.trails);
  for (const side of [-1,1]) {
    let volume = 0, wet = 0;
    for (const trail of wax.trails) {
      if (trail.x*side > 0 && trail.dish > 0) {
        volume += trail.dish;
        wet = max(wet,trail.wet);
      }
    }
    puddle(ctx,side,volume,wet > .5);
  }
  ctx.restore();
}
