// The work after a meeting: write a recording down, then write the summary. Two queues, one job at a time in each,
// so a long recording does not hold up the summary of a short meeting. The queue is the state in the database, so it goes on after a restart.
import { setTimeout, setImmediate, clearTimeout } from '../../local/node/timers.js';
import { rm } from '../../local/node/fs.js';
import * as sound from './media.js';
import { summarise } from './summary.js';

export function createJobs({ store, models, media: { openRecording, pieces, wav } = sound, emit, graceMs, log }) {
  const running = new Map();                    // meeting id -> AbortController
  const lanes = { transcribing: { busy: false }, writing: { busy: false } };
  let closed = false, last = 0;                 // no two at the same millisecond: who asks first is first

  const status = (m) => ({ state: m.state, progress: m.progress, ...(m.error ? { error: m.error } : {}), updatedAt: m.updated_at });
  function mark(id, fields) { store.set(id, fields); const m = store.get(id); if (m) emit(id, 'status', status(m)); return m; }
  /** Put a meeting in the queue. It is 'waiting' until its turn; `file` says which queue. */
  function queue(id) { last = Math.max(last + 1, Date.now()); mark(id, { state: 'waiting', progress: 0, error: null, queued_at: last }); setImmediate(turn); }

  function turn() {
    if (closed) return;
    const next = (sound) => store.queued(['waiting', 'transcribing', 'writing']).find((id) => !running.has(id) && !!store.get(id).file === sound);
    for (const [lane, sound, work] of [['transcribing', true, writeDown], ['writing', false, writeUp]]) {
      if (lanes[lane].busy) continue;
      const id = next(sound);
      if (!id) continue;
      const stop = new AbortController();
      lanes[lane].busy = true; running.set(id, stop);
      work(id, stop.signal).catch((e) => {
        if (stop.signal.aborted || closed) return;                 // deleted, or the server is going down: not a failure
        const code = ['speech-off', 'llm-off', 'no-speech', 'bad-file'].includes(e.code) ? e.code : 'failed';
        log(`${lane} ${code}: ${e.message}`);
        mark(id, { state: 'failed', error: code });
      }).catch((e) => log(e.message)).finally(() => { lanes[lane].busy = false; if (running.get(id) === stop) running.delete(id); setImmediate(turn); });
    }
  }

  async function writeDown(id, signal) {
    let m = mark(id, { state: 'transcribing', error: null });
    const file = m.file, names = JSON.parse(m.names);
    let rec;
    try {
      rec = await openRecording(file, { signal });
      // Now that it opens, it takes the place of an earlier recording.
      if (!m.read_to && (store.count(id) || m.summary)) { store.clearLines(id); m = mark(id, { summary: null, edited: 0 }); emit(id, 'cleared', {}); }
      store.set(id, { seconds: rec.seconds });
      let shown = m.progress;
      for await (const p of pieces(rec)) {
        signal.throwIfAborted();
        if (p.at < m.read_to) continue;                            // already written down before a restart
        const text = await models.transcribe(wav(p.samples, 1), { names, title: m.title, signal });
        signal.throwIfAborted();
        if (text) emit(id, 'line', store.add(id, { at: Math.round(p.at * 10) / 10, text }));
        const to = p.at + p.samples.length / 16000 - 0.01, progress = Math.min(0.99, to / rec.seconds);
        store.set(id, { read_to: to, progress });
        if (progress - shown >= 0.01) { shown = progress; emit(id, 'status', status(store.get(id))); }
      }
    } catch (e) {
      // With the speech server off, the file stays for the next try. A file that cannot be opened is of no use.
      if (e.code === 'bad-file' && !signal.aborted) { store.set(id, { file: null, read_to: 0 }); await rm(file, { force: true }); }
      throw e;
    } finally { await rec?.done(); }
    signal.throwIfAborted();
    store.set(id, { file: null, read_to: 0, progress: 0 });
    await rm(file, { force: true });
    signal.throwIfAborted();
    queue(id);
  }

  async function writeUp(id, signal) {
    let m = store.get(id);
    // Somebody's last words may still be on their way when the host ends the meeting.
    const wait = m.source !== 'recording' && m.ended_at ? m.ended_at + graceMs - Date.now() : 0;
    if (wait > 0) await new Promise((ok, no) => { const t = setTimeout(ok, wait); signal.addEventListener('abort', () => { clearTimeout(t); no(signal.reason); }, { once: true }); });
    let enough;
    await Promise.race([emit.settled(id), new Promise((ok) => { enough = setTimeout(ok, 180000); signal.addEventListener('abort', ok, { once: true }); })]);
    clearTimeout(enough);
    signal.throwIfAborted();
    const lines = store.spoken(id);
    if (!lines.length) throw Object.assign(new Error('Nothing was said.'), { code: 'no-speech' });
    m = mark(id, { state: 'writing', progress: 0, error: null });
    let shown = 0;
    const work = () => summarise(models, { title: m.title, names: JSON.parse(m.names), lines, signal, memory: store.memory(id),
      onProgress: (p) => { if (signal.aborted || p - shown < 0.01) return; shown = p; mark(id, { progress: Math.round(p * 100) / 100 }); } });
    let summary;
    try { summary = await work(); } catch (e) {
      if (signal.aborted || e.code === 'llm-off') throw e;
      log(`writing, second try: ${e.message}`);                    // a small model sometimes breaks off; once more usually works
      summary = await work();
    }
    const { llm } = await models.health();
    signal.throwIfAborted();
    mark(id, { state: 'ready', progress: 1, error: null, summary: JSON.stringify(summary), made_at: Date.now(), model: llm.model, edited: 0 });
  }

  return {
    status, queue, mark, busy: (id) => running.has(id) || ['waiting', 'transcribing', 'writing'].includes(store.get(id)?.state),
    start: turn,
    stop(id) { running.get(id)?.abort(); running.delete(id); },
    close() { closed = true; for (const c of running.values()) c.abort(); },
  };
}
