import { burn, duration } from './physics.js';
import { draw, ready } from './scene.js';

const $ = selector => document.querySelector(selector);
const play = $('#play'), zoom = $('#zoom'), full = $('#full'), speed = $('#speed');
const speeds = $('#speeds'), dialog = $('dialog');
let elapsed = 0, rate = 1, paused = false, closeUp = false, magnification = 0;
let last = 0, dirty = true, smokeTime = 0, cooling = 0;

function toggle(button, active, label) {
  button.classList.toggle('active', active);
  button.setAttribute('aria-label',label);
  button.title = label;
}

function pause(value) {
  paused = value;
  toggle(play, paused, elapsed === duration ? 'Start again' : paused ? 'Resume' : 'Pause');
  last = performance.now();
}

function reset() {
  elapsed = smokeTime = cooling = 0;
  dirty = true;
  pause(false);
}

play.onclick = () => elapsed === duration ? reset() : pause(!paused);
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
$('#close').onclick = () => dialog.close();
dialog.onclick = e => {
  const box = dialog.getBoundingClientRect();
  if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) dialog.close();
};
for (const button of document.querySelectorAll('button')) button.title = button.ariaLabel;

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
  if (dialog.open) return;
  if (e.key === 'Escape' && !speeds.hidden) {
    menu(false);
    speed.focus();
  }
  if (e.code === 'Space' && e.target === document.body) {
    e.preventDefault();
    play.click();
  }
});

function render(now) {
  const dt = Math.max(0, now - last)/1000;
  last = now;
  if (!paused) {
    // Keep short-lived wisps visible when the candle is time-lapsed.
    smokeTime += dt;
    elapsed = Math.min(duration, elapsed + dt*rate);
    if (elapsed === duration) pause(true);
    dirty = true;
  }
  if (elapsed === duration && cooling < 8) {
    smokeTime += dt;
    cooling += dt;
    dirty = true;
  }
  const target = Number(closeUp);
  if (magnification !== target) {
    magnification += (target-magnification) * (1-Math.exp(-dt*11));
    if (Math.abs(target-magnification)<.001) magnification = target;
    dirty = true;
  }
  if (dirty) {
    const exposure = rate / 30;
    const state = burn(elapsed,exposure);
    draw(state,elapsed,magnification,exposure,smokeTime,cooling);
    const clock = $('time');
    const time = new Date(elapsed*1000).toISOString().slice(11,19);
    if (clock.textContent !== time) clock.textContent = time;
    if (dialog.open) {
      $('#wax').textContent = (state.consumed*1000).toFixed(3) + ' g';
      $('#pool').textContent = state.heat ? (state.wax.temperature-273.15).toFixed(1) + ' °C' : 'Cooling';
      $('#heat').textContent = state.heat.toFixed(1) + ' W';
      for (const id of ['oxygen','co2','water']) {
        $('#' + id).textContent = (state[id]*1e6).toFixed(2) + ' mg/s';
      }
    }
    dirty = false;
  }
  requestAnimationFrame(render);
}

window.onresize = () => { dirty = true; };
await ready;
last = performance.now();
requestAnimationFrame(render);
