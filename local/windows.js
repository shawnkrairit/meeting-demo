// Several windows of one browser as one place: one window leads and does the work, the others send it their requests.
//
//   Who leads   the window that holds a lock (Web Locks). When it is closed, the browser gives the lock to the next one.
//   Requests    over a BroadcastChannel. Any page of this address can write there, so nothing is taken from it without looking at its form first.
//   Who is gone each window holds a lock of its own for as long as it is open. When the leading window gets that one, the other is closed, and its lines are cut.
//   Asleep      a leading window that does not answer for 12 seconds loses the lock. It may wake up later: then it can no longer write anything (see disk.js).
const isId = (x) => typeof x === 'string' && x.length > 0 && x.length <= 64, METHODS = ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE'];
const isHeaders = (h) => !!h && typeof h === 'object' && !Array.isArray(h) && Object.keys(h).length <= 60 && Object.entries(h).every(([k, v]) => k.length <= 200 && typeof v === 'string' && v.length <= 20000);
const isBody = (b) => b === null || (typeof b === 'string' && b.length <= 5e6) || b instanceof ArrayBuffer || b instanceof Blob;
const FORM = {
  here: () => true, soon: (m) => isId(m.run), lead: (m) => isId(m.run) && typeof m.kept === 'boolean', reset: (m) => isId(m.run),
  ask: (m) => isId(m.to) && isId(m.id) && METHODS.includes(m.method) && typeof m.path === 'string' && m.path[0] === '/' && m.path.length <= 8000 && isHeaders(m.headers) && isBody(m.body),
  stop: (m) => isId(m.to) && isId(m.id),
  head: (m) => isId(m.to) && isId(m.id) && Number.isInteger(m.status) && m.status >= 200 && m.status <= 599 && isHeaders(m.headers) && typeof m.body === 'boolean',
  part: (m) => isId(m.to) && isId(m.id) && m.data instanceof Uint8Array, end: (m) => isId(m.to) && isId(m.id), fail: (m) => isId(m.to) && isId(m.id),
};
/** A message in a form that we know, or null. */
export const read = (m) => { try { return m && typeof m === 'object' && m.v === 1 && isId(m.from) && Object.hasOwn(FORM, m.t) && FORM[m.t](m) ? m : null; } catch { return null; } };

const lost = () => new TypeError('Failed to fetch'), word = () => crypto.randomUUID();
const flat = async (b) => (b == null ? null : typeof b === 'string' || b instanceof Blob ? b : b instanceof ArrayBuffer ? b : ArrayBuffer.isView(b) ? b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) : (() => { throw new TypeError('This kind of body cannot be sent here.'); })());

/** lead({ run, lost }) -> { fetch, stop }: starts the work in this window. `tell(what)`: 'leader' or 'reset'. `kept()`: does the browser keep what is written? `keeps(yes)`: what the leading window says of it. */
export function openWindows({ name, lead, tell = () => {}, kept = () => true, keeps = () => {}, locks = globalThis.navigator?.locks, Channel = globalThis.BroadcastChannel, patience = 12000, log = console.error }) {
  const me = word(), channel = Channel && locks ? new Channel(name) : null, asked = new Map(), serving = new Map(), watched = new Set(), waiting = new Set();
  let work = null, starting = null, leader = null, closed = false, giveUp = () => {}, heardAt = 0, watch = null, turn = null, first = null, dead = null, free = () => {};
  const say = (m) => { if (closed) return; try { channel?.postMessage({ v: 1, from: me, ...m }); } catch (e) { log('windows:', e.message); throw e; } };
  const news = () => { for (const w of [...waiting]) w(); };

  // ---- this window leads
  async function begin(until) {
    const run = starting = word(); dead = null; say({ t: 'soon', run });
    let mine;
    try { mine = await lead({ run, lost: () => giveUp() }); } catch (e) { starting = null; dead = e; news(); throw e; }
    if (closed || starting !== run) { mine.stop(); return; }
    starting = null; work = { run, ...mine }; dropAsked(); leader = run; say({ t: 'lead', run, kept: kept() }); news(); tell('leader');
    await until;
  }
  function standDown() {
    const was = work; work = starting = null;
    for (const s of serving.values()) s.abort(); serving.clear(); watched.clear();
    if (!was) return;
    was.stop(); if (leader === was.run) leader = null;
    if (!closed) tell('leader');
  }
  /** Wait for the lock, lead until something ends it, and get in line again. */
  async function line(steal = false) {
    while (!closed) {
      const mine = turn = new AbortController();
      try { await locks.request(name, steal ? { steal: true } : { signal: mine.signal }, () => new Promise((ok, no) => { giveUp = ok; begin(new Promise(() => {})).then(ok, no); })); }
      catch (e) { if (e.name !== 'AbortError') { log('windows:', e); await new Promise((ok) => setTimeout(ok, 1000)); } else if (mine.signal.aborted) return; }      // stolen, or somebody here called us off
      steal = false; standDown();
    }
  }
  async function serve(m) {
    const stop = new AbortController(), key = m.from + ' ' + m.id, answer = (x) => { if (!stop.signal.aborted) say({ to: m.from, id: m.id, ...x }); };
    serving.set(key, stop);
    if (!watched.has(m.from)) {
      watched.add(m.from);
      locks.request(`${name}:${m.from}`, { mode: 'shared' }, () => { watched.delete(m.from); for (const [k, s] of serving) if (k.startsWith(m.from + ' ')) s.abort(); }).catch(() => {});
    }
    try {
      const r = await work.fetch(m.path, { method: m.method, headers: m.headers, body: m.body, signal: stop.signal });
      answer({ t: 'head', status: r.status, headers: Object.fromEntries(r.headers), body: !!r.body });
      if (r.body) for (const from = r.body.getReader(); ;) { const { done, value } = await from.read(); if (done) break; if (stop.signal.aborted) { from.cancel().catch(() => {}); break; } answer({ t: 'part', data: value.slice() }); }
      answer({ t: 'end' });
    } catch { answer({ t: 'fail' }); } finally { serving.delete(key); }
  }

  // ---- another window leads
  /** Whatever was asked of a window that no longer leads gets the answer of a lost connection. */
  function dropAsked(but) { for (const [id, a] of asked) if (a.run !== but) { asked.delete(id); a.fail(lost()); } }
  function someone(m) { heardAt = Date.now(); dead = null; if (m.t === 'lead' && leader !== m.run && !work) { leader = m.run; dropAsked(m.run); news(); tell('leader'); } if (m.t === 'lead' && leader === m.run) keeps(m.kept); }
  const there = async (signal) => {
    const until = Date.now() + 60000;
    while (!work && !leader) {
      signal?.throwIfAborted(); if (closed || dead || Date.now() > until) throw dead || lost();
      patrol(); say({ t: 'here' });
      await new Promise((ok) => { const go = () => { clearTimeout(t); waiting.delete(go); ok(); }, t = setTimeout(go, 700); waiting.add(go); });
    }
  };
  /** While something is asked, or nobody leads yet: is the leading window awake? */
  function patrol() {
    if (watch || !channel) return;
    heardAt = Date.now(); let quiet = Date.now();
    watch = setInterval(() => {
      if (closed || work || starting || (!asked.size && !waiting.size)) { clearInterval(watch); watch = null; return; }
      if (heardAt > quiet) quiet = heardAt;
      say({ t: 'here' });
      if (Date.now() - quiet < patience || globalThis.document?.hidden) return;
      clearInterval(watch); watch = null; leader = null; dropAsked(); turn?.abort(); log('windows: the window that led does not answer. This one takes over.'); line(true);
    }, Math.min(2000, patience / 4));
  }
  async function far(path, { method = 'GET', headers, body = null, signal } = {}) {
    const run = leader, id = word(), sent = await flat(body);
    signal?.throwIfAborted();
    if (work || leader !== run) throw lost();
    return new Promise((ok, no) => {
      let control = null, over = false;
      const end = () => { over = true; asked.delete(id); signal?.removeEventListener('abort', stop); }, quit = () => { end(); try { say({ t: 'stop', to: run, id }); } catch { /* it is gone */ } };
      const stop = () => { if (over) return; quit(); if (control) control.error(signal.reason); else no(signal.reason); };
      asked.set(id, { run,
        head(m) { if (control || m.status === undefined) return; const none = !m.body || [204, 205, 304].includes(m.status), b = none ? null : new ReadableStream({ start: (c) => { control = c; }, cancel: quit }); ok(new Response(b, { status: m.status, headers: m.headers })); if (none) end(); },
        part(m) { control?.enqueue(m.data); }, end() { end(); control?.close(); }, fail(e = lost()) { if (over) return; end(); if (control) control.error(e); else no(e); } });
      signal?.addEventListener('abort', stop, { once: true });
      patrol();
      try { say({ t: 'ask', to: run, id, method: String(method).toUpperCase(), path: String(path), headers: Object.fromEntries(new Headers(headers)), body: sent }); } catch (e) { end(); no(e); }
    });
  }

  if (channel) channel.onmessage = (e) => {
    const m = read(e.data);
    if (!m || m.from === me || closed) return;
    if (m.t === 'here') { if (work) say({ t: 'lead', run: work.run, kept: kept() }); else if (starting) say({ t: 'soon', run: starting }); return; }
    if (work) { if (m.to !== work.run) return; if (m.t === 'ask') serve(m); else if (m.t === 'stop') serving.get(m.from + ' ' + m.id)?.abort(); return; }
    if (m.t === 'lead' || m.t === 'soon') return someone(m);
    if (m.t === 'reset') { if (m.run === leader) tell('reset'); return; }
    if (m.to !== me || !asked.has(m.id)) return;
    heardAt = Date.now();
    const a = asked.get(m.id); if (m.t in a) a[m.t](m.t === 'fail' ? undefined : m);
  };
  if (locks && channel) {
    // Held until this window is closed. Asked for before the first request, so the leading window always finds it held.
    first = new Promise((ok) => { locks.request(`${name}:${me}`, () => { ok(); return new Promise((done) => { free = done; }); }).catch(() => ok()); });
    line();
  } else begin(new Promise(() => {})).catch(() => {});      // a browser without locks: then this window works for itself

  return {
    get leader() { return !!work; }, me,
    ready: () => there(),
    async fetch(path, init = {}) {
      await first;
      for (let again = false; ; again = true) {
        await there(init.signal);
        try { return work ? await work.fetch(path, init) : await far(path, init); }
        // Only looking: it can be asked of the next window as well. A change is not sent twice.
        catch (e) { if (again || init.signal?.aborted || !(e instanceof TypeError) || (init.method || 'GET').toUpperCase() !== 'GET' || closed) throw e; }
      }
    },
    /** Something about this window has changed: the others hear it now. */
    say() { if (work) say({ t: 'lead', run: work.run, kept: kept() }); },
    reset() { if (work) { say({ t: 'reset', run: work.run }); tell('reset'); } },
    close() { if (closed) return; closed = true; clearInterval(watch); turn?.abort(); giveUp(); standDown(); dropAsked(); news(); free(); channel?.close(); },
  };
}
