// What the visitor sets by hand: a date and an hour typed as anyone would write them, a shuttle and a city finder.
import { mod, MONTHS } from './core.js';
const monthFirst = () => new Intl.DateTimeFormat(navigator.language, { month: 'numeric', day: 'numeric' }).formatToParts(0).find(p => p.type !== 'literal').type === 'month';
const daysIn = (y, m) => m === 2 ? (y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0 || y < 1583) ? 29 : 28) : [4, 6, 9, 11].includes(m) ? 30 : 31;
export function readDate(text) { // 14 July 1988, July 14 1988, 1988-07-14, 7/14/1988, 44 BC. `other` is the second sense of 4/7/1988, `vague` means no day was given
  let s = text.toLowerCase().replace(/(\d)(st|nd|rd|th)\b/g, '$1'), era = /\b(bce?|b\.c\.(e\.)?)(?=\W|$)/.test(s) ? -1 : /\b(ce|ad|a\.d\.)(?=\W|$)/.test(s) ? 1 : 0;
  const N = (s.match(/\d+/g) ?? []).map(Number), word = (s.match(/[a-z]{3,}/g) ?? []).map(w => MONTHS.findIndex(m => m.toLowerCase().startsWith(w.slice(0, Math.max(3, w.length)))) + 1).find(Boolean), this2 = new Date().getFullYear() % 100;
  const year = n => era < 0 ? 1 - n : !era && n < 100 ? n + (n > this2 ? 1900 : 2000) : n, make = (y, m, d, more) => m >= 1 && m <= 12 && d >= 1 && d <= daysIn(year(y), m) ? { y: year(y), m, d, ...more } : null;
  if (word) { if (N.length === 1) return N[0] > 31 || era ? make(N[0], word, 1, { vague: true }) : null; if (N.length !== 2) return null; return N[0] > 31 ? make(N[0], word, N[1]) : make(N[1], word, N[0]); }
  if (N.length === 1) return N[0] > 99 || era ? make(N[0], 1, 1, { vague: true }) : null; if (N.length !== 3) return null; const [a, b, y] = N; if (a > 99) return make(a, b, y);
  const first = monthFirst(), us = make(y, a, b), eu = make(y, b, a), best = first ? us ?? eu : eu ?? us; if (us && eu && a !== b) best.other = first ? eu : us; return best;
}
export function readHour(text) { // 3:30 pm, 1530, noon. `ask` means it could be morning or evening
  const s = text.toLowerCase().replace(/\./g, m => m).trim().replace(/a\.?\s?m\.?$|in the morning$/, 'am').replace(/p\.?\s?m\.?$|in the (afternoon|evening)$/, 'pm'); if (s === 'noon') return { h: 12, mi: 0 }; if (s === 'midnight') return { h: 0, mi: 0 };
  const x = /^(\d{1,2})(?:\s?[:.h]?\s?(\d{2}))?\s*(am|pm)?$/.exec(s); if (!x) return null; const h = +x[1], mi = +(x[2] ?? 0); if (mi > 59 || h > 23) return null;
  if (x[3]) return h >= 1 && h <= 12 ? { h: h % 12 + (x[3] === 'pm' ? 12 : 0), mi } : null; return h > 12 || h === 0 || x[1].length === 2 && x[1][0] === '0' ? { h, mi } : { h, mi, ask: true };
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
export function cityFinder(box, cities, onChoose, chosen, hint = 'Name the city') {
  const id = `cf${uid++}`; box.classList.add('finder'); box.innerHTML = `<input type="text" role="combobox" aria-expanded="false" aria-controls="${id}" aria-autocomplete="list" aria-label="City" placeholder="${hint}" autocomplete="off" spellcheck="false"><span id="${id}" role="listbox" hidden></span>`;
  const input = box.firstChild, list = box.lastChild; let found = [], pick = -1, got = chosen ?? null; const label = c => `${c.name}, ${c.country}`; if (got) input.value = label(got);
  const show = () => { list.hidden = !found.length; input.setAttribute('aria-expanded', !!found.length); list.innerHTML = found.map((c, i) => `<span role="option" id="${id}-${i}" aria-selected="${i === pick}" data-i="${i}">${c.name}<small>${c.country}</small></span>`).join(''); pick < 0 ? input.removeAttribute('aria-activedescendant') : input.setAttribute('aria-activedescendant', `${id}-${pick}`); list.children[pick]?.scrollIntoView({ block: 'nearest' }); };
  const set = c => { got = c; input.value = c ? label(c) : ''; found = []; pick = -1; show(); }, choose = i => { set(found[i]); onChoose(got); };
  input.oninput = () => { const q = fold(input.value.split(',')[0].trim()); got = null; found = q.length < 2 ? [] : [...cities.filter(c => c.key.startsWith(q)).slice(0, 7), ...(q.length > 3 ? cities.filter(c => c.key.includes(q) && !c.key.startsWith(q)).slice(0, 3) : [])]; pick = found.length ? 0 : -1; show(); };
  input.onkeydown = e => { if (!found.length) return; if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); pick = mod(pick + (e.key === 'ArrowDown' ? 1 : -1), found.length); show(); } else if (e.key === 'Enter') { e.preventDefault(); choose(pick); } else if (e.key === 'Escape') { found = []; show(); } };
  list.onpointerdown = e => { const o = e.target.closest('[data-i]'); if (o) { e.preventDefault(); choose(+o.dataset.i); } }; input.onblur = () => { if (found.length && !got) choose(Math.max(0, pick)); };
  return { set, input, get value() { return got; } };
}
