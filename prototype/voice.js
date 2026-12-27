// The child's own voice for a scene of a play. Off until a grown-up switches it on; recordings never leave this device and are in no save.
// In the app Swift records and plays (ios/App/Voice.swift); in a browser this file does it itself. Nothing here throws or hangs:
// every promise settles within 3 s, and whatever goes wrong only means "no voice".
//
//   voiceOn()            allowed by a grown-up and possible here        voicePlay(id, at = 0)  true when it sounds; a second one stops the first
//   voiceSwitch(v)       from the grown-ups' panel -> the real state    voiceHush()            stop playing
//   voiceRecord(id)      true when it records (at most 30 s)            voiceKeep(ids)         delete everything not in the list
//   voiceStop()          seconds recorded, 0 = nothing                  voiceForget()          delete everything
//   voiceDrop()          throw away what is being recorded
//
//   voiceLevel()         how loud it is just now, 0..1: the microphone while it records, else the voice that plays; -1 = neither of them runs
//   voiceRest(v)         the child's own button: the microphone has a rest (true) or not. The word of the grown-up and the recordings stay as they are.
//   voiceNo()            a grown-up said yes, but the device refused or has no microphone: the only reason to show it crossed before it was ever used
//   voiceReady()         allowed, and the child has not switched it off            voiceCan()  there may be a microphone here at all
//
// Good to know: an older recording is replaced only when the new one ended well: by voiceStop, by the 30 s, or because the next one starts. A phone
// call or leaving the game throws the new one away. Nothing plays while recording. There is room for 60; then only voiceKeep makes room again.
// The voice does not know the game's sound button: ask that before voicePlay. When a grown-up answers the question of the system later than
// voiceSwitch can wait, the window gets the event 'voice-changed'.
const KEY = 'voice-on',
  REST = 'voice-rest',
  NO = 'voice-no',
  SOME = 'voice-some', // something was recorded: the panel offers to delete it
  WAIT = 2800,
  MOST = 30,
  LEAST = 0.3,
  ROOM = 60;
const get = (k) => {
    try {
      return localStorage.getItem(k);
    } catch (e) {
      return null;
    }
  },
  put = (k, v) => {
    try {
      if (v) localStorage.setItem(k, '1');
      else localStorage.removeItem(k);
    } catch (e) {
      /* then it holds until the game is closed */
    }
  },
  good = (id) => typeof id === 'string' && /^[\w-]{1,40}$/.test(id);
/** The answer, or `none` when it takes too long or goes wrong. `late` is told when time ran out. */
const soon = (f, none, late) =>
  new Promise((done) => {
    const t = setTimeout(() => {
      done(none);
      if (late) late();
    }, WAIT);
    Promise.resolve()
      .then(f)
      .catch(() => none)
      .then((v) => {
        clearTimeout(t);
        done(v);
      });
  });

// ---------------------------------------------------------------- the app
function native(port) {
  let db = null, // the last answer; it is asked for again and again, one question at a time
    busy = false,
    since = 0;
  const ask = (go, more) => port.postMessage({ go, ...more }),
    tell = (go, more) => {
      try {
        Promise.resolve(ask(go, more)).catch(() => {});
      } catch (e) {
        /* no voice */
      }
    };
  return {
    possible: () => window.VOICE !== false, // false: a grown-up took the permission back in the settings of the device
    allow: async () => (window.VOICE = (await ask('allow')) === true),
    record: async (id) => (await ask('record', { id })) === true,
    stop: async () => +(await ask('stop')) || 0,
    play: async (id, at) => (await ask('play', { id, at })) === true,
    hush: () => tell('hush'),
    drop: () => tell('drop'),
    keep: (ids) => tell('keep', { ids }),
    forget: () => ask('forget'),
    level() {
      const t = performance.now();
      if (busy && t - since > 1500) [busy, db] = [false, null];
      if (!busy && t - since > 55) {
        const my = (since = t);
        busy = true;
        const got = (v) => my === since && ([busy, db] = [false, typeof v === 'number' ? v : null]);
        try {
          Promise.resolve(ask('level')).then(got, () => got(null));
        } catch (e) {
          got(null);
        }
      }
      return db;
    },
    still: () => (db = null),
  };
}

// ---------------------------------------------------------------- a browser
function browser() {
  const can = () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder && window.indexedDB);
  let rec = null, // { id, r, stream, bits, from, timer, well }
    turn = 0, // a new record, drop or stop makes older ones that still wait worthless
    last = null, // promise of the seconds of a recording that ended by itself
    air = null, // { ac }
    round = 0;
  const box = (mode, f) =>
    new Promise((ok, no) => {
      const o = indexedDB.open('voices', 1);
      o.onupgradeneeded = () => o.result.createObjectStore('v');
      o.onerror = o.onblocked = no;
      o.onsuccess = () => {
        const d = o.result;
        try {
          const t = d.transaction('v', mode),
            q = f(t.objectStore('v'));
          t.oncomplete = () => (d.close(), ok(q && q.result));
          t.onerror = t.onabort = () => (d.close(), no(t.error));
        } catch (e) {
          d.close();
          no(e);
        }
      };
    });
  const mic = () => navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1 } }),
    off = (stream) => stream.getTracks().forEach((t) => t.stop());
  // Safari: the page plays although the phone is on silent; for the microphone that has to change for a moment
  let kind = null;
  /** Listens to a source: how loud it is, in dB. */
  const ear = (ac, from) => {
    const a = ac.createAnalyser(),
      d = new Float32Array((a.fftSize = 1024));
    from.connect(a);
    return {
      a,
      db() {
        a.getFloatTimeDomainData(d);
        let q = 0;
        for (const v of d) q += v * v;
        return 10 * Math.log10(q / d.length + 1e-9);
      },
    };
  };
  const session = (v) => {
    try {
      const s = navigator.audioSession;
      if (!s) return;
      if (v && kind === null) {
        kind = s.type;
        s.type = 'play-and-record';
      } else if (!v && kind !== null) {
        s.type = kind;
        kind = null;
      }
    } catch (e) {
      /* only Safari knows it */
    }
  };
  /** Ends the recording that runs. Seconds when it was kept, 0 when not. */
  function end(well) {
    const q = rec;
    if (!q) return Promise.resolve(0);
    rec = null;
    clearTimeout(q.timer);
    if (q.ac) q.ac.close().catch(() => {});
    const s = Math.min(MOST, (performance.now() - q.from) / 1000);
    return new Promise((done) => {
      q.r.onstop = done;
      q.r.onerror = done;
      if (q.r.state === 'inactive') done();
      else q.r.stop();
    })
      .finally(() => {
        off(q.stream);
        if (!rec) session(false);
      })
      .then(async () => {
        const blob = new Blob(q.bits, { type: q.r.mimeType });
        if (!well || s < LEAST || !blob.size) return 0;
        await box('readwrite', (t) => t.put(blob, q.id));
        return s;
      })
      .catch(() => 0);
  }
  function hush() {
    round++;
    const a = air;
    air = null;
    if (a) a.ac.close().catch(() => {});
  }
  const drop = () => {
    turn++;
    last = null;
    end(false);
  };
  const leave = () => {
    drop();
    hush();
  };
  window.addEventListener('pagehide', leave);
  document.addEventListener('visibilitychange', () => document.hidden && leave());
  return {
    possible: can,
    allow: async () => {
      if (!can()) return false;
      off(await mic());
      return true;
    },
    async record(id) {
      hush();
      const my = ++turn;
      last = null;
      await end(true);
      const ids = await box('readonly', (t) => t.getAllKeys());
      if ((ids.length >= ROOM && !ids.includes(id)) || my !== turn) return false;
      session(true);
      let stream = null;
      try {
        stream = await mic();
        if (my !== turn) throw 0;
        const type = ['audio/mp4', 'audio/webm;codecs=opus'].find((t) => MediaRecorder.isTypeSupported(t)),
          r = new MediaRecorder(stream, { audioBitsPerSecond: 32000, ...(type ? { mimeType: type } : {}) }),
          q = { id, r, stream, bits: [], from: performance.now(), timer: 0 };
        r.ondataavailable = (e) => e.data.size && q.bits.push(e.data);
        r.onerror = () => rec === q && drop();
        stream.getTracks().forEach((t) => (t.onended = () => rec === q && drop())); // the microphone was pulled out
        r.start();
        rec = q;
        try {
          q.ac = new (window.AudioContext || window.webkitAudioContext)();
          q.ear = ear(q.ac, q.ac.createMediaStreamSource(stream));
          if (q.ac.state !== 'running') q.ac.resume().catch(() => {});
        } catch (e) {
          /* it records all the same, only the sign cannot move */
        }
        q.timer = setTimeout(() => {
          if (rec === q) last = end(true);
        }, MOST * 1000);
        return true;
      } catch (e) {
        if (stream) off(stream);
        if (!rec) session(false);
        return false;
      }
    },
    stop() {
      turn++;
      const l = last;
      last = null;
      return rec ? end(true) : l || 0;
    },
    async play(id, at) {
      hush();
      const my = round;
      if (rec) return false;
      const blob = await box('readonly', (t) => t.get(id));
      if (!blob || my !== round) return false;
      const ac = new (window.AudioContext || window.webkitAudioContext)();
      air = { ac };
      try {
        const [b] = await Promise.all([blob.arrayBuffer().then((d) => ac.decodeAudioData(d)), ac.state === 'running' ? 0 : ac.resume()]);
        if (my !== round) return false;
        if (at >= b.duration) throw 0;
        const n = ac.createBufferSource();
        n.buffer = b;
        n.connect(ac.destination);
        if (air && air.ac === ac) air.ear = ear(ac, n);
        n.onended = () => my === round && hush();
        n.start(0, at);
        return true;
      } catch (e) {
        if (my === round) hush();
        return false;
      }
    },
    hush,
    drop,
    keep: (ids) =>
      box('readwrite', (t) => {
        t.getAllKeys().onsuccess = (e) => e.target.result.forEach((k) => ids.includes(k) || t.delete(k));
      }).catch(() => {}),
    forget: () => (leave(), box('readwrite', (t) => t.clear())),
    level: () => (rec ? (rec.ear ? rec.ear.db() : -60) : air && air.ear ? air.ear.db() : null),
    still() {},
  };
}

// ---------------------------------------------------------------- the same for both
let how = null,
  on = get(KEY) === '1',
  rests = get(REST) === '1',
  no = get(NO) === '1',
  floor = -50, // dB, how loud it is when nobody speaks
  heard = 0, // when it was last looked at
  asked = 0;
const way = () => {
  if (how) return how;
  const h = window.webkit && window.webkit.messageHandlers;
  return (how = h ? native(h.voice || { postMessage: () => Promise.reject() }) : browser());
};

export function voiceOn() {
  try {
    return on && !!way().possible();
  } catch (e) {
    return false;
  }
}
/** False only where no microphone can ever be: then nothing offers one. */
export function voiceCan() {
  try {
    return !!(window.webkit && window.webkit.messageHandlers) || !!way().possible();
  } catch (e) {
    return false;
  }
}
export const voiceNo = () => !voiceOn() && (no || on); // on: allowed here, taken back in the settings of the device
export function voiceRest(v) {
  rests = !!v;
  put(REST, rests);
}
export const voiceReady = () => !rests && voiceOn();
const listen = () => {
  floor = -50;
  heard = 0;
  if (how) how.still();
};
/** A quiet room is 0, whatever the microphone: the floor follows down at once and up slowly. */
export function voiceLevel() {
  if (!on || !how) return -1;
  let db = null;
  try {
    db = how.level();
  } catch (e) {
    /* nothing to be heard */
  }
  if (db === null) return -1;
  const t = performance.now(),
    dt = heard ? Math.min(0.2, (t - heard) / 1000) : 0;
  heard = t;
  floor = Math.min(-34, Math.max(-62, Math.min(floor + dt * 1.5, db)));
  return Math.min(1, Math.max(0, (db - floor - 7) / 24));
}
export function voiceSwitch(v) {
  const my = ++asked;
  if (!v) {
    if (on || how) {
      voiceHush();
      soon(() => way().drop());
    }
    on = false;
    put(KEY, false);
    return Promise.resolve(false);
  }
  return soon(async () => {
    const ok = await way()
      .allow()
      .catch(() => false);
    if (my === asked) {
      on = ok;
      put(KEY, ok);
      put(NO, (no = !ok));
      if (ok) voiceRest(false); // whoever allows it wants it now
      window.dispatchEvent(new Event('voice-changed'));
    }
    return voiceOn();
  }, false);
}
export const voiceRecord = (id) =>
  voiceOn() && good(id)
    ? soon(
        async () => {
          way();
          listen();
          const ok = await way().record(id);
          if (ok) put(SOME, true);
          return ok;
        },
        false,
        () => way().drop(), // nobody waits for it any more: it must not start later
      )
    : Promise.resolve(false);
export const voiceStop = () =>
  on
    ? soon(() => way().stop(), 0)
    : Promise.resolve(0);
/** Throws away what is being recorded; what was kept before stays. */
export function voiceDrop() {
  if (how) soon(() => way().drop());
}
export const voicePlay = (id, at = 0) =>
  on && good(id)
    ? soon(
        () => (way(), listen(), way().play(id, Math.max(0, +at || 0))),
        false,
        () => way().hush(),
      )
    : Promise.resolve(false);
export function voiceHush() {
  if (how) soon(() => way().hush());
}
export function voiceKeep(ids) {
  if (!Array.isArray(ids) || !get(SOME)) return; // nothing was ever recorded: nothing to open
  soon(() => way().keep(ids.filter(good)));
}
export const voiceForget = () =>
  soon(async () => {
    await way().forget();
    put(SOME, false);
  });
/** For the panel: there may be recordings that can be deleted. */
export const voiceSome = () => !!get(SOME);
