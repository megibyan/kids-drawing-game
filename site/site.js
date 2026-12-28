// The only script of the site: the hero's exhibit turns a few degrees towards a mouse pointer and the
// light slides over its glass. Without it, or with reduced motion, the exhibit stands at a fixed angle.
(() => {
  const hero = document.querySelector('.hero'), rig = document.querySelector('.hero .rig');
  if (!hero || !rig) return;
  const fine = matchMedia('(hover: hover) and (pointer: fine)'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  let x = 0, y = 0, frame = 0;
  const paint = () => {
    frame = 0;
    rig.style.setProperty('--ry', `${-13 + x * 16}deg`);
    rig.style.setProperty('--rx', `${3 - y * 8}deg`);
    rig.style.setProperty('--sheen', `${50 - x * 110}%`);
  };
  const aim = (nx, ny) => {
    x = nx; y = ny;
    frame ||= requestAnimationFrame(paint);
  };
  hero.addEventListener('pointermove', (e) => {
    if (!fine.matches || calm.matches) return;
    const r = hero.getBoundingClientRect();
    aim((e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5);
  }, { passive: true });
  hero.addEventListener('pointerleave', () => aim(0, 0), { passive: true });
})();
