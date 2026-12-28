// The transcript and the summary of a meeting: what can be asked, by whom, and the answers. It runs in the visitor’s browser, see local/index.js.
import { Buffer } from '../../local/node/buffer.js';
import { setTimeout, setInterval, clearTimeout, clearInterval } from '../../local/node/timers.js';
import { createWriteStream, readdirSync } from '../../local/node/fs.js';
import { mkdir, readFile, rm } from '../../local/node/fs.js';
import { randomUUID } from '../../local/node/crypto.js';
import { pipeline } from '../../local/node/stream.js';
import { extname, join, resolve } from '../../local/node/path.js';
import { fileURLToPath } from '../../local/node/url.js';
import { makeToken, readToken } from './token.js';
import { openStore } from '../../local/ai-store.js';
import { createModels } from '../../local/models.js';
import { createJobs } from './jobs.js';
import * as sound from './media.js';
import { discussion } from './discussion.js';
import { exportPdf, exportText, exportWord, fileName, toHtml } from './export.js';

const CLIENT = '/client/';
const LOGO = '';
const TYPES = { '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const AUDIO_MAX = 3 * 1024 * 1024, JSON_MAX = 512 * 1024;
const SAFE = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' };

class HttpError extends Error { constructor(status, code, msg) { super(msg); this.status = status; this.code = code; } }
const fail = (status, code, msg) => { throw new HttpError(status, code, msg); };

/**
 * dir        folder for the database and for recordings that are being written down
 * secret     shared with the site’s server, for the tokens
 * hosts      other host names this server is reached by, e.g. ['meet.example.com']; this computer's own names are always allowed
 * logo       PNG for the PDF and Word files
 * timeZone   for the dates in those files
 * graceMs    how long after the end of a meeting somebody's last words may still arrive
 * slowMs     how long one sentence may take to arrive
 * store      a store of your own, with the same functions as openStore() in store.js gives
 * models     models of your own: health(), transcribe(), room(), count(), answer(), as createModels() in models.js gives them
 * media      how sound is opened: { openRecording, pieces, wav, kindOf, utteranceSeconds }, as in media.js. What is left out comes from there
 * pageFonts  async () => the @font-face rules for the summary on paper. With it, nothing is printed here: the answer to "summary.pdf" is the finished page
 *            (text/html), and the browser part prints it
 */
export function createAddon({ dir, secret, speechUrl, llmUrl, speechKey, llmKey, basePath = '/ai', logo = LOGO, hosts = [], timeZone = 'Asia/Bangkok',
  graceMs = 3000, slowMs = 20000, maxRecording = 1024 ** 3, browser, store: own = null, models: given = null, media = {}, pageFonts = null, log = (m) => console.error('transcript:', m) } = {}) {
  if (!dir) throw new Error('createAddon needs a folder: dir.');
  if (typeof secret !== 'string' || secret.length < 16) throw new Error('createAddon needs a secret of at least 16 characters.');
  const base = '/' + basePath.replace(/^\/+|\/+$/g, ''), inbox = join(resolve(dir), 'recordings');
  const store = own || openStore(dir), models = given || createModels({ speechUrl, llmUrl, speechKey, llmKey }), { kindOf, utteranceSeconds } = media = { ...sound, ...media };
  const known = new Set(['127.0.0.1', 'localhost', '[::1]', ...hosts.map((h) => h.toLowerCase())]);

  // ---------------------------------------------------------------- people who are watching
  const streams = new Map(), sending = new Map();        // meeting -> open event streams; meeting -> speech being worked out now
  const event = (name, data, id) => `${id ? `id: ${id}\n` : ''}event: ${name}\ndata: ${JSON.stringify(data)}\n\n`;
  /** Somebody who does not read what is sent is let go: it would pile up here. The browser comes back by itself. */
  const push = (id, text) => { for (const res of streams.get(id) || []) if (res.writableEnded || res.destroyed) continue; else if (res.writableLength > 1e6) res.destroy(); else res.write(text); };
  const emit = (id, name, data) => push(id, event(name, data, name === 'line' ? data.seq : 0));
  emit.settled = (id) => Promise.allSettled([...(sending.get(id) || [])]);
  const beat = setInterval(() => { for (const id of streams.keys()) push(id, ': still here\n\n'); }, 15000);
  beat.unref();
  const jobs = createJobs({ store, models, media, emit, graceMs, log });

  // Recordings nobody will ask for again: left behind by a crash, or failed more than a week ago.
  try {
    const wanted = new Set();
    for (const r of store.files()) { if (r.state === 'failed' && Date.now() - r.updated_at > 7 * 864e5) store.set(r.id, { file: null }); else wanted.add(r.file); }
    for (const f of readdirSync(inbox)) if (!wanted.has(join(inbox, f))) rm(join(inbox, f), { force: true }).catch(() => {});
  } catch { /* no folder yet */ }

  // ---------------------------------------------------------------- reading and answering
  const json = (res, status, data) => { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', ...SAFE }); res.end(JSON.stringify(data)); };
  /** Somebody who begins to send and then stops is cut off: the summary would wait for them. */
  async function bytes(req, max) {
    if (Number(req.headers['content-length']) > max) fail(413, 'too-big', 'That is too much at once.');
    const parts = [], late = setTimeout(() => req.destroy(), slowMs);
    let size = 0;
    try { for await (const c of req.iterator({ destroyOnReturn: false })) { size += c.length; if (size > max) fail(413, 'too-big', 'That is too much at once.'); parts.push(c); } } finally { clearTimeout(late); }
    return Buffer.concat(parts);
  }
  async function body(req) {
    let b;
    try { b = JSON.parse((await bytes(req, JSON_MAX)).toString('utf8') || '{}'); } catch (e) { if (e instanceof HttpError) throw e; fail(400, 'bad-json', 'The request could not be read.'); }
    return b && typeof b === 'object' && !Array.isArray(b) ? b : fail(400, 'bad-json', 'The request could not be read.');
  }
  const str = (v, max, what) => { if (typeof v !== 'string' || v.length > max) fail(422, 'bad-value', `Check the ${what}.`); return v.replace(/\s+/g, ' ').trim(); };
  const strs = (v, count, max, what) => { if (!Array.isArray(v) || v.length > count) fail(422, 'bad-value', `Check the ${what}.`); return v.map((x) => str(x, max, what)).filter(Boolean); };
  const need = (id) => store.get(id) || fail(404, 'no-meeting', 'There is no such meeting.');
  const summaryOf = (m) => (m.summary ? { ...JSON.parse(m.summary), madeAt: m.made_at, edited: !!m.edited, model: m.model || '' } : null);
  const about = (m) => ({ id: m.id, title: m.title, startedAt: m.started_at, endedAt: m.ended_at, source: m.source, lines: store.count(m.id), summary: jobs.status(m) });

  // ---------------------------------------------------------------- what can be asked:  method, path, who, answer
  const ALL = ['host', 'guest', 'server'], LEAD = ['host', 'server'];
  const routes = [
    ['PUT', '', LEAD, async ({ req, id }) => {
      const b = await body(req), f = {};
      if (b.title !== undefined) f.title = str(b.title, 300, 'title');
      if (b.names !== undefined) f.names = [...new Set(strs(b.names, 200, 120, 'names'))];
      if (b.startedAt != null) { f.startedAt = new Date(b.startedAt).getTime(); if (!(f.startedAt > 0)) fail(422, 'bad-value', 'Check the start time.'); }
      store.put(id, f);
      return about(store.get(id));
    }],
    ['GET', '', ALL, ({ id }) => about(need(id))],
    ['DELETE', '', LEAD, async ({ id }) => {
      const m = store.get(id);
      jobs.stop(id);
      store.remove(id);
      for (const res of streams.get(id) || []) res.end();
      if (m?.file) await rm(m.file, { force: true });
      return { ok: true };
    }],

    ['POST', '/audio', ALL, async ({ req, id, who, query }) => {
      const m = need(id), came = Date.now();
      if (m.source === 'recording') fail(409, 'recording', 'This meeting comes from a recording.');
      if (m.ended_at && came > m.ended_at + graceMs) fail(409, 'ended', 'The meeting has ended.');
      const mine = sending.get(id) || new Set();
      if ([...mine].filter((p) => p.user === who.u).length >= 8) fail(429, 'slow-down', 'Too much at once. Try again in a moment.');
      const work = (async () => {
        const wav = await bytes(req, AUDIO_MAX), secs = await utteranceSeconds(wav);
        if (!secs) fail(422, 'bad-sound', 'Send speech as a WAV: 16 kHz, 16-bit, one channel.');
        const text = await models.transcribe(wav, { names: [...new Set([...JSON.parse(m.names), who.n].filter(Boolean))], title: m.title });
        const now = store.get(id);
        if (!text || now?.uid !== m.uid) return null;
        if (now.source === 'recording') fail(409, 'recording', 'This meeting comes from a recording.');
        // The browser says when the words began: with a slow model, sentences can wait there for minutes. But its clock can be wrong.
        const said = Number(query.get('at')), began = said > came - secs * 1000 - 600000 && said <= came ? said : came - secs * 1000;
        if (!now.started_at) store.set(id, { started_at: Math.round(began) });
        const at = Math.max(0, Math.round((began - (now.started_at || began)) / 100) / 10), sent = began === said ? said : null, twin = sent && who.u && store.twin(id, who.u, sent);
        if (twin) return twin;                                       // the browser did not get our answer and sent it again
        const line = store.add(id, { speaker: who.n || null, user: who.u, at, sent, text });
        if (now.source !== 'live') store.set(id, { source: 'live' });
        if (['none', 'failed'].includes(now.state) && !now.ended_at) jobs.mark(id, { state: 'live', error: null });
        emit(id, 'line', line);
        return line;
      })();
      work.user = who.u;
      sending.set(id, mine.add(work));
      try { return { line: await work }; } finally { mine.delete(work); if (!mine.size && sending.get(id) === mine) sending.delete(id); }
    }],

    ['GET', '/events', ALL, ({ req, res, id, who, query }) => {
      const m = need(id);
      res.on('error', () => {});
      res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', ...SAFE, 'X-Accel-Buffering': 'no', Connection: 'keep-alive' });
      res.write(event('status', jobs.status(m)));
      // After a break the browser says which line it had last, and gets the ones after it.
      const last = req.headers['last-event-id'] ?? query.get('after');
      if (/^\d{1,9}$/.test(last ?? '')) for (const l of store.lines(id, Number(last))) res.write(event('line', l, l.seq));
      const set = streams.get(id) || new Set();
      streams.set(id, set.add(res));
      const over = setTimeout(() => res.end(), Math.min(2 ** 31 - 1, who.exp * 1000 - Date.now()));      // the stream is no longer good than the token
      res.on('close', () => { clearTimeout(over); set.delete(res); if (!set.size && streams.get(id) === set) streams.delete(id); });
    }],
    ['GET', '/transcript', ALL, ({ id }) => { need(id); return { lines: store.lines(id) }; }],
    ['PATCH', '/transcript/(?<seq>\\d{1,9})', LEAD, async ({ req, id, seq }) => {
      need(id);
      const text = str((await body(req)).text, 4000, 'text');
      if (!text) fail(422, 'bad-value', 'Write something.');
      const line = store.edit(id, Number(seq), text) || fail(404, 'no-line', 'There is no such line.');
      emit(id, 'edit', line);
      return { line };
    }],

    ['POST', '/recording', LEAD, async ({ req, id }) => {
      const before = need(id);
      const check = (m) => {
        if (jobs.busy(id)) fail(409, 'busy', 'This meeting is being worked on. Wait until it is ready.');
        if (m.source === 'live' && store.count(id)) fail(409, 'has-transcript', 'This meeting already has a transcript.');
      };
      check(before);
      if (Number(req.headers['content-length']) > maxRecording) fail(413, 'too-big', 'The recording is too big.');
      await mkdir(inbox, { recursive: true, mode: 0o700 });
      const file = join(inbox, randomUUID()), out = createWriteStream(file, { mode: 0o600 });      // never the name that was sent
      let size = 0, first = Buffer.alloc(0), idle;
      const wait = () => { clearTimeout(idle); idle = setTimeout(() => req.destroy(), 120000); };      // a connection that is gone without a word
      const bad = () => fail(422, 'bad-file', 'This is not a sound or video file that can be opened.');
      try {
        wait();
        await pipeline(req.iterator({ destroyOnReturn: false }), async function* (from) {
          for await (const c of from) {
            wait(); size += c.length;
            if (size > maxRecording) fail(413, 'too-big', 'The recording is too big.');
            if (first.length < 12) { first = Buffer.concat([first, c.subarray(0, 64)]); if (first.length >= 12 && !kindOf(first)) bad(); }
            yield c;
          }
        }, out);
        if (!size) fail(422, 'empty', 'The file is empty.');
        if (first.length < 12) bad();
        const m = need(id);
        if (m.uid !== before.uid) fail(404, 'no-meeting', 'There is no such meeting.');
        check(m);                                                  // a long upload: something may have happened meanwhile
        if (m.file) await rm(m.file, { force: true });
      } catch (e) {
        if (!out.closed) await new Promise((ok) => { out.once('close', ok); out.destroy(); });      // a refusal can be faster than the opening of the file
        await rm(file, { force: true }); throw e;
      } finally { clearTimeout(idle); }
      // What an earlier recording gave stays until this one could be opened (jobs.js).
      store.set(id, { file, read_to: 0, source: 'recording', ended_at: before.ended_at ?? Date.now() });
      jobs.queue(id);
      return [202, jobs.status(store.get(id))];
    }],
    ['POST', '/end', LEAD, ({ id }) => {
      const m = need(id);
      if (!m.ended_at) { store.set(id, { ended_at: Date.now() }); jobs.queue(id); }
      return [202, jobs.status(store.get(id))];
    }],
    ['POST', '/summary', LEAD, ({ id }) => {
      const m = need(id);
      if (!jobs.busy(id)) { if (!m.ended_at) store.set(id, { ended_at: Date.now() }); jobs.queue(id); }
      return [202, jobs.status(store.get(id))];
    }],
    ['GET', '/summary', ALL, ({ id }) => { const m = need(id); return { status: jobs.status(m), summary: summaryOf(m) }; }],
    ['PATCH', '/summary', LEAD, async ({ req, id }) => {
      const b = await body(req), m = need(id), s = m.summary && JSON.parse(m.summary);
      if (jobs.busy(id)) fail(409, 'busy', 'The summary is being written. Wait until it is ready.');
      if (!s) fail(409, 'not-ready', 'There is no summary yet.');
      if (!b.th && !b.en) fail(422, 'bad-value', 'Nothing to save.');
      for (const l of ['th', 'en']) if (b[l] !== undefined) {
        if (!b[l] || typeof b[l] !== 'object') fail(422, 'bad-value', 'Check the summary.');
        if (b[l].overview !== undefined) s[l].overview = str(b[l].overview, 4000, 'overview');
        for (const k of ['points', 'decisions', 'next']) if (b[l][k] !== undefined) s[l][k] = strs(b[l][k], 50, 2000, 'summary');
      }
      jobs.mark(id, { summary: JSON.stringify(s), edited: 1 });
      const now = store.get(id);
      return { status: jobs.status(now), summary: summaryOf(now) };
    }],
    // For the minutes of a shareholders' meeting: questions and answers, by agenda item (see the other part). Nothing is kept here.
    ['POST', '/discussion', LEAD, async ({ req, id }) => {
      const b = await body(req), m = need(id), name = (v) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, 300), began = m.started_at || 0;
      const items = (Array.isArray(b.items) ? b.items : []).slice(0, 100).map((i) => ({ id: Number(i?.id), seq: Number(i?.seq), th: name(i?.th), en: name(i?.en), closed: Number(i?.closed) || 0 })).filter((i) => Number.isInteger(i.id) && Number.isInteger(i.seq));
      const people = (Array.isArray(b.people) ? b.people : []).slice(0, 300).map((p) => ({ th: name(p?.th), en: name(p?.en) }));
      return { items: await discussion(models, { items, people, chair: (Array.isArray(b.chair) ? b.chair : []).slice(0, 4).map(name), lines: store.spoken(id).map((l) => ({ at: began + l.at * 1000, speaker: l.speaker, text: l.text })) }) };
    }],
    ['GET', '/summary\\.(?<kind>pdf|docx?|txt)', ALL, async ({ res, id, kind, query }) => {
      const m = need(id), summary = summaryOf(m) || fail(409, 'not-ready', 'There is no summary yet.');
      const lang = query.get('lang') === 'en' ? 'en' : 'th', lines = store.spoken(id);
      const d = { title: m.title, lang, summary: summary[lang], long: summary.long, startedAt: m.started_at, timeZone, logo: await readFile(logo).catch(() => null),
        seconds: m.source === 'recording' ? m.seconds : m.ended_at && m.started_at ? (m.ended_at - m.started_at) / 1000 : null,
        people: [...new Set(lines.map((l) => l.speaker).filter(Boolean))], transcript: query.get('transcript') === '1' ? lines : null };
      const [type, ext, data] = kind === 'pdf' && pageFonts ? ['text/html; charset=utf-8', 'pdf', Buffer.from(toHtml(d, await pageFonts()), 'utf8')] : kind === 'pdf' ? ['application/pdf', 'pdf', await exportPdf(d, { browser }).catch((e) => { if (e.code === 'no-browser') fail(501, 'no-browser', 'This server has no Chrome or Edge to make PDF files.'); throw e; })]
        : kind === 'txt' ? ['text/plain; charset=utf-8', 'txt', exportText(d)]
          : ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'docx', exportWord(d)];
      const name = fileName(m.title, lang, ext);
      res.writeHead(200, { ...SAFE, 'Content-Type': type, 'Content-Length': data.length,
        'Content-Disposition': `attachment; filename="summary.${ext}"; filename*=UTF-8''${encodeURIComponent(name).replace(/['()*]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase())}` });
      res.end(data);
    }],
  ].map(([method, path, who, fn]) => ({ method, re: new RegExp(`^${path}$`), who, fn }));

  // ---------------------------------------------------------------- one request
  async function answer(req, res, path, query) {
    // Only under a name we know, and only from our own pages: another site open in the same browser cannot use this server.
    const host = String(req.headers.host || '').toLowerCase(), plain = host.replace(/:\d+$/, '');
    if (!known.has(plain)) fail(403, 'bad-host', 'This address is not allowed.');
    if (req.headers.origin !== undefined) {
      let from;
      try { from = new URL(req.headers.origin); } catch { fail(403, 'bad-origin', 'This page is not allowed.'); }
      if (from.host !== host && !hosts.some((h) => h.toLowerCase() === from.hostname)) fail(403, 'bad-origin', 'This page is not allowed.');
    }
    if (path === '/health') { if (req.method !== 'GET') fail(405, 'bad-method', 'Use GET.'); return json(res, 200, await models.health()); }

    const file = path.match(/^\/client\/([a-z0-9-]+(?:\.[a-z0-9-]+)*)$/i)?.[1];
    if (file) {
      if (!['GET', 'HEAD'].includes(req.method)) fail(405, 'bad-method', 'Use GET.');
      const type = TYPES[extname(file)] || fail(404, 'not-found', 'Not found.');
      const data = await readFile(join(CLIENT, file)).catch(() => fail(404, 'not-found', 'Not found.'));
      res.writeHead(200, { ...SAFE, 'Content-Type': type, 'Content-Length': data.length, 'Cache-Control': 'no-cache' });
      return res.end(req.method === 'HEAD' ? undefined : data);
    }

    const [, id, rest] = path.match(/^\/meetings\/([A-Za-z0-9_-]{1,80})(\/.*)?$/) || fail(404, 'not-found', 'Not found.');
    const who = readToken(secret, req.headers.authorization?.match(/^Bearer (\S+)$/i)?.[1] ?? query.get('token'));
    if (typeof who === 'string') fail(401, who, who === 'expired' ? 'Your access has run out. Join the meeting again.' : 'You are not signed in to this meeting.');
    if (who.m !== id) fail(403, 'other-meeting', 'This is not your meeting.');
    const hits = routes.map((r) => [r, r.re.exec(rest || '')]).filter(([, m]) => m);
    if (!hits.length) fail(404, 'not-found', 'Not found.');
    const [route, match] = hits.find(([r]) => r.method === req.method) || fail(405, 'bad-method', 'That cannot be done here.');
    if (!route.who.includes(who.r)) fail(403, 'not-allowed', 'Only the host can do this.');
    const out = await route.fn({ req, res, id, who, query, ...match.groups });
    if (out !== undefined) Array.isArray(out) ? json(res, out[0], out[1]) : json(res, 200, out);
  }

  /** true when the request was for the add-on. */
  async function handle(req, res) {
    const cut = req.url.indexOf('?'), full = cut < 0 ? req.url : req.url.slice(0, cut);
    if (full !== base && !full.startsWith(base + '/')) return false;
    try { await answer(req, res, full.slice(base.length), new URLSearchParams(cut < 0 ? '' : req.url.slice(cut + 1))); } catch (e) {
      const known = e instanceof HttpError, off = e.code === 'speech-off' || e.code === 'llm-off';
      if (!known && !off && !req.destroyed) log(e.stack || e.message);
      if (res.headersSent || res.destroyed) { res.destroy(); return true; }
      if (!req.complete) {
        // Not everything was read. Let the rest go by for a moment first: a browser that is still sending does not see an answer.
        res.setHeader('Connection', 'close');
        await new Promise((ok) => { const t = setTimeout(ok, 3000); for (const ev of ['end', 'close', 'error']) req.once(ev, () => { clearTimeout(t); ok(); }); req.resume(); });
        if (res.destroyed) return true;
      }
      json(res, known ? e.status : off ? 503 : 500, { error: known || off ? e.code : 'failed', message: known ? e.message : off ? 'The speech model is not running.' : 'Something went wrong on the server.' });
    }
    return true;
  }

  jobs.start();
  return {
    handle,
    token: (claims) => makeToken(secret, claims),
    close() { clearInterval(beat); jobs.close(); for (const set of streams.values()) for (const res of set) res.end(); store.close(); },
  };
}

