// Little tasks between playing: which one, how hard, when, and what help comes. No screen and no imports here: tests load it in node.
// Why it is built like this: docs/design/learning.md, docs/research/learning.md.
//
//   getLearn() -> { age: null | 'a' | 'b' | 'c', every: 0 | 5 | 10, steps, asked }    setLearn({ ... })
//   makeTask(age, steps, last, rnd) -> TASK    judge(task, value) -> bool    help(task, misses) -> { way, options, together }    learned(steps, age, skill, misses) -> steps
//   TASK  { skill, step, ask: [English sentence with {n}, numbers], show, options: [value], answer }
//         show: { rows: [n, ...] } things in rows | { a, b, op } | { groups, each } | { line: [0, 1, ...] } things by kind | { turn } degrees
//   clock(minutes) -> { tick(dt, free, quiet) -> true once when a task may be offered, done(): count from the start again }
const KEY = 'play-learn';
export const AGES = { a: [3, 4], b: [5, 6], c: [7, 8] };
export const SKILLS = {
  a: ['count', 'give', 'more', 'pattern', 'shape'],
  b: ['count', 'sum', 'more', 'pattern', 'shape', 'less'],
  c: ['sum', 'less', 'groups', 'pattern', 'more'],
};
const read = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {};
  } catch (e) {
    return {};
  }
};
export function getLearn() {
  const o = read();
  return { age: AGES[o.age] ? o.age : null, every: [0, 5, 10].includes(o.every) ? o.every : 5, steps: o.steps && typeof o.steps === 'object' ? o.steps : {}, asked: !!o.asked };
}
export function setLearn(o) {
  const n = { ...getLearn(), ...o };
  try {
    localStorage.setItem(KEY, JSON.stringify(n));
  } catch (e) {
    /* full: it holds until the game is closed */
  }
  return n;
}

const int = (r, a, b) => a + Math.floor(r() * (b - a + 1)),
  mix = (r, l) => {
    const o = l.slice();
    for (let i = o.length - 1; i > 0; i--) {
      const j = int(r, 0, i);
      [o[i], o[j]] = [o[j], o[i]];
    }
    return o;
  };
/** Three numbers to choose from: the answer and its neighbours, which is where a miscount lands. */
function near(r, n, min, max) {
  const l = mix(r, [-2, -1, 1, 2].map((d) => n + d).filter((v) => v >= min && v <= max)).slice(0, 2);
  return mix(r, [n, ...l]);
}
const TOP = { count: { a: [3, 4, 5], b: [7, 10, 12] }, give: { a: [2, 3, 5] }, sum: { b: [5, 7, 10], c: [12, 16, 20] }, less: { b: [4, 6, 10], c: [12, 16, 20] } };
const PATTERNS = {
  a: [[0, 1], [0, 1], [0, 0, 1]],
  b: [[0, 1], [0, 1, 1], [0, 1, 2]],
  c: [[0, 1, 1], [0, 1, 2], [0, 0, 1, 2]],
};
const FORMS = { a: ['circle', 'square', 'triangle'], b: ['circle', 'square', 'triangle', 'rectangle', 'hexagon'] };
const MAKE = {
  count(r, age, k) {
    const n = int(r, age === 'a' ? 1 : 4, TOP.count[age][k]);
    return { ask: ['How many are there?'], show: { rows: rowsOf(n) }, answer: n, options: near(r, n, 1, 14) };
  },
  give(r, age, k) {
    const n = int(r, 1, TOP.give.a[k]);
    return { ask: ['Give me {n}, please.', n], show: { rows: rowsOf(n + 2) }, answer: n, options: [] };
  },
  more(r, age, k) {
    if (age === 'c') {
      const top = [30, 60, 100][k], a = int(r, 11, top), b = a + (r() < 0.5 && a - 9 > 10 ? -1 : 1) * int(r, 1, 9);
      return { ask: ['Which number is bigger?'], show: {}, answer: Math.max(a, b), options: [a, b] };
    }
    const gap = age === 'a' ? [3, 2, 1][k] : [2, 1, 1][k],
      n = int(r, 1, age === 'a' ? 3 : 7),
      l = mix(r, [n, n + gap]);
    return { ask: ['Where are more?'], show: { rows: l, sides: 1 }, answer: n + gap, options: l };
  },
  pattern(r, age, k) {
    // which picture stands for which number changes, else one picture would always be the answer; 0, the child's own drawing, is always among them
    const Q = PATTERNS[age][k],
      as = Math.max(...Q) > 1 ? mix(r, [0, 1, 2]) : mix(r, [0, int(r, 1, 2)]),
      P = Q.map((v) => as[v]),
      len = P.length * 2 + int(r, 0, P.length - 1),
      line = Array.from({ length: len }, (_, i) => P[i % P.length]);
    return { ask: ['What comes next?'], show: { line }, answer: P[len % P.length], options: mix(r, [...new Set(P)]) };
  },
  shape(r, age, k) {
    const l = FORMS[age].slice(0, age === 'a' ? 2 + Math.min(k, 1) : 3 + k),
      n = l[int(r, 0, l.length - 1)],
      not = n === 'rectangle' ? 'square' : ''; // a square is a rectangle too
    return { ask: [`Where is the ${n}?`], show: { turn: k ? int(r, -30, 30) : 0 }, answer: n, options: mix(r, [n, ...mix(r, l.filter((v) => v !== n && v !== not)).slice(0, 2)]) };
  },
  sum(r, age, k) {
    const n = int(r, age === 'b' ? 2 : 8, TOP.sum[age][k]),
      a = int(r, 1, n - 1);
    return { ask: ['{n} and {n} more: how many?', a, n - a], show: { a, b: n - a, op: '+' }, answer: n, options: near(r, n, 1, 22) };
  },
  less(r, age, k) {
    const a = int(r, age === 'b' ? 2 : 8, TOP.less[age][k]),
      b = int(r, 1, age === 'b' ? Math.min(a - 1, 3) : a - 1);
    return { ask: ['There were {n}, and {n} went away. How many are left?', a, b], show: { a, b, op: '-' }, answer: a - b, options: near(r, a - b, 0, 22) };
  },
  groups(r, age, k) {
    const groups = int(r, 2, [3, 4, 5][k]),
      each = int(r, 2, [3, 5, 5][k]);
    return { ask: ['{n} rows of {n}: how many?', groups, each], show: { groups, each }, answer: groups * each, options: near(r, groups * each, 1, 30) };
  },
};
/** At most five in a row: a hand full is seen at a glance. */
export function rowsOf(n) {
  const o = [];
  for (; n > 0; n -= 5) o.push(Math.min(5, n));
  return o;
}
export function makeTask(age, steps = {}, last = null, rnd = Math.random) {
  if (!SKILLS[age]) return null;
  const l = SKILLS[age].filter((s) => s !== last),
    skill = l[int(rnd, 0, l.length - 1)],
    step = Math.max(0, Math.min(2, ((steps[age] || {})[skill] || {}).step || 0));
  return { skill, step, age, ...MAKE[skill](rnd, age, step) };
}
export const judge = (task, v) => v === task.answer;
/** What comes after a miss: 1 shows the way, 2 leaves the answer and one more, 3 does it together with the child. */
export function help(task, misses) {
  if (misses < 1) return { way: false, options: task.options, together: false };
  const other = task.options.find((o) => o !== task.answer);
  return { way: true, options: misses < 2 ? task.options : task.options.filter((o) => o === task.answer || o === other), together: misses > 2 };
}
/** Two in a row without help: a step up. Two in a row with help: a step down. */
export function learned(steps, age, skill, misses) {
  const was = (steps[age] || {})[skill] || { step: 0, run: 0 },
    way = misses ? -1 : 1;
  let run = Math.sign(was.run) === way ? was.run + way : way,
    step = was.step;
  if (Math.abs(run) >= 2) {
    step = Math.max(0, Math.min(2, step + way));
    run = 0;
  }
  return { ...steps, [age]: { ...steps[age], [skill]: { step, run } } };
}
/** Counts minutes of real play. `free`: the place is open and no finger is busy. `quiet`: seconds since the last touch. */
export function clock(every) {
  let t = 0,
    wait = every * 60,
    out = false;
  return {
    tick(dt, free, quiet) {
      if (!every || out) return false;
      if (quiet < 30) t += Math.min(dt, 1);
      if (t < wait || !free || quiet < 1.5 || quiet > 30) return false;
      return (out = true);
    },
    /** The place closed before the bubble was seen to: it comes again at the next pause. */
    again() {
      out = false;
    },
    done() {
      t = 0;
      wait = every * 60;
      out = false;
    },
    get played() {
      return t;
    },
    /** Only then is it worth asking whether the place is free. */
    get due() {
      return !!every && !out && t >= wait;
    },
  };
}
