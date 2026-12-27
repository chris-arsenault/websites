import { footprint, stocks } from './stock.js';

const $=selector=>document.querySelector(selector);
const dialog=$('#settings'), canvas=$('#plan'), ctx=canvas.getContext('2d');
const options=['stock','shape','wick','braid','diameter'];
let draft, move;

function preview() {
  const draw=draft.shape==='draw';
  $('#size').textContent=draft.diameter.toFixed(1)+' mm';
  $('#guide').textContent=draw ? 'Trace an outline. Drag the dots to move the wicks.' : 'View from above · Drag the dots to move the wicks';
  canvas.style.cursor=draw?'crosshair':'grab';
  ctx.setTransform(12,0,0,12,168,168);
  ctx.clearRect(-14,-14,28,28);
  ctx.fillStyle='#f9d19840';
  for(let z=-12;z<=12;z+=2) for(let x=-12;x<=12;x+=2) ctx.fillRect(x-.08,z-.08,.16,.16);
  const [r,g,b]=stocks[draft.stock].color;
  ctx.fillStyle='rgb('+[r*255,g*230,b*209].join(',')+')';
  if(draw) {
    ctx.beginPath();
    for(const [x,z] of draft.outline) ctx.lineTo(x,z);
    ctx.fill('evenodd');
    ctx.lineWidth=.22;
    ctx.strokeStyle='#ffc271';
    ctx.stroke();
  } else {
    for(let z=-12.5;z<=12.5;z+=.125) for(let x=-12.5;x<=12.5;x+=.125)
      if(footprint(draft,x,z)) ctx.fillRect(x,z,.16,.16);
  }
  for(const [x,z] of draft.points) {
    ctx.beginPath();
    ctx.arc(x,z,draft.diameter/2+.23,0,Math.PI*2);
    ctx.fillStyle='#3e2116';
    ctx.fill();
    ctx.lineWidth=.32;
    ctx.strokeStyle='#ff9b32';
    ctx.stroke();
  }
  $('#error').hidden=true;
}

export function edit(config) {
  draft=structuredClone(config);
  for(const key of options) $('#'+key).value=draft[key];
  $('#count').value=draft.points.length;
  preview();
  dialog.showModal();
}

$('#cast').oninput=e=>{
  const key=e.target.id;
  if(key==='count') {
    draft.points=[[[0,0]],[[-5,0],[5,0]],[[-5,2],[5,2],[0,-5]]][e.target.value-1];
  } else draft[key]=key==='diameter'?Number(e.target.value):e.target.value;
  preview();
};

function coords(e) {
  const bounds=canvas.getBoundingClientRect();
  return [e.clientX-bounds.x,e.clientY-bounds.y].map(p=>Math.max(-12,Math.min(12,28*p/bounds.width-14)));
}
canvas.onpointerdown=e=>{
  if(!e.isPrimary) return;
  const [x,z]=coords(e);
  move=draft.points.findIndex(([u,v])=>Math.hypot(x-u,z-v)<2.4);
  if(move<0) {
    if(draft.shape!=='draw') return;
    draft.outline=[[x,z]];
  }
  canvas.setPointerCapture(e.pointerId);
  preview();
};
canvas.onpointermove=e=>{
  if(!canvas.hasPointerCapture(e.pointerId)) return;
  const [x,z]=coords(e);
  if(move>=0) draft.points[move]=[Math.round(x),Math.round(z)];
  else {
    const [u,v]=draft.outline.at(-1);
    if(Math.hypot(x-u,z-v)>.4) draft.outline.push([x,z]);
  }
  preview();
};

export function onCast(apply) {
  $('#cast').onsubmit=e=>{
    e.preventDefault();
    for(const [i,[x,z]] of draft.points.entries()) {
      const inside=[[0,0],[1,0],[-1,0],[0,1],[0,-1]].every(([a,b])=>footprint(draft,x+a,z+b));
      const spaced=draft.points.slice(0,i).every(([u,v])=>Math.hypot(x-u,z-v)>=3);
      if(!inside || !spaced) {
        $('#error').hidden=false;
        $('#error').textContent=inside?'Move the wicks farther apart.':'Keep each wick inside the wax, clear of the edge.';
        return;
      }
    }
    dialog.close();
    apply(draft);
  };
}
