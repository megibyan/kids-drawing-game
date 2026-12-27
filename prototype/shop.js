// Which worlds are open. Christmas is free, the others are bought once. Buying itself is done by the app (ios/App/Shop.swift); here is only what the page
// has to know. Without a port (the browser version) there is no shop and everything is open.
//
//   port   { state, ask(what, id) -> Promise }     what: 'state' | 'products' | 'buy' | 'restore' | 'code'
//   state  { owned: ['garden'], pending: [], free: false }     free: no shop here and everything open (China mainland; decided in Shop.swift, nowhere else)
//   answer { result, state?, products? }
//     buy      bought | pending | cancelled | failed | offline | off (switched off on this device)
//     restore  restored | nothing | cancelled | failed          code  done | cancelled | failed
//     products { garden: { price: '1,99 €' } }     the price as the App Store writes it; it stands nowhere in this code
// Changes the app hears of by itself (a refund, an approval, a code) come through window.shopChanged(state).
export const FOR_SALE = ['garden', 'wild', 'dress'];
/** One product that opens all of them: for codes that unlock everything, and in the list behind the gear. */
export const ALL = 'all';
const PATIENCE = 15000; // no answer about prices: say so and offer to try again

/** The port of the app, if this page runs in it. */
export function appShop() {
  const w = typeof window === 'undefined' ? {} : window,
    m = w.webkit && w.webkit.messageHandlers && w.webkit.messageHandlers.shop;
  return m && w.SHOP ? { state: w.SHOP, ask: (what, id) => m.postMessage({ do: what, id: id || '' }) } : null;
}

export function createShop(port) {
  if (!port) return null;
  let owned = [],
    pending = [],
    free = false,
    prices = {},
    over = false;
  const ears = new Set(),
    list = (v) => FOR_SALE.filter((w) => Array.isArray(v) && v.includes(w));
  function take(s) {
    if (over || !s || typeof s !== 'object') return;
    const was = JSON.stringify([owned, pending, free]);
    if (Array.isArray(s.owned)) owned = list(s.owned);
    if (Array.isArray(s.pending)) pending = list(s.pending);
    if (typeof s.free === 'boolean') free = s.free;
    if (JSON.stringify([owned, pending, free]) !== was) [...ears].forEach((f) => f());
  }
  async function ask(what, id) {
    try {
      const a = (await port.ask(what, id)) || {};
      take(a.state);
      return a;
    } catch (e) {
      return { result: 'failed' };
    }
  }
  take(port.state);
  const mine = (s) => take(s);
  window.shopChanged = mine;
  ask('state'); // something may have changed between the start of the page and now
  return {
    get free() {
      return free;
    },
    locked: (w) => !free && FOR_SALE.includes(w) && !owned.includes(w),
    pending: (w) => pending.includes(w),
    price: (w) => (prices[w] && prices[w].price) || '',
    /** true when there is a price to show. */
    async load() {
      let t;
      const a = await Promise.race([ask('products'), new Promise((r) => (t = setTimeout(() => r({}), PATIENCE)))]);
      clearTimeout(t);
      if (a.products && Object.keys(a.products).length) prices = a.products;
      return FOR_SALE.some((w) => prices[w] && prices[w].price);
    },
    buy: async (w) => (await ask('buy', w)).result || 'failed',
    restore: async () => (await ask('restore')).result || 'failed',
    code: async () => (await ask('code')).result || 'failed',
    watch(f) {
      ears.add(f);
      return () => ears.delete(f);
    },
    stop() {
      over = true;
      ears.clear();
      if (window.shopChanged === mine) delete window.shopChanged;
    },
  };
}

/** A sum for grown-ups. Six to nine times twelve to nineteen: beyond the times tables of primary school, a few seconds for an adult. */
export function makeSum(not = '', rnd = Math.random) {
  let a, b;
  do {
    a = 6 + Math.floor(rnd() * 4);
    b = 12 + Math.floor(rnd() * 8);
  } while (`${a}x${b}` === not);
  return { a, b, id: `${a}x${b}`, answer: a * b };
}
