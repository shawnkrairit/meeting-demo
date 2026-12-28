// What this browser keeps: tables of plain objects, all of them in memory while the window works, and written to IndexedDB after each change.
//
// Only one window writes at a time. Each time a window takes over it gets the next number (`run`), and a write with an older number is refused:
// so a window that was asleep and did not notice that another one took over cannot write its old state over the new one.
const lost = () => Object.assign(new Error('Another window does the work now.'), { code: 'not-mine' });

export class Disk {
  /** back: { claim() -> { run, rows: [[table, key, row]] }, write(changes, run), clear? }: browserBack() below, or a stand-in in the tests. */
  static async open(back, how) { return Disk.on(back, await back.claim(), how); }
  static on(back, { run, rows }, { onLost = () => {}, onTrouble = () => {} } = {}) {
    const d = new Disk();
    Object.assign(d, { back, run, onLost, onTrouble, tables: new Map(), dirty: new Map(), undo: null, soon: null, last: Promise.resolve(), over: false });
    for (const [t, k, row] of rows) d.table(t).set(k, row);
    return d;
  }
  table(t) { let m = this.tables.get(t); if (!m) this.tables.set(t, m = new Map()); return m; }
  get(t, k) { return this.table(t).get(k); }
  all(t) { return [...this.table(t).values()]; }
  keys(t) { return [...this.table(t).keys()]; }
  /** A row is never changed in place: a new one takes its place. That is what makes undoing, and writing a moment later, safe. */
  put(t, k, row) { this.note(t, k); this.table(t).set(k, row); }
  del(t, k) { if (!this.table(t).has(k)) return false; this.note(t, k); this.table(t).delete(k); return true; }
  note(t, k) {
    this.undo?.push([t, k, this.table(t).has(k), this.table(t).get(k)]);
    this.dirty.set(typeof k + t + '\n' + k, [t, k]);
    this.soon ??= Promise.resolve().then(() => this.flush());
  }
  /** The next number of a table. It is never given twice, also after a row was deleted. */
  next(t) { const n = (this.get('numbers', t)?.n || 0) + 1; this.put('numbers', t, { n }); return n; }
  /** All or nothing. */
  whole(fn) {
    if (this.undo) throw new Error('One thing at a time.');
    this.undo = [];
    try { return fn(); }
    catch (e) { for (const [t, k, was, row] of this.undo.reverse()) if (was) this.table(t).set(k, row); else this.table(t).delete(k); throw e; }
    finally { this.undo = null; }
  }
  flush() {
    this.soon = null;
    const what = [...this.dirty.values()], changes = what.map(([t, k]) => [t, k, this.table(t).get(k)]);
    this.dirty = new Map();
    if (this.over || !changes.length) return this.last;
    return this.last = this.last.then(() => (this.over ? undefined : this.back.write(changes, this.run))).catch((e) => {
      if (e.code === 'not-mine') { this.stop(); this.onLost(); return; }
      // The browser has no room, or does not want to: the work goes on in memory, and the next change tries again.
      for (const [t, k] of what) this.dirty.set(typeof k + t + '\n' + k, [t, k]);
      this.onTrouble(e);
    });
  }
  /** When everything up to now is written down. */
  async saved() { await this.soon; await this.last; }
  /** From now on nothing is written any more. */
  stop() { this.over = true; }
}

/** IndexedDB. One store; the key of a row is [table, key]. */
export function browserBack(name, idb = globalThis.indexedDB) {
  let opened = null;
  const open = () => opened ??= new Promise((ok, no) => {
    const r = idb.open(name, 1), late = setTimeout(() => no(new Error('The browser does not open its store.')), 8000);
    r.onupgradeneeded = () => r.result.createObjectStore('rows');
    r.onsuccess = () => { clearTimeout(late); const db = r.result; db.onversionchange = () => db.close(); db.onclose = () => { opened = null; }; ok(db); };
    r.onerror = () => { clearTimeout(late); no(r.error); };
  }).catch((e) => { opened = null; throw e; });
  async function work(fn) {
    const db = await open(); let t;
    try { t = db.transaction('rows', 'readwrite'); } catch { opened = null; t = (await open()).transaction('rows', 'readwrite'); }      // the browser had closed it
    return new Promise((ok, no) => { let out, why = null; t.oncomplete = () => ok(out); t.onabort = () => no(why || t.error || new Error('Not written.')); fn(t.objectStore('rows'), (x) => { out = x; }, (e) => { why = e; t.abort(); }); });
  }
  const RUN = ['meta', 'run'];
  return {
    claim: () => work((s, done) => { const r = s.get(RUN); r.onsuccess = () => { const run = (r.result || 0) + 1; s.put(run, RUN); const k = s.getAllKeys(), v = s.getAll(); v.onsuccess = () => done({ run, rows: k.result.map((key, i) => [key[0], key[1], v.result[i]]).filter(([t, x]) => !(t === 'meta' && x === 'run')) }); }; }),
    write: (changes, run) => work((s, done, stop) => { const r = s.get(RUN); r.onsuccess = () => { if (r.result !== run) return stop(lost()); try { for (const [t, k, row] of changes) if (row === undefined) s.delete([t, k]); else s.put(row, [t, k]); } catch (e) { stop(e); } }; }),
  };
}

/** The same in memory only: when the browser keeps nothing (some private windows), and for the tests, where several "windows" share one. */
export function memoryBack(box = { run: 0, rows: new Map() }, wait = () => Promise.resolve()) {
  return {
    box,
    async claim() { await wait(); box.run++; return { run: box.run, rows: structuredClone([...box.rows.values()]) }; },
    async write(changes, run) { const mine = structuredClone(changes); await wait(); if (box.run !== run) throw lost(); for (const [t, k, row] of mine) if (row === undefined) box.rows.delete(typeof k + t + '\n' + k); else box.rows.set(typeof k + t + '\n' + k, [t, k, row]); },
  };
}
