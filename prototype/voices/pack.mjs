// The format of a pack, and nothing about who speaks in it: 'WDV1', the length of the list (4 bytes, little end first), the list as JSON { text: [start, length] },
// then the clips one after the other. Each clip is a whole small sound file. So a clip is cut out by its bytes: no seeking, nothing of a neighbour is heard,
// and the silence an encoder puts in front is taken off by the player as with any file. say.js and Speak.swift read it.
import { execFile } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { promisify } from 'node:util';
const run = promisify(execFile);
/** WAV -> Opus in a CAF file for the app (16 kbit/s: at 14 the high sounds are gone), or AAC in an MP4 file for browsers, which do not read CAF. */
export async function squeeze(wav, web = false) {
  const d = mkdtempSync(tmpdir() + '/clip-');
  try {
    writeFileSync(d + '/a.wav', wav);
    await run('afconvert', [...(web ? ['-f', 'm4af', '-d', 'aac@24000', '-b', '32000'] : ['-f', 'caff', '-d', 'opus@24000', '-b', process.env.VOICES_RATE || '16000']), d + '/a.wav', d + '/b']);
    const b = readFileSync(d + '/b');
    return web ? b : lean(b);
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
}
/** afconvert leaves 3 to 4 KB of empty room in each file. */
export function lean(b) {
  if (b.toString('latin1', 0, 4) !== 'caff') throw Error('no CAF');
  const o = [b.subarray(0, 8)];
  for (let at = 8; at < b.length; ) {
    const id = b.toString('latin1', at, at + 4), n = Number(b.readBigInt64BE(at + 4)), end = n < 0 ? b.length : at + 12 + n;
    if (id !== 'free' && id !== 'info') o.push(b.subarray(at, end));
    at = end;
  }
  return Buffer.concat(o);
}
export function pack(texts, clips) {
  const at = new Map(), parts = [];
  let n = 0;
  for (const [id, b] of clips) { at.set(id, [n, b.length]); parts.push(b); n += b.length; }
  const list = Buffer.from(JSON.stringify(Object.fromEntries(texts.map(([t, id]) => { if (!at.has(id)) throw Error('no clip for ' + t); return [t, at.get(id)]; })))),
    head = Buffer.alloc(8);
  head.write('WDV1'); head.writeUInt32LE(list.length, 4);
  return Buffer.concat([head, list, ...parts]);
}
