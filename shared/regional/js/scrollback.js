// Regional anaesthesia app: going back keeps each screen's scroll position, for pages whose own hash router owns the
// scrolling (shell.js: the engine pages' hub and chapters; spinal/js/app.js). The router scrolls every screen it opens
// to the top, which also undid the browser's own restore on Back. This remembers scrollY per screen (route key) when
// the reader leaves it and gives it back when the move is a history traversal (browser Back/Forward, the Android back
// gesture) or a move up to a shallower screen (the bar's Hub button, the pager's "Back to Hub"). Forward moves still
// open at the top. The positions live in sessionStorage too, so Back from another page (or a reload) finds them.
//
// Usage:  const memory = scrollBack({ keyOf: (hash) => id || 'ch-home' });
//         in the router:  const y = memory.arrive(hash, { initial });  y === null → route as usual (top or target);
//                         otherwise show the screen, then memory.restore(y) instead of scrolling.

const STORE = `ra-scroll:${location.pathname}`;
const CLICK_MS = 1000; // a popstate this soon after a tap on a hash link is that link's own navigation, not Back

/** opts: keyOf(hash) → route key ('' and '#ch-home' must give the same key); depthOf(key) → 0 for the hub, 1 below. */
export function scrollBack({ keyOf, depthOf = (k) => (k === 'ch-home' ? 0 : 1) }) {
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  let ys;
  try { ys = new Map(Object.entries(JSON.parse(sessionStorage.getItem(STORE) || '{}'))); } catch { ys = new Map(); }
  const persist = () => { try { sessionStorage.setItem(STORE, JSON.stringify(Object.fromEntries(ys))); } catch { /* storage blocked */ } };
  let cur = keyOf(location.hash);
  let held = null; // { key, y, t }: scrollY frozen when the reader leaves, before the browser jumps to an anchor
  let traversal = false;
  const hold = () => { held = { key: cur, y: Math.round(scrollY), t: Date.now() }; };
  const fresh = () => held && held.key === cur && Date.now() - held.t < CLICK_MS;
  document.addEventListener('click', (e) => { if (e.target.closest?.('a[href^="#"]')) hold(); }, true);
  addEventListener('popstate', () => { if (!fresh()) { traversal = true; hold(); } }, true);
  addEventListener('pagehide', () => { ys.set(cur, Math.round(scrollY)); persist(); });

  return {
    /** The router is opening `hash`. Returns the scrollY to give back, or null to open as usual. */
    arrive(hash, { initial = false } = {}) {
      const next = keyOf(hash);
      if (initial) {
        cur = next;
        const nav = performance.getEntriesByType?.('navigation')[0]?.type;
        return (nav === 'back_forward' || nav === 'reload') && ys.has(next) ? ys.get(next) : null;
      }
      const wasTraversal = traversal;
      traversal = false;
      if (next === cur) { held = null; return null; } // the same screen again (a re-tap): the router decides
      ys.set(cur, fresh() || wasTraversal ? held.y : Math.round(scrollY));
      held = null;
      const prev = cur;
      cur = next;
      persist();
      return (wasTraversal || depthOf(next) < depthOf(prev)) && ys.has(next) ? ys.get(next) : null;
    },
    /** Scroll to y now and again once the screen has painted; content still laying out can need a second try. */
    restore(y) {
      let cancelled = false;
      const stop = () => { cancelled = true; };
      const evs = ['wheel', 'touchstart', 'keydown', 'mousedown'];
      evs.forEach((e) => addEventListener(e, stop, { once: true, passive: true }));
      const go = () => { if (!cancelled && Math.abs(scrollY - y) > 1) scrollTo({ top: y, behavior: 'instant' }); };
      go();
      requestAnimationFrame(() => requestAnimationFrame(go));
      [150, 400].forEach((ms, i, all) => setTimeout(() => { go(); if (i === all.length - 1) evs.forEach((e) => removeEventListener(e, stop)); }, ms));
    },
  };
}
