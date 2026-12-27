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
