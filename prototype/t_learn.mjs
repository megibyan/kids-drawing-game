// The rules of the little tasks, without a screen. node t_learn.mjs
import { AGES, SKILLS, makeTask, judge, help, learned, clock, rowsOf } from './learn.js';
let bad = 0;
const ok = (n, v) => (v || bad++, console.log((v ? 'ok   ' : 'FAIL ') + n));
let s = 7;
const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
for (const age of Object.keys(AGES)) {
  const seen = new Set(), wrong = [];
  let top = 0;
  for (let i = 0; i < 9000; i++) {
    const steps = { [age]: Object.fromEntries(SKILLS[age].map((k) => [k, { step: i % 3, run: 0 }])) },
      t = makeTask(age, steps, null, rnd), S = t.show, o = t.options, say = (w) => wrong.length < 3 && wrong.push(w + ' ' + JSON.stringify(t));
    seen.add(t.skill + t.step);
    if (typeof t.answer === 'number' && t.skill !== 'pattern') top = Math.max(top, t.answer);
    if (t.skill !== 'give' && (o.filter((v) => judge(t, v)).length !== 1 || new Set(o).size !== o.length || o.length < 2)) say('options');
    if (o.some((v) => typeof v === 'number' && v < 0)) say('below nothing');
    if (t.skill === 'count' && S.rows.reduce((a, b) => a + b, 0) !== t.answer) say('count');
    if (S.op === '+' && S.a + S.b !== t.answer) say('sum');
    if (S.op === '-' && S.a - S.b !== t.answer) say('less');
    if (S.groups && S.groups * S.each !== t.answer) say('groups');
    if (t.skill === 'more' && Math.max(...o) !== t.answer) say('more');
    if (t.skill === 'pattern') { // the shortest rule that explains the row must give the answer
      const L = S.line; let p = 1;
      while (!L.every((v, k) => k < p || v === L[k - p])) p++;
      if (L.length < p * 2 || L[L.length - p] !== t.answer) say('pattern');
    }
    if ((t.ask[0].match(/\{n\}/g) || []).length !== t.ask.length - 1) say('sentence');
    const h = help(t, 2);
    if (o.length && (h.options.length !== 2 || !h.options.includes(t.answer))) say('help');
  }
  ok(`${age}: 9000 tasks are right${wrong.length ? ': ' + wrong.join(' | ') : ''}`, !wrong.length);
  ok(`${age}: every skill at every step (${seen.size})`, seen.size === SKILLS[age].length * 3);
  ok(`${age}: biggest answer ${top}`, top <= { a: 6, b: 12, c: 109 }[age]);
}
let last = null, twice = 0;
for (let i = 0; i < 500; i++) { const t = makeTask('b', {}, last, rnd); if (t.skill === last) twice++; last = t.skill; }
ok('never the same skill twice in a row', !twice);
let st = {};
st = learned(st, 'a', 'count', 0); ok('one alone changes nothing', st.a.count.step === 0);
st = learned(st, 'a', 'count', 0); ok('two alone: a step up', st.a.count.step === 1);
st = learned(st, 'a', 'count', 1); st = learned(st, 'a', 'count', 2); ok('two with help: a step down', st.a.count.step === 0);
ok('another age and skill stay', !st.b && !st.a.give);
const run = (c, sec, free, quiet) => { for (let i = 0; i < sec * 10; i++) if (c.tick(0.1, free, quiet)) return i / 10; return -1; };
let c = clock(5);
ok('nothing before 5 minutes', run(c, 295, true, 2) < 0);
ok('nothing while drawing', run(c, 60, false, 2) < 0);
ok('then at the first pause, once', run(c, 5, true, 2) >= 0 && run(c, 600, true, 2) < 0);
c.done(); ok('and 5 minutes later again', Math.abs(run(c, 400, true, 2) - 300) < 2);
c = clock(5); ok('a screen nobody touches does not count', run(c, 900, true, 60) < 0 && c.played === 0);
ok('off is off', run(clock(0), 900, true, 2) < 0);
ok('rows of five', JSON.stringify(rowsOf(12)) === '[5,5,2]');
{
  // no picture is always the answer, and "rectangle" never stands beside a square
  for (const age of 'abc') for (let step = 0; step < 3; step++) {
    const seen = {};
    let two = 0;
    for (let i = 0; i < 6000; i++) {
      const s = Object.fromEntries(SKILLS[age].map((k) => [k, { step, run: 0 }])), t = makeTask(age, { [age]: s });
      if (t.skill === 'pattern') seen[t.answer] = (seen[t.answer] || 0) + 1;
      if (t.skill === 'shape' && t.answer === 'rectangle' && t.options.includes('square')) two++;
    }
    const v = Object.values(seen), sum = v.reduce((a, b) => a + b, 0);
    ok(`pattern answers ${age}${step}: ${JSON.stringify(seen)}`, v.length === 3 && Math.max(...v) < sum * 0.75);
    ok(`one right shape ${age}${step}`, !two);
  }
  const c = clock(5);
  for (let i = 0; i < 301; i++) c.tick(1, true, 2);
  c.again();
  ok('a bubble that had to go comes again at the next pause', c.tick(1, true, 2));
}

console.log(bad ? bad + ' FAIL' : 'all good'); process.exit(bad ? 1 : 0);
