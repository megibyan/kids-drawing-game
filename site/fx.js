// Which scene-change effect this visit gets, and its loading: only the picked effect's file is fetched. The effects share
// one interface, and it is all the host (scenes.js) knows of them:
//
//   effect.change(fromLeaf, toLeaf, direction, onProgress) -> { drag(k), run(goal), destroy() }
//   effect.rest?.(leaf, nextLeaf, turn)   optional: what lies on a sheet while nothing changes; turn() goes to the next
//
// A leaf is a full-screen element of the pad with its page inside and its ground colour in --leaf. The leaf left has the
// class `on`; the one reached is already scrolled to where it will be arrived at. direction is +1 onwards, -1 back.
//   drag(k)     follow a finger that has pulled k (0..1) of a swipe
//   run(goal)   finish (1) or fall back (0) from wherever it is -> Promise<arrived>; false if another call took over
//   destroy()   drop everything now; the host then puts `on` on the leaf that was reached
//   onProgress  the effect reports how much of the change is done (0..1)
const files = { tear: './fx-tear.js', turn: './fx-turn.js', draw: './fx-draw.js', slide: './fx-slide.js' };
const names = Object.keys(files);

// The plain cross-fade: with less motion asked for (`none`), and until the picked effect's file is here (or if it never is).
const fade = {
  change(from, to, direction, onProgress) {
    let p = 0, raf = 0, settle = null;
    const paint = () => { to.style.opacity = p; onProgress(p); };
    const stop = () => { cancelAnimationFrame(raf); settle?.(false); settle = null; };
    to.classList.add('fading');
    paint();
    return {
      drag(k) { stop(); p = k; paint(); },
      run(goal) {
        stop();
        return new Promise((done) => {
          const p0 = p, t0 = performance.now(), ms = 220 * Math.abs(goal - p0);
          settle = done;
          const step = (now) => {
            const t = ms ? Math.min(1, Math.max(0, (now - t0) / ms)) : 1;
            p = p0 + (goal - p0) * t;
            paint();
            if (t < 1) { raf = requestAnimationFrame(step); return; }
            settle = null;
            done(true);
          };
          raf = requestAnimationFrame(step);
        });
      },
      destroy() { stop(); to.classList.remove('fading'); to.style.opacity = ''; },
    };
  },
};

// One of the four at random for each load of the page. Nothing is remembered: a memory of the last one would be a note on
// the visitor's device that they did not ask for. /?fx=… shows a chosen one.
function pick() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return 'none';
  const asked = new URLSearchParams(location.search).get('fx');
  if (asked === 'none' || names.includes(asked)) return asked;
  return names[Math.floor(Math.random() * names.length)];
}

export const name = pick();
document.documentElement.classList.add(`fx-${name}`);
// counted before anything else of this visit (count.js runs before this file): the other messages carry it along
document.dispatchEvent(new CustomEvent('wd:count', { detail: { name: 'fx', value: name } }));
let effect = fade, resting = null; // the last rest() call, for an effect that arrives after it
if (name !== 'none') import(files[name]).then((m) => { effect = m.default; if (resting) effect.rest?.(...resting); }).catch(() => { /* the cross-fade stays */ });
export default {
  change: (...args) => { resting = null; return effect.change(...args); },
  rest: (...args) => { resting = args; effect.rest?.(...args); },
};
