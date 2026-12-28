// Runs in the head, before anything is painted: where the first screen can be drawn on, the still dinosaur is not shown,
// so that it does not flash up before the invitation. If the stage script never arrives, the still comes back.
if (!matchMedia('(prefers-reduced-motion: reduce)').matches && document.createElement('canvas').getContext('webgl2')) {
  const root = document.documentElement;
  root.classList.add('draws');
  setTimeout(() => { if (!root.classList.contains('staged')) root.classList.remove('draws'); }, 5000);
}
