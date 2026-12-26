// The help beside the drawing: three steps, seen at once, and kept. node t_level.mjs <size> [de]
import { open } from './kit_test.mjs';
import { WANTS } from './dress-want.js';
const [size = '402x874', hash = 'en'] = process.argv.slice(2), T = await open({ world: 'dress', size, hash, name: 'level' }), { z } = T;
await T.act('kid-c'); await T.act('want-crown'); await z(900);
const p = WANTS.crown.lines[0], c = [];
for (let i = 1; i <= p.length; i++) for (let k = 0; k < 7; k++) { const j = c.length, q = p[i % p.length], w = 0.035; c.push([p[i - 1][0] + ((q[0] - p[i - 1][0]) * k) / 7 + w * Math.sin(j * 1.1), p[i - 1][1] + ((q[1] - p[i - 1][1]) * k) / 7 + w * Math.cos(j * 0.7)]); }
await T.draw(c, 3); await z(300);
const far = () => T.ev(`G.kit.seen9().map(p=>p.join()).join('|')`).then((s) => { let sum = 0; const S = s.split('|').map((q) => q.split(',').map(Number)); for (const [x, y] of S) { let d = 9; for (let i = 0; i < p.length; i++) { const [a, b] = [p[i], p[(i + 1) % p.length]], dx = b[0] - a[0], dy = b[1] - a[1], k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); d = Math.min(d, Math.hypot(x - a[0] - k * dx, y - a[1] - k * dy)); } sum += d; } return sum / S.length; });
const got = {};
for (let i = 0; i < 3; i++) { const t = await T.ev(`JSON.parse(localStorage.getItem('play-help')||'{"tidy":0.12}').tidy`); got[t] = +(await far()).toFixed(4); await T.pic('t' + t); await T.act('help'); await z(700); }
T.ok('more help comes closer to the dots: ' + JSON.stringify(got), got[0] > got[0.12] * 1.4 && got[0.12] >= got[1]);
await T.act('help'); await z(200); await T.reopen(); await z(500);
T.ok('kept after closing', (await T.ev(`JSON.parse(localStorage.getItem('play-help')).tidy`)) === 1 && (await T.d()).stage === 'draw');
await T.act('ready'); await z(400); await T.act('done'); await z(2200); await T.pic('worn');
await T.clean(); await T.end(); process.exit(0);
