// Instruments you turn by hand: drums, a watch dial, a shuttle and a city finder. All answer to the keyboard.
import { mod } from './core.js';
export class Drum {
  constructor(el, { min, max, value, format = String, loop = false, label, onChange }) {
    Object.assign(this, { el, min, max, format, loop, onChange, value }); this.pos = value; this.typed = '';
    el.className = 'drum'; el.tabIndex = 0; el.setAttribute('role', 'spinbutton'); el.setAttribute('aria-label', label); el.innerHTML = '<span></span>'; this.strip = el.firstChild; this.draw();
    let grab = null;
    el.addEventListener('pointerdown', e => { el.setPointerCapture(e.pointerId); grab = { y: e.clientY, pos: this.pos, moved: false, t: performance.now(), v: 0, last: e.clientY }; el.focus({ preventScroll: true }); e.preventDefault(); });
    el.addEventListener('pointermove', e => { if (!grab) return; const d = grab.y - e.clientY; if (Math.abs(d) > 3) grab.moved = true; const t = performance.now(); grab.v = .7 * grab.v + .3 * (grab.last - e.clientY) / Math.max(1, t - grab.t); grab.last = e.clientY; grab.t = t; this.roll(grab.pos + d / 30); });
    el.addEventListener('pointerup', e => { if (!grab) return; if (!grab.moved) { const b = el.getBoundingClientRect(), k = (e.clientY - b.top) / b.height; this.glide(this.value + (k < .36 ? -1 : k > .64 ? 1 : 0)); } else this.glide(Math.round(this.pos + grab.v * 7 * (1 + Math.abs(grab.v) * 2))); grab = null; });
    el.addEventListener('pointercancel', () => { grab = null; this.glide(Math.round(this.pos)); });
    el.addEventListener('wheel', e => { e.preventDefault(); this.acc = (this.acc ?? 0) + e.deltaY; if (Math.abs(this.acc) > 24) { this.set(this.value + Math.sign(this.acc)); this.acc = 0; } }, { passive: false });
    el.addEventListener('keydown', e => { const k = { ArrowUp: -1, ArrowDown: 1, PageUp: -10, PageDown: 10 }[e.key]; if (k) { e.preventDefault(); this.set(this.value + k); } else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); this.set(e.key === 'Home' ? min : this.max); } else if (/^\d$/.test(e.key) || e.key === 'Backspace') { e.preventDefault(); clearTimeout(this.wait); this.typed = e.key === 'Backspace' ? this.typed.slice(0, -1) : (this.typed + e.key).slice(-4); const n = +this.typed; if (this.typed && n >= this.min && n <= this.max) this.set(n); this.wait = setTimeout(() => this.typed = '', 1400); } else if (min < 0 && /^[-b]$/i.test(e.key)) { e.preventDefault(); this.set(1 - this.value); } else if (/^[a-z]$/i.test(e.key) && !e.ctrlKey && !e.metaKey) { for (let i = 1; i <= Math.min(24, max - min + 1); i++) { const v = min + mod(this.value - min + i, max - min + 1); if (format(v).toLowerCase().startsWith(e.key.toLowerCase())) { this.set(v); break; } } } });
  }
  fix(v) { return this.loop ? this.min + mod(v - this.min, this.max - this.min + 1) : Math.max(this.min, Math.min(this.max, v)); }
  roll(p) { this.pos = this.loop ? p : Math.max(this.min - .4, Math.min(this.max + .4, p)); const v = this.fix(Math.round(this.pos)); if (v !== this.value) { this.value = v; this.onChange?.(v); } this.draw(); }
  glide(to) { cancelAnimationFrame(this.raf); if (!this.loop) to = this.fix(to); const step = () => { const d = to - this.pos; if (Math.abs(d) < .02) { this.pos = this.value = this.fix(to); this.onChange?.(this.value); this.draw(); return; } this.roll(this.pos + d * .28); this.raf = requestAnimationFrame(step); }; step(); }
  set(v, quiet) { cancelAnimationFrame(this.raf); this.value = this.pos = this.fix(v); if (!quiet) this.onChange?.(this.value); this.draw(); }
  limit(max) { this.max = max; if (this.value > max) this.set(max, true); this.draw(); }
  draw() { const c = Math.round(this.pos), f = this.pos - c; let h = ''; for (let i = -2; i <= 2; i++) { const v = c + i, ok = this.loop || v >= this.min && v <= this.max, a = Math.abs(i - f); h += `<i style="transform:translateY(${(i - f) * 30}px) scaleY(${Math.max(.4, 1 - a * .2)});opacity:${Math.max(0, 1 - a * .46)}">${ok ? this.format(this.fix(v)) : ''}</i>`; } this.strip.innerHTML = h; this.el.setAttribute('aria-valuenow', this.value); this.el.setAttribute('aria-valuemin', this.min); this.el.setAttribute('aria-valuemax', this.max); this.el.setAttribute('aria-valuetext', this.format(this.value)); }
}

export class Dial { // a watch face: drag near the rim for minutes, inside it for hours, press the aperture for AM or PM
  constructor(el, onChange) {
    this.el = el; this.known = false; this.h = 12; this.m = 0; this.onChange = onChange; let hand = null;
    const at = e => { const b = el.getBoundingClientRect(), x = e.clientX - b.left - b.width / 2, y = e.clientY - b.top - b.height / 2; return { r: Math.hypot(x, y) / b.width * 2, a: mod(Math.atan2(x, -y) / Math.PI * 180, 360) }; };
    const turn = e => { const { a } = at(e); if (hand === 'm') this.m = Math.round(a / 6) % 60; else this.h = Math.round(a / 30) % 12 + (this.h >= 12 ? 12 : 0); this.known = true; this.draw(); onChange(); };
    el.addEventListener('pointerdown', e => { if (e.target.closest('[data-half]')) { this.h = (this.h + 12) % 24; this.known = true; this.draw(); onChange(); return; } el.setPointerCapture(e.pointerId); hand = at(e).r > .62 ? 'm' : 'h'; turn(e); e.preventDefault(); });
    el.addEventListener('pointermove', e => hand && turn(e)); el.addEventListener('pointerup', () => hand = null); el.addEventListener('pointercancel', () => hand = null); this.draw();
  }
  draw() {
    const p = (r, a) => `${(80 + r * Math.sin(a * Math.PI / 180)).toFixed(1)} ${(80 - r * Math.cos(a * Math.PI / 180)).toFixed(1)}`, pm = this.h >= 12, ROM = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    this.el.innerHTML = `<svg viewBox="0 0 160 160" class="${this.known ? '' : 'unset'}"><circle cx="80" cy="80" r="77" class="case"/><circle cx="80" cy="80" r="72" class="face"/><path class="min" d="${Array.from({ length: 60 }, (_, i) => `M${p(i % 5 ? 68 : 65, i * 6)}L${p(71, i * 6)}`).join('')}"/>
      ${ROM.map((t, i) => { const [x, y] = p(55, i * 30).split(' '); return `<text x="${x}" y="${y}" dy="4.5">${t}</text>`; }).join('')}
      <g data-half><circle cx="80" cy="108" r="15" class="ap"/>${pm ? '<path class="moon" d="M85 98a11 11 0 1 0 5 15a9 9 0 0 1-5-15"/>' : '<circle cx="80" cy="108" r="5.5" class="sun"/><path class="rays" d="M80 97.500v3M80 115.500v3M69.500 108h3M87.500 108h3M72.600 100.600l2.100 2.100M85.300 113.300l2.100 2.100M87.400 100.600l-2.100 2.100M74.700 113.300l-2.100 2.100"/>'}</g>
      <path class="hh" d="M80 80L${p(34, this.h % 12 * 30 + this.m / 2)}"/><path class="mh" d="M80 80L${p(60, this.m * 6)}"/><circle cx="80" cy="80" r="4" class="pin"/></svg>`;
  }
}

export const RATES = [[0, 'Time stands'], [1 / 24, 'an hour'], [1, 'a day'], [10, 'ten days'], [60, 'two months'], [365.25, 'a year'], [3652.5, 'ten years']];
export class Shuttle { // push away from centre to run time; let go and it holds its notch
  constructor(el, onChange) {
    this.el = el; this.n = 0; this.onChange = onChange; el.setAttribute('role', 'slider'); el.tabIndex = 0; el.setAttribute('aria-label', 'Run time'); el.setAttribute('aria-valuemin', -6); el.setAttribute('aria-valuemax', 6);
    el.innerHTML = `<div class="track">${Array.from({ length: 13 }, (_, i) => `<i style="left:${i / 12 * 100}%"></i>`).join('')}<b></b></div><output></output>`; let g = false;
    const go = e => { const b = el.firstChild.getBoundingClientRect(); this.set(Math.max(-6, Math.min(6, Math.round((e.clientX - b.left) / b.width * 12 - 6)))); };
    el.firstChild.addEventListener('pointerdown', e => { el.firstChild.setPointerCapture(e.pointerId); g = true; go(e); }); el.firstChild.addEventListener('pointermove', e => g && go(e)); el.firstChild.addEventListener('pointerup', () => g = false);
    el.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); this.set(Math.max(-6, Math.min(6, this.n + d))); } else if (e.key === ' ' || e.key === 'Home') { e.preventDefault(); this.set(0); } }); this.draw();
  }
  set(n, quiet) { if (n === this.n) return; this.n = n; this.draw(); if (!quiet) this.onChange(Math.sign(n), RATES[Math.abs(n)][0]); }
  draw() { const [, t] = RATES[Math.abs(this.n)], text = this.n ? `${t[0].toUpperCase() + t.slice(1)} each second, ${this.n < 0 ? 'backward' : 'forward'}` : t; this.el.querySelector('b').style.left = `${(this.n + 6) / 12 * 100}%`; this.el.querySelector('output').textContent = text; this.el.classList.toggle('on', !!this.n); this.el.setAttribute('aria-valuenow', this.n); this.el.setAttribute('aria-valuetext', text); }
}

export const fold = s => s.normalize('NFD').replace(/[\u0300-\u036f‘’'`-]/g, '').toLowerCase();
let uid = 0;
export function cityFinder(box, cities, onChoose, chosen) {
  const id = `cf${uid++}`; box.classList.add('finder'); box.innerHTML = `<input type="text" role="combobox" aria-expanded="false" aria-controls="${id}" aria-autocomplete="list" aria-label="City" placeholder="Name the city, or press the globe" autocomplete="off" spellcheck="false"><span id="${id}" role="listbox" hidden></span>`;
  const input = box.firstChild, list = box.lastChild; let found = [], pick = -1, got = chosen ?? null; const label = c => `${c.name}, ${c.country}`; if (got) input.value = label(got);
  const show = () => { list.hidden = !found.length; input.setAttribute('aria-expanded', !!found.length); list.innerHTML = found.map((c, i) => `<span role="option" id="${id}-${i}" aria-selected="${i === pick}" data-i="${i}">${c.name}<small>${c.country}</small></span>`).join(''); pick < 0 ? input.removeAttribute('aria-activedescendant') : input.setAttribute('aria-activedescendant', `${id}-${pick}`); list.children[pick]?.scrollIntoView({ block: 'nearest' }); };
  const set = c => { got = c; input.value = c ? label(c) : ''; found = []; pick = -1; show(); }, choose = i => { set(found[i]); onChoose(got); };
  input.oninput = () => { const q = fold(input.value.split(',')[0].trim()); got = null; found = q.length < 2 ? [] : [...cities.filter(c => c.key.startsWith(q)).slice(0, 7), ...(q.length > 3 ? cities.filter(c => c.key.includes(q) && !c.key.startsWith(q)).slice(0, 3) : [])]; pick = found.length ? 0 : -1; show(); };
  input.onkeydown = e => { if (!found.length) return; if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); pick = mod(pick + (e.key === 'ArrowDown' ? 1 : -1), found.length); show(); } else if (e.key === 'Enter') { e.preventDefault(); choose(pick); } else if (e.key === 'Escape') { found = []; show(); } };
  list.onpointerdown = e => { const o = e.target.closest('[data-i]'); if (o) { e.preventDefault(); choose(+o.dataset.i); } }; input.onblur = () => { if (found.length && !got) choose(Math.max(0, pick)); };
  return { set, input, get value() { return got; } };
}
