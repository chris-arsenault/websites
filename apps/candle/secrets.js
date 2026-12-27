import { readings } from './readings.js';

// A casting draws once. Keep its citation alongside the saved candle so
// reload, reset, and relighting all return to the same words.
const collections=Object.values(readings);
const citations=new Map(collections.flat().map(entry=>[entry[0],entry]));
const pick=list=>list[Math.floor(Math.random()*list.length)];
export function chooseReading(citation) {
  return citations.get(citation) ?? pick(pick(collections));
}

// Continuous strokes, traced from the wick upwards. Each word selects a
// shape and handedness. Sample arc length once, then bend the samples
// with the same drifting air as the ordinary smoke filament.
const strokes=[
  'M0 0 C-6 7 8 11 0 20 C-10 30 -15 12 0 12 C15 12 10 30 0 20 Q-5 14 0 9 L0 32',
  'M0 0 Q-4 6 0 11 L9 20 Q0 29 -9 20 L0 11 C9 2 13 18 0 18 C-12 18 -6 25 0 32',
  'M0 0 C6 7 -8 14 0 19 C8 24 11 11 0 9 C-13 7 -14 24 0 27 C-8 20 -2 15 6 17 Q-2 23 0 32',
  'M0 0 C-7 9 7 12 0 16 C-9 20 -11 9 0 9 Q9 9 9 23 L-9 23 Q-9 18 0 16 C12 13 1 26 0 32',
  'M0 0 Q-5 6 0 9 L9 16 Q0 28 -9 16 Q0 4 9 16 Q0 21 -9 16 L0 25 Q3 28 0 32',
  'M0 0 C9 9 -8 7 -6 19 C-5 26 8 26 8 16 Q8 8 0 10 Q-8 12 0 20 Q8 12 0 10 L0 32',
  'M0 0 Q6 9 0 14 L-9 9 L0 25 L9 9 L0 14 C-10 20 -6 27 0 27 C8 27 9 21 0 14 L0 32',
  'M0 0 C-9 12 10 11 9 18 C8 25 -9 25 -9 16 C-9 8 7 8 6 16 C5 23 -6 20 -3 14 Q3 10 0 32',
  'M0 0 Q5 7 0 10 L-9 16 L0 24 L9 16 L0 10 L0 27 Q-6 27 -8 21 Q0 27 8 21 Q2 27 0 32',
  'M0 0 Q-5 6 0 10 C9 17 12 10 6 9 C-1 8 -10 16 -7 21 Q0 29 7 21 C10 15 -3 12 -7 16 Q0 21 0 32'
];
const samples=112;
const curves=strokes.map(d=>{
  const path=document.createElementNS('http://www.w3.org/2000/svg','path');
  path.setAttribute('d',d);
  const length=path.getTotalLength();
  return Array.from({length:samples+1},(_,i)=>path.getPointAtLength(i*length/samples));
});

const clamp=x=>Math.min(1,Math.max(0,x));
function smooth(x) {
  x=clamp(x);
  return x*x*(3-2*x);
}

function glyph(word) {
  let key=0;
  for(const c of word) key=(key*31+c.codePointAt(0))>>>0;
  return {target:curves[key%curves.length],sign:key&16 ? 1 : -1};
}

// Project a circle onto the tabletop. Repeat short sequences whole so
// that a brief passage still encircles the saucer.
function circle(words) {
  const count=words.length*Math.ceil(14/words.length);
  const marks=[];
  for(let i=0;i<count;i++) {
    const {target,sign}=words[i%words.length];
    const angle=Math.PI-i*2*Math.PI/count;
    const c=Math.cos(angle), s=Math.sin(angle);
    const points=target.map(({x,y})=>{
      const r=46+(y-16)*.41, t=x*sign*Math.min(.4,9/count);
      return [r*c-t*s,(r*s+t*c)*.36-5.6];
    });
    marks.push(points);
  }
  return marks;
}

const ringStart=5*60; // Seconds on the candle's burn clock.
const glyphSeconds=6;
const burns=new WeakMap();
export function reading(state) {
  let book=burns.get(state);
  if(!book) {
    const [,text]=chooseReading(state.config.reading);
    const words=text.split(' '), glyphs=words.map(glyph);
    book={words,glyphs,marks:circle(glyphs),etched:new Path2D(),completed:0,progress:0};
    burns.set(state,book);
  }
  // A gust can put the flame out long before the fuel is exhausted.
  const spent=!state.lit && !state.canLight;
  if(spent) book.ended??=state.time;
  if(state.lit) {
    // The melt surface starts at 78 mm and the wick loses feed at 18 mm.
    const height=state.fires.reduce((sum,f)=>sum+f.y,0)/state.fires.length;
    book.progress=Math.max(book.progress,clamp((78-height)/60));
  }
  const p=spent ? 1 : book.progress;
  const sinceStart=state.elapsed-ringStart;
  let cursor=0;
  if(sinceStart>=0) {
    // Trace the first glyph even if the melt level holds steady. Spread
    // the rest of the passage over the remaining height of this candle.
    book.startProgress??=p;
    const remaining=1-book.startProgress;
    const progress=remaining>0 ? (p-book.startProgress)/remaining : 1;
    cursor=clamp(sinceStart/glyphSeconds)+progress*(book.marks.length-1);
    if(spent) cursor=book.marks.length;
  }
  const index=sinceStart<0 ? Math.floor(state.time/glyphSeconds) : Math.min(book.marks.length-1,Math.floor(cursor));
  const {target,sign}=book.glyphs[index%book.glyphs.length];
  // Ease between strokes on the room clock, even when several letters
  // arrive in a single time-lapse step.
  if(!book.curve) book.curve=target.map(({x,y})=>({x:x*sign,y}));
  const blend=1-Math.exp(-8*(state.time-(book.time??state.time)));
  book.time=state.time;
  for(let i=0;i<=samples;i++) {
    const v=book.curve[i];
    v.x+=blend*(sign*target[i].x-v.x);
    v.y+=blend*(target[i].y-v.y);
  }
  const pulse=.5+.5*Math.cos(state.time*1.05);
  const fold=.76+.24*smooth(p/.61);
  return {
    book,cursor,curve:book.curve,
    wick:state.fires.find(f=>f.lit),time:state.time,
    strength:fold*(.3+.7*fold+(.7-.48*fold)*pulse),
    fold:fold*(.57+.43*fold+.43*(1-fold)*pulse),
    translation:spent ? smooth((state.time-book.ended)/1.6) : 0,
    pan:spent ? 1 : smooth(1+sinceStart/60)
  };
}

function filament(ctx,path,opacity) {
  ctx.lineCap=ctx.lineJoin='round';
  for(const [width,alpha] of [[2.25,.052],[1.1,.12],[.53,.2],[.21,.22]]) {
    ctx.globalAlpha=opacity*alpha;
    ctx.lineWidth=width;
    ctx.stroke(path);
  }
}

// Flow is sampled at the *folded* height. Crossing strands then move
// together in a gust, while the small eddies still separate the fibres.
export function curl(ctx,mark,axis,scale,origin) {
  const {curve,fold,strength,time}=mark;
  const fade=ctx.createLinearGradient(0,0,0,-35);
  fade.addColorStop(0,'transparent');
  fade.addColorStop(.28,'#c7b598');
  fade.addColorStop(.53,'#fff1da');
  fade.addColorStop(.72,'#cfbec2');
  fade.addColorStop(1,'transparent');
  ctx.save();
  ctx.translate(0,-origin);
  ctx.strokeStyle=fade;
  for(let thread=-1;thread<=1;thread++) {
    const path=new Path2D();
    for(let i=0;i<=samples;i++) {
      const u=i/samples, {x,y}=curve[i];
      const phase=8*u-time*1.7+thread*.6;
      const h=2+32*u+fold*(y-32*u)+.5*Math.sin(phase)+thread*.36;
      const drift=axis[Math.round(h*scale)];
      const sway=Math.sin(phase*1.7)*(.27+.42*u)+thread*.51*Math.cos(phase);
      path.lineTo(drift+x*fold+sway,-h);
    }
    filament(ctx,path,strength*(thread===0 ? .81 : .25));
  }
  ctx.restore();
}

function trace(path,points,last) {
  path.moveTo(...points[0]);
  for(let j=1;j<=last;j++) path.lineTo(...points[j]);
}

// Completed strokes stay fixed in the wood. Only the advancing tip
// needs a new path as the candle burns down.
export function brand(ctx,mark) {
  const {book,cursor,time,wick}=mark;
  if(!cursor) return;
  while(book.completed<Math.floor(cursor)) {
    trace(book.etched,book.marks[book.completed++],samples);
  }
  const points=book.marks[book.completed];
  const ink=new Path2D(book.etched);
  const last=Math.floor((cursor-book.completed)*samples);
  if(points) trace(ink,points,last);
  ctx.save();
  ctx.lineJoin=ctx.lineCap='round';
  // A charred groove around a fine, still-glowing core.
  function stroke(width,color) {
    ctx.lineWidth=width;
    ctx.strokeStyle=color;
    ctx.stroke(ink);
  }
  stroke(1.13,'#18080199');
  stroke(.72,'#220803');
  ctx.globalCompositeOperation='lighter';
  stroke(1.8,'#fd5e0815');
  stroke(.82,'#ff5d1933');
  stroke(.34,wick ? '#f68b35c9' : '#ffb653');
  if(points && wick) {
    const [x,y]=points[last];
    const glow=ctx.createRadialGradient(x,y,0,x,y,2.6+.35*Math.sin(time*9));
    glow.addColorStop(0,'#fff5c8');
    glow.addColorStop(.2,'#ffa22bc0');
    glow.addColorStop(1,'#ff3d0000');
    ctx.fillStyle=glow;
    ctx.fillRect(x-3,y-3,6,6);
  }
  ctx.restore();
}

function lines(ctx,words,width) {
  const rows=[];
  let line='';
  for(const word of words) {
    if(line && ctx.measureText(line+' '+word).width>width) {
      rows.push(line);
      line='';
    }
    line+=(line?' ':'')+word;
  }
  return [...rows,line];
}

// Reserve space in front of the ring before the English appears.
export function tableLayout(ctx,mark,w,h,base,unit) {
  const {book}=mark;
  if(book.layout?.w===w && book.layout.h===h) return book.layout;
  const fontSize=Math.max(14,Math.min(23,w*.043,h*.026));
  const font='italic '+fontSize+'px Georgia, serif';
  ctx.font=font;
  const width=Math.min(w*.89,35*fontSize);
  // Balance the lines without changing their number.
  let rows=lines(ctx,book.words,width);
  for(let limit=width-fontSize;limit>width*.5;limit-=fontSize) {
    const shorter=lines(ctx,book.words,limit);
    if(shorter.length>rows.length) break;
    rows=shorter;
  }
  const leading=fontSize*1.2;
  const start=unit*16+fontSize;
  const controls=h-64-Math.max(49,h*.04);
  const lift=Math.max(0,base+start+leading*(rows.length-1)+18-controls);
  return book.layout={w,h,font,leading,start,lift,rows:rows.map(text=>({
    text, x:-ctx.measureText(text).width/2
  }))};
}

export function inscription(ctx,mark,layout,unit) {
  if(!mark.translation) return;
  const {font,rows,leading,start}=layout;
  ctx.save();
  ctx.scale(1/unit,1/unit);
  ctx.globalCompositeOperation='screen';
  ctx.font=font;
  ctx.fillStyle='#ffdaa0';
  ctx.shadowColor='#ff8d27';
  ctx.shadowBlur=6;
  ctx.globalAlpha=mark.translation*.93;
  rows.forEach(({text,x},i)=>ctx.fillText(text,x,start+i*leading));
  ctx.restore();
}
