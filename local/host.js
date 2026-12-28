// What demo/server.js plays, in a browser: the site's own list of meetings, who is in a room, and who may do what. The same routes, answers and error codes.
// Different here: the windows of this browser take the place of a network, everything is kept in the disk (disk.js), and a room goes on when another window takes over.
import { randomUUID } from './node/crypto.js';
import { clearInterval, clearTimeout, setInterval, setTimeout } from './node/timers.js';
import { GUEST, HOST, NAMES, NEXT, PAST, shareholders } from '../server/people.js';

export { GUEST, HOST, NEXT, PAST };
const USER = { id: 'u-arisa', first: 'Arisa', last: 'Thongdee', org: 'Riverside Advisory', email: 'arisa.t@example.com', plan: 'PREMIUM' }, HOST_NAME = `${USER.first} ${USER.last}`;
const JSON_MAX = 20000;
class HttpError extends Error { constructor(status, code, message) { super(message); this.status = status; this.code = code; } }
const fail = (status, code, message) => { throw new HttpError(status, code, message); };
const now = () => new Date().toISOString(), real = (p) => !p.sample && !p.demo;
const text = (v, max, code, message) => { const s = String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max); return s || fail(422, code, message); };
const day = (days, h, min) => { const d = new Date(Date.now() + 7 * 3600e3); d.setUTCDate(d.getUTCDate() + days); d.setUTCHours(h, min, 0, 0); return new Date(d.getTime() - 7 * 3600e3).toISOString(); };

/** `ask(path, init)`: a request to the two add-ons. `file(name) -> Blob`: a file that belongs to the samples. */
export function createHost({ disk, ai: addon, aiStore, sh, clock, ask, samples, file, emptyMs = 30000, goneMs = 6000, lastWordsMs = 60000, resumeMs = 45000, log = (...a) => console.error(...a) }) {
  const holders = shareholders({ sh, port: 0, clock, fetch: (at, init) => ask(at.replace(/^[a-z]+:\/\/[^/]+/, ''), init) });
  const sampleList = () => (Array.isArray(samples?.meetings) ? samples.meetings : []).filter((s) => s?.id && Array.isArray(s.lines) && Array.isArray(s.speakers)), voices = samples?.voices?.file ? samples.voices : null;
  const sampleLang = (s) => (/(^|-)en/.test(s.id) ? 'en' : 'th'), sampleTitle = (s) => (typeof s.title === 'string' ? s.title : s.title?.[sampleLang(s)] || s.title?.en || s.id);
  const sampleNames = (s) => [...new Set([...(s?.names || []), ...(s?.speakers || []).flatMap((p) => [p.name, p.org])].filter(Boolean))];

  // ------------------------------------------------------------ meetings
  let meetings = disk.get('host', 'meetings') || [], closed = false;
  const save = () => { if (!closed) disk.put('host', 'meetings', meetings.map((m) => ({ ...m }))); };
  function firstMeetings() {
    const s = sampleList().filter((x) => !x.room), [one, two] = s.filter((x) => !x.speakers.some((p) => p.name === HOST_NAME));      // she is in the room herself
    const room = (id, title, created, at, more = {}) => ({ id, title, created, scheduled: at, status: 'ready', record: false, ai: true, source: 'room', ...more });
    const list = [
      room('730418', one ? sampleTitle(one) : 'Moonfinch Tea: new box', day(-2, 10, 12), day(0, 15, 0), { status: 'scheduled', sample: one?.id || null }),
      room('5127340986617204', two ? sampleTitle(two) : 'Planning the Kiri Robotics open day', day(-6, 9, 40), day(1, 10, 30), { status: 'scheduled', sample: two?.id || null }),
      room('618205', 'ประชุมทีมประจำสัปดาห์', day(-21, 13, 5), day(-21, 13, 30)),
      room('294763', 'Riverside Advisory: office move', day(-9, 16, 20), day(-8, 9, 0), { ai: false }),
    ];
    // A sample whose summary was written before is a meeting that is over: `written` says that nobody spoke it here.
    s.filter((x) => x.summary?.th && x.summary?.en).forEach((x, n) => list.push({ id: String(815530 - n * 1171), title: sampleTitle(x), created: day(-15 - n * 6, 9, 32), scheduled: day(-15 - n * 6, 9, 32), status: 'ended', record: false, ai: true, source: 'sample', written: true, sample: x.id, seconds: x.seconds || Math.ceil(x.lines.at(-1)?.at || 0) }));
    // The real voices: a recording that is still to be written down, by the model, when the visitor asks for it.
    if (voices) list.push({ id: '803819', title: voices.title?.th || voices.title?.en || voices.about?.th || 'ตัวอย่างเสียงพูด', created: day(-30, 14, 5), scheduled: day(-30, 14, 5), status: 'ended', record: true, ai: true, source: 'recording', sample: 'voices', file: voices.file, seconds: voices.seconds || 0 });
    return list;
  }
  /** The add-on's side of the samples that are over: the lines as they were written, and the summary. */
  function writtenBefore() {
    for (const m of meetings.filter((x) => x.source === 'sample')) {
      const s = sampleList().find((x) => x.id === m.sample), began = Date.parse(m.scheduled);
      if (!s?.summary || aiStore.get(m.id)?.summary) continue;
      disk.whole(() => {
        aiStore.remove(m.id); aiStore.put(m.id, { title: m.title, startedAt: began, names: sampleNames(s) });
        for (const l of s.lines) aiStore.add(m.id, { speaker: s.speakers.find((p) => p.key === l.who)?.name || null, at: Number(l.at) || 0, text: String(l.text) });
        aiStore.set(m.id, { source: 'live', state: 'ready', progress: 1, ended_at: began + (m.seconds || 0) * 1000, summary: JSON.stringify({ th: s.summary.th, en: s.summary.en }), made_at: Date.parse(s.written?.on || '') || began, model: 'sample' });
      });
    }
  }
  const find = (id) => meetings.find((m) => m.id === id) || fail(404, 'no-meeting', 'There is no such meeting.');
  /** Every shareholders' meeting has a row here too, because its room is an ordinary room. */
  function pair() {
    const list = sh.list();
    meetings = meetings.filter((m) => !m.sh || list.some((x) => x.id === m.id));
    for (const x of list) {
      const m = meetings.find((y) => y.id === x.id), f = { title: x.company_en || x.company_th || x.title, scheduled: new Date(x.start).toISOString(), status: x.status === 'closed' ? 'ended' : 'scheduled', ai: !x.secret, record: !x.secret };
      if (m) Object.assign(m, f, rooms.has(m.id) ? { status: 'live' } : {}); else meetings.push({ id: x.id, created: now(), sh: true, source: 'room', names: NAMES, ...f });
    }
    save();
  }
  /** A secret shareholders' meeting: nothing listens to it. Asked again each time somebody wants a pass, because it can change while people are in the room. */
  function listens(m) {
    if (!m.sh) return m.ai;
    const x = sh.list().find((y) => y.id === m.id);
    m.ai = m.record = !!x && !x.secret;
    return x ? m.ai : fail(404, 'no-meeting', 'There is no such meeting.');
  }
  /** It has just been made secret: every window stops listening, and what was written down is deleted. */
  async function quiet(id) {
    const m = meetings.find((x) => x.id === id), r = rooms.get(id);
    if (m) { m.ai = m.record = false; save(); }
    if (r) { r.ai = false; if (r.sample) stopSample(r); changed(r); }
    await forget(id);
  }
  const shown = ({ file: f, names, ...m }) => ({ ...m, people: rooms.get(m.id)?.peers.size || 0, download: f ? `/api/meetings/${m.id}/recording` : null });

  // ------------------------------------------------------------ talking to the transcript part as the site's own server
  const token = (m, who) => addon.token({ m, u: who.id, n: who.name, r: who.role, exp: Math.floor(Date.now() / 1000) + 3600 });
  async function ai(method, path, m, body, headers = {}) {
    const r = await ask(`/ai${path}`, { method, body, headers: { Authorization: 'Bearer ' + token(m, { id: 'site', name: 'Site', role: 'server' }), ...headers } }), d = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(d.message || d.error || r.statusText), { status: r.status, code: d.error || 'failed' });
    return d;
  }
  /** Telling it about a meeting and deleting it there, one after another for each meeting: so nothing told earlier arrives after the deletion. */
  const lines = new Map();
  const inLine = (id, fn) => { const p = (lines.get(id) || Promise.resolve()).catch(() => {}).then(fn); lines.set(id, p); p.catch(() => {}).finally(() => { if (lines.get(id) === p) lines.delete(id); }); return p; };
  const forget = (id) => inLine(id, () => ai('DELETE', `/meetings/${id}`, id).catch((e) => { if (e.status !== 404) throw e; }));
  const announce = (m) => inLine(m.id, () => {
    // Secret by now, or not there any more: then it does not hear of it.
    if (m.sh && !sh.list().some((x) => x.id === m.id && !x.secret)) return null;
    const peers = [...(rooms.get(m.id)?.peers.values() || [])];
    m.names = [...new Set([...(m.names || []), ...peers.flatMap((p) => [p.name, p.org])].filter(Boolean))].slice(0, 60);
    return ai('PUT', `/meetings/${m.id}`, m.id, JSON.stringify({ title: m.title, startedAt: m.startedAt || m.scheduled, names: m.names }), { 'Content-Type': 'application/json' });
  });

  // ------------------------------------------------------------ rooms: who is present. Names and on/off only: no sound, no picture.
  const rooms = new Map();                 // meeting id -> { id, peers, chat, sample, startedAt, streams, empty }
  const badges = new Map(Object.entries(disk.get('host', 'badges') || {}));      // key -> { id, name, role, m }: lets somebody who has left still read the summary
  const snapshot = (r) => ({ ai: r.ai !== false, startedAt: r.startedAt, now: Date.now(), chat: r.chat, sample: r.sample && { id: r.sample.id, by: r.sample.by },
    peers: [...r.peers.values()].map(({ id, name, org, role, mic, speaking, sample, demo }) => ({ id, name, org, role, mic, speaking, sample: !!(sample || demo) })) });
  const tell = (r, event, data) => r.streams.forEach((s) => s.res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
  const changed = (r) => { tell(r, 'room', snapshot(r)); keep(); };
  /** The rooms as they are now, for a window that takes over. `at` says how old this is. */
  function keep() {
    if (closed) return;
    disk.put('host', 'rooms', { at: Date.now(), list: [...rooms.values()].map((r) => ({ id: r.id, startedAt: r.startedAt, chat: r.chat, sample: r.sample, ai: r.ai, peers: [...r.peers.values()].map(({ gone, stale, ...p }) => p) })) });
  }
  const alive = setInterval(() => { if (rooms.size) keep(); }, 10000);
  function badge(key, who) { badges.set(key, who); while (badges.size > 200) badges.delete(badges.keys().next().value); disk.put('host', 'badges', Object.fromEntries(badges)); }

  function leave(m, id) {
    const r = rooms.get(m.id);
    if (!r?.peers.has(id)) return;
    if (r.sample?.by === id) stopSample(r);
    const p = r.peers.get(id); clearTimeout(p.gone);
    r.peers.delete(id);
    if (m.sh && p.role === 'guest') holders.left(m.id, 'g-' + id);
    changed(r); alone(m, r);
  }
  /** An open shareholders' meeting: only the host ends it. Whoever leaves the room, or closes the browser, finds it as it was. */
  const sitting = (m) => !!m.sh && sh.list().some((x) => x.id === m.id && x.status === 'open');
  /** The last one out ends any other meeting, as a real call does; the wait lets somebody reload the page. */
  function alone(m, r) { if (!r.ending && ![...r.peers.values()].some(real)) { clearTimeout(r.empty); r.empty = setTimeout(() => { if (rooms.get(m.id) === r && !sitting(m)) end(m, true).catch((e) => log('ending', m.id, e.message)); }, emptyMs); } }
  function stopSample(r) {
    r.sample = null;
    for (const p of [...r.peers.values()]) { if (p.demo) { delete p.sample; p.mic = p.speaking = false; } else if (p.sample) r.peers.delete(p.id); }
  }
  /** End for everybody. A meeting in which nothing was said is simply open again. */
  async function end(m, alone = false) {
    const r = rooms.get(m.id);
    if (!r) return { ended: m.status === 'ended' };
    clearTimeout(r.empty);
    if (r.ending) return r.ending;
    return r.ending = (async () => {
      tell(r, 'ended', {});
      let said = 0;
      if (m.ai) {
        // Every window sends its last words, then says goodbye. Only then is the transcript complete.
        for (let n = 0; n < lastWordsMs / 200 && !closed && [...r.peers.values()].some(real); n++) await new Promise((ok) => setTimeout(ok, 200));
        said = (await ai('GET', `/meetings/${m.id}`, m.id).catch(() => ({ lines: 0 }))).lines;
        if (said && !m.sh) await ai('POST', `/meetings/${m.id}/end`, m.id);      // a shareholders' meeting gets minutes, not a summary
      }
      const over = () => { r.over = true; r.streams.forEach((s) => s.res.end()); r.peers.forEach((p) => clearTimeout(p.gone)); rooms.delete(m.id); keep(); };
      if (m.sh) { r.over = true; const held = await holders.end(m.id).catch((e) => { log('shareholders:', e.message); return false; }); over(); pair(); return { ended: held, lines: said }; }
      over();
      m.status = said || !m.ai ? 'ended' : 'ready';
      if (m.status === 'ended') { m.endedAt = now(); m.seconds = alone && said ? Math.ceil(aiStore.lines(m.id).at(-1)?.at || 0) : Math.round((Date.now() - r.startedAt) / 1000); }      // the wait for somebody who does not come back is no part of it
      save();
      return { ended: m.status === 'ended', lines: said };
    })();
  }
  const peerOf = (m, b) => { const p = rooms.get(m.id)?.peers.get(b.peer); if (!p || p.key !== b.key || !p.key) fail(403, 'not-in-room', 'Join the meeting first.'); return p; };
  const hostOnly = (p) => p.role === 'host' || fail(403, 'host-only', 'Only the host can do this.');
  /** The made-up shareholders come in while a host is there. */
  const arrive = (m, r) => holders.arrive(m.id, (x) => { if (!r.over && !r.peers.has(x.id)) { r.peers.set(x.id, { id: x.id, name: x.name, org: '', role: 'guest', mic: false, speaking: false, demo: true }); changed(r); } });

  // ------------------------------------------------------------ the site's own API
  const newId = () => { for (;;) { const id = String(100000 + Math.floor(Math.random() * 900000)); if (!meetings.some((m) => m.id === id)) return id; } };
  /** Who runs a meeting: Arisa Thongdee in the examples; in the visitor's own meetings the name they came in with, or none yet. It goes into the minutes. */
  const hostOf = (m) => (!m.sh || [NEXT, PAST].includes(m.id) ? HOST_NAME : m.host || '');
  const pass = (m, b) => { const who = b.key ? badges.get(b.key) : { id: USER.id, name: hostOf(m), role: 'host', m: m.id }; return who && who.m === m.id ? who : fail(403, 'not-in-room', 'Join the meeting first.'); };
  const routes = {
    'GET /api/session': () => ({ user: USER, samples: sampleList().map((s) => ({ id: s.id, title: s.title, seconds: s.seconds || Math.ceil(s.lines.at(-1)?.at || 0), lang: sampleLang(s), room: s.room || null, kind: s.kind || 'text', speakers: s.speakers.map((p) => p.name) })) }),
    'GET /api/meetings': () => ({ meetings: meetings.filter((m) => !m.sh).map(shown) }),

    'GET /api/shareholders': () => ({ meetings: sh.list().map((m) => ({ ...m, live: !!rooms.get(m.id) })) }),
    'POST /api/shareholders': async ({ b }) => {
      const id = newId(), when = b.scheduled ? new Date(b.scheduled) : new Date(Date.now() + 9 * 864e5);
      if (Number.isNaN(when.getTime())) fail(422, 'bad-date', 'That date is not valid.');
      await holders.ask('PUT', id, '', { company: text(b.company, 200, 'no-company', 'Enter the company’s name.'), type: b.type, kind: b.kind, startsAt: when.toISOString(), recording: false, recorded: false });      // nothing is recorded here, so the minutes do not say it was
      pair();
      return { id };
    },
    'DELETE /api/shareholders/:id': async ({ m }) => { if (rooms.get(m.id)?.peers.size) fail(409, 'in-use', 'Someone is in this meeting now.'); await holders.ask('DELETE', m.id, ''); await forget(m.id); pair(); return { ok: true }; },
    // The same pass opens both parts. Who is host is decided here.
    'POST /api/meetings/:id/holderpass': ({ m, b }) => {
      if (!m.sh) fail(403, 'not-in-room', 'Join the meeting first.');
      const who = pass(m, b); return { token: sh.token({ m: m.id, u: who.id, n: who.name, r: who.role, exp: Math.floor(Date.now() / 1000) + 3600 }), seconds: 3600 };
    },
    'GET /api/meetings/:id': ({ m }) => ({ meeting: shown(m) }),

    'POST /api/meetings': ({ b }) => {
      const when = b.scheduled ? new Date(b.scheduled) : new Date();
      if (Number.isNaN(when.getTime())) fail(422, 'bad-date', 'That date is not valid.');
      const m = { id: newId(), title: text(b.title, 200, 'no-title', 'Please enter a meeting name.'), created: now(), scheduled: when.toISOString(), status: 'scheduled', record: false, ai: !!b.ai, source: 'room' };
      meetings.unshift(m); save();
      return { meeting: shown(m) };
    },
    'DELETE /api/meetings/:id': async ({ m }) => {
      const r = rooms.get(m.id);
      if (r && [...r.peers.values()].some(real)) fail(409, 'in-use', 'Someone is in this meeting now.');
      if (r) { clearTimeout(r.empty); rooms.delete(m.id); keep(); }
      await forget(m.id);
      meetings = meetings.filter((x) => x !== m); save();
      return { ok: true };
    },

    'POST /api/meetings/:id/token': ({ m, b }) => { if (!listens(m)) fail(409, 'ai-off', 'This meeting has no AI transcript.'); return { token: token(m.id, pass(m, b)), seconds: 3600 }; },

    'POST /api/meetings/:id/join': async ({ m, b }) => {
      if (m.source !== 'room' || m.status === 'ended') fail(409, 'over', 'This meeting has ended.');
      const name = text(b.name, 60, 'no-name', 'Please enter your name.');
      listens(m);
      let r = rooms.get(m.id);
      if (r?.ending) fail(409, 'ending', 'This meeting is ending.');
      if (!r) {
        r = { id: m.id, peers: new Map(), chat: [], sample: null, startedAt: Date.now(), streams: new Set(), empty: null };
        rooms.set(m.id, r);
        m.startedAt = now(); m.status = 'live'; save();
      }
      const guest = !!b.guest, before = [...r.peers.values()].find((x) => x.stale && x.name === name && (x.role === 'guest') === guest);
      // After another window took over, everybody comes in again. The seat from before goes; what that person holds in the vote is handed on by their seat key.
      if (before) { clearTimeout(before.gone); r.peers.delete(before.id); if (m.sh && guest) setTimeout(() => holders.left(m.id, 'g-' + before.id), goneMs); }
      if (r.peers.size >= 25) fail(409, 'full', 'The room is full.');
      if (m.sh && !guest) { m.host = name; save(); }
      clearTimeout(r.empty);
      const p = { id: randomUUID().slice(0, 8), key: randomUUID(), name, org: !guest && name === HOST_NAME && hostOf(m) === HOST_NAME ? USER.org : '', role: guest ? 'guest' : 'host', mic: false, speaking: false };
      r.peers.set(p.id, p);
      badge(p.key, { id: guest ? 'g-' + p.id : USER.id, name, role: p.role, m: m.id });
      p.gone = setTimeout(() => leave(m, p.id), goneMs * 2);                  // until its event stream opens
      if (m.ai) await announce(m).catch((e) => { log('add-on:', e.message); });
      if (m.sh && !guest) arrive(m, r);
      changed(r);
      return { peer: p.id, key: p.key, role: p.role, meeting: shown(m), room: snapshot(r) };
    },

    'GET /api/meetings/:id/room': ({ m, url, res }) => {
      const p = peerOf(m, { peer: url.searchParams.get('peer'), key: url.searchParams.get('key') }), r = rooms.get(m.id), s = { res };
      clearTimeout(p.gone); p.stale = false;
      res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-store' });
      r.streams.add(s);
      res.write(`retry: 1500\nevent: room\ndata: ${JSON.stringify(snapshot(r))}\n\n`);
      const beat = setInterval(() => { if (res.writableLength > 1e6) res.destroy(); else res.write(': still here\n\n'); }, 15000);
      res.on('close', () => { clearInterval(beat); r.streams.delete(s); clearTimeout(p.gone); if (!closed && !r.over) p.gone = setTimeout(() => leave(m, p.id), goneMs); });
    },

    'POST /api/meetings/:id/peer': ({ m, b }) => {
      const p = peerOf(m, b), r = rooms.get(m.id);
      if (typeof b.mic === 'boolean') p.mic = b.mic;
      if (typeof b.speaking === 'boolean') p.speaking = b.speaking;
      // The window that shows the sample also says which of its people is speaking.
      if (Array.isArray(b.voices) && r.sample?.by === p.id) r.peers.forEach((x) => { if (x.sample) x.speaking = b.voices.includes(x.sample); });
      if (b.chat) { r.chat.push({ id: (r.chat.at(-1)?.id || 0) + 1, from: p.id, name: p.name, host: p.role === 'host', text: text(b.chat, 500, 'empty', 'Write a message.'), at: Date.now() }); r.chat = r.chat.slice(-200); }
      changed(r);
      return { ok: true };
    },
    'POST /api/meetings/:id/leave': ({ m, b }) => { if (rooms.get(m.id)?.peers.has(b.peer)) leave(m, peerOf(m, b).id); return { ok: true }; },      // the meeting may be over already
    'POST /api/meetings/:id/end': ({ m, b }) => { hostOnly(peerOf(m, b)); return end(m); },

    // A sample conversation: its people are in the room for as long as it is shown. The words are not put into the transcript: nobody spoke them here.
    'POST /api/meetings/:id/sample': async ({ m, b }) => {
      const p = peerOf(m, b), r = rooms.get(m.id);
      hostOnly(p);
      if (b.stop) { if (r.sample) { stopSample(r); changed(r); } return { ok: true }; }
      if (r.sample) fail(409, 'playing', 'A sample is already playing.');
      if (!listens(m)) fail(409, 'ai-off', 'This meeting has no AI transcript.');
      const s = sampleList().find((x) => x.id === b.id) || fail(404, 'no-sample', 'There is no such sample.');
      r.sample = { id: s.id, by: p.id };
      s.speakers.forEach((v) => {
        const there = [...r.peers.values()].find((x) => x.demo && x.name === v.name);      // in the shareholders' room these people are here already
        if (there) Object.assign(there, { sample: v.key, mic: true }); else r.peers.set(`${s.id}-${v.key}`, { id: `${s.id}-${v.key}`, name: v.name, org: v.org || '', role: 'guest', mic: true, speaking: false, sample: v.key });
      });
      changed(r);
      return { title: s.title, seconds: s.seconds || Math.ceil(s.lines.at(-1)?.at || 0), written: true, lines: s.lines.map(({ who, at, text: said }) => ({ who, at, text: said })), speakers: s.speakers.map((v) => ({ key: v.key, name: v.name, token: null })) };
    },

    'POST /api/recordings': async ({ b }) => {
      const names = (Array.isArray(b.names) ? b.names : []).filter((x) => typeof x === 'string' && x.trim()).slice(0, 40).map((x) => x.trim().slice(0, 100));
      const m = { id: newId(), names, title: text(b.title, 200, 'no-title', 'Please choose a file.'), created: now(), scheduled: now(), status: 'ended', record: true, ai: true, source: 'upload', seconds: Math.max(0, Math.round(Number(b.seconds) || 0)) };
      meetings.unshift(m); save();
      await announce(m);
      return { meeting: shown(m) };
    },
    /** The recording that comes with the site goes to the transcript part. */
    'POST /api/meetings/:id/recording': async ({ m }) => {
      if (!m.file) fail(404, 'no-file', 'There is no recording of this meeting.');
      await announce(m);
      return ai('POST', `/meetings/${m.id}/recording`, m.id, await file(m.file), { 'Content-Type': 'application/octet-stream' });
    },
    'GET /api/meetings/:id/recording': async ({ m, res }) => {
      if (!m.file) fail(404, 'no-file', 'There is no recording of this meeting.');
      const b = await file(m.file), ext = /\.[a-z0-9]+$/.exec(m.file)?.[0] || '';
      res.writeHead(200, { 'Content-Type': b.type || 'application/octet-stream', 'Content-Length': b.size, 'Content-Disposition': `attachment; filename="recording${ext}"; filename*=UTF-8''${encodeURIComponent(m.title + ext)}` });
      for (const from = b.stream().getReader(); ;) { const { done, value } = await from.read(); if (done) break; res.write(value); }
      res.end();
    },

    'POST /api/reset': async () => {
      for (const [id, r] of rooms) { r.over = true; clearTimeout(r.empty); r.peers.forEach((p) => clearTimeout(p.gone)); tell(r, 'ended', { reset: true }); r.streams.forEach((s) => s.res.end()); rooms.delete(id); }
      keep();
      for (const id of new Set([...disk.keys('ai.meetings'), ...meetings.map((m) => m.id)])) await forget(id).catch((e) => log('reset', id, e.message));
      holders.stop(); badges.clear(); disk.put('host', 'badges', {});
      for (const m of sh.list()) if (![NEXT, PAST].includes(m.id)) await holders.ask('DELETE', m.id, '');
      meetings = firstMeetings(); save();
      await holders.seed(true); pair(); writtenBefore();
      await introduce();
      return { ok: true };
    },
  };
  const table = Object.entries(routes).map(([k, fn]) => { const [method, path] = k.split(' '); return { method, re: new RegExp('^' + path.replace(':id', '(\\d+)') + '$'), fn }; });
  async function body(req) {
    let raw = ''; const read = new TextDecoder();
    for await (const c of req) { raw += read.decode(c, { stream: true }); if (raw.length > JSON_MAX) fail(413, 'too-large', 'Too large.'); }
    if (!raw) return {};
    try { const b = JSON.parse(raw); return b && typeof b === 'object' ? b : {}; } catch { return fail(400, 'bad-json', 'Not valid JSON.'); }
  }
  /** It hears of the recordings before anybody opens their page. */
  const introduce = async () => { for (const m of meetings.filter((x) => x.source === 'recording')) await announce(m).catch((e) => log('add-on:', e.message)); };
  const send = (res, status, data) => { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(data)); };

  /** A room that was open a moment ago, when another window did the work. The people in it have a little time to come back. */
  function comeBack() {
    const was = disk.get('host', 'rooms');
    if (!was || Date.now() - was.at > resumeMs) return;
    for (const x of was.list) {
      const m = meetings.find((y) => y.id === x.id);
      if (!m || m.status === 'ended') continue;
      const r = { id: x.id, startedAt: x.startedAt, chat: x.chat, sample: null, ai: x.ai, peers: new Map(x.peers.map((p) => [p.id, { ...p, speaking: false, stale: real(p) }])), streams: new Set(), empty: null };
      if (x.sample) stopSample(r);
      rooms.set(r.id, r);
      for (const p of r.peers.values()) if (real(p)) p.gone = setTimeout(() => leave(m, p.id), goneMs * 2);
      if (m.sh && [...r.peers.values()].some((p) => p.demo)) arrive(m, r);
      alone(m, r);
    }
  }

  return {
    rooms, holders, quiet,
    /** Before anybody asks anything. */
    async start() {
      if (!meetings.length) meetings = firstMeetings();
      comeBack();
      meetings.forEach((m) => { if (m.status === 'live' && !rooms.has(m.id)) m.status = 'ready'; if (m.source === 'room' && !m.sh) m.record = false; });
      // With people still in a room, the examples are there already, and nobody has to be sent out.
      if (!rooms.size) await holders.seed(false, true); else for (const m of sh.list()) if (m.status !== 'closed' && !rooms.has(m.id)) await holders.empty(m, true);
      pair(); writtenBefore(); await introduce(); keep();
    },
    async handle(req, res) {
      const url = new URL(req.url, 'http://localhost');
      if (!url.pathname.startsWith('/api/')) return false;
      try {
        const hit = table.map((r) => ({ r, x: r.method === req.method && url.pathname.match(r.re) })).find((h) => h.x) || fail(404, 'not-found', 'Not found.');
        const out = await hit.r.fn({ req, res, url, m: hit.x[1] && find(hit.x[1]), b: ['POST', 'PUT', 'PATCH'].includes(req.method) ? await body(req) : {} });
        if (out !== undefined) send(res, 200, out);
      } catch (e) {
        if (!e.status || e.status >= 500) log(req.method, req.url, e);
        if (!res.headersSent) send(res, e.status || 500, { error: e.code && typeof e.code === 'string' ? e.code : 'failed', message: e.status ? e.message : 'Something went wrong.' }); else res.end();
      }
      return true;
    },
    stop() { closed = true; clearInterval(alive); rooms.forEach((r) => { clearTimeout(r.empty); r.peers.forEach((p) => clearTimeout(p.gone)); r.streams.forEach((s) => s.res.destroy()); }); holders.stop(); },
  };
}
