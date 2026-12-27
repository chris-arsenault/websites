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

const burns=new WeakMap();
export function reading(state) {
  let book=burns.get(state);
  if(!book) {
    const [,text]=chooseReading(state.config.reading);
    book={text,words:text.split(' '),progress:0};
    burns.set(state,book);
  }
  // Use the fall of the melt surface, including runoff. The cast starts
  // at 78 mm and the wick loses its feed at 18 mm. A refill can't erase ink.
  const height=state.fires.reduce((sum,f)=>sum+f.y,0)/state.fires.length;
  const p=book.progress=Math.max(book.progress,clamp((78-height)/60));
  const reveal=clamp((p-.5)/.46);
  const cursor=reveal*book.words.length;
  const index=p<.5 ? Math.floor(state.time/6)%book.words.length :
    Math.min(book.words.length-1,Math.floor(cursor));
  const word=book.words[index];
  let key=0;
  for(const c of word) key=(key*31+c.codePointAt(0))>>>0;
  // Ease between strokes on the room clock, even when several letters
  // arrive in a single time-lapse step.
  const target=curves[key%curves.length];
  const sign=key&16 ? 1 : -1;
  if(!book.curve) book.curve=target.map(({x,y})=>({x:x*sign,y}));
  const blend=1-Math.exp(-8*(state.time-(book.time??state.time)));
  book.time=state.time;
  for(let i=0;i<=samples;i++) {
    const v=book.curve[i];
    v.x+=blend*(sign*target[i].x-v.x);
    v.y+=blend*(target[i].y-v.y);
  }
  const pulse=.5+.5*Math.cos(state.time*1.05);
  const fold=smooth((p-.06)/.55);
  return {
    book,index,cursor,curve:book.curve,
    wick:state.fires.find(f=>f.lit),time:state.time,
    strength:fold*(.3+.7*fold+(.7-.48*fold)*pulse),
    fold:fold*(.57+.43*fold+.43*(1-fold)*pulse),
    reflection:smooth((p-.5)/.025),pan:smooth((p-.26)/.24)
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
  const {curve,fold,strength,time,book}=mark;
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
    if(thread===0) book.mirror=path;
    filament(ctx,path,strength*(thread===0 ? .81 : .25));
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

// Measure the finished lines in advance so old letters stay in place
// as the reflection writes the next word into the grain of the table.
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
  const gap=Math.min(68,h*.074);
  const start=unit*4+gap+fontSize;
  const controls=h-64-Math.max(49,h*.04);
  const lift=Math.max(0,base+start+leading*(rows.length-1)+18-controls);
  return book.layout={w,h,font,leading,start,gap,lift,rows:rows.map(text=>({
    text, x:-ctx.measureText(text).width/2
  }))};
}

export function inscription(ctx,mark,layout,unit) {
  if(!mark.reflection) return;
  const {book,cursor,index,reflection,time}=mark;
  const {font,rows,leading,start,gap}=layout;
  ctx.save();
  ctx.scale(1/unit,1/unit);
  ctx.globalCompositeOperation='screen';
  ctx.save();
  ctx.translate(0,unit*4);
  // Reflect the same path that just passed through the smoke renderer,
  // foreshortened against the wood. Retain its final imprint after burnout.
  ctx.scale(gap*.086,-gap/35);
  const fade=ctx.createLinearGradient(0,0,0,-35);
  fade.addColorStop(0,'transparent');
  fade.addColorStop(.42,'#ffbd5c');
  fade.addColorStop(.59,'#ffe3a0');
  fade.addColorStop(1,'transparent');
  ctx.strokeStyle=fade;
  ctx.globalCompositeOperation='lighter';
  if(book.mirror) filament(ctx,book.mirror,reflection*(.91+.08*Math.sin(time*2)));
  ctx.restore();
  ctx.font=font;
  ctx.fillStyle='#ffdaa0';
  ctx.shadowColor='#ff8d27';
  ctx.shadowBlur=6;
  ctx.globalAlpha=reflection*.93;
  const before=book.words.slice(0,index).join(' ');
  const written=before.length+(index ? 1 : 0)+(cursor-index)*book.words[index].length;
  let left=written;
  for(let i=0;i<rows.length && left>0;i++) {
    const {text,x}=rows[i], y=start+i*leading;
    if(left>=text.length) ctx.fillText(text,x,y);
    else {
      const n=Math.floor(left), prefix=text.slice(0,n);
      if(n) ctx.fillText(prefix,x,y);
      ctx.globalAlpha*=left-n;
      ctx.fillText(text[n],x+ctx.measureText(prefix).width,y);
    }
    left-=text.length+1;
  }
  ctx.restore();
}
