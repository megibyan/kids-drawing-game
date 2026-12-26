// The nearest place on an outline, and whether a point lies inside it, asked many thousand times while a drawing gets its body.
// The same answers as trying every piece, but a piece whose box is further away than what was found already is left out, the search begins with
// the piece that was nearest the last time, and what is asked along one row keeps the crossings of that row.

/** a, b: beginnings and ends of the pieces, as flat lists [x, y, x, y, ...]. near(x, y) fills at: { k piece, t place on it 0..1, d2 distance squared, x, y }. */
export function pieces(a, b) {
  const n = a.length / 2,
    A = Float64Array.from(a),
    D = new Float64Array(n * 2),
    L = new Float64Array(n),
    B = new Float64Array(n * 4),
    at = { k: 0, t: 0, d2: 1e9, x: 0, y: 0 };
  for (let k = 0; k < n; k++) {
    const x = a[k * 2],
      y = a[k * 2 + 1],
      u = b[k * 2],
      v = b[k * 2 + 1],
      dx = u - x,
      dy = v - y;
    D[k * 2] = dx;
    D[k * 2 + 1] = dy;
    L[k] = dx * dx + dy * dy || 1e-9;
    B[k * 4] = x < u ? x : u;
    B[k * 4 + 1] = x < u ? u : x;
    B[k * 4 + 2] = y < v ? y : v;
    B[k * 4 + 3] = y < v ? v : y;
  }
  // neighbours share a bigger box, so most of the outline is passed over eight pieces at a time
  const G = Math.ceil(n / 8),
    C = new Float64Array(G * 4);
  for (let g = 0; g < G; g++) {
    let x0 = 1e18,
      x1 = -1e18,
      y0 = 1e18,
      y1 = -1e18;
    for (let k = g * 8; k < Math.min(n, g * 8 + 8); k++) {
      x0 = Math.min(x0, B[k * 4]);
      x1 = Math.max(x1, B[k * 4 + 1]);
      y0 = Math.min(y0, B[k * 4 + 2]);
      y1 = Math.max(y1, B[k * 4 + 3]);
    }
    C.set([x0, x1, y0, y1], g * 4);
  }
  const T = Math.ceil(G / 6), // and these again by six
    E = new Float64Array(T * 4);
  for (let h = 0; h < T; h++) {
    E.set([1e18, -1e18, 1e18, -1e18], h * 4);
    for (let g = h * 6; g < Math.min(G, h * 6 + 6); g++)
      for (const [i, f] of [
        [0, Math.min],
        [1, Math.max],
        [2, Math.min],
        [3, Math.max],
      ])
        E[h * 4 + i] = f(E[h * 4 + i], C[g * 4 + i]);
  }
  let last = 0,
    m = 0,
    best = 0,
    bt = 0;
  function look(k, x, y) {
    const i = k * 2,
      px = x - A[i],
      py = y - A[i + 1],
      t0 = (px * D[i] + py * D[i + 1]) / L[k],
      t = t0 > 0 ? (t0 < 1 ? t0 : 1) : 0,
      ex = px - t * D[i],
      ey = py - t * D[i + 1],
      e = ex * ex + ey * ey;
    if (e < m || (e === m && k < best)) {
      m = e;
      best = k;
      bt = t;
    }
  }
  const away = (Q, o, x, y) => {
    const ox = x < Q[o] ? Q[o] - x : x > Q[o + 1] ? x - Q[o + 1] : 0,
      oy = y < Q[o + 2] ? Q[o + 2] - y : y > Q[o + 3] ? y - Q[o + 3] : 0;
    return ox * ox + oy * oy;
  };
  function near(x, y) {
    m = 1e18;
    best = 0;
    look(last, x, y);
    for (let h = 0; h < T; h++) {
      if (away(E, h * 4, x, y) > m + 1e-12) continue;
      for (let g = h * 6, f = Math.min(G, g + 6); g < f; g++) {
        if (away(C, g * 4, x, y) > m + 1e-12) continue;
        for (let k = g * 8, e = Math.min(n, k + 8); k < e; k++) if (k !== last && away(B, k * 4, x, y) <= m + 1e-12) look(k, x, y);
      }
    }
    last = best;
    at.k = best;
    at.t = bt;
    at.d2 = m;
    at.x = A[best * 2] + bt * D[best * 2];
    at.y = A[best * 2 + 1] + bt * D[best * 2 + 1];
    return at;
  }
  let row = NaN,
    many = 0;
  const cross = new Float64Array(n),
    way = new Int8Array(n);
  /** Is the point inside the closed line these pieces make? (every turn counts, so a line that crosses itself stays filled) */
  function inside(x, y) {
    if (y !== row) {
      row = y;
      many = 0;
      for (let k = 0; k < n; k++) {
        const y1 = A[k * 2 + 1],
          y2 = b[k * 2 + 1];
        if (y1 > y === y2 > y) continue;
        cross[many] = (D[k * 2] * (y - y1)) / (y2 - y1) + A[k * 2];
        way[many++] = y2 > y1 ? 1 : -1;
      }
    }
    let w = 0;
    for (let k = 0; k < many; k++) if (x < cross[k]) w += way[k];
    return w !== 0;
  }
  return { near, inside, at };
}
/** The pieces of a line through these points; closed: from the last one back to the first. */
export function along(pts, closed = false) {
  const a = [],
    b = [],
    n = pts.length;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p = pts[i],
      q = pts[(i + 1) % n];
    a.push(p[0], p[1]);
    b.push(q[0], q[1]);
  }
  return pieces(a, b);
}
