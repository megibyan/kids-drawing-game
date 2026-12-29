// The recordings in a browser: loaded when needed, a new sentence ends the one before, silence is silence, and without a clip nothing is heard: the voice of the device is never asked for.
// VOICES_FORMAT=web VOICES_OUT=out/voices node voices/make.mjs pack; node t_say.mjs out/voices
import { spawn, execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtempSync, readFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
const packs = process.argv[2] || 'out/voices', z = (ms) => new Promise((r) => setTimeout(r, ms)), asked = [];
let bad = 0;
const ok = (n, c) => (c || bad++, console.log(c ? '  ok  ' : ' FAIL ', n));
const code = execFileSync('npx', ['esbuild', '--bundle', '--format=iife', '--global-name=V', '--log-level=error'], { input: "export * from './say.js'", encoding: 'utf8' });
const web = createServer((q, r) => {
  const u = new URL(q.url, 'http://x'), l = u.searchParams.get('l') || 'de';
  if (u.pathname === '/') return r.end(`<!doctype html><meta charset=utf-8><script>window.LANG_OVERRIDE='${l}';${u.searchParams.has('no') ? '' : `window.VOICES='/voices/'`};
    window.ON=[];const S=AudioBufferSourceNode.prototype,a=S.start,b=S.stop;S.start=function(){ON.push(this);this.t0=performance.now();this.on=true;this.addEventListener('ended',()=>this.on=false);a.call(this)};S.stop=function(){this.on=false;b.call(this)};
    // every way to a voice of the device is watched, before the game's code runs: a look at it counts already
    window.ASKED=[];for(const k of ['speechSynthesis','SpeechSynthesisUtterance'])Object.defineProperty(window,k,{configurable:true,get(){ASKED.push(k);return k==='speechSynthesis'?{getVoices:()=>[{lang:'de-DE',default:true}],speak(){},cancel(){},addEventListener(){}}:function(){}}});
    if(location.search.includes('app')){window.POSTED=[];window.webkit={messageHandlers:{speak:{postMessage:(m)=>POSTED.push(m.text)}}}}</script><script>${code}</script>`);
  asked.push(u.pathname);
  const f = `${packs}/${u.pathname.split('/').pop()}`;
  if (!u.pathname.startsWith('/voices/') || !existsSync(f)) { r.statusCode = 404; return r.end(); }
  setTimeout(() => r.end(readFileSync(f)), 60);
}).listen(0);
await new Promise((r) => web.on('listening', r));
const prof = mkdtempSync(tmpdir() + '/say-'), port = 20000 + (process.pid % 20000),
  c = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--no-first-run', `--user-data-dir=${prof}`, `--remote-debugging-port=${port}`, 'about:blank'], { stdio: 'ignore' });
let ws;
for (let i = 0; i < 100 && !ws; i++) try { ws = new WebSocket((await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((x) => x.type === 'page').webSocketDebuggerUrl); } catch { await z(100); }
await new Promise((r) => (ws.onopen = r));
let id = 0; const w = {};
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) w[d.id](d.result || d); };
const s = (method, params = {}) => new Promise((r) => { w[++id] = r; ws.send(JSON.stringify({ id, method, params })); }),
  ev = async (e) => { const r = await s('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description); return r.result.value; },
  go = async (q) => { await s('Page.navigate', { url: `http://127.0.0.1:${web.address().port}/?${q}` }); await z(400); };
try {
  await s('Page.enable'); await go('l=de');
  ok('nothing is loaded before it is needed', !asked.some((p) => p.includes('voice')));
  await ev(`V.say('Wie viele sind es?')`); await z(500);
  ok('only the pack of the language: ' + asked.filter((p) => p.includes('voice')), asked.filter((p) => p.includes('voice')).join() === '/voices/de.voice');
  ok('the clip is played', await ev(`ON.length===1&&ON[0].on`));
  const t = await ev(`(async()=>{const a=performance.now();V.say('7');while(ON.length<2)await new Promise(r=>setTimeout(r,1));return ON[1].t0-a})()`);
  ok(`the next one starts after ${t.toFixed(0)} ms and ends the one before`, t < 100 && (await ev(`!ON[0].on&&ON[1].on`)));
  await ev('V.hush()'); ok('hush: silence', await ev('!ON[1].on'));
  await ev(`V.say('8');V.hush()`); await z(200); ok('ended before it began: silence', await ev('ON.every(x=>!x.on)'));
  await ev(`V.say('1');V.say('2');V.say('3')`); await z(200); ok('of three at once only the last is heard', await ev('ON.filter(x=>x.on).length===1'));
  await ev(`V.say('Das gibt es nicht als Aufnahme.')`); await z(200); ok('without a clip: silence, and the sentence before has ended', await ev(`ON.every(x=>!x.on)`));
  ok('no device voice is asked for', await ev('!ASKED.length'));
  for (const l of ['en', 'fr', 'it', 'es', 'ru', 'zh']) {
    const list = JSON.parse(execFileSync(process.execPath, ['voices/list.mjs', l], { encoding: 'utf8', maxBuffer: 1e8 })).map((x) => x.text);
    await go('l=' + l); await ev(`V.say(${JSON.stringify(list.at(-1))})`); await z(700);
    ok(`${l}: a clip of ${await ev('ON[0]&&ON[0].buffer.duration.toFixed(2)')} s`, await ev('ON.length===1&&!ASKED.length'));
  }
  // every clip of one pack can be read by a browser
  const n = await ev(`(async()=>{const p=V.openPack(await(await fetch('/voices/de.voice')).arrayBuffer()),c=new OfflineAudioContext(1,1,24000);let bad=0,all=0;for(const t of ${JSON.stringify(JSON.parse(execFileSync(process.execPath, ['voices/list.mjs', 'de'], { encoding: 'utf8', maxBuffer: 1e8 })).map((x) => x.text))}){try{const b=await c.decodeAudioData(p(t));all++;if(b.duration<.25)bad++}catch{bad++}}return all+' '+bad})()`);
  const out = JSON.parse(readFileSync('voices/left-out.json', 'utf8')).de.length; // not in the pack: silent
  ok(`de: all clips can be read but the ${out} left out: ` + n, n.endsWith(' ' + out));
  await go('l=de&no'); await ev(`V.say('7');V.hush()`); await ev(`V.say('7')`); await z(200); ok('a page without recordings: silence, nothing is fetched, no device voice', await ev(`!ON.length&&!ASKED.length`));
  await go('l=de'); await ev(`window.VOICES='/nowhere/'`); await ev(`V.say('7')`); await z(300); ok('a pack that is not there: no error, silence, no device voice', await ev(`!ON.length&&!ASKED.length`));
  await go('l=de&app'); await ev(`V.say('Das gibt es nicht als Aufnahme.');V.hush()`); ok('in the app the text goes to Swift and nowhere else: ' + (await ev('JSON.stringify(POSTED)')), await ev(`JSON.stringify(POSTED)===JSON.stringify(['Das gibt es nicht als Aufnahme.',''])&&!ASKED.length`));
} finally {
  c.kill(); web.close(); await z(300); rmSync(prof, { recursive: true, force: true, maxRetries: 5 });
}
console.log(bad ? bad + ' wrong' : 'all good');
process.exit(bad ? 1 : 0);
