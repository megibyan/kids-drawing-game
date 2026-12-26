// Fewer triangles where nobody sees them. A mesh keeps its corners and gets several lists of triangles in one index: the full one, a coarse one
// and one for the shadow. Choosing a list is only a range of the index, so nothing is uploaded and no new shader is needed.
import * as THREE from 'three';

// a table for whole numbers, made for a few thousand of them at a time: text as a key and a Map took ten times as long
function table(most) {
  let size = 16;
  while (size < most * 2) size *= 2;
  const keys = new Float64Array(size).fill(-1),
    vals = new Int32Array(size);
  return {
    /** the number kept for this key; a new key is given `v` */
    seat(key, v) {
      let h = (Math.imul(key % 4294967291 | 0, 0x9e3779b1) ^ Math.imul((key / 65536) | 0, 0x85ebca6b)) >>> 0;
      for (h = (h ^ (h >>> 15)) & (size - 1); ; h = (h + 1) & (size - 1)) {
        if (keys[h] === key) return vals[h];
        if (keys[h] === -1) {
          keys[h] = key;
          return (vals[h] = v);
        }
      }
    },
  };
}
/** A coarser list of triangles over the same corners: corners that lie close together and look the same way become one. */
export function coarser(geo, want, first = 0) {
  const P = geo.attributes.position.array,
    N = geo.attributes.normal && geo.attributes.normal.array,
    I = geo.index.array,
    count = P.length / 3;
  if (!geo.boundingBox) geo.computeBoundingBox();
  const s = geo.boundingBox.getSize(new THREE.Vector3());
  let cell = first || Math.max(s.x, s.y, s.z) / 60,
    out = I;
  const of = new Int32Array(count);
  let cells = 0;
  for (let go = 0; go < 14 && out.length / 3 > want; go++, cell *= 1.22) {
    const seats = table(count),
      R = (v) => Math.round(v / cell) + 32768;
    cells = 0;
    for (let i = 0, p = 0; i < count; i++, p += 3) {
      const c = seats.seat(((R(P[p]) * 65536 + R(P[p + 1])) * 65536 + R(P[p + 2])) * 2 + (N && N[p + 2] < -0.15 ? 1 : 0), cells);
      if (c === cells) cells++;
      of[i] = c;
    }
    out = [];
    const had = table(I.length / 3);
    for (let t = 0; t < I.length; t += 3) {
      const a = of[I[t]],
        b = of[I[t + 1]],
        c = of[I[t + 2]];
      if (a === b || b === c || a === c) continue;
      const lo = a < b ? (a < c ? a : c) : b < c ? b : c,
        key = lo === a ? (a * cells + b) * cells + c : lo === b ? (b * cells + c) * cells + a : (c * cells + a) * cells + b;
      if (had.seat(key, t) === t) out.push(a, b, c);
    }
  }
  if (out === I) return out;
  // each cell is shown by the corner nearest to its middle
  const X = new Float64Array(cells * 3),
    n = new Int32Array(cells),
    best = new Int32Array(cells),
    near = new Float64Array(cells).fill(1e9);
  for (let i = 0, p = 0; i < count; i++, p += 3) {
    const c = of[i];
    X[c * 3] += P[p];
    X[c * 3 + 1] += P[p + 1];
    X[c * 3 + 2] += P[p + 2];
    n[c]++;
  }
  for (let i = 0, p = 0; i < count; i++, p += 3) {
    const c = of[i],
      a = P[p] - X[c * 3] / n[c],
      b = P[p + 1] - X[c * 3 + 1] / n[c],
      e = P[p + 2] - X[c * 3 + 2] / n[c],
      d = Math.sqrt(a * a + b * b + e * e);
    if (d < near[c]) {
      near[c] = d;
      best[c] = i;
    }
  }
  for (let i = 0; i < out.length; i++) out[i] = best[out[i]];
  return out;
}

/** Only the triangles for which keep(a, b, c) holds; a, b, c are corner numbers. */
export function only(geo, keep) {
  const I = geo.index.array,
    out = [];
  for (let t = 0; t < I.length; t += 3) if (keep(I[t], I[t + 1], I[t + 2])) out.push(I[t], I[t + 1], I[t + 2]);
  return out;
}

/** Puts the lists into the mesh. lists: { full, coarse, shadow }. Returns use(name): which one the picture shows; the shadow always takes its own. */
export function levels(mesh, lists) {
  const g = mesh.geometry,
    all = [],
    at = {};
  for (const k in lists) {
    at[k] = [all.length, lists[k].length];
    for (const i of lists[k]) all.push(i);
  }
  g.setIndex(all);
  let now = at.full;
  const set = ([a, n]) => g.setDrawRange(a, n);
  set(now);
  if (at.shadow) {
    mesh.onBeforeShadow = () => set(at.shadow);
    mesh.onAfterShadow = () => set(now);
  }
  return (name) => set((now = at[name] || at.full));
}

/** Sorts the triangles of a wide piece from the middle of the picture outwards; reach(half) then draws only what a picture that wide can show. */
export function outwards(geo, eye) {
  const P = geo.attributes.position,
    I = geo.index.array,
    side = (i) => {
      const far = eye - P.getZ(i);
      return far < 0.3 ? 0 : Math.abs(P.getX(i)) / far;
    },
    T = [];
  for (let t = 0; t < I.length; t += 3) {
    const [a, b, c] = [I[t], I[t + 1], I[t + 2]],
      s = [P.getX(a), P.getX(b), P.getX(c)];
    T.push([Math.min(...s) < 0 && Math.max(...s) > 0 ? 0 : Math.min(side(a), side(b), side(c)), a, b, c]);
  }
  T.sort((a, b) => a[0] - b[0]);
  geo.setIndex(T.flatMap((t) => t.slice(1)));
  return (half) => {
    const n = T.findIndex((t) => t[0] > half);
    geo.setDrawRange(0, 3 * (n < 0 ? T.length : n));
  };
}

/**
 * Watches the pace and decides when the shadow is drawn again. look(): a number for every thing that casts one, changed when it moved.
 * slow: 0 all well, 1 pictures took longer than 20 ms for a second, 2 still so three seconds later. It never climbs back: a garden that thickens and thins would flicker.
 */
export function pace(onSlow) {
  const last = [];
  let from = 0,
    was = 0,
    n = 0,
    late = 0,
    rest = 0,
    shade = 0;
  const me = {
    slow: 0,
    step(view, hand, look) {
      const ms = performance.now(),
        d = ms - was;
      was = ms;
      if (hand || d > 250) from = 0;
      if (!from) {
        from = ms;
        n = late = 0;
      } else {
        n++;
        if (d > 20) late++;
        if (ms - from >= 1000) {
          if (me.slow < 2 && ms > rest && n > 6 && late > 0.7 * n) {
            me.slow++;
            rest = ms + 3000;
            onSlow(me.slow);
          }
          from = 0;
        }
      }
      const S = view.key.shadow;
      if (!view.ready) {
        S.autoUpdate = true;
        return;
      }
      S.autoUpdate = false;
      // wind alone: every eighth picture; something walks, grows or is carried: every fourth; slow: only then, and four times a second
      shade++;
      let moved = false;
      const every = me.slow ? 15 : 4;
      if (shade >= every) {
        const N = look();
        moved = N.length !== last.length || N.some((v, i) => Math.abs(v - last[i]) > 0.004);
        if (moved || (!me.slow && shade >= 8)) {
          last.splice(0, last.length, ...N);
          S.needsUpdate = true;
          view.stale();
          shade = 0;
        }
      }
    },
  };
  return me;
}
