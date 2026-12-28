// Speech to text in a worker of the visitor's browser: what redesign/speech/server.js does, with the same engine and the same checks.
// It begins on the processor, which gives the very words the server gives. Where there is a graphics card (WebGPU, several times as fast), that is
// started in the background, has to give the same numbers for a test sound first, and faster, and is left again for good at its first failure.
//   in    { load: { base, device, lock } }   { hear: { id, samples, boost } }   { stop: id }
//   out   { locked }   { loaded }   { ready: { device } }   { failed: { code, message }, loaded }   { id, text }   { id, error: { code, message } }   { device }
import { getModel, problem, release, starting } from './model.js';

const ROOM = 32 << 20;                         // what the longest piece (30 s) needs beside the weights
const got = { bytes: null, at: 0, saved: 0 };
// The smallest module with a SIMD instruction in it: i32.const 0, i8x16.splat, drop.
const SIMD = Uint8Array.of(0, 97, 115, 109, 1, 0, 0, 0, 1, 4, 1, 96, 0, 0, 3, 2, 1, 0, 10, 9, 1, 7, 0, 65, 0, 253, 15, 26, 11);
let P = null, cpu = null, gpu = null, usable = null, clean = 0, now = null, turn = Promise.resolve(), locked = false;

const isMemory = (e) => e instanceof RangeError || /out of memory|allocation failed|could not allocate/i.test(e?.message || '');
const outward = (e) => ({ code: e?.code && typeof e.code === 'string' ? e.code : isMemory(e) ? 'memory' : 'failed', message: String(e?.message || e) });
/** One thing at a time: the engine's memory is shared. */
const inTurn = (work) => { const mine = turn.then(work); turn = mine.catch(() => {}); return mine; };

async function load({ base, device, lock }) {
  // The page waits for this lock: it gets it when this worker is gone, for whatever reason.
  if (!locked && navigator.locks) { locked = true; await new Promise((ok) => { navigator.locks.request(lock, () => { postMessage({ locked: lock }); ok(); return new Promise(() => {}); }).catch(ok); }); }
  if (typeof WebAssembly !== 'object' || !WebAssembly.validate(SIMD)) throw problem('old');
  let config;
  try {
    const files = ['paxa/engine.js', 'paxa/cpu.js', 'paxa/gpu.js', 'paxa/weights.js', 'paxa/mel.js', 'paxa/net.js', 'clean.js'].map((name) => import(new URL(name, base).href));
    const [r, ...all] = await Promise.all([fetch(new URL('model/config.json', base)), ...files]);
    if (!r.ok) throw problem('missing', `model/config.json answered ${r.status}.`);
    P = Object.assign({}, ...all); config = await r.json();
  } catch (e) { throw e.code ? e : problem('offline', e.message); }
  let last = -Infinity;
  const file = await getModel(new URL('model/model.int8.safetensors', base).href, got, (n) => { const t = performance.now(); if (t - last > 80) { last = t; postMessage({ loaded: n }); } });
  postMessage({ loaded: file.byteLength });
  await starting(true);
  const weights = P.readWeights(config, file);
  release(file);
  const backend = await P.Cpu.create(weights);
  backend.release(backend.alloc(ROOM), ROOM);  // if that much is not to be had, better now than in the middle of a meeting
  clean = backend.top;
  cpu = new P.Engine(weights, backend, 'cpu');
  const writes = new Set(config.chars);
  // A name with a character the model never writes (a digit, for example) cannot help it.
  usable = (w) => [...w.toLowerCase()].every((c) => writes.has(c) || /[\p{P}\p{S}\p{Z}]/u.test(c));
  if (device === 'cpu') thin(weights); else { const trying = tryGpu(weights, device === 'webgpu'); if (device === 'webgpu') await trying; }
  await starting(false);
  return { device: gpu ? 'webgpu' : 'cpu' };
}

/** The weights are in the engine's own memory now; it only uses these arrays as their names. */
function thin(w) {
  for (const l of [w.proj, w.q, w.toB, w.cproj, w.ch, ...w.cut, ...[...w.fblocks, ...w.bblocks, ...w.cblocks].flatMap((b) => [b.qkv, b.o, b.f1, b.f2])]) if (l.q) release(l.q.buffer);
}

/** `must`: also when it is slower. */
async function tryGpu(weights, must) {
  let card = null;
  try { card = await P.Gpu.create(weights); } catch (e) { console.warn('WebGPU: ' + e.message); }
  thin(weights);
  if (!card) return;
  try {
    const m = P.mel(testSound()), run = async (b) => { const t = performance.now(), { logits } = await P.places(b, weights, m.x, m.rows, m.n); took = performance.now() - t; return logits; };
    let took = 0, one = Infinity, theirs;
    for (let i = 0; i < 4; i++) { theirs = await run(card); one = Math.min(one, took); }      // it has to wake up first
    const ours = await inTurn(() => run(cpu.backend));
    let far = theirs.length === ours.length ? 0 : Infinity;
    for (let i = 0; i < ours.length; i++) { const d = Math.abs(ours[i] - theirs[i]); if (!(d <= far)) far = d; }
    if (!(far < 0.05)) throw new Error(`its numbers are not the same (${far})`);
    if (!must && one > took) throw new Error(`it is not faster: ${Math.round(one)} ms, and ${Math.round(took)} ms without it`);
    gpu = new P.Engine(weights, card, 'webgpu');
    postMessage({ device: 'webgpu' });
  } catch (e) { console.warn('WebGPU is not used: ' + e.message); leave(card); }
}
const leave = (card) => { try { card.destroy(); } catch { /* it is gone already */ } };
/** Two seconds that buzz, hiss and pause a little like speech. */
function testSound() {
  const x = new Float32Array(32000);
  let r = 1;
  for (let i = 0; i < x.length; i++) {
    const t = i / 16000, loud = Math.max(0, Math.sin(t * 19)) * 0.2;
    r = (r * 48271) % 2147483647;
    let v = (r / 2147483647 - 0.5) * 0.3 * Math.max(0, Math.sin(t * 7 + 2));
    for (let h = 1; h < 24; h++) v += Math.sin(2 * Math.PI * 130 * h * (t + 0.004 * Math.sin(t * 5))) / h * (1 + Math.cos(h * 0.9 + t * 8));
    x[i] = v * loud;
  }
  return x;
}
/** A graphics card that runs out of memory does not stop: it answers with nothing, which would look like silence. So its errors are asked for. */
async function onGpu(work) {
  const card = gpu.backend.device, kinds = ['validation', 'out-of-memory', 'internal'];
  kinds.forEach((k) => card.pushErrorScope(k));
  let r, broke = null;
  try { r = await work(); } catch (e) { broke = e; }
  const errors = await Promise.all(kinds.map(() => card.popErrorScope().catch(() => null)));
  broke ??= errors.find(Boolean);
  if (broke) throw broke;
  return r;
}

const none = { text: '', words: [] };
async function hear({ samples, boost }, signal) {
  const words = boost.map((w) => String(w).trim()).filter((w) => w && usable(w)), options = { signal, ...(words.length ? { boost: words } : {}) };
  if (!P.hasVoice(samples)) return '';
  let r = null;
  if (gpu) {
    try { r = await onGpu(() => gpu.read(samples, options)); } catch (e) {
      signal.throwIfAborted();
      console.warn('WebGPU stopped, going on without it: ' + e.message);
      leave(gpu.backend); gpu = null;
      postMessage({ device: 'cpu' });
    }
  }
  if (!r) {
    // A job that fails half way leaves its matrices behind and would make every later one fail: the engine's memory goes back to the weights alone.
    try { r = await cpu.read(samples, options); } catch (e) { cpu.backend.top = clean; cpu.backend.holes = []; throw e; }
  }
  if (P.isFiller(r.text)) r = none;
  return P.spaced(r.text, r.words, samples);
}

onmessage = async ({ data }) => {
  if (data.load) {
    try { postMessage({ ready: await load(data.load) }); } catch (e) { postMessage({ failed: outward(e), loaded: got.at }); }
  } else if (data.hear) {
    const { id } = data.hear, stop = new AbortController();
    now = { id, stop };
    try { postMessage({ id, text: await inTurn(() => hear(data.hear, stop.signal)) }); } catch (e) { postMessage({ id, error: outward(e) }); } finally { if (now?.id === id) now = null; }
  } else if (data.stop && now?.id === data.stop) now.stop.abort();
};
