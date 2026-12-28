// Speech to text for the page. The model runs in a worker (worker.js); here are its state, the queue, and what happens when something goes wrong.
//
//   const speech = createSpeech({ base });       base: the folder with paxa/, clean.js and model/
//   await speech.load();                         57 MB the first time, from this browser after that
//   await speech.transcribe(wav, { boost: ['Mei Lin'], signal })     -> text, '' when nothing was said
import { phone } from './media.js';
import { forget, kept, problem, REASONS, SIZE } from './model.js';
export { REASONS };
export * as media from './media.js';

const TICK = 5000, quant = (x) => Math.round(Math.max(-1, Math.min(1, x)) * 32767) / 32768;       // the same steps as in a 16-bit WAV, so the words are the same too

/** 16 kHz samples from a 16-bit WAV (bytes or Blob), or from samples as they are. */
async function samplesOf(sound) {
  if (sound instanceof Float32Array) return Float32Array.from(sound, quant);
  const b = sound instanceof Blob ? new Uint8Array(await sound.arrayBuffer()) : ArrayBuffer.isView(sound) ? new Uint8Array(sound.buffer, sound.byteOffset, sound.byteLength) : new Uint8Array(sound);
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), name = (at) => String.fromCharCode(...b.subarray(at, at + 4));
  if (b.length < 44 || name(0) !== 'RIFF' || name(8) !== 'WAVE') throw problem('bad-sound', 'Send a WAV file.');
  let at = 12, fmt = null, data = null;
  while (at + 8 <= b.length && !data) {
    const id = name(at), size = Math.min(v.getUint32(at + 4, true), b.length - at - 8), start = at + 8;
    if (id === 'fmt ' && size >= 16) fmt = { channels: v.getUint16(start + 2, true), rate: v.getUint32(start + 4, true), bits: v.getUint16(start + 14, true) };
    else if (id === 'data') data = { start, size };
    at = start + size + (size % 2);
  }
  if (!fmt || !data || fmt.bits !== 16 || fmt.rate !== 16000 || !fmt.channels) throw problem('bad-sound', 'Send 16 kHz, 16-bit sound.');
  const out = new Float32Array(Math.floor(data.size / 2 / fmt.channels));
  for (let i = 0; i < out.length; i++) { let x = 0; for (let c = 0; c < fmt.channels; c++) x += v.getInt16(data.start + (i * fmt.channels + c) * 2, true); out[i] = x / fmt.channels / 32768; }
  return out;
}

/** `device`: 'cpu', 'webgpu', or 'auto': the graphics card where there is one and it proves itself (worker.js), but not on a phone, where memory is short. */
export function createSpeech({ base, device = 'auto' } = {}) {
  const where = new URL(String(base).replace(/\/?$/, '/'), document.baseURI).href, listeners = new Set(), queue = [];
  const said = { state: 'off', loaded: 0, total: SIZE, device: null, error: null };
  let worker = null, waiting = null, now = null, count = 0, ticks = 0, use = device, timer = null, falls = 0;
  if (use === 'auto' && phone()) use = 'cpu';

  const tell = (change) => { Object.assign(said, change); for (const fn of [...listeners]) { try { fn({ ...said }); } catch (e) { console.error(e); } } };
  function hire() {
    const w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module', name: 'speech' });
    w.onmessage = ({ data }) => { if (w === worker) heard(data); };
    w.onerror = (e) => { e.preventDefault?.(); crashed(w, e.message || 'The worker could not be started.'); };
    w.onmessageerror = () => crashed(w, 'The worker sent something that could not be read.');
    return w;
  }
  function start() {
    try { worker ??= hire(); } catch (e) { return failed(problem('old', e.message)); }
    worker.postMessage({ load: { base: where, device: use, lock: `speech-${Date.now()}-${Math.random()}` } });
  }
  function heard(d) {
    if (d.locked) { const w = worker; navigator.locks.request(d.locked, () => crashed(w, 'The browser ended the worker.')).catch(() => {}); }      // from now on the page hears of the worker's end, whatever the reason
    else if (d.failed) { said.loaded = d.loaded; if (!d.loaded) dismiss(); failed(problem(d.failed.code, d.failed.message)); }      // one that has a part of the file goes on with it at the next try
    else if ('loaded' in d) { if (said.state === 'loading') tell({ loaded: d.loaded }); }
    else if (d.ready) { tell({ state: 'ready', loaded: SIZE, device: d.ready.device, error: null }); waiting?.ok(); waiting = null; next(); }
    else if (d.device) { if (d.device === 'cpu') use = 'cpu'; if (said.state === 'ready') tell({ device: d.device }); }
    else if (d.id && d.id === now?.id) { const job = now; now = null; if (d.error) job.end(problem(d.error.code, d.error.message)); else { falls = 0; job.end(null, d.text); } next(); }
  }
  const dismiss = () => { const w = worker; worker = null; w?.terminate(); };
  /** No model: whoever waits is told, and can try again later. */
  function failed(error) {
    tell({ state: 'failed', device: null, error });
    waiting?.no(error); waiting = null;
    for (const job of [now, ...queue.splice(0)]) job?.end(problem('speech-off', error.message));
    now = null;
  }
  /** The worker is gone. A new one takes over from the kept file; what was being heard is heard once more, but not a third time. */
  function crashed(w, why) {
    if (w !== worker) return;
    dismiss();
    if (said.state !== 'ready' || ++falls > 5) return failed(problem('failed', why));      // five in a row without one sentence between them: enough
    console.warn('The speech worker stopped: ' + why);
    const job = now;
    now = null; use = 'cpu';
    if (job && !job.over) { if (++job.tries > 1) job.end(problem('failed', why)); else queue.unshift(job); }
    tell({ state: 'loading', loaded: 0, device: null });
    start();
  }
  function next() {
    if (now || said.state !== 'ready') return;
    now = queue.shift() || null;
    clearInterval(timer);
    if (!now) return;
    worker.postMessage({ hear: { id: now.id, samples: now.samples, boost: now.boost } });
    // Counted in ticks, not by the clock: a laptop that was closed for an hour has not been waiting for an hour.
    ticks = 0; timer = setInterval(() => { if (now && ++ticks * TICK > 120000 + now.samples.length / 16 * 10) crashed(worker, 'The worker did not answer.'); }, TICK);
  }

  return {
    get state() { return said.state; },
    model: 'paxa-poopeyasr-50m',
    /** What the listeners were told last. */
    get now() { return { ...said }; },
    on(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    /** Is the model in this browser already, so that load() needs no download? */
    kept,
    /** Take the kept file away again. */
    forget,
    load() {
      if (said.state === 'ready') return Promise.resolve();
      if (!waiting) {
        waiting = {}; waiting.done = new Promise((ok, no) => { waiting.ok = ok; waiting.no = no; });
        waiting.done.catch(() => {});
        const { done } = waiting;
        if (said.state === 'loading') return done;             // it is starting again by itself
        tell({ state: 'loading', error: null });
        if (!globalThis.isSecureContext) failed(problem('insecure')); else start();
        return done;
      }
      return waiting.done;
    },
    async transcribe(sound, { boost = [], signal } = {}) {
      signal?.throwIfAborted();
      const samples = await samplesOf(sound);
      signal?.throwIfAborted();
      if (said.state === 'off' || said.state === 'failed') throw problem('speech-off', said.error?.message || 'The speech model is not loaded.');
      return new Promise((ok, no) => {
        const job = { id: ++count, samples, boost: [...boost], tries: 0, over: false };
        const stop = () => {
          job.end(signal.reason);
          const i = queue.indexOf(job);
          if (i >= 0) queue.splice(i, 1); else if (now === job) worker?.postMessage({ stop: job.id });
        };
        job.end = (error, text) => { if (job.over) return; job.over = true; signal?.removeEventListener('abort', stop); if (error) no(error); else ok(text); };
        signal?.addEventListener('abort', stop, { once: true });
        queue.push(job);
        next();
      });
    },
    close() {
      dismiss(); clearInterval(timer);
      const error = problem('speech-off', 'The speech model was closed.');
      waiting?.no(error); waiting = null;
      for (const job of [now, ...queue.splice(0)]) job?.end(error);
      now = null;
      tell({ state: 'off', loaded: 0, device: null, error: null });
    },
  };
}
