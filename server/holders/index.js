// Shareholders’ meetings: what can be asked, by whom, and the answers. It runs in the visitor’s browser, see local/index.js.
//
// Who may vote. A shareholder has a personal link. Opening it only asks to be let in: the host checks who it is, and from then on that person’s
// own pass, and no other, votes for those shares. The host can enter a paper vote, and the record says so. Nobody sees how others vote.
import { Buffer } from '../../local/node/buffer.js';
import { setTimeout, setImmediate, clearTimeout } from '../../local/node/timers.js';
import { readFile } from '../../local/node/fs.js';
import { randomBytes } from '../../local/node/crypto.js';
import { extname, join, resolve } from '../../local/node/path.js';
import { fileURLToPath } from '../../local/node/url.js';
import { makeToken, readToken } from './token.js';
import { ROLES, openStore, running, same, voting } from '../../local/sh-store.js';
import { AGENDA, SPECIAL, THRESHOLDS, counts, nameList, plainName } from './rules.js';
import { KINDS, paper, paperPage, print } from './papers.js';

const CLIENT = '/client/', LOGO = '';
const TYPES = { '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png' };
const JSON_MAX = 1024 * 1024, HOLDERS_MAX = 5000, SHARES_MAX = 1e14;      // up to here every count and every test of a majority is exact
const SAFE = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' };
const CHOICES = ['for', 'against', 'abstain', 'void'], CHECKS = ['video', 'login', 'paper'];

class HttpError extends Error { constructor(status, code, msg) { super(msg); this.status = status; this.code = code; } }
const fail = (status, code, msg) => { throw new HttpError(status, code, msg); };

/** One pasted line: a name, then the shares. A tab, a semicolon or ", " between them settles it; otherwise only one reading may fit. */
export function readLine(l) {
  if (l.length > 300) return null;                 // nobody has such a name, and looking for the number in it would take long
  const n = String.raw`\d{1,3}(?:,\d{3})+|\d+`, clean = (x) => { const c = x.trim().replace(/^"|"$/g, '').trim(); return /\p{L}/u.test(c) ? c : ''; };
  const sure = l.match(new RegExp(`^(.*)[\\t;]\\s*(${n})$`)) || l.match(new RegExp(`^(.*),\\s+(${n})$`));
  if (sure) return clean(sure[1]) ? { name: clean(sure[1]), shares: sure[2] } : null;
  const ways = [`^(.*\\S)\\s+(${n})$`, '^(.*),(\\d+)$', '^(.*?),(\\d{1,3}(?:,\\d{3})+)$'].map((r) => l.match(new RegExp(r))).filter((m) => m && clean(m[1])).map((m) => ({ name: clean(m[1]), shares: m[2] }));
  if (!ways.length) return null;
  return ways.some((w) => w.name !== ways[0].name || w.shares !== ways[0].shares) ? { unsure: true } : ways[0];
}

/**
 * dir        folder for the database
 * secret     shared with the site’s server, for the passes
 * hosts      other host names this server is reached by; this computer's own names are always allowed
 * logo       PNG for the papers
 * timeZone   for days and times
 * onSecret   async (meetingId) => …   called when a meeting is made secret. Then nothing may listen any more: stop the recording and the AI transcript,
 *            and delete what was written down so far. If it fails it is called again, every `retryMs` and after a restart, until it succeeds
 * link       (meetingId) => the address of the meeting, as it is written in the notice
 * store      a store of your own, with the same functions as openStore() in store.js gives: then `dir` is not needed
 * pageStyle  async () => the style sheet of the papers. With it, nothing is printed here: the answer to "….pdf" is the finished page (text/html), and the browser part prints it
 */
export function createShareholders({ dir, store: own = null, pageStyle = null, secret, basePath = '/sh', logo = LOGO, hosts = [], timeZone = 'Asia/Bangkok', link = () => '', onSecret = () => {}, retryMs = 30000, slowMs = 20000, browser, now = Date.now, log = (m) => console.error('shareholders:', m) } = {}) {
  if (!dir && !own) throw new Error('createShareholders needs a folder: dir.');
  if (typeof secret !== 'string' || secret.length < 16) throw new Error('createShareholders needs a secret of at least 16 characters.');
  const base = '/' + basePath.replace(/^\/+|\/+$/g, ''), store = own || openStore(dir, { now, timeZone });
  const known = new Set(['127.0.0.1', 'localhost', '[::1]', ...hosts.map((h) => h.toLowerCase())]);

  // ---------------------------------------------------------------- the state, worked out once for each change
  const boot = randomBytes(6).toString('hex'), turn = new Map(), kept = new Map();
  const version = (id) => `${boot}.${turn.get(id) || 0}.${new Date(now()).toISOString().slice(0, 13)}`;      // the hour too: the checklist looks at today's date
  const changed = (id) => { turn.set(id, (turn.get(id) || 0) + 1); kept.delete(id); };
  function load(id) {
    const v = version(id); let k = kept.get(id);
    if (k?.v !== v) { const s = store.state(id) || fail(404, 'no-meeting', 'This is not a shareholders’ meeting.'); kept.set(id, k = { v, s }); }
    return k.s;
  }
  /** Tell the site that a meeting is secret, until that has worked. */
  let closed = false; const again = new Map();
  async function hush(id) {
    clearTimeout(again.get(id)); again.delete(id);
    try { await onSecret(id); if (!closed && store.raw(id)) { store.set(id, { hush: 0 }); changed(id); } }
    catch (e) { log(`onSecret ${id}: ${e.message}. It is tried again.`); if (!closed) again.set(id, setTimeout(() => { if (!closed && store.raw(id)?.hush) hush(id); }, retryMs).unref()); }
  }
  setImmediate(() => { if (!closed) for (const id of store.hushed()) hush(id); });
  /** While something from before is still to be deleted, the meeting stays, and stays secret: otherwise nobody would delete it any more. */
  const owed = (id) => { if (store.raw(id)?.hush) fail(409, 'hush', 'What was written down before this meeting became secret could not be deleted yet. Try again in a moment.'); };

  /** For everything that changes something: as it is in the database at this moment, also when two requests come in one packet. */
  const fresh = (id) => { kept.delete(id); return load(id); };
  const mineOf = (s, who) => (who.u ? s.holders.filter((h) => h.user === who.u || h.waiting?.user === who.u) : []);

  /** The host sees everything except how people vote. */
  function forHost(s, who, v) {
    return { v, role: 'host', ...s, holders: s.holders.map(({ code, seat, user, waiting, meeting, leaving, ...h }) => ({ ...h, own: !!user, me: !!who.u && user === who.u, waiting: waiting ? { name: waiting.name, mode: waiting.mode, at: waiting.at } : null })) };
  }
  /** A shareholder sees the agenda, the results, who sits in the room, and their own shares. Not the list of shareholders, and not who holds how much:
      so no running totals either, because they change by somebody's shares when that person comes in. */
  function forGuest(s, who, v) {
    const { agm: a } = s, mine = mineOf(s, who), own = new Set(mine.filter((h) => h.user === who.u).map((h) => h.id));
    const agm = Object.fromEntries(['type', 'kind', 'number', 'company_th', 'company_en', 'date', 'status', 'method', 'opened_at', 'closed_at', 'secret_all'].map((k) => [k, a[k]]));
    const items = s.items.map((i) => {
      const o = Object.fromEntries(['id', 'seq', 'key', 'threshold', 'title_en', 'title_th', 'detail_en', 'detail_th', 'law', 'status', 'method', 'round', 'closed_at', 'secret'].map((k) => [k, i[k]]));
      if (running(i)) { const can = i.voters.filter((x) => !x.barred); Object.assign(o, { count: { voted: can.filter((x) => i.voted.includes(x.id)).length, total: can.length }, voted: i.voted.filter((x) => own.has(x)), voters: i.voters.filter((x) => own.has(x.id)) }); }
      if (i.result) { const { threshold, votes: v, passed, casting, tie, method, secret, barred } = i.result; o.result = { threshold, votes: { for: v.for, against: v.against, abstain: v.abstain }, passed, casting, tie, method, secret, barred: barred.filter((b) => own.has(b.id)), ...(threshold === 'majority' ? { base: v.for + v.against } : {}) }; }
      return o;
    });
    return { v, role: 'guest', meeting: s.meeting, agm, items, quorum: { met: s.quorum.met, recalled: s.quorum.recalled },
      board: s.board.map(({ holder_id, ...x }) => ({ ...x, holder_id: own.has(holder_id) ? holder_id : null })),
      floor: s.holders.filter((h) => h.mode && !own.has(h.id) && !s.board.some((b) => b.holder_id === h.id && h.mode === 'self')).map((h) => ({ name_th: h.name_th, name_en: h.name_en, mode: h.mode, proxy_name: h.proxy_name })),
      holders: mine.map((h) => ({ id: h.id, name_th: h.name_th, name_en: h.name_en, shares: h.shares, mode: h.user === who.u ? h.mode : null, proxy_name: h.user === who.u ? h.proxy_name : h.waiting.name, proxy_deposited: h.proxy_deposited, unpaid: h.unpaid, me: h.user === who.u, waiting: h.user === who.u ? null : { mode: h.waiting.mode } })) };
  }
  const answerTo = (id, who) => { const s = load(id); return who.r === 'guest' ? forGuest(s, who, version(id)) : forHost(s, who, version(id)); };

  // ---------------------------------------------------------------- reading and answering
  const json = (res, status, data) => { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', ...SAFE }); res.end(JSON.stringify(data)); };
  async function body(req) {
    if (Number(req.headers['content-length']) > JSON_MAX) fail(413, 'too-big', 'That is too much at once.');
    const parts = [], late = setTimeout(() => req.destroy(), slowMs);
    let size = 0, b;
    try { for await (const c of req.iterator({ destroyOnReturn: false })) { size += c.length; if (size > JSON_MAX) fail(413, 'too-big', 'That is too much at once.'); parts.push(c); } } finally { clearTimeout(late); }
    try { b = JSON.parse(Buffer.concat(parts).toString('utf8') || '{}'); } catch { fail(400, 'bad-json', 'The request could not be read.'); }
    return b && typeof b === 'object' && !Array.isArray(b) ? b : fail(400, 'bad-json', 'The request could not be read.');
  }
  const text = (v, n = 400) => String(v ?? '').replace(/[^\S\n]+/g, ' ').trim().slice(0, n);
  const need = (v, n, code, msg) => text(v, n).replace(/\s+/g, ' ') || fail(422, code, msg);
  const count = (v, msg = 'Enter a whole number.') => { const n = Number(String(v ?? '').replace(/,/g, '')); return Number.isSafeInteger(n) && n >= 0 && n <= SHARES_MAX ? n : fail(422, 'bad-number', msg); };
  const date = (v) => (!v ? null : /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) ? v : fail(422, 'bad-date', 'That date is not valid.'));
  const time = (v) => { const n = new Date(v).getTime(); return n > 0 ? n : fail(422, 'bad-date', 'That date is not valid.'); };
  const editable = (s) => { if (s.agm.status === 'closed') fail(409, 'closed', 'This meeting is closed. Its record can no longer change.'); };
  const holderOf = (s, hid) => s.holders.find((h) => h.id === Number(hid)) || fail(404, 'no-holder', 'There is no such shareholder.');
  const itemOf = (s, iid) => s.items.find((i) => i.id === Number(iid)) || fail(404, 'no-item', 'There is no such agenda item.');
  // The quorum was counted when the meeting was opened. From then on the list and the total stay as they are.
  const listFixed = (s) => { if (s.agm.status !== 'preparing') fail(409, 'list-fixed', 'The meeting is open, so the shareholder list is fixed.'); };
  const seatsFixed = (s) => { if (s.items.some(running)) fail(409, 'vote-open', 'Close the open vote before changing who is here.'); };
  // Once the meeting is open the agenda is the one in the notice: only matters in the notice can be voted on (CCC 1175, PLCA 101).
  const sameRound = (b, i) => { if (Number(b.round) !== i.round) fail(409, 'other-round', 'This vote has started again. Please look at the screen once more.'); };
  const agendaFixed = (s) => { if (s.agm.status === 'open') fail(409, 'agenda-fixed', 'The meeting is open, so the agenda stays as it is in the notice.'); };

  const TEXTS = ['backup', 'company_th', 'company_en', 'reg_no', 'address_th', 'address_en', 'poll_by'], DATES = ['fy_end', 'last_ordinary', 'first_on', 'board_on', 'notice_on', 'publish_on', 'accounts_on'];
  const FLAGS = ['online', 'secret', 'secret_vote', 'secret_ok', 'recalled', 'by_holders', 'elect_simple'];
  const holderFields = (b, partial) => {
    const f = {};
    if (!partial || 'name' in b) { const n = need(b.name, 200, 'no-name', 'Enter the shareholder’s name.'); f[/[\u0E00-\u0E7F]/.test(n) ? 'name_th' : 'name_en'] = n; }
    for (const k of ['name_th', 'name_en']) if (k in b) f[k] = text(b[k], 200);
    if (partial && 'name_th' in f && 'name_en' in f && !f.name_th && !f.name_en) fail(422, 'no-name', 'Enter the shareholder’s name.');
    if (!partial || 'shares' in b) f.shares = count(b.shares, 'Shares must be a whole number.') || fail(422, 'no-shares', 'Enter the number of shares.');
    if ('unpaid' in b) f.unpaid = b.unpaid ? 1 : 0;
    return f;
  };
  const itemFields = (b, partial) => {
    const f = {};
    for (const k of ['title_en', 'title_th']) if (k in b) f[k] = text(b[k], 300);
    for (const k of ['detail_en', 'detail_th']) if (k in b) f[k] = text(b[k], 3000);
    if (!partial && !f.title_en && !f.title_th) fail(422, 'no-item-title', 'Write the agenda item.');
    if ('threshold' in b) f.threshold = THRESHOLDS.includes(b.threshold) ? b.threshold : fail(422, 'bad-threshold', 'Unknown kind of resolution.');
    if ('election' in b) f.election = b.election ? 1 : 0;
    if ('conflicts' in b) f.conflicts = JSON.stringify((Array.isArray(b.conflicts) ? b.conflicts : []).map(Number).filter(Number.isInteger).slice(0, HOLDERS_MAX));
    return f;
  };

  // ---------------------------------------------------------------- what can be asked:  method, path, who, answer
  // A function that changes something returns nothing: then everybody's state is worked out again and the new one is the answer.
  const ALL = ['host', 'guest', 'server'], LEAD = ['host', 'server'];
  const routes = [
    // the site’s server announces the meeting, and later whether it is being recorded.
    ['PUT', '', LEAD, async ({ req, id }) => {
      const b = await body(req), a = store.raw(id), f = {};
      if (a?.status === 'closed') fail(409, 'closed', 'This meeting is closed. Its record can no longer change.');
      if ('title' in b) f.title = text(b.title, 300);
      if ('startsAt' in b) f.starts_at = time(b.startsAt);
      if ('minutes' in b) f.minutes = Math.min(1440, count(b.minutes) || 90);
      for (const k of ['recording', 'recorded']) if (k in b) f[k] = b[k] && !a?.secret ? 1 : 0;
      if (a) return store.set(id, f);
      const type = b.type === 'public' ? 'public' : 'private', kind = b.kind === 'extraordinary' ? 'extraordinary' : 'ordinary', company = need(b.company, 200, 'no-company', 'Enter the company’s name.'), thai = /[\u0E00-\u0E7F]/.test(company);
      store.whole(() => {
        store.create(id, { starts_at: now(), ...f, title: f.title || company, type, kind, company_th: thai ? company : '', company_en: thai ? '' : company, method: type === 'public' ? 'poll' : 'hands' });
        store.addItems(id, kind === 'ordinary' ? AGENDA[type] : AGENDA[type].filter((i) => ['minutes', 'other'].includes(i.key)));
      });
    }],
    ['GET', '', ALL, ({ id, who, query, res }) => { if (query.get('v') === version(id) && kept.has(id)) { res.writeHead(204, SAFE); res.end(); return undefined; } return answerTo(id, who); }, true],
    ['DELETE', '', LEAD, async ({ id }) => { if (store.raw(id)?.hush) { await hush(id); owed(id); } if (!store.remove(id)) fail(404, 'no-meeting', 'This is not a shareholders’ meeting.'); changed(id); return { ok: true }; }, true],
    ['PATCH', '', LEAD, async ({ req, id }) => {
      const b = await body(req), s = fresh(id), a = s.agm, f = {};
      editable(s);
      for (const k of TEXTS) if (k in b) f[k] = text(b[k]);
      for (const k of DATES) if (k in b) f[k] = date(b[k]);
      for (const k of ['capital', 'total_shares', 'number']) if (k in b) f[k] = count(b[k]);
      for (const k of FLAGS) if (k in b) f[k] = b[k] ? 1 : 0;
      if ('type' in b) f.type = b.type === 'public' ? 'public' : 'private';
      if ('kind' in b) f.kind = b.kind === 'extraordinary' ? 'extraordinary' : 'ordinary';
      if ('notice_by' in b) f.notice_by = ['post', 'hand', 'email'].includes(b.notice_by) ? b.notice_by : 'post';
      if ('method' in b) f.method = b.method === 'poll' ? 'poll' : 'hands';
      if ((f.type || a.type) === 'public') f.method = 'poll';
      if ('poll_basis' in b) f.poll_basis = ['articles', 'request'].includes(b.poll_basis) ? b.poll_basis : '';
      if ('board' in b) {
        const list = (Array.isArray(b.board) ? b.board : []).slice(0, 20).map((x) => ({ role: ROLES.includes(x?.role) ? x.role : 'director', name_th: text(x?.name_th, 200), name_en: text(x?.name_en, 200) })).filter((x) => x.name_th || x.name_en);
        for (const one of ['chair', 'secretary']) if (list.filter((x) => x.role === one).length > 1) fail(422, `one-${one}`, one === 'chair' ? 'A meeting has one chair.' : 'A meeting has one secretary.');
        const chair = list.find((x) => x.role === 'chair'), sec = list.find((x) => x.role === 'secretary');
        Object.assign(f, { board: JSON.stringify(list), chair_th: chair?.name_th || '', chair_en: chair?.name_en || '', secretary: sec?.name_en || sec?.name_th || '' });
      }
      const next = { ...a, ...f };
      if (next.secret_vote && next.type === 'private') f.method = 'poll';       // a secret vote is counted by share (CCC 1182)
      // In a public company voting is open unless five shareholders ask and the meeting agrees (PLCA 33 para 5, 102).
      if (next.secret_vote && next.type === 'public' && !(nameList(next.poll_by).length >= 5 && next.secret_ok)) fail(422, 'secret-five', 'Enter the five shareholders who asked for a secret vote, and that the meeting agreed.');
      // How votes count is fixed once a vote has been taken.
      if (['type', 'method', 'poll_basis', 'secret_vote', 'total_shares', 'elect_simple', 'recalled'].some((k) => k in f && String(f[k]) !== String(a[k])) && s.items.some(voting)) fail(409, 'count-fixed', 'Voting has started, so the way votes count is fixed.');
      if (['type', 'total_shares', 'recalled'].some((k) => k in f && String(f[k]) !== String(a[k])) && a.status !== 'preparing') fail(409, 'count-fixed', 'The meeting is open, so the number of shares is fixed.');
      if (f.secret) Object.assign(f, { recording: 0, recorded: 0 });             // a secret meeting is not recorded
      if ('secret' in f && !f.secret && a.secret) owed(id);
      const hide = !!f.secret && !a.secret;
      store.whole(() => { store.set(id, hide ? { ...f, hush: 1 } : f); if (hide) store.forgetTalk(id); });
      changed(id);                                      // known to everybody before anything else is asked
      if (f.secret) { store.scrub(); await hush(id); }
    }],

    // ---- shareholders
    ['POST', '/holders', LEAD, async ({ req, id }) => {
      const b = await body(req), s = fresh(id);
      editable(s); listFixed(s);
      let rows;
      if (typeof b.paste === 'string') {
        const lines = b.paste.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
        if (!lines.length) fail(422, 'paste-empty', 'Paste at least one shareholder.');
        if (s.holders.length + lines.length > HOLDERS_MAX) fail(422, 'too-many', `A meeting can have ${HOLDERS_MAX.toLocaleString('en-US')} shareholders at most.`);
        rows = lines.map((l, i) => { const m = readLine(l); if (!m) fail(422, 'paste-line', `Line ${i + 1} needs a name and a number of shares.`); if (m.unsure) fail(422, 'paste-unsure', `Line ${i + 1} can be read two ways. Put a semicolon between the name and the shares.`); return holderFields(m, false); });
      } else rows = [holderFields(b, false)];
      if (s.holders.length + rows.length > HOLDERS_MAX) fail(422, 'too-many', `A meeting can have ${HOLDERS_MAX.toLocaleString('en-US')} shareholders at most.`);
      store.whole(() => rows.forEach((f) => store.addHolder(id, f)));
    }],
    ['PATCH', '/holders/(?<hid>\\d+)', LEAD, async ({ req, id, hid }) => {
      const b = await body(req), s = fresh(id), h = holderOf(s, hid), f = holderFields(b, true);
      editable(s);
      if (Object.keys(f).some((k) => k !== 'unpaid' && String(f[k]) !== String(h[k]))) listFixed(s);
      if ('unpaid' in f && f.unpaid !== h.unpaid && s.items.some(voting)) fail(409, 'list-fixed', 'Voting has started, so the shareholder list is fixed.');
      store.setHolder(h.id, f);
    }],
    ['DELETE', '/holders/(?<hid>\\d+)', LEAD, ({ id, hid }) => { const s = fresh(id); editable(s); listFixed(s); store.whole(() => store.dropHolder(id, holderOf(s, hid).id)); }],
    // Personal links. They are secrets, so they are not part of the state.
    ['GET', '/codes', LEAD, ({ id }) => { load(id); return { codes: store.codes(id) }; }, true],
    ['POST', '/holders/(?<hid>\\d+)/code', LEAD, ({ id, hid }) => { const s = fresh(id); editable(s); store.newCode(holderOf(s, hid).id); }],

    // ---- coming in
    /** With a personal link. First only the code: whose shares are these? Then with `mode`: let me in as this shareholder, or as their proxy. */
    ['POST', '/claim', ALL, async ({ req, id, who }) => {
      const b = await body(req), s = fresh(id), h = s.holders.find((x) => x.id === store.byCode(id, b.code));
      if (!h) fail(404, 'bad-link', 'This personal link is not valid. Ask the host for a new one.');
      if (s.agm.status === 'closed') fail(409, 'closed', 'The meeting is closed.');
      if (!who.u) fail(403, 'no-user', 'Join the meeting first.');
      const info = { holder: { id: h.id, name_th: h.name_th, name_en: h.name_en, shares: h.shares } };
      // Back again while the vote they left is still open: they have not gone after all.
      if (h.user === who.u) { if (h.leaving) { store.setHolder(h.id, { leaving: null }); changed(id); } return { ...info, status: 'in' }; }
      // The browser that was let in before, after a reload or a lost connection.
      if (b.seat && h.seat && same(store.hash(b.seat), h.seat) && h.last_mode && !(s.items.some(running) && !h.mode)) {
        if (h.mode) store.setHolder(h.id, { user: who.u, leaving: null });
        else store.whole(() => store.seat(id, h, { mode: h.last_mode, user: who.u, seatKey: h.seat, proxy_deposited: h.proxy_deposited }));
        changed(id);
        return { ...info, status: 'in' };
      }
      if (h.waiting?.user === who.u && !b.mode) return { ...info, status: 'waiting' };
      if (!['self', 'proxy'].includes(b.mode)) return { ...info, status: 'new', taken: !!h.user };
      const seat = randomBytes(24).toString('base64url'), name = b.mode === 'proxy' ? need(b.name || who.n, 200, 'no-name', 'Enter your name.') : who.n;
      store.setHolder(h.id, { waiting: JSON.stringify({ user: who.u, name, mode: b.mode, seat: store.hash(seat), at: now() }) });
      changed(id);
      return { ...info, status: 'waiting', seat };
    }, true],
    /** The host has seen who it is. `at` says which request was looked at: a newer one is not let in by mistake. */
    ['POST', '/holders/(?<hid>\\d+)/admit', LEAD, async ({ req, id, hid }) => {
      const b = await body(req), s = fresh(id), h = holderOf(s, hid), w = h.waiting;
      editable(s); seatsFixed(s);
      if (!w || w.at !== b.at) fail(409, 'changed', 'Somebody else is asking now. Please look again.');
      if (!CHECKS.includes(b.id_check)) fail(422, 'no-check', 'Say how you checked who it is.');
      store.whole(() => store.seat(id, h, { mode: w.mode, proxy_name: w.name, proxy_deposited: !!b.proxy_deposited, id_check: b.id_check, user: w.user, seatKey: w.seat }));
    }],
    ['POST', '/holders/(?<hid>\\d+)/refuse', LEAD, async ({ req, id, hid }) => { const b = await body(req), h = holderOf(fresh(id), hid); if (h.waiting?.at !== b.at) fail(409, 'changed', 'Somebody else is asking now. Please look again.'); store.setHolder(h.id, { waiting: null }); }],
    /** Set by hand: somebody in the same room, on the phone, or somebody the host votes for as proxy (`mine`). */
    ['POST', '/holders/(?<hid>\\d+)/here', LEAD, async ({ req, id, who, hid }) => {
      const b = await body(req), s = fresh(id), h = holderOf(s, hid), mode = ['self', 'proxy'].includes(b.mode) ? b.mode : null;
      editable(s); seatsFixed(s);
      const proxy_name = mode === 'proxy' ? need(b.proxy_name ?? h.proxy_name, 200, 'no-proxy', 'Enter the proxy’s name.') : '';
      const mine = mode === 'proxy' && who.u && who.r === 'host' && plainName(proxy_name) === plainName(who.n);
      // Correcting how somebody came does not take their own screen away.
      const stays = mode && h.mode === mode && (mode === 'self' || plainName(proxy_name) === plainName(h.proxy_name));
      store.whole(() => store.seat(id, h, { mode, proxy_name, proxy_deposited: !!b.proxy_deposited, id_check: mode ? (CHECKS.includes(b.id_check) ? b.id_check : '') : h.id_check, user: mine ? who.u : stays ? h.user : null, seatKey: stays ? h.seat : null }));
      // Sent away by the host, not just gone from the call: whoever comes back is checked again.
      if (!mode) store.setHolder(h.id, { seat: null });
    }],
    /** the site’s server: this person has left the call, or, after the site was started again, everybody has (`all`, except those in `but`). During a vote that waits until the vote is closed, so the count does not change under it. */
    ['POST', '/left', ['server'], async ({ req, id }) => {
      const b = await body(req), s = fresh(id), but = Array.isArray(b.but) ? b.but.map(String) : [], is = (u) => !!u && (b.all === true ? !but.includes(u) : !!b.user && u === String(b.user)), gone = s.holders.filter((h) => is(h.user)), asked = s.holders.filter((h) => is(h.waiting?.user));
      if (s.agm.status === 'closed' || (!gone.length && !asked.length)) return { ok: true };
      store.whole(() => { asked.forEach((h) => store.setHolder(h.id, { waiting: null })); gone.forEach((h) => (s.items.some(running) ? store.setHolder(h.id, { leaving: now() }) : store.seat(id, h, { mode: null }))); });
      changed(id);
      return { ok: true };
    }, true],

    // ---- agenda
    ['GET', '/templates', LEAD, ({ id }) => { const { type } = load(id).agm; return { agenda: AGENDA[type], special: SPECIAL[type] }; }, true],
    ['POST', '/items', LEAD, async ({ req, id }) => {
      const b = await body(req), s = fresh(id);
      editable(s); agendaFixed(s);
      if (s.items.length >= 100) fail(422, 'too-many', 'An agenda can have 100 items at most.');
      const tpl = b.key ? [...AGENDA[s.agm.type], ...SPECIAL[s.agm.type]].find((i) => i.key === b.key) : null;
      store.whole(() => {
        const [iid] = store.addItems(id, [tpl ? { ...tpl, ...itemFields(b, true) } : itemFields(b, false)]), other = s.items.find((i) => i.key === 'other');
        // New business goes before "Other business".
        if (other) { for (const x of s.items.filter((i) => i.seq >= other.seq)) store.setItem(x.id, { seq: x.seq + 1 }); store.setItem(iid, { seq: other.seq }); }
      });
    }],
    ['PATCH', '/items/(?<iid>\\d+)', LEAD, async ({ req, id, iid }) => {
      const b = await body(req), s = fresh(id), i = itemOf(s, iid), f = itemFields(b, true);
      editable(s);
      if (i.status !== 'waiting') fail(409, 'item-started', 'Voting on this item has started.');
      // Who has a special interest may still come up in the meeting; the matter itself may not change.
      if (b.move || ['title_en', 'title_th', 'detail_en', 'detail_th', 'threshold', 'election'].some((k) => k in f && String(f[k]) !== String(i[k]))) agendaFixed(s);
      store.whole(() => {
        store.setItem(i.id, f);
        const to = b.move ? s.items[s.items.indexOf(i) + (b.move === 'up' ? -1 : 1)] : null;
        if (to) { store.setItem(i.id, { seq: to.seq }); store.setItem(to.id, { seq: i.seq }); }
      });
    }],
    ['DELETE', '/items/(?<iid>\\d+)', LEAD, ({ id, iid }) => {
      const s = fresh(id), i = itemOf(s, iid);
      editable(s); agendaFixed(s);
      if (i.status !== 'waiting') fail(409, 'item-started', 'Voting on this item has started.');
      store.whole(() => { store.dropItem(i.id); s.items.filter((x) => x.id !== i.id).forEach((x, n) => store.setItem(x.id, { seq: n + 1 })); });
    }],

    // ---- running the meeting
    ['POST', '/open', LEAD, ({ id }) => {
      const s = fresh(id);
      editable(s);
      if (s.agm.status === 'open') return;
      if (!s.agm.total_shares && !s.agm.recalled) fail(409, 'no-total', 'Enter the company’s total number of shares first.');
      const listed = s.holders.reduce((n, h) => n + h.shares, 0);
      if (listed > (s.agm.total_shares || SHARES_MAX)) fail(409, 'over-total', 'The shareholder list has more shares than the company. Correct the list or the total first.');
      if (!s.quorum.met) fail(409, 'no-quorum', 'There is no quorum yet.');
      const at = now();
      store.whole(() => { store.set(id, { status: 'open', opened_at: at, opening: JSON.stringify(s.quorum) }); store.log(id, 'open', { people: s.quorum.people, shares: s.quorum.shares, total: s.quorum.total }, at); });
    }],
    ['POST', '/close', LEAD, ({ id }) => {
      const s = fresh(id);
      if (s.agm.status === 'closed') return;
      if (s.agm.status !== 'open') fail(409, 'not-open', 'Open the meeting first.');
      store.whole(() => store.closeMeeting(id));
      store.scrub();
    }],
    ['POST', '/note', LEAD, async ({ req, id }) => { const b = await body(req); editable(fresh(id)); store.log(id, 'incident', { text: need(b.text, 500, 'no-text', 'Write what happened.') }); }],
    ['POST', '/items/(?<iid>\\d+)/open', LEAD, ({ id, iid }) => {
      const s = fresh(id), i = itemOf(s, iid), at = now();
      editable(s);
      if (s.agm.status !== 'open') fail(409, 'not-open', 'Open the meeting first.');
      if (!s.quorum.met) fail(409, 'no-quorum', 'There is no quorum, so no resolution can be passed.');
      if (s.items.some(running)) fail(409, 'vote-open', 'Another vote is still open.');
      if (i.status !== 'waiting') fail(409, 'item-done', 'This item is already decided.');
      if (s.agm.type === 'public' && i.election && !s.agm.elect_simple) fail(409, 'cumulative', 'Directors of a public company are elected by cumulative voting unless the Articles say otherwise. This version does not count that.');
      store.whole(() => {
        if (i.threshold === 'ack') { store.setItem(i.id, { status: 'closed', closed_at: at }); store.log(id, 'noted', { seq: i.seq }, at); }
        else { store.setItem(i.id, { status: 'open' }); store.log(id, 'voteOpen', { seq: i.seq }, at); }
      });
    }],
    /** A vote. For your own shares, or those you are proxy for; the host also for a paper ballot (`paper`), which the record shows. */
    ['POST', '/items/(?<iid>\\d+)/ballot', ALL, async ({ req, id, who, iid }) => {
      const b = await body(req), s = fresh(id), i = itemOf(s, iid), h = s.holders.find((x) => x.id === Number(b.holder)), own = !!h && !!who.u && h.user === who.u, paper = !own && !!b.paper && who.r !== 'guest';
      if (!own && !paper) fail(403, 'not-yours', 'You can vote only for your own shares.');
      if (i.status !== 'open') fail(409, 'vote-closed', 'Voting on this item is not open.');
      sameRound(b, i);
      if (h.leaving) fail(409, 'not-here', 'This shareholder is not in the meeting.');
      const v = i.voters.find((x) => x.id === h.id) || fail(409, 'not-here', 'This shareholder is not in the meeting.');
      if (v.barred) fail(409, 'barred', 'This shareholder may not vote on this item.');
      if (!(paper ? CHOICES : CHOICES.slice(0, 3)).includes(b.choice)) fail(422, 'bad-choice', 'Unknown choice.');
      const was = store.ballot(i.id, h.id);
      if (was && (was.by === 'paper') !== paper) fail(409, 'voted', paper ? 'This shareholder has voted on their own screen.' : 'A paper vote was entered for these shares. Speak to the host.');
      store.whole(() => { store.vote(i.id, h.id, b.choice, paper ? 'paper' : who.u); if (paper) store.log(id, 'paper', { seq: i.seq, th: h.name_th, en: h.name_en }); });
    }],
    ['POST', '/items/(?<iid>\\d+)/close', LEAD, async ({ req, id, iid }) => {
      const b = await body(req), i = itemOf(fresh(id), iid);
      if (!running(i)) fail(409, 'vote-closed', 'Voting on this item is not open.');
      sameRound(b, i);
      if (i.status === 'tied' && !['for', 'against'].includes(b.casting)) fail(422, 'no-casting', 'Choose the chair’s casting vote.');
      store.whole(() => store.closeItem(id, i.id, i.status === 'tied' ? b.casting : null));
      store.scrub();
    }],
    // Two shareholders may ask for a poll up to the moment the result of a show of hands is announced (CCC 1190). It replaces that result (CCC 1191).
    ['POST', '/items/(?<iid>\\d+)/poll', LEAD, async ({ req, id, iid }) => {
      const b = await body(req), s = fresh(id), i = itemOf(s, iid);
      editable(s);
      if (s.agm.type !== 'private' || i.result?.method !== 'hands') fail(409, 'no-poll', 'A poll can follow only a show of hands.');
      if (s.agm.status !== 'open' || s.items.some((x) => running(x) || (x.closed_at || 0) > (i.closed_at || 0))) fail(409, 'poll-late', 'It is too late to ask for a poll on this item.');
      const by = [...new Set((Array.isArray(b.by) ? b.by : []).map(Number))].map((x) => s.holders.find((h) => h.id === x && counts(h))).filter(Boolean);
      if (!s.quorum.met) fail(409, 'no-quorum', 'There is no quorum, so no resolution can be passed.');
      if (by.length < 2) fail(422, 'poll-two', 'Choose two shareholders who are in the meeting.');
      store.whole(() => { store.clearBallots(i.id); store.setItem(i.id, { status: 'open', method: 'poll', result: null, closed_at: null, round: i.round + 1 }); store.log(id, 'poll', { seq: i.seq, by: by.map((h) => h.name_th || h.name_en).join(', '), by_en: by.map((h) => h.name_en || h.name_th).join(', ') }); });
    }],

    // ---- papers
    /** Questions and answers for the minutes, one text for each item: typed, or drafted by the AI add-on. Votes never come from here. */
    ['POST', '/talk', LEAD, async ({ req, id }) => {
      const b = await body(req), s = fresh(id);
      if (s.agm.secret) fail(409, 'secret', 'This meeting is secret. Nothing is written from what was said.');
      store.whole(() => { for (const x of Array.isArray(b.items) ? b.items : []) store.setItem(itemOf(s, x.id).id, { talk_th: text(x.th, 6000), talk_en: text(x.en, 6000) }); });
    }],
    /** A paper as it stands. What is sent along (changed words, who signs) is kept, for each paper and language. */
    ['POST', '/papers/(?<kind>notice|proxy|minutes|results)', LEAD, async ({ req, id, who, kind }) => { const { p, o } = paperOf(id, kind, who, await body(req), true); return { ...p, secret: load(id).agm.secret, edits: o.edits, chosen: { logo: o.logo, signer: o.signer, signRole: o.signRole, counter: o.counter } }; }, true],
    ['POST', '/papers/(?<kind>notice|proxy|minutes|results)\\.pdf', LEAD, async ({ req, res, id, who, kind }) => {
      const { p, o } = paperOf(id, kind, who, await body(req), false), image = o.logo ? await readFile(logo).catch(() => null) : null;
      const data = pageStyle ? Buffer.from(paperPage(p, o.lang, image, await pageStyle()), 'utf8') : await print(paperPage(p, o.lang, image), { browser }).catch((e) => { if (e.code === 'no-browser') fail(501, 'no-browser', 'This server has no Chrome or Edge to make PDF files.'); throw e; });
      res.writeHead(200, { ...SAFE, 'Content-Type': pageStyle ? 'text/html; charset=utf-8' : 'application/pdf', 'Content-Length': data.length, 'Content-Disposition': `attachment; filename="${kind}.pdf"; filename*=UTF-8''${encodeURIComponent(p.file).replace(/['()*]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase())}` });
      res.end(data);
    }, true],
  ].map(([method, path, who, fn, plain]) => ({ method, re: new RegExp(`^${path}$`), who, fn, plain }));

  /** What can be chosen or changed on a paper. Only words: counts and results always come from the record. */
  function paperOf(id, kind, who, b, live) {
    const st = fresh(id), lang = b.lang === 'en' ? 'en' : 'th', { lang: _, holder, secret: seen, ...sent } = b, was = store.paper(id, kind, lang), all = { ...was, ...sent, edits: b.reset ? {} : { ...was.edits, ...sent.edits } }, edits = {};
    if (kind === 'proxy' && st.agm.type === 'public') fail(409, 'public-proxy', 'A public company must use the registrar’s proxy form.');
    if (st.agm.secret && b.secret !== 1 && Object.entries(b.edits && typeof b.edits === 'object' ? b.edits : {}).some(([k, v]) => /^q\d+$/.test(k) && v)) fail(409, 'secret', 'This meeting has become secret. Open the paper again before you write what was said.');
    for (const [k, v] of Object.entries(all.edits && typeof all.edits === 'object' ? all.edits : {}).slice(0, 400)) if (/^[a-z]+[\da-z]*$/i.test(k) && v !== null) edits[k] = String(v ?? '').slice(0, 6000);
    const kept = { logo: !!all.logo, signer: text(all.signer, 200), signRole: text(all.signRole, 200), counter: text(all.counter, 200), edits };
    if (live && Object.keys(sent).length) store.savePaper(id, kind, lang, kept);
    const o = { ...kept, lang, holder: Number(holder) || 0, counter: kept.counter || (who.r === 'host' ? who.n : '') };
    return { o: { ...o, counter: kept.counter }, p: paper(kind, st, { ...o, link: link(id), timeZone }, live) };
  }

  // ---------------------------------------------------------------- one request
  async function answer(req, res, path, query) {
    // Only under a name we know, and only from our own pages: another site open in the same browser cannot use this server.
    const host = String(req.headers.host || '').toLowerCase();
    if (!known.has(host.replace(/:\d+$/, ''))) fail(403, 'bad-host', 'This address is not allowed.');
    if (req.headers.origin !== undefined) {
      let from;
      try { from = new URL(req.headers.origin); } catch { fail(403, 'bad-origin', 'This page is not allowed.'); }
      if (from.host !== host && !hosts.some((h) => h.toLowerCase() === from.hostname)) fail(403, 'bad-origin', 'This page is not allowed.');
    }
    const file = path.match(/^\/client\/([a-z0-9-]+(?:\.[a-z0-9-]+)*)$/i)?.[1];
    if (file) {
      if (!['GET', 'HEAD'].includes(req.method)) fail(405, 'bad-method', 'Use GET.');
      const type = TYPES[extname(file)] || fail(404, 'not-found', 'Not found.'), data = await readFile(file.endsWith('.woff2') ? new URL(`./fonts/${file}`, import.meta.url) : join(CLIENT, file)).catch(() => fail(404, 'not-found', 'Not found.'));
      res.writeHead(200, { ...SAFE, 'Content-Type': type, 'Content-Length': data.length, 'Cache-Control': 'no-cache' });
      return res.end(req.method === 'HEAD' ? undefined : data);
    }
    const [, id, rest] = path.match(/^\/meetings\/([A-Za-z0-9_-]{1,80})(\/.*)?$/) || fail(404, 'not-found', 'Not found.');
    const who = readToken(secret, req.headers.authorization?.match(/^Bearer (\S+)$/i)?.[1]);
    if (typeof who === 'string') fail(401, who, who === 'expired' ? 'Your access has run out. Join the meeting again.' : 'You are not signed in to this meeting.');
    if (who.m !== id) fail(403, 'other-meeting', 'This is not your meeting.');
    const hits = routes.map((r) => [r, r.re.exec(rest || '')]).filter(([, m]) => m);
    if (!hits.length) fail(404, 'not-found', 'Not found.');
    const [route, match] = hits.find(([r]) => r.method === req.method) || fail(405, 'bad-method', 'That cannot be done here.');
    if (!route.who.includes(who.r)) fail(403, 'not-allowed', 'Only the host can do this.');
    const out = await route.fn({ req, res, id, who, query, ...match.groups });
    if (route.plain) { if (out !== undefined) json(res, 200, out); return; }
    changed(id);
    json(res, 200, answerTo(id, who));
  }

  /** true when the request was for this add-on. */
  async function handle(req, res) {
    const cut = req.url.indexOf('?'), full = cut < 0 ? req.url : req.url.slice(0, cut);
    if (full !== base && !full.startsWith(base + '/')) return false;
    try { await answer(req, res, full.slice(base.length), new URLSearchParams(cut < 0 ? '' : req.url.slice(cut + 1))); } catch (e) {
      const ours = e instanceof HttpError;
      if (!ours && !req.destroyed) log(e.stack || e.message);
      if (res.headersSent || res.destroyed) { res.destroy(); return true; }
      if (!req.complete) { res.setHeader('Connection', 'close'); req.resume(); }
      json(res, ours ? e.status : 500, { error: ours ? e.code : 'failed', message: ours ? e.message : 'Something went wrong on the server.' });
    }
    return true;
  }

  /** For the site’s own list of shareholders' meetings: one short line for each. */
  const list = () => store.ids().map((id) => {
    const s = load(id), a = s.agm, q = a.status === 'closed' && a.opening ? a.opening : s.quorum, voted = s.items.filter((i) => i.result);
    return { id, title: s.meeting.title, start: s.meeting.start, end: s.meeting.end, company_th: a.company_th, company_en: a.company_en, type: a.type, kind: a.kind, number: a.number, date: a.date, status: a.status, held: !!a.opened_at, secret: !!a.secret,
      todo: s.checklist.filter((c) => c.group === 'before' && ['bad', 'todo', 'warn'].includes(c.state)).length, shares: q.shares, total: q.total, votes: voted.length, passed: voted.filter((i) => i.result.passed).length };
  });

  return { handle, list, kinds: KINDS, token: (claims) => makeToken(secret, claims), close() { closed = true; again.forEach(clearTimeout); store.close(); } };
}

