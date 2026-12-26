// What a finger can do in the wild land beside the kit: rub a friend, leave by the door from every stage, and get an answer from the photo card everywhere.
import { PIC } from './worldkit.js';
import { t as tr } from './words.js';
import { journeyMeet, journeyStop } from './wild-journey.js';

const onButton = (e) => e.target.closest && e.target.closest('[data-act],[data-time],.veil,.sx,.dr');

export function wildTouch(kit, X) {
  journeyMeet(kit, X);
  const root = kit.root || document.querySelector('.xt.wk'), // not by looking in the page: the world may be got ready out of sight
    ears = [],
    hear = (k, f) => {
      window.addEventListener(k, f, true);
      ears.push(() => window.removeEventListener(k, f, true));
    },
    pos = (e) => {
      const b = root.getBoundingClientRect();
      return [((e.clientX - b.left) / b.width) * kit.W, ((e.clientY - b.top) / b.height) * kit.H];
    };

  // ---- the door. The kit hides it while the first egg is painted; a child who came in by accident must be able to leave
  const env = kit.env,
    box = document.createElement('div');
  box.className = 'col l';
  box.style.display = 'none';
  let going = 0,
    pressed = 0;
  if (env.door && root) {
    box.innerHTML = `<button class="wb" data-act="door" aria-label="${tr('Other places to play')}">${env.doorPic || PIC.door}</button>`;
    root.append(box);
    const look = () => {
        const other = [...root.querySelectorAll('[data-act=door]')].some((b) => !box.contains(b));
        const show = other ? 'none' : '';
        if (box.style.display !== show) box.style.display = show;
        // the help button of the paper has the corner; the door stands beside it
        const h = root.querySelector('[data-act=help]'),
          to = h && h.offsetWidth ? 'calc(114px + var(--l,0px))' : '';
        if (box.style.left !== to) box.style.left = to;
      },
      eye = new MutationObserver(look);
    look();
    eye.observe(root, { childList: true, subtree: true });
    ears.push(
      () => eye.disconnect(),
      () => box.remove(),
    );
  }
  function leave() {
    if (going) return;
    going = 1;
    kit.ding(4);
    // the kit writes the save in its next picture; the door stands before the place only after that
    kit.save(-1000);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        going = 0;
        env.door();
      }),
    );
  }

  // ---- rubbing. R: the finger that began on a friend. `maybe` until it is clear: back and forth = rub, far away = carry
  let R = null;
  X.mayCarry = () => !R || R.is === 'far';
  const letKitGo = (e) => window.dispatchEvent(new PointerEvent('pointercancel', { pointerId: e.pointerId, pointerType: e.pointerType }));
  function stroke(p) {
    const b = kit.body(R.t),
      f = b && b.friend;
    if (!f) return;
    const hit = f.hit(kit.ray(p), 0.4),
      q = hit && hit.point;
    f.wish('stroke', q ? { x: q.x, y: q.y, z: q.z + 0.3 } : null);
    if (kit.now - R.said > 0.16) {
      R.said = kit.now;
      R.n++;
      kit.sparkle(p, 2);
      kit.ding([4, 6, 7, 9][R.n % 4], 0, 0.035);
      if (R.n % 6 === 3) X.fx.say(f, 1);
    }
  }
  hear('pointerdown', (e) => {
    if (e.target.closest && e.target.closest('.sx')) {
      cardAnswers(e, kit);
      return;
    }
    if (R || onButton(e) || !root.contains(e.target) || !kit.ready) return;
    const p = pos(e);
    if (kit.stage === 'close') {
      R = { id: e.pointerId, is: 'close' };
      X.close.down(p);
      return;
    }
    if (kit.stage !== 'play' && kit.stage !== 'chosen') return;
    const t = kit.at(p),
      b = t && kit.body(t);
    if (!b || !b.friend) return;
    const f = kit.frameOf(t);
    // a clear drag away: from its middle nearly to its edge
    R = { id: e.pointerId, is: 'maybe', t, from: p, q: p, dir: null, path: 0, said: 0, n: 0, far: Math.max(58, Math.min(90, (f ? f.w : 60) * 0.75)) };
  });
  hear('pointermove', (e) => {
    if (!R || e.pointerId !== R.id || !e.isTrusted) return;
    const p = pos(e);
    if (R.is === 'close') {
      X.close.move(p);
      return;
    }
    if (R.is === 'far') return;
    const d = [p[0] - R.q[0], p[1] - R.q[1]],
      l = Math.hypot(...d);
    if (l < 9) return;
    R.path += l;
    R.q = p;
    if (R.is === 'maybe') {
      const back = R.dir && (d[0] * R.dir[0] + d[1] * R.dir[1]) / (l * Math.hypot(...R.dir)) < -0.2;
      R.dir = R.dir && !back ? [R.dir[0] * 0.6 + d[0], R.dir[1] * 0.6 + d[1]] : d;
      if (back) {
        R.is = 'rub';
        letKitGo(e);
      } else if (Math.hypot(p[0] - R.from[0], p[1] - R.from[1]) > R.far) {
        R.is = 'far';
        return;
      }
    }
    stroke(p);
    // pushed a little and then held still: that is picking up, not rubbing
    clearTimeout(R.wait);
    if (R.is === 'maybe' && R.path > 16) {
      const r = R,
        at = { pointerId: e.pointerId, pointerType: e.pointerType, clientX: e.clientX, clientY: e.clientY, bubbles: true };
      r.wait = setTimeout(() => {
        if (R !== r || r.is !== 'maybe') return;
        r.is = 'far';
        window.dispatchEvent(new PointerEvent('pointermove', at));
      }, 90);
    }
  });
  const end = (e) => {
    if (!R || e.pointerId !== R.id || !e.isTrusted) return;
    const r = R;
    clearTimeout(r.wait);
    R = null;
    if (r.is === 'close') X.close.up(pos(e));
    // one short stroke is a stroke too: it does not open the tools as a tap does
    else if (r.is === 'maybe' && Math.max(r.path, Math.hypot(pos(e)[0] - r.from[0], pos(e)[1] - r.from[1])) > 20) letKitGo(e);
  };
  hear('pointerup', end);
  hear('pointercancel', end);
  box.addEventListener('pointerdown', () => (pressed = 1));
  box.addEventListener('pointerup', () => {
    if (pressed) leave();
    pressed = 0;
  });
  box.addEventListener('click', (e) => e.detail || leave());
  return () => {
    journeyStop();
    ears.forEach((f) => f());
    R = null;
  };
}

/** The table round the photo card used to stay silent: now the green tick hops there, which is also the way back. */
export function cardAnswers(e, kit) {
  const s = e.target.closest('.sx');
  if (e.target.closest('[data-k],[data-draw],[data-free]')) return;
  const b = s.querySelector('[data-k=done]');
  kit.ding(3, 0, 0.06);
  if (b && b.animate)
    b.animate(
      kit.calm
        ? [{ filter: 'brightness(1)' }, { filter: 'brightness(1.35)' }, { filter: 'brightness(1)' }]
        : [{ transform: 'none' }, { transform: 'scale(1.16) rotate(-5deg)' }, { transform: 'scale(1.1) rotate(4deg)' }, { transform: 'none' }],
      { duration: 420, easing: 'ease-out' },
    );
}
