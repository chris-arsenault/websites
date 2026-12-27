// The strongest paths are nearest the junction. The others fan out around them.
const spread = [
  [18, 49, 1.16],
  [33, 14, 1.04],
  [36, 81, 1.01],
  [51, 33, 1],
  [57, 69, 0.95],
  [75, 13, 0.91],
  [85, 46, 0.96],
  [83, 81, 0.89],
];
const narrow = [
  [26, 50, 1.06],
  [24, 17, 1],
  [26, 82, 1],
  [54, 32, 0.94],
  [54, 67, 0.95],
  [81, 11, 0.9],
  [83, 49, 1],
  [82, 85, 0.9],
];
export const compact = matchMedia('(max-width:680px)');
const position = (i) => (compact.matches ? narrow : spread)[i];
export function coordinates(i) {
  const [x, y, scale] = position(i);
  return '--x:' + x + '%;--y:' + y + '%;--scale:' + scale + ';--rank:' + i;
}
export function threads(colors) {
  // Curve each bundle through the spaces between the nearer voices.
  const paths = colors
    .map((color, i) => {
      const [x, y] = position(i);
      const ctrl = [50, 13, 87, 11, 74, -6, 48, 116][i];
      const curves = Array.from({ length: 7 }, (_, n) => {
        const offset = (n - 3) * 1.3;
        const bend = ctrl + offset;
        const d =
          'M0 50 C' + x * 0.32 + ' ' + (50 + offset) + ' ' + x * 0.22 + ' ' + bend + ' ' + x + ' ' + y;
        return '<path vector-effect="non-scaling-stroke" d="' + d + '"/>';
      }).join('');
      return '<g data-branch="' + i + '" stroke="' + color + '">' + curves + '</g>';
    })
    .join('');
  return (
    '<svg class="threads" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' +
    paths +
    '</svg>'
  );
}
export function lockMotion(source, target) {
  if (!source || !target || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const r = target.getBoundingClientRect();

  const moving = target.cloneNode(true);
  moving.tabIndex = -1;
  moving.setAttribute('aria-hidden', 'true');
  Object.assign(moving.style, {
    position: 'fixed',
    left: r.x + 'px',
    top: r.y + 'px',
    width: r.width + 'px',
    height: r.height + 'px',
    zIndex: '8',
    pointerEvents: 'none',
  });
  moving.style.setProperty('--tone', target.closest('.clip').style.getPropertyValue('--tone'));
  moving.querySelector('.symbol').style.fontSize = getComputedStyle(target.querySelector('.symbol')).fontSize;
  document.body.append(moving);
  target.animate([{ opacity: 0 }, { opacity: 0, offset: 0.83 }, { opacity: 1 }], { duration: 390 });
  moving.animate(
    [
      {
        transform:
          'translate(' +
          (source.x + source.width / 2 - r.x - r.width / 2) +
          'px,' +
          (source.y + source.height / 2 - r.y - r.height / 2) +
          'px) scale(' +
          source.width / r.width +
          ')',
      },
      { transform: 'translate(-5px,0) scale(1.03)', offset: 0.84 },
      { transform: 'none' },
    ],
    { duration: 390, easing: 'cubic-bezier(.22,.75,.23,1)' },
  ).onfinish = () => moving.remove();
}
