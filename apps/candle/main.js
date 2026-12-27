import { sound, breeze } from './sound.js?v=2';
import { Simulation, gasStep } from './physics.js?v=4';
import { draw, ready, point } from './scene.js?v=3';
import { gpuFlow } from './gpu.js';
import { edit, onCast, savedCandle } from './editor.js?v=3';

const $ = selector => document.querySelector(selector);
const play = $('#play'), zoom = $('#zoom'), full = $('#full'), speed = $('#speed');
const speeds = $('#speeds'), dialog = $('#model'), settings = $('#settings');
const room = $('#room'), hint = $('#hint');
let state = new Simulation(savedCandle()), rate = 1, paused = false, closeUp = false, magnification = 0;
let last = 0, dirty = true, gpu = null, dragging;
let pendingTicks = 0;

function toggle(button, active, label) {
  button.classList.toggle('active', active);
  button.setAttribute('aria-label',label);
  button.title = label;
}

function pause(value) {
  paused = value;
  toggle(play, paused || !state.lit, !state.lit ? state.canLight ? 'Relight' : 'Start again' : paused ? 'Resume' : 'Pause');
  dirty = true;
  pendingTicks = 0;
  last = performance.now();
}

function reset() {
  state = new Simulation(state.config);
  hint.hidden=true;
  dirty = true;
  pause(false);
}

play.onclick = () => {
  if(state.lit) return pause(!paused);
  if(!state.canLight) return reset();
  state.relight();
  hint.hidden=true;
  pause(false);
};
$('#edit').onclick=()=>edit(state.config);
onCast(config=>{
  state=new Simulation(config);
  hint.hidden=true;
  pause(false);
});
$('#reset').onclick = reset;
zoom.onclick = () => {
  closeUp = !closeUp;
  toggle(zoom,closeUp,closeUp ? 'Zoom out' : 'Zoom in');
  zoom.setAttribute('aria-pressed',String(closeUp));
};
full.hidden = !document.fullscreenEnabled;
full.onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
document.onfullscreenchange = () => toggle(full,document.fullscreenElement !== null, document.fullscreenElement ? 'Exit fullscreen' : 'Enter fullscreen');
$('#info').onclick = () => {
  dirty = true;
  dialog.showModal();
};
for (const modal of [settings, dialog]) {
  modal.querySelector('.close').onclick=()=>modal.close();
  modal.onclick=e=>{
    const box = modal.getBoundingClientRect();
    if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) modal.close();
  };
}
for (const button of document.querySelectorAll('button[aria-label]')) button.title = button.ariaLabel;

room.onpointerdown=e=>{
  if(!e.isPrimary || e.button!==0 || paused) return;
  room.setPointerCapture(e.pointerId);
  dragging=[...point(e.clientX,e.clientY),e.timeStamp];
};
room.onpointermove=e=>{
  if(!room.hasPointerCapture(e.pointerId) || paused) return;
  const [x,y]=point(e.clientX,e.clientY);
  const [a,b,t]=dragging;
  const distance=Math.hypot(x-a,y-b);
  if(distance<.2) return;
  const elapsed=Math.max(6,e.timeStamp-t);
  const velocity=distance*1000/elapsed;
  breeze(velocity);
  state.strokes.push([a,b,x,y,velocity,Math.min(.1,elapsed/1000)]);
  dragging=[x,y,e.timeStamp];
  if(state.lit) hint.hidden=true;
};

function menu(open) {
  speeds.hidden = !open;
  speed.setAttribute('aria-expanded', String(open));
  if (open) speeds.querySelector('[aria-pressed=true]').focus();
}

for (const multiplier of [1, 10, 60, 300]) {
  const button = document.createElement('button');
  button.textContent = multiplier + '×';
  button.setAttribute('aria-pressed', String(rate === multiplier));
  button.onclick = () => {
    rate = multiplier;
    speed.firstElementChild.textContent = button.textContent;
    for (const option of speeds.children) option.setAttribute('aria-pressed',String(button === option));
    menu(false);
    speed.focus();
  };
  speeds.append(button);
}
speed.onclick = () => menu(speeds.hidden);
document.addEventListener('pointerdown', e => {
  if (!speeds.contains(e.target) && !speed.contains(e.target)) menu(false);
});
document.addEventListener('keydown', e => {
  if (dialog.open || settings.open) return;
  if (e.key === 'Escape' && !speeds.hidden) {
    menu(false);
    speed.focus();
  }
  if (e.code === 'Space' && e.target === document.body) {
    e.preventDefault();
    play.click();
  }
});

function readings() {
  const clock = $('time');
  const time = new Date(state.elapsed*1000).toISOString().slice(11,19);
  if(clock.textContent!==time) clock.textContent=time;
  if(!dialog.open) return;
  $('#backend').textContent=gpu?'3D · WebGPU':'3D · CPU';
  $('#wax').textContent=(state.wax.burned*state.wax.density*1000).toFixed(3)+' g';
  $('#pool').textContent=state.wax.hasPool ? state.wax.temperature.toFixed(1)+' °C' : 'Solid wax';
  $('#heat').textContent=state.total('heat').toFixed(1)+' W';
  for(const id of ['oxygen','co2','water']) $('#'+id).textContent=(state.total(id)*1e6).toFixed(2)+' mg/s';
}

async function render(now) {
  const dt = Math.min(.1,Math.max(0,now-last)/1000);
  last=now;
  if (!paused && !settings.open && dt>0) {
    const current=state, lit=current.lit;
    // Keep gas transport and combustion on the same fixed clock. A
    // missed frame must not backtrace air past the wick in one step.
    pendingTicks+=dt/gasStep;
    const ticks=Math.round(pendingTicks);
    pendingTicks-=ticks;
    // Below 30 fps, solve several ticks of air per readback. A gust can
    // put the flame out, so follow it tick by tick.
    const steps=current.strokes.length ? ticks : Math.min(2,ticks);
    for(let i=0;i<steps && current===state && !paused && !settings.open;i++) {
      const step=current.step(gasStep*ticks/steps,rate);
      if(gpu) {
        try { await gpu(current.flow,step); }
        catch(error) { console.warn(error); gpu=null; current.flow.advance(step); }
      } else current.flow.advance(step);
      dirty=true;
    }
    if(current===state && lit && !current.lit) {
      pause(false);
      hint.hidden=false;
      hint.querySelector('span').textContent=current.canLight?'Press play to relight':'Press play to start again';
    }
  }
  sound(state,paused || settings.open);
  const target=Number(closeUp);
  if(magnification!==target) {
    magnification+=(target-magnification)*(1-Math.exp(-dt*11));
    if(Math.abs(target-magnification)<.001) magnification=target;
    dirty=true;
  }
  if(dirty) {
    draw(state,magnification);
    readings();
    dirty=false;
  }
  requestAnimationFrame(render);
}

window.onresize = () => { dirty = true; };
gpuFlow().then(run=>{gpu=run;dirty=true;}).catch(error=>console.warn(error));
await ready;
draw(state,0);
last = performance.now();
requestAnimationFrame(render);
