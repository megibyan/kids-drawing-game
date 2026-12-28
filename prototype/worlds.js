// The worlds: starts one, remembers the last one. The page of the app calls worlds() under its old name game() (main.js).
//
// Going from one world to another must feel like turning a page. Making a world takes seconds on a phone (its shaders, its things, its pictures), so
// a world that is left is not thrown away: it RESTS. It is taken out of the page, hears no finger, makes no sound, draws nothing and gives the big
// pictures of the screen's size back; its things and shaders stay, 20 to 60 MB instead of 150. Coming back takes one picture.
// The worlds nobody has been to yet are got ready the same way, a few milliseconds at a time, while nobody touches the glass.
// A resting world is only used if its save is still the one it knows and its graphics are alive; otherwise it is made anew, as on the first visit.
// window.FRUGAL (the app sets it after the system has ended the page for its memory) or slim(): nothing rests.
import { game } from './game.js';
import { gardenWorld } from './garden.js';
import { wildWorld } from './wild.js';
import { dressWorld } from './dress.js';
import { openDoor, pic } from './door.js';
import { letGo, turnOf, deaf, hears } from './letgo.js';
import { finishIcons } from './finish.js';
import { lang, t as tr } from './words.js';
import { getLearn, setLearn, makeTask, learned, clock } from './learn.js';
import { askAge, offer, openTask } from './learn-ui.js';
import { createSound } from './sound.js';
import { createShop } from './shop.js';
import { swallow } from './tap.js';
import { openShop, shopPart } from './shop-ui.js';
import { langPart, setLang } from './lang-ui.js';
import { openHints } from './hints.js';
import { starOn } from './learn-ui.js';

const LAST = 'world-last',
  HINT = 'hint-seen',
  keyOf = (id) => `world-${id}-v1`;

/** Christmas in the same form as the other worlds. Its save stays where it always was (grow-tree-v1, game.js). */
export const xmasWorld = {
  id: 'xmas',
  name: 'Christmas',
  icon: () => '', // empty: the door shows the picture of the place the tree stands in; a rendered picture given here is used instead
  start(host, env) {
    const o = env.options || {},
      h = game({ ...o, host, save: env.picture, cloud: env.cloud(), door: env.door, place: env.place, hidden: env.hidden, learn: env.learn, hint: env.hint });
    return {
      work: h.work,
      rest: h.rest,
      wake: h.wake,
      use: h.use,
      get made() {
        return h.made;
      },
      get whole() {
        return h.whole;
      },
      get seen() {
        return h.seen;
      },
      get lost() {
        return h.lost;
      },
      get weight() {
        return h.weight;
      },
      silent: h.silent,
      cloud: h.cloud,
      debug: h.debug,
      pics: h.pics,
      cheer: h.cheer,
      place: h.place,
      pause: h.pause,
      get look() {
        return h.look;
      },
      stop: () => {
        h.stop(); // saves
        host.replaceChildren();
      },
    };
  },
};

export const WORLDS = [xmasWorld, gardenWorld, wildWorld, dressWorld];

export function worlds(options) {
  const { host, save = null, world = null } = options;
  let cloud = options.cloud || null,
    now = null,
    id = null,
    door = null,
    quiet = false,
    dead = false;
  // Some worlds are bought once (shop.js). Without a shop, as in a browser, all are open. A locked world is never started and never got ready;
  // what was made in it stays where it is.
  const shop = createShop(options.shop),
    locked = (w) => !!shop && shop.locked(w);
  let till = null; // the card for grown-ups
  let note = null; // of the little tasks: the bubble, the cakes or the task that is on the screen
  const lines = [];
  const get = (k) => {
      try {
        return localStorage.getItem(k);
      } catch (e) {
        return null;
      }
    },
    set = (k, v) => {
      try {
        localStorage.setItem(k, v);
        return true;
      } catch (e) {
        return false;
      }
    };
  const sound = {
    on: get('world-sound') !== '0',
    asked: false,
    set(v) {
      sound.on = v;
      set('world-sound', v ? '1' : '0');
    },
  };
  const notch = () => (window.NOTCH ? window.NOTCH() : [0, 0, 0, 0]);
  const envOf = (w) => ({
    options,
    load: () => get(keyOf(w)),
    save: (text) => set(keyOf(w), text),
    sound,
    lang,
    notch,
    picture: save,
    door: open,
    learn: !!options.learn,
    hint,
    cloud: () => cloud,
    health: (l) => {
      lines.push(l);
      if (lines.length > 12) lines.shift();
    },
  });
  // The page of the app keeps the buttons clear of the notch, but it only looks when the screen changes, not when a world does.
  function inset() {
    const x = host.querySelector('.xt:not(.wk)');
    if (!x || !window.NOTCH) return;
    const [t, r, b, l] = notch(),
      K = x.getBoundingClientRect().width / x.offsetWidth || 1,
      wide = innerWidth > innerHeight,
      put = (k, n) => x.style.setProperty(k, n / K + 'px');
    put('--l', Math.max(0, l - 8));
    put('--r', -Math.max(0, r - 8));
    put('--t', wide ? 0 : Math.max(0, t - 8));
    put('--b', wide ? 0 : Math.max(0, b - 12));
  }

  // ---- a world and its box. The box is only in the page while its world is played in.
  // How many worlds rest, and what they may hold together (MB, about), by the memory of the device in GB. The app says it (window.MEMORY); a browser does not.
  const [MOST, MB] = [[3.5, 1, 70], [5.5, 2, 120], [1e9, 3, 170]].find(([gb]) => (window.MEMORY || 8) < gb).slice(1),
    spare = new Map(), // id -> { id, handle, box, text, whole, visited }
    given = { ...finishIcons },
    failed = new Set();
  let here = null, // the one on the screen, in the same form
    parking = null,
    flying = null;
  const saveKey = (w) => (w === 'xmas' ? 'grow-tree-v1' : keyOf(w));
  /** Runs something for one world, as if it were the only one: shared tables and listeners are its own meanwhile (letgo.js). */
  function as(e, f) {
    const back = here;
    if (back === e) return f();
    if (back) back.icons = { ...finishIcons };
    Object.assign(finishIcons, e.icons);
    turnOf(e.id);
    if (e.handle) e.handle.use();
    try {
      return f();
    } finally {
      e.icons = { ...finishIcons };
      Object.assign(finishIcons, back ? back.icons : given);
      turnOf(back ? back.id : null);
      if (back && back.handle) back.handle.use();
    }
  }
  function boxOf() {
    const box = document.createElement('div');
    box.style.cssText = 'position:absolute;inset:0;overflow:hidden';
    // outside the page a box has no size: it tells the size it will have
    for (const k of ['clientWidth', 'clientHeight']) Object.defineProperty(box, k, { get: () => host[k] });
    return box;
  }
  function make(w, place, hidden) {
    const e = { id: w, handle: null, box: boxOf(), text: get(saveKey(w)), icons: { ...given }, whole: false, visited: !hidden };
    if (hidden) deaf(w);
    else {
      host.append(e.box);
      hears(w);
    }
    const go = () => {
      e.handle = WORLDS.find((q) => q.id === w).start(e.box, { ...envOf(w), place, hidden });
    };
    if (hidden) as(e, go);
    else {
      Object.assign(finishIcons, given);
      turnOf(w);
      starShown(w);
      here = e;
      go();
    }
    return e;
  }
  function drop(e) {
    if (!e) return;
    spare.delete(e.id);
    as(e, () => {
      try {
        if (e.handle) e.handle.stop();
      } catch (x) {
        console.warn('stop', e.id, x);
      }
    });
    letGo(e.id);
    e.box.remove();
  }
  const keepSound = () => {
    if (id !== 'xmas') return;
    const b = here && here.box.querySelector('[data-act=sound]');
    if (b && b.dataset.v && !quiet) sound.set(b.dataset.v === '1'); // the sound button counts everywhere
  };
  function trim(keep) {
    let sum = 0,
      n = 0;
    for (const e of [...spare.values()].reverse()) {
      sum += e.handle.weight || 0;
      if ((++n > MOST || sum > MB) && e !== keep) drop(e);
    }
  }
  /** The world that was left lies down: it saves, and gives back what it does not need. After the new one has been seen, unless somebody waits for it. */
  function park() {
    const e = parking;
    parking = null;
    if (!e) return;
    if (window.FRUGAL || !e.handle.rest || e.handle.lost || locked(e.id)) return drop(e);
    try {
      as(e, () => e.handle.rest());
      e.text = get(saveKey(e.id));
      e.whole = false; // what was still being made is finished later
      spare.delete(e.id);
      spare.set(e.id, e);
      trim(e);
    } catch (x) {
      lines.push(e.id + ': ' + (x && x.message));
      drop(e);
    }
  }
  function leave(stay) {
    park();
    if (!here) return;
    keepSound();
    const e = here;
    if (!stay) {
      here = null;
      now = null;
      Object.assign(finishIcons, given);
      turnOf(null);
      return drop(e);
    }
    if (e.handle.pause) e.handle.pause(true);
    deaf(e.id);
    e.icons = { ...finishIcons };
    e.box.remove();
    here = now = null;
    turnOf(null);
    parking = e;
    requestAnimationFrame(() => setTimeout(() => parking === e && park(), 0));
  }
  function start(next, place) {
    if (locked(next)) next = 'xmas'; // whoever asks for it, also the world of last time
    const w = (WORLDS.find((q) => q.id === next) || WORLDS[0]).id;
    if (till) till.close(), (till = null);
    if (door) {
      door.close();
      door = null;
    }
    putAway();
    leave(w !== id);
    touched = performance.now();
    id = w;
    const e = spare.get(w);
    try {
      const half = e && !e.whole && !e.visited && place && e.handle.look !== place; // half made for another of its places: begin again with the right one
      if (e && (half || e.handle.lost || e.text !== get(saveKey(w)))) drop(e);
      else if (e) {
        spare.delete(w);
        here = e;
        turnOf(w);
        starShown(w);
        Object.assign(finishIcons, e.icons);
        host.append(e.box);
        hears(w);
        e.handle.use();
        now = e.handle;
        e.visited = true;
        now.wake({ place, on: sound.on });
      }
      if (!now) now = make(w, place, false).handle;
    } catch (x) {
      console.warn('start', w, x);
      lines.push(w + ': ' + (x && x.message));
      const bad = here;
      here = now = null;
      if (bad) drop(bad);
      if (w !== 'xmas') {
        start('xmas');
        return;
      }
      throw x;
    }
    set(LAST, w);
    if (quiet || (w === 'xmas' && !sound.on)) now.silent();
    requestAnimationFrame(inset);
    tendSoon();
  }

  // ---- getting the others ready. Only while the place on the screen is complete, no finger has touched the glass for a while and nothing is being shown.
  let touched = performance.now(),
    fingers = 0,
    tending = 0,
    worked = 0,
    wait = 0,
    // In the app every question to the graphics waits behind the work they were given before. On a new device a shader takes up to a second, and a
    // question asked too early stops the page that long. So after each piece nothing is asked for a while, until several answers came at once.
    slow = 8, // answers still to come quickly before this device counts as warm
    pause9 = 500,
    asked = false;
  const NOBODY = 1500,
    onFinger = (n) => () => {
      fingers = Math.max(0, fingers + n);
      touched = performance.now();
    },
    ear = [
      ['pointerdown', onFinger(1)],
      ['pointerup', onFinger(-1)],
      ['pointercancel', onFinger(-1)],
    ];
  ear.forEach(([k, f]) => window.addEventListener(k, f, true));
  // the little tasks: heard before the first world starts, else that world would own the listener and take it along (letgo.js)
  let learnOn = getLearn(),
    ticks = clock(learnOn.age ? learnOn.every : 0),
    lastSkill = null,
    bell = null;
  const change = () => {
    const o = getLearn();
    if (o.age !== learnOn.age || o.every !== learnOn.every) ticks = clock(o.age ? o.every : 0);
    learnOn = o;
  };
  if (options.learn) window.addEventListener('learn-changed', change);
  function nextJob() {
    if (window.FRUGAL || dead) return null;
    for (const e of spare.values()) if (!e.whole) return e;
    let sum = 0;
    for (const e of spare.values()) sum += e.handle.weight || 0;
    if (sum > MB * 0.75 || spare.size >= MOST) return null;
    const free = WORLDS.map((w) => w.id).filter((w) => w !== id && !locked(w) && !spare.has(w) && !failed.has(w) && !(parking && parking.id === w));
    return free.sort((a, b) => (get(saveKey(b)) !== null) - (get(saveKey(a)) !== null))[0] || null; // where the child has already been comes first
  }
  function tendSoon() {
    if (!tending && !dead) tending = requestAnimationFrame(tend);
  }
  function tend(t) {
    tending = 0;
    if (dead) return;
    const p = performance.now();
    if (worked && t - worked > 45) wait = p + Math.min(1500, (t - worked) * 4); // that piece stopped the picture: leave time for a finger before the next one
    worked = 0;
    const
      busy = !now || document.hidden || flying || parking || (now && !door && !now.whole) || p < wait || (fingers && p - touched < 8000) || p - touched < (door ? 400 : NOBODY);
    if (busy) {
      setTimeout(tendSoon, 120);
      return;
    }
    const job = nextJob();
    if (!job) return;
    let e = typeof job === 'string' ? null : job;
    const before = e ? e.handle.made : 0;
    try {
      if (!e) {
        e = make(job, undefined, true);
        spare.set(job, e);
      } else if (as(e, () => e.handle.work(door ? 9 : 4))) {
        e.whole = true;
        as(e, () => e.handle.rest());
        trim();
      }
    } catch (x) {
      lines.push((e ? e.id : job) + ' (getting ready): ' + (x && x.message));
      failed.add(e ? e.id : job);
      if (e) drop(e);
    }
    const spent = performance.now() - p,
      given = !!e && spare.has(e.id) && e.handle.made !== before;
    if (asked) {
      if (spent > 30) {
        slow = 8;
        pause9 = Math.min(1500, pause9 * 1.3);
      } else if (slow) slow--;
    }
    asked = given;
    if (spent > 24) wait = p + spent * 4; // a big piece: the place on the screen catches its breath
    else worked = t;
    if (given && slow) wait = Math.max(wait, performance.now() + pause9);
    tendSoon();
  }

  /** The tapped picture fills the screen at once; the work begins after it has been drawn, and it goes when there is something to see. */
  function pickWith(next, place, go) {
    const fly = door && door.flying;
    door = null;
    if (!fly) return go();
    if (flying) flying.drop();
    flying = fly;
    const born = performance.now();
    requestAnimationFrame(() =>
      setTimeout(() => {
        if (dead) return fly.drop();
        go();
        host.append(fly.root);
        fly.through();
        const look = () => {
          const p = performance.now() - born;
          if (flying !== fly) return;
          if (p > 6000 || !now || (p > 160 && now.seen !== false)) {
            flying = null;
            fly.end();
            tendSoon();
          } else requestAnimationFrame(look);
        };
        look();
      }, 0),
    );
  }
  // ---- the card for grown-ups (shop-ui.js): from a locked picture of the door, or from behind the gear (no world, then all of them)
  let coming = 0;
  function askGrownUp(w) {
    if (till || coming || dead) return;
    ding(2, 0, 0.06);
    // the picture wobbles first, that is the answer to the tap
    coming = setTimeout(() => {
      coming = 0;
      if (door && locked(w)) sell(w);
    }, 240);
  }
  function sell(w) {
    if (till || dead || !shop || shop.free) return;
    putAway();
    till = openShop(host, {
      shop,
      world: w,
      notch: notch(),
      pic: (q) => pic(q),
      name: (q) => tr(WORLDS.find((x) => x.id === q).name),
      kept: (q) => get(keyOf(q)) !== null,
      ding,
      done: () => (till = null),
      bought: (q) => {
        till = null;
        if (door) door.go(q);
        else start(q);
      },
    });
  }
  function shopNews() {
    for (const e of [...spare.values()]) if (locked(e.id)) drop(e);
    if (door) door.locks();
    tendSoon();
  }
  // The page behind the gear belongs to the worlds. The language and the shop are put in from here, so that they need not know of them.
  // Christmas keeps the click of a finger to itself (tap.js), so the lifting counts. A click alone is the keyboard or VoiceOver.
  function press(b, f) {
    let from = null;
    b.onpointerdown = (e) => (from = [e.clientX, e.clientY]);
    b.onpointercancel = () => (from = null);
    b.onpointerup = (e) => {
      if (!from || Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 24) return;
      swallow();
      f();
    };
    b.onclick = f;
  }
  const gear = new MutationObserver(() => {
    const pp = here && here.box.querySelector('.card .mid .pp');
    if (!pp) return;
    const mid = pp.closest('.mid');
    if (!mid.querySelector('[data-lang]')) {
      mid.insertAdjacentHTML('afterbegin', langPart());
      mid.querySelectorAll('[data-to]').forEach((b) => press(b, () => setLang(b.dataset.to)));
    }
    if (shop && !shop.free && !mid.querySelector('[data-shop]')) {
      pp.insertAdjacentHTML('beforebegin', shopPart());
      press(mid.querySelector('[data-shop-open]'), () => sell(null));
    }
  });
  gear.observe(host, { childList: true, subtree: true });
  if (shop) shop.watch(shopNews);
  function open() {
    if (door || dead) return;
    putAway();
    if (flying) {
      // the picture still covers a place that is being finished; its buttons can be touched already, and every touch is answered
      const fly = flying;
      flying = null;
      fly.end();
    }
    const [top, right, bottom, left] = notch(),
      rest = (v) => {
        if (now && now.pause) now.pause(v);
      };
    rest(true); // nobody sees the place behind the door, so it need not be drawn
    door = openDoor(host, {
      worlds: WORLDS,
      current: { world: id, place: now && now.look },
      notch: { top, right, bottom, left },
      fly: true,
      locked,
      ask: askGrownUp,
      pick: (next, place) => {
        const same = next === id;
        pickWith(next, place, () => {
          if (!same) return start(next, place);
          rest(false);
          if (place && now.place) now.place(place);
        });
      },
      close: () => {
        door = null;
        if (locked(id)) return start('xmas'); // given back meanwhile: it was played on until the door was opened
        rest(false);
      },
    });
    tendSoon();
  }
  // The very first start on this device: nobody has chosen or made anything yet. The four worlds come first, at once, without waiting for a place.
  function welcome() {
    const [top, right, bottom, left] = notch();
    door = openDoor(host, {
      worlds: WORLDS,
      current: { world: '', place: 'room' },
      notch: { top, right, bottom, left },
      fly: true,
      locked,
      ask: askGrownUp,
      pick: (next, place) => pickWith(next, place, () => start(next, place)),
      close: () => {
        door = null;
        start('xmas');
      },
    });
    // nothing is got ready behind this first picture: on a new device it could hold up the very first tap
  }
  const used = () => [LAST, 'grow-tree-v1', 'grow-tree-v1-old', 'grow-tree-v1-bad', ...WORLDS.map((w) => keyOf(w.id))].some((k) => get(k) !== null);
  if (world || used()) start(world || get(LAST) || 'xmas');
  else welcome();

  // ---- the little tasks (learn.js): the age is asked first; then, after some minutes of play and only in the open place, a friend comes with one
  /** What the sound button of the place on the screen says now. */
  const soundNow = () => {
    const b = here && here.box.querySelector('[data-act=sound]');
    if (b && b.dataset.v) return b.dataset.v === '1';
    const d = now && now.debug();
    return d && typeof d.sound === 'boolean' ? d.sound : sound.on && !quiet;
  };
  const ding = (...a) => {
    if (!soundNow()) return;
    if (!bell) bell = createSound({});
    bell.unlock();
    bell.ding(...a);
  };
  /** The star was touched: it tells what the buttons do (hints.js). The bubble of a little task waits meanwhile. */
  function hint() {
    if (door || till || !here) return;
    if (note) {
      if (!note.bubble) return;
      putAway();
      ticks.again();
    }
    host.querySelectorAll('.new9').forEach((e) => e.classList.remove('new9'));
    note = openHints(host, {
      box: here.box,
      notch: notch(),
      ding,
      sound: soundNow,
      done: (told) => {
        note = null;
        // a touch by accident is not enough: it goes when it has told about a few buttons
        const seen = (get(HINT) || '').split(' ').filter(Boolean);
        if (!here) return;
        if (told > 2 && !seen.includes(here.id)) set(HINT, [...seen, here.id].join(' '));
        starShown(here.id);
      },
    });
  }
  function starShown(w) {
    document.documentElement.classList.toggle('nostar9', !starOn(w));
  }
  function putAway() {
    const n = note;
    note = null;
    if (n) n.close();
  }
  const openPlace = () => {
    if (!now || door || flying || !here) return false;
    if (here.box.querySelector('.veil,.sx')) return false;
    const d = now.debug();
    return d.ready !== false && !d.tray && d.stage === (id === 'xmas' ? 'deco' : 'play');
  };
  const free = () => {
    if (note || till || fingers || document.hidden) return false;
    return openPlace();
  };
  /** The newest thing the child has made here, as a picture. Only this one is drawn: many at once would be felt. */
  function picture() {
    try {
      if (now.pics) return now.pics().filter((u) => typeof u === 'string' && u).pop();
      const t = now.kit.things.filter((t) => t.art && t.art.points).pop();
      return t && now.kit.thumb(t.art);
    } catch (e) {
      return null;
    }
  }
  function ask() {
    const p = picture();
    note = offer(host, {
      notch: notch(),
      pic: p,
      gone: () => ((note = null), ticks.done()),
      open: () => {
        const task = makeTask(learnOn.age, learnOn.steps, lastSkill),
          place = now;
        lastSkill = task.skill;
        if (place.pause) place.pause(true); // nobody sees it move
        note = openTask(host, {
          task,
          pics: p ? [p] : [],
          notch: notch(),
          ding,
          sound: soundNow,
          done: (misses) => {
            note = null;
            ticks.done();
            if (place === now && place.pause) place.pause(false);
            if (misses === null) return;
            learnOn = setLearn({ steps: learned(learnOn.steps, task.age, task.skill, misses) });
            // the same small joy, whether help was needed or not
            if (place === now && place.cheer) place.cheer();
            else if (place === now && place.kit) {
              const K = place.kit;
              K.things.slice(-12).forEach((t) => K.jump(t));
              const b = K.things.length && K.body(K.things.at(-1));
              if (b && b.root) K.burst(b.root.position.x, b.root.position.y + 0.8, b.root.position.z + 0.3, 24, 1.6);
            }
          },
        });
      },
    });
  }
  // Until somebody has touched the star it hops a little, once after each start, as soon as a place lies open
  const star = setInterval(() => {
    if (get(HINT)) return clearInterval(star);
    if (!free() || !here) return;
    clearInterval(star);
    here.box.querySelector('.xt').classList.add('new9');
  }, 1000);
  const tock = options.learn
    ? setInterval(() => {
        try {
          const still = (performance.now() - touched) / 1000;
          if (note && note.bubble && !openPlace()) {
            putAway(); // the child has begun something: never over a drawing
            ticks.again();
          }
          if (!document.hidden && !door && !note && !till && ticks.tick(0.5, ticks.due && free(), still)) ask();
        } catch (e) {
          lines.push('learn: ' + (e && e.message));
        }
      }, 500)
    : 0;
  if (options.learn) {
    if (!learnOn.asked)
      note = askAge(host, {
        notch: notch(),
        ding,
        done: (age) => {
          note = null;
          setLearn({ age, asked: true });
          change();
        },
      });
  }
  return {
    silent: () => {
      quiet = !sound.asked;
      if (now) now.silent();
      if (quiet) for (const e of spare.values()) as(e, () => e.handle.silent());
    },
    cloud: (c) => {
      cloud = { ...cloud, ...c };
      if (now) now.cloud(c);
      for (const e of spare.values()) as(e, () => e.handle.cloud(c));
    },
    /** The device is short of memory: only the place on the screen stays. */
    slim: () => {
      window.FRUGAL = true;
      park();
      [...spare.values()].forEach(drop);
    },
    stop: () => {
      dead = true;
      clearTimeout(coming);
      if (till) till.close();
      if (gear) gear.disconnect();
      if (shop) shop.stop();
      clearInterval(tock);
      clearInterval(star);
      window.removeEventListener('learn-changed', change);
      putAway();
      if (bell && bell.close) bell.close();
      if (door && door.close) door.close();
      if (flying) flying.drop();
      ear.forEach(([k, f]) => window.removeEventListener(k, f, true));
      leave(false);
      [...spare.values()].forEach(drop);
    },
    get resters() {
      return [...spare.values()].map((e) => ({ id: e.id, whole: e.whole, visited: e.visited, mb: Math.round(e.handle.weight || 0) }));
    },
    resting: (b) => !!(now && now.resting && now.resting(b)),
    debug: () => ({ world: id, door: !!door, ...(now ? now.debug() : { stage: 'welcome', ready: true }) }), // the page of the app waits for `ready`: the picker is a finished picture
    get world() {
      return id;
    },
    get kit() {
      return now && now.kit;
    },
    open,
    go: start,
    /** For tests. */
    /** The list of all worlds for grown-ups, with its sum (behind the gear; tests open it here). */
    manage: () => sell(null),
    get shop() {
      return shop && { locked, card: till && till.root, sell };
    },
    /** For tests: a task now. */
    learn: { ask, get note() { return note; }, clock: () => ticks },
    lines,
  };
}
