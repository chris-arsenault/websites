import { chord, shapes, symbol, notes, keyName } from './harmony.js';

function prompt(mode, state) {
  const sequence = state.list.map((c, i) => [
    i + 1,
    symbol(c),
    keyName(c.k),
    c.beats,
    c.r,
    c.q,
    c.inv,
    notes(c).join(' '),
  ]);
  const details =
    mode === 'critique'
      ? 'Give a candid critique of the harmony, voice leading, pacing and fit to style. Cite positions and specific chord tones. Identify a strength, a possible weakness and what to listen for. Return {"critique":"up to 110 words of plain text"}.'
      : 'Suggest up to three independent single-chord substitutions or inversions to improve this progression. Keep each duration and local key. Explain the effect on the neighbors in one sentence each. Return {"changes":[{"position":1,"root":0,"quality":"maj7","inversion":0,"why":"..."}]}. Use one-based positions, integer root pitch classes 0=C to 11=B, zero-based inversions (0=root position), and only these exact quality strings: ' +
        JSON.stringify([...shapes.keys()]);
  return (
    'Explain the sound in plain language for a beginner. The intended mood is ' +
    state.mood +
    '. Aim to return to the opening chord every ' +
    state.bars +
    ' bars. Return only JSON. Discuss chords only. Do not quote or reproduce songs. ' +
    details +
    ' Style ' +
    state.style +
    ', ' +
    state.bpm +
    ' BPM, ' +
    state.meter +
    '/4. ' +
    (state.loop ? 'Consider the seam back to the first chord.' : 'Consider the ending.') +
    ' Rows are [position,symbol,key,beats,root,quality,inversion,tones in root order]. ' +
    JSON.stringify(sequence)
  );
}
const errors = {
  rate_limited: 'Claude has reached the request limit. Try again later.',
  absent: 'Claude is available on the published Frontier Arcana page. You can keep building here.',
  refused: 'Claude declined this request. Try another progression.',
  prompt_too_large: 'This progression is too long for Claude. Try a shorter one.',
  invalid_json: 'Claude returned an unreadable answer. Try again.',
};
function unreadable() {
  throw Object.assign(Error(), { code: 'invalid_json' });
}
export async function askClaude(mode, state, signal, output, actions) {
  output.textContent = 'Listening for feedback…';
  try {
    const sample = await window.claude?.use('sample');
    if (signal.aborted) return;
    if (!sample) throw Object.assign(Error(), { code: 'absent' });
    const reply = await sample.json(prompt(mode, state), { signal });
    if (signal.aborted) return;
    if (mode === 'critique') {
      if (typeof reply?.critique !== 'string' || !reply.critique.trim()) unreadable();
      output.textContent = reply.critique;
      return;
    }
    if (!Array.isArray(reply?.changes)) unreadable();
    output.replaceChildren();
    for (const change of reply.changes.slice(0, 3)) {
      if (!change) continue;
      const { position, root, quality, inversion, why } = change;
      const i = position - 1,
        old = state.list[i];
      if (
        !old ||
        ![position, root, inversion].every(Number.isInteger) ||
        root < 0 ||
        root > 11 ||
        !shapes.has(quality) ||
        inversion < 0 ||
        inversion >= shapes.get(quality).tones.length ||
        typeof why !== 'string' ||
        !why.trim()
      )
        continue;
      const c = { ...chord(old.k, root, quality, old.beats), inv: inversion };
      if (symbol(c) === symbol(old)) continue;
      const article = document.createElement('article');
      article.innerHTML =
        '<h3></h3><p></p><div class="row"><button class="outline">Hear change</button><button class="dark">Apply</button></div>';
      article.querySelector('h3').textContent = position + ' · ' + symbol(old) + ' → ' + symbol(c);
      article.querySelector('p').textContent = why;
      article.querySelector('.outline').onclick = () =>
        actions.hear(state.list.map((x, j) => (i === j ? c : x)));
      article.querySelector('.dark').onclick = () => actions.apply(i, c);
      output.append(article);
    }
    if (!output.children.length) unreadable();
  } catch (error) {
    if (!signal.aborted)
      output.textContent = errors[error?.code] || 'Claude could not answer. Try again later.';
  }
}
