// The store of the other part/server/store.js on plain objects, for a browser: the same functions and the same rows.
import { randomUUID } from './node/crypto.js';

const NEW = { id: null, uid: null, title: '', names: '[]', started_at: null, ended_at: null, source: null, state: 'none', progress: 0, error: null, updated_at: null, queued_at: null, file: null, read_to: 0, seconds: null, summary: null, made_at: null, model: null, edited: 0 };

export function openStore(disk) {
  const lineOut = (l) => ({ seq: l.seq, speaker: l.speaker, at: l.at, text: l.text, ...(l.edited ? { edited: true } : {}) });
  const get = (id) => { const m = disk.get('ai.meetings', id); return m && { ...m }; };
  const set = (id, fields) => { const was = disk.get('ai.meetings', id); for (const k of Object.keys(fields)) if (!(k in NEW)) throw new Error(`meetings has no ${k}.`); if (was) disk.put('ai.meetings', id, { ...was, ...fields, updated_at: Date.now() }); };
  // The lines of a meeting are one row: they are read together, and a meeting has hundreds of them, not millions.
  const linesOf = (id) => disk.get('ai.lines', id) || [], keep = (id, list) => disk.put('ai.lines', id, list);
  const inOrder = (a, b) => a.at - b.at || (a.sent ?? -Infinity) - (b.sent ?? -Infinity) || a.seq - b.seq;
  return {
    get, set,
    put(id, { title, startedAt, names }) {
      if (!get(id)) disk.put('ai.meetings', id, { ...NEW, id, uid: randomUUID(), updated_at: Date.now() });
      const f = {};
      if (title !== undefined) f.title = title;
      if (startedAt !== undefined) f.started_at = startedAt;
      if (names !== undefined) f.names = JSON.stringify(names);
      if (Object.keys(f).length) set(id, f);
    },
    /** Gone for good. */
    remove(id) { disk.del('ai.lines', id); disk.del('ai.notes', id); disk.del('ai.meetings', id); },
    count: (id) => linesOf(id).length,
    lines: (id, after = -1) => linesOf(id).filter((l) => l.seq > after).map(lineOut),
    /** In the order things were said: a long sentence arrives after a short one that began later. */
    spoken: (id) => [...linesOf(id)].sort(inOrder).map(lineOut),
    add(id, { speaker = null, user = null, at, sent = null, text }) {
      if (!disk.get('ai.meetings', id)) throw new Error('There is no such meeting.');
      const list = linesOf(id), seq = (list.at(-1)?.seq || 0) + 1;
      keep(id, [...list, { seq, speaker, user, at, text, edited: 0, heard: null, sent }]);
      return { seq, speaker, at, text };
    },
    /** The same person cannot begin two sentences at the same moment: that is one sentence, sent twice. */
    twin(id, user, sent) { const l = linesOf(id).find((x) => x.user === user && x.sent === sent); return l ? lineOut(l) : null; },
    edit(id, seq, text) {
      const list = linesOf(id), i = list.findIndex((l) => l.seq === seq);
      if (i < 0) return null;
      const l = { ...list[i], heard: list[i].heard ?? list[i].text, text, edited: 1 };
      keep(id, list.with(i, l)); return lineOut(l);
    },
    clearLines: (id) => keep(id, []),
    queued: (states) => disk.all('ai.meetings').filter((m) => states.includes(m.state)).sort((a, b) => (a.queued_at ?? -Infinity) - (b.queued_at ?? -Infinity) || (a.id < b.id ? -1 : 1)).map((m) => m.id),
    files: () => disk.all('ai.meetings').filter((m) => m.file !== null).map(({ id, file, state, updated_at }) => ({ id, file, state, updated_at })),
    memory: (id) => ({
      get: (key) => { const n = disk.get('ai.notes', id)?.[key]; return n ? JSON.parse(n) : null; },
      set: (key, notes) => { if (disk.get('ai.meetings', id)) disk.put('ai.notes', id, { ...disk.get('ai.notes', id), [key]: JSON.stringify(notes) }); },
    }),
    close() {},
  };
}
