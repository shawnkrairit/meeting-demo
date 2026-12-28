// Timers as Node has them, with unref(). A browser slows the timers of a window that is not in front down to one tick a minute, but this window
// may be doing the work for the one in front. A worker keeps time then: its timers are not slowed down.
const native = { set: globalThis.setTimeout.bind(globalThis), clear: globalThis.clearTimeout.bind(globalThis) };
const ticks = new Map();
let clock, count = 0;
function worker() {
  if (clock !== undefined) return clock;
  clock = null;
  if (typeof document === 'undefined' || typeof Worker === 'undefined') return null;
  try {
    const w = new Worker(new URL('./clock.js', import.meta.url), { type: 'module' });
    w.onmessage = (e) => { const t = ticks.get(e.data); ticks.delete(e.data); t?.go(); };
    w.onerror = () => { clock = null; for (const [n, t] of [...ticks]) native.set(() => { if (ticks.delete(n)) t.go(); }, Math.max(0, t.at - Date.now())); };      // no worker here: the browser's own go on with what is left of the time
    clock = w;
  } catch { /* then the browser's own have to do */ }
  return clock;
}
class Timer {
  constructor(fn, ms, args, again) { Object.assign(this, { fn, ms: Math.max(0, Number(ms) || 0), args, again, over: false }); this.start(); }
  start() {
    const go = () => { if (this.over) return; if (this.again) this.start(); else this.over = true; this.fn(...this.args); }, w = this.ms >= 4 && this.ms < 2 ** 31 ? worker() : null;
    this.slow = null; this.tick = 0;
    if (w) { this.tick = ++count; ticks.set(this.tick, { go, at: Date.now() + this.ms }); w.postMessage([this.tick, this.ms]); } else this.slow = native.set(go, Math.min(this.ms, 2 ** 31 - 1));
    // In Node a timer can keep the program going; one that is unref()ed does not.
    if (this.free) this.slow?.unref?.();
  }
  unref() { this.free = true; this.slow?.unref?.(); return this; }
  ref() { this.free = false; this.slow?.ref?.(); return this; }
  stop() { this.over = true; if (this.slow) native.clear(this.slow); if (this.tick) { ticks.delete(this.tick); clock?.postMessage([this.tick]); } }
}
export const setTimeout = (fn, ms, ...args) => new Timer(fn, ms, args, false), setInterval = (fn, ms, ...args) => new Timer(fn, ms, args, true);
export const setImmediate = (fn, ...args) => new Timer(fn, 0, args, false);
export const clearTimeout = (t) => { if (t instanceof Timer) t.stop(); else if (t) native.clear(t); }, clearInterval = clearTimeout, clearImmediate = clearTimeout;
