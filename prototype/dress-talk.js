// The short way to the voice: a tap on the microphone in the first row, the child speaks, and the doll says it back at once.
// One recording only, and only while this row is open: the next one takes its place, and going back deletes it. It is in no save.
//
//   talk   the doll listens: the moving microphone and the red square. It ends by the square, after a rest behind the last word, or after MOST seconds
//   said   the doll says it; one tap says it again, one tap records anew, and a tap on another doll lets that one say it
import { clamp, PIC } from './worldkit.js';
import { voiceOn, voiceCan, voiceNo, voiceStop, voiceDrop, voiceSome } from './voice.js';

const NAME = 'doll-said',
  MOST = 12, // seconds: a sentence, not a story
  REST = 1.5, // so long nobody speaks: that was all
  DEAF = 1.7; // so long the crossed microphone is seen when it did not open
export const TALK = { talk: 1, said: 1 };

/** air: what the plays share, see createPlays. */
export function createTalk(kit, help, air) {
  let on = null, // { id, R, t, first, last, peak, loud, clip, old, say }
    last = null; // whose head was turned
  const kids = () => help.kids(kit),
    me = () => kids().find((t) => t.id === kit.state.cur) || kids()[0] || null,
    fig = () => on && help.figure(kit, on.id);
  function calmDown() {
    if (last) last.mover.tiltGoal = 0;
    last = null;
  }
  /** Everything ends here: nothing sounds, nothing listens, nothing is kept. */
  function end(stay) {
    if (!on) return;
    const R = on.R;
    on = null;
    if (R) {
      air.rec(null);
      voiceDrop();
    }
    air.hush();
    air.let(NAME);
    calmDown();
    if (!stay && TALK[kit.stage]) kit.mode('play');
  }
  function start(t = me()) {
    if (!t) return;
    if (!voiceOn()) return kit.askVoice && kit.askVoice(() => start(kit.find(t.id) || me()));
    air.hush();
    const old = on && on.clip;
    kit.state.cur = t.id;
    on = { id: t.id, old, t: 0, first: null, last: 0, peak: 0, loud: 0 };
    kit.mode('talk');
    if (kit.stage !== 'talk') return void (on = null); // something is being drawn
    const f = fig();
    if (f) f.mover.stop();
    kit.ding(4, 0, 0.05); // short and soft: the microphone hears it
    on.R = air.listen(NAME);
  }
  /** It did not become a recording: what was said before is still there. */
  function none() {
    if (!on) return;
    if (!on.old) return end();
    on.clip = on.old;
    kit.mode('said');
  }
  function stop(byHand) {
    const q = on,
      R = q.R,
      long = R.live ? R.t - R.at : 0;
    q.R = null;
    air.rec(null);
    // by the square everything counts, also a whisper; by itself only what was heard
    if (long < 0.6 || !(byHand || q.first !== null || q.peak > 0.08)) {
      voiceDrop();
      return none();
    }
    kit.mode('said');
    voiceStop().then((n) => {
      if (on !== q) return on || air.let(NAME); // left meanwhile
      if (!(n > 0.4)) return none();
      // the rests before the first and behind the last word are left out: so the doll answers at once
      const spoken = q.first !== null;
      q.old = null;
      q.clip = { from: spoken ? Math.max(0, q.first - 0.35) : 0, to: spoken ? Math.min(n, q.last + 0.45) : n };
      say();
    });
  }
  function say(id) {
    if (!on || !on.clip) return;
    if (id) kit.state.cur = on.id = id;
    air.hush();
    const f = fig();
    if (f) f.mover.stop();
    on.say = { t: 0, wait: 0, begun: false };
    if (!kit.sound) air.pop('sound'); // that is why nobody hears it
  }
  const speaks = (s) => {
    s.begun = true;
    air.say(on.id, NAME, on.clip.from);
  };

  return {
    get on() {
      return !!on;
    },
    start,
    /** For the first row; nothing where no microphone can be. Crossed only when it was refused. */
    button: () =>
      voiceCan() && me()
        ? [{ id: 'talk', name: voiceNo() ? 'The microphone is off' : 'Speak, and the doll says it back', pic: voiceNo() ? air.art.off : air.art.mic, bg: voiceNo() ? '' : '#ffd3e6', tap: () => start() }]
        : [],
    buttons() {
      if (!on) return [];
      if (kit.stage === 'talk')
        return [
          on.R && on.R.dead
            ? { id: 'mic-live', name: 'The microphone is off', pic: air.art.off, big: 1, tap: () => air.pop('mic-live') }
            : { id: 'mic-live', name: 'The microphone hears you', pic: air.art.live, big: 1, tap: () => air.pop('mic-live') },
          { id: 'rec-stop', name: 'Finished', pic: air.art.stop, bg: '#ff3b4e', big: 1, tap: () => on && on.R && (on.R.dead ? none() : stop(true)) },
        ];
      return [
        { id: 'stop', name: 'Back', pic: PIC.back, tap: () => (kit.play('close'), end()) },
        { id: 'say', name: 'Say it again', pic: air.art.say, tap: () => say() },
        { id: 'talk', name: 'Say something new', pic: air.art.mic, bg: '#ffd3e6', big: 1, tap: () => start(kit.find(on.id) || me()) },
      ];
    },
    touch(type, p) {
      if (type !== 'down') return true;
      const t = kit.at(p),
        a = kit.stage === 'said' && t && t.kind === 'child';
      if (a) say(t.id);
      else kit.sparkle(p, 8); // without a sound: the microphone would hear it
      return true;
    },
    /** Where a doll looks meanwhile: the one that listens at the child, the others at that one. True when this was settled here. */
    watch(f, eye) {
      if (!on || !TALK[kit.stage]) return false;
      const g = fig();
      if (!g) return false;
      if (f === g) {
        f.mover.lookAt(eye.copy(kit.cam.position));
        f.mover.tiltGoal = kit.stage === 'talk' ? 0.24 : 0;
        last = f;
      } else f.mover.lookAt(eye.copy(g.body.root.position).setY(0.95));
      return true;
    },
    step(dt) {
      if (!on) {
        if (TALK[kit.stage]) kit.mode('play');
        return;
      }
      if (!kit.find(on.id)) return end();
      if (!TALK[kit.stage]) return end(true);
      const R = on.R;
      if (kit.covered && (R || on.say)) return this.rest(); // behind the panel of the grown-ups nobody sees the sign
      if (R) {
        R.t += dt;
        if (R.dead) {
          if (!R.live && !on.twice) {
            // the first time ever a microphone may need longer to open than anybody waits for it: once more
            on.twice = true;
            on.R = air.listen(NAME);
            return kit.say();
          }
          on.t += dt;
          if (on.t > DEAF) {
            on.R = null;
            air.rec(null);
            voiceDrop();
            none();
          }
          return;
        }
        if (!R.live) return;
        const q = R.t - R.at,
          l = air.lev;
        if (q > 0.3) {
          on.peak = Math.max(on.peak, l);
          on.loud = l > 0.18 ? on.loud + dt : 0;
          if (on.first === null && on.loud > 0.09) on.first = q - on.loud;
          if (l > Math.max(0.1, on.peak * 0.25)) on.last = q;
        }
        if ((on.first !== null && q - on.last > REST) || q >= MOST) stop();
        return;
      }
      const s = on.say,
        f = fig();
      if (!kit.covered && (!voiceOn() || (on.clip && !voiceSome()))) return end(); // a grown-up switched it off or deleted all recordings
      if (!s) return;
      if (!kit.sound) {
        // the button for the sound holds for the voice as well; when it is on again the doll begins anew
        if (s.begun) air.hush();
        s.begun = false;
        s.t = s.wait = 0;
        return;
      }
      if (!s.begun) return speaks(s);
      if (air.airing) s.t += dt;
      else s.wait += dt;
      if (s.t > on.clip.to - on.clip.from || s.wait > 3.2 || (s.t > 0.3 && !air.airing)) {
        const well = s.t > 0;
        air.hush();
        on.say = null;
        if (well && f) f.mover.play('giggle');
        return;
      }
      if (f && f.body.at && !kit.calm) {
        // it hops and wags along with the words: the same words, but funny
        const b = f.body.bones,
          l = air.lev;
        b[f.body.at.head].rotateZ(Math.sin(kit.now * 8) * l * 0.16);
        b[f.body.at.hips].position.y += clamp(l) * 0.045 * Math.abs(Math.sin(kit.now * 9));
      }
    },
    /** The door, a card or the panel stands before the place: nothing listens and nothing sounds. */
    rest() {
      if (!on) return;
      on.say = null;
      air.hush();
      if (!on.R) return;
      on.R = null;
      air.rec(null);
      voiceDrop();
      none();
    },
    close: () => end(true),
  };
}
