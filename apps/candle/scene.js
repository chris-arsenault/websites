import { candle, holder, clipRim } from './materials.js';
import { drawWax } from './liquid.js';
import { smoke } from './smoke.js';
import { flame } from './flame.js';

const canvas = document.querySelector('#room');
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

function wick(w,diameter,ember) {
  const end=-w.rise+.18*w.dz;
  const color = ctx.createLinearGradient(0,0,0,end);
  color.addColorStop(0,'#af5c26');
  color.addColorStop(.17,'#351509');
  color.addColorStop(.43,'#0b0504');
  color.addColorStop(.82,'#100504');
  color.addColorStop(1,ember>.2?'#da400d':'#120906');
  ctx.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const x = (i-4)*.096*diameter;
    ctx.beginPath();
    ctx.moveTo(x,0);
    ctx.lineTo(x,-w.stem);
    for(let n=1;n<=12;n++) {
      const angle=(w.length-w.stem)*n/(12*w.radius);
      const offset=(w.radius-x)*(1-Math.cos(angle));
      ctx.lineTo(x+offset*Math.cos(w.azimuth),
        -w.stem-(w.radius-x)*Math.sin(angle)+.18*offset*Math.sin(w.azimuth));
    }
    ctx.lineWidth = diameter*(.2 + .047*Math.sin(i*3.7));
    ctx.strokeStyle = color;
    ctx.stroke();
  }
  // Charred fibres and a few incandescent points at the tip.
  for (let i = 0; i < 42; i++) {
    const x = w.dx + .46*Math.sin(i*3.3) - i/21;
    const y = end + .42*Math.sin(i*4.7) + i/38;
    ctx.fillStyle = ember<.2?'#20100b':['#591c09','#ff9022','#25110d','#ab2410'][i%4];
    ctx.beginPath();
    ctx.arc(x,y,.07+.09*(i%3),0,Math.PI*2);
    ctx.fill();
  }
  halo(w.dx,end,1.7,1.5,[255,65,0,.49*ember]);
  halo(.05,0,1.35,.28,[105,37,8,.64]);
}

let camera;
export function point(x,y) {
  const p = camera.transformPoint({x:x*canvas.width/innerWidth,y:y*canvas.height/innerHeight});
  return [p.x,-p.y];
}

function solids(state) {
  halo(0,0,63,10,[6,2,1,.91]);
  halo(0,0,37,6,[4,1,0,1]);
  ctx.drawImage(holder,-38,-21,76,28);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-14,-14);
  ctx.bezierCurveTo(-8,-11.15,8,-11.15,14,-14);
  ctx.lineTo(14,-84);
  ctx.lineTo(-14,-84);
  ctx.clip();
  ctx.drawImage(candle(state),-14,-84,28,74);
  halo(0,-12,22,6,[24,7,1,.69]);
  ctx.restore();
}

export function draw(state,zoom) {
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
  const pool = state.flow.origin;
  const magnification = 1 + zoom * (Math.min(h/88,w/38)/unit - 1);
  const focus = base - unit*(pool+24);
  ctx.translate(w/2, focus + zoom*(h*.47-focus));
  ctx.scale(magnification,magnification);
  ctx.translate(-w/2,-focus);
  const light = Math.min(1.6,state.total("heat")*state.wax.stock.radiation/13.03);
  const roomWidth = Math.max(h*1.16,w);
  ctx.fillStyle = '#060507';
  ctx.fillRect(0,0,w,h);
  const shift = Math.min(0,base-h*.76);
  ctx.drawImage(room,(w-roomWidth)/2,shift*2,roomWidth,h-shift*2);

  ctx.translate(w/2,base);
  ctx.scale(unit,unit);
  camera = ctx.getTransform().inverse();
  const distance = pool + 19;
  ctx.globalCompositeOperation = 'screen';
  halo(0,-2, 1.05*distance, .205*distance,[255,124,32, .14*light*(97/distance)**1.4]);
  ctx.globalCompositeOperation = 'source-over';
  solids(state);
  drawWax(ctx,pool,state.wax);
  const fires = [...state.fires].sort((a,b)=>a.z-b.z);
  for (const f of fires) {
    ctx.save();
    ctx.translate(f.x,-f.source+.18*f.z);
    if(f.lit) {
      const strength=Math.min(1.25,f.heat/76);
      const mid=f.tip*.5;
      const center=f.path[Math.round(mid)].x-f.x;
      ctx.globalCompositeOperation='screen';
      halo(center,-mid,70,70,[255,119,23,.24*strength]);
      halo(center,-mid,33,42,[255,98,6,.27*strength]);
      halo(center,-mid,16,29,[255,125,8,.54*strength]);
      halo(center,-mid,9,22,[255,179,30,.66*strength]);
      ctx.globalCompositeOperation='source-over';
    }
    ctx.restore();
    ctx.save();
    clipRim(ctx,f);
    ctx.translate(f.x,-f.y+.18*f.z);
    if(f.wick.length>0) wick(f.wick,state.config.diameter,Math.exp(-f.cool));
    ctx.translate(0,f.y-f.source);
    if(f.lit) {
      ctx.globalCompositeOperation='screen';
      ctx.drawImage(flame(f),-48,-64,96,60);
    }
    ctx.restore();
  }
  if(!light) {
    ctx.save();
    ctx.resetTransform();
    ctx.fillStyle='#050918b0';
    ctx.fillRect(0,0,width,height);
    ctx.restore();
  }
  for(const f of fires) {
    ctx.save();
    clipRim(ctx,f);
    ctx.translate(f.x,-f.source+.18*f.z);
    if(!f.lit) halo(f.wick.dx,-11+.18*f.wick.dz,1.5,1.1,[255,76,12,.85*Math.exp(-f.cool)]);
    smoke(ctx,f,state.flow,state.time);
    ctx.restore();
  }
}
