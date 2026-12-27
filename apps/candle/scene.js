import { candle, holder, melt, rimHeight } from './materials.js';
import { drawWax } from './liquid.js';
import { smoke } from './smoke.js';
import { flame } from './flame.js';

const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d', { alpha:false });
const room = new Image();
room.src = 'room.png';
export const ready = room.decode();

function halo(x,y,w,h,color) {
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(w,h);
  const gradient = ctx.createRadialGradient(0,0,0,0,0,1);
  for (const [stop,opacity] of [[0,1],[.2,.7],[.42,.36],[.7,.1],[1,0]]) {
    gradient.addColorStop(stop, 'rgba(' + color.slice(0,3).join(',') + ',' + opacity*color[3] + ')');
  }
  ctx.fillStyle = gradient;
  ctx.fillRect(-1,-1,2,2);
  ctx.restore();
}

function wick() {
  const color = ctx.createLinearGradient(0,0,0,-12);
  color.addColorStop(0,'#af5c26');
  color.addColorStop(.17,'#351509');
  color.addColorStop(.43,'#0b0504');
  color.addColorStop(.82,'#100504');
  color.addColorStop(1,'#da400d');
  ctx.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const x = (i-4)*.144;
    ctx.beginPath();
    ctx.moveTo(x,0);
    ctx.bezierCurveTo(x-.32, -5, x+.65, -10.7, 4.2 + x*.51,-11.9 + x*.5);
    ctx.lineWidth = .3 + .07*Math.sin(i*3.7);
    ctx.strokeStyle = color;
    ctx.stroke();
  }
  // Charred fibres and a few incandescent points at the tip.
  for (let i = 0; i < 42; i++) {
    const x = 4.11 + .46*Math.sin(i*3.3) - i/21;
    const y = -11.84 + .42*Math.sin(i*4.7) + (i/36)**2;
    ctx.fillStyle = ['#591c09','#ff9022','#25110d','#ab2410'][i%4];
    ctx.beginPath();
    ctx.arc(x,y,.07+.09*(i%3),0,Math.PI*2);
    ctx.fill();
  }
  halo(4.2,-11.8,1.7,1.5,[255,65,0,.49]);
  halo(.05,0,1.35,.28,[105,37,8,.64]);
}

function solids(pool) {
  halo(0,0,63,10,[6,2,1,.91]);
  halo(0,0,37,6,[4,1,0,1]);
  ctx.drawImage(holder,-38,-21,76,28);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-11,-13.6);
  ctx.bezierCurveTo(-8,-11.15,8,-11.15,11,-13.6);
  ctx.lineTo(12,-pool-6);
  ctx.lineTo(-12,-pool-6);
  ctx.clip();
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-10.5,0);
  for (let i = -84; i <= 84; i++) ctx.lineTo(i/8,-pool-rimHeight(i/8));
  ctx.lineTo(10.5,0);
  ctx.clip();
  ctx.drawImage(candle,-12,-84,24,72);
  ctx.restore();
  ctx.globalCompositeOperation = 'lighter';
  ctx.drawImage(melt,-12,-pool-6,24,72);
  ctx.globalCompositeOperation = 'source-over';
  halo(0,-12,22,6,[24,7,1,.69]);
  ctx.restore();
}

export function draw(state,t,zoom,exposure,smokeTime=t,cooling=0) {
  const w = innerWidth, h = innerHeight;
  const density = Math.min(devicePixelRatio,2, 2200 / Math.max(w,h));
  const width = Math.round(w*density), height = Math.round(h*density);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  ctx.imageSmoothingQuality = 'high';
  ctx.setTransform(width/w,0,0,height/h,0,0);
  const base = Math.max(h*.72, Math.min(h*.786, h-94));
  const unit = Math.min(w/85, (base - Math.min(h*.24,Math.max(60,h*.19)))/120);
  const rim = state.length + 18;
  const pool = rim + state.wax.level;
  const magnification = 1 + zoom * (Math.min(h/74,w/30)/unit - 1);
  const focus = base - unit*(pool+22);
  ctx.translate(w/2, focus + zoom*(h*.47-focus));
  ctx.scale(magnification,magnification);
  ctx.translate(-w/2,-focus);
  const light = state.radiation / 13.03;
  const roomWidth = Math.max(h*1.16,w);
  ctx.fillStyle = '#060507';
  ctx.fillRect(0,0,w,h);
  const shift = Math.min(0,base-h*.76);
  ctx.drawImage(room,(w-roomWidth)/2,shift*2,roomWidth,h-shift*2);

  ctx.translate(w/2,base);
  ctx.scale(unit,unit);
  const distance = pool + 19;
  ctx.globalCompositeOperation = 'screen';
  halo(0,-2, 1.05*distance, .205*distance,[255,124,32, .14*light*(97/distance)**1.4]);
  ctx.globalCompositeOperation = 'source-over';
  solids(rim);
  drawWax(ctx, rim, state.wax, light);
  ctx.translate(0,-pool);

  if (light) {
    ctx.globalCompositeOperation = 'screen';
    halo(1,-19,70,70,[255,119,23,.24*light]);
    halo(1,-19,33,42,[255,98,6,.27*light]);
    halo(1,-21,16,29,[255,125,8,.54*light]);
    halo(1,-21,9,22,[255,179,30,.66*light]);
    ctx.globalCompositeOperation = 'source-over';
    wick();
    ctx.globalCompositeOperation = 'screen';
    ctx.drawImage(flame(state,t,exposure),-10,-48,20,44);
    ctx.globalCompositeOperation = 'source-over';
  } else {
    wick();
    ctx.save();
    ctx.resetTransform();
    ctx.fillStyle = '#050918d6';
    ctx.fillRect(0,0,width,height);
    ctx.restore();
  }
  smoke(ctx,state,t,smokeTime,exposure,cooling);
}
