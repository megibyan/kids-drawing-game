// Runs beside the game (as a worker) and computes the sounds one after another; a sound asked for now goes first.
import { make } from './sound-made.js';
let list = [], busy = false; const done = new Set();
const step = () => { const q = list.shift(); if (!q) { busy = false; return; } const [name, n, sr = 44100] = q, key = name + n + '@' + sr; if (!done.has(key)) { done.add(key); try { const chans = make(name, n, sr).map((c) => c instanceof Float32Array ? c : Float32Array.from(c)); self.postMessage({ name, n, sr, chans }, [...new Set(chans.map((c) => c.buffer))]); } catch { /* this one stays silent */ } } setTimeout(step, 0); };
self.onmessage = (e) => { const { list: l, front } = e.data; if (front) list.unshift(...l); else list.push(...l); if (!busy) { busy = true; step(); } };
