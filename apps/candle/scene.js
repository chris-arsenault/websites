import { reading, tableLayout, brand, inscription } from './secrets.js?v=3';
import { candle, holder, clipRim, resolution } from './materials.js';
import { drawWax, behindHolder } from './liquid.js';
import { smoke } from './smoke.js?v=3';
import { illuminate } from './optics.js';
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

function wick(f,diameter,wax) {
  const w=f.wick, ember=Math.exp(-f.cool);
  const exposed=w.length-w.charred;
  for(const p of w.points) {
    const x=f.x+p.x, y=f.y+p.y, z=f.z+p.z;
    p.hidden=w.bent && (behindHolder(x,y,z,wax) ||
      (p.angle<Math.PI/2 && y-.18*z<f.rim[Math.floor((x+14)*resolution)]));
  }
  const end=-w.rise+.18*w.dz;
  const color = ctx.createLinearGradient(0,0,w.dx,end);
  color.addColorStop(0,ember>.2?'#af5c26':'#5e422a');
  color.addColorStop(.17,'#351509');
  color.addColorStop(.43,'#0b0504');
  color.addColorStop(.82,'#100504');
  color.addColorStop(1,ember>.2?'#da400d':'#120906');
  const cotton=ctx.createLinearGradient(0,-6,0,28);
  cotton.addColorStop(0,'#b98e5d');
  cotton.addColorStop(.42,'#705235');
  cotton.addColorStop(1,'#422f20');
  ctx.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const x = (i-4)*.096*diameter;
    ctx.lineWidth = diameter*(.2 + .047*Math.sin(i*3.7));
    ctx.beginPath();
    ctx.moveTo(x,0);
    let fresh=!f.lit && exposed>0;
    ctx.strokeStyle=fresh ? cotton : color;
    let hidden=false;
    for(const p of w.points) {
      const fibre=fresh ? x+.055*Math.sin(p.s*4+i) : x;
      const u=p.x+fibre*Math.cos(p.angle), v=-p.y+.18*p.z+fibre*Math.sin(p.angle);
      if(hidden || p.hidden) ctx.moveTo(u,v);
      else ctx.lineTo(u,v);
      hidden=p.hidden;
      if(fresh && p.s>=exposed) {
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(u,v);
        ctx.strokeStyle='#20130f';
        fresh=false;
      }
    }
    ctx.stroke();
  }
  if(w.points.at(-1)?.hidden) return;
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

function solids(state,mark) {
  halo(0,0,63,10,[6,2,1,.91]);
  halo(0,0,37,6,[4,1,0,1]);
  brand(ctx,mark);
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
  // Bound the full-frame composites, especially on high-DPI displays.
  const budget = illuminate ? 3840*2160 : 2560*1440;
  const density = Math.min(devicePixelRatio,Math.sqrt(budget/(w*h)));
  const width = Math.round(w*density), height = Math.round(h*density);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  ctx.imageSmoothingQuality = 'high';
  ctx.setTransform(width/w,0,0,height/h,0,0);
  const mark = reading(state);
  const home = Math.max(h*.72, Math.min(h*.786, h-94));
  const heightScale = (home - Math.min(h*.24,Math.max(60,h*.19)))/120;
  const unit = Math.min(w/(85+27*mark.pan),heightScale);
  const layout = tableLayout(ctx,mark,w,h,home,Math.min(w/112,heightScale));
  const base = home-layout.lift*mark.pan;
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
  // The back edge of the wood is 64.4% down the room image. Keep the
  // far side of the ring on the table as the view opens up.
  const shift = Math.min(0,base-h*.76,(base-27*unit-h*.644)/.712);
  ctx.drawImage(room,(w-roomWidth)/2,shift*2,roomWidth,h-shift*2);

  ctx.translate(w/2,base);
  ctx.scale(unit,unit);
  camera = ctx.getTransform().inverse();
  const distance = pool + 19;
  ctx.globalCompositeOperation = 'screen';
  halo(0,-2, 1.05*distance, .205*distance,[255,124,32, .14*light*(97/distance)**1.4]);
  ctx.globalCompositeOperation = 'source-over';
  solids(state,mark);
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
    if(!f.wick.bent) clipRim(ctx,f);
    ctx.translate(f.x,-f.y+.18*f.z);
    if(f.wick.length>0) wick(f,state.config.diameter,state.wax);
    ctx.translate(0,f.y-f.source);
    if(f.lit) {
      ctx.globalCompositeOperation='screen';
      flame(ctx,f);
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
    smoke(ctx,f,state.flow,state.time,mark);
    ctx.restore();
  }
  inscription(ctx,mark,layout,unit);
}
