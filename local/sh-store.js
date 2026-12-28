// The store of the other part/server/store.js on plain objects, for a browser: the same functions, the same rows, the same record code.
// test/local-stores.test.js does the same things to both and compares every answer.
import { createHash, randomBytes } from './node/crypto.js';
import { barredReason, checklist, plainName, quorum, tally, weightOf } from '../server/holders/rules.js';
import { ROLES, boardOf, interested, isSecretVote, running, same, voting } from '../server/holders/record.js';

export { ROLES, boardOf, running, same, voting };
/** Every column and what is in it when nothing was said, in the order of the tables in store.js. */
const NEW = {
  meetings: { id: null, title: '', starts_at: null, minutes: 90, recording: 1, recorded: 0, type: 'private', kind: 'ordinary', number: 1, company_th: '', company_en: '', reg_no: '', address_th: '', address_en: '', capital: 0, total_shares: 0,
    fy_end: null, last_ordinary: null, board_on: null, notice_on: null, notice_by: 'post', publish_on: null, accounts_on: null, first_on: null, method: 'hands', poll_basis: '', poll_by: '', online: 1, backup: '', secret: 0, secret_vote: 0, secret_ok: 0,
    recalled: 0, by_holders: 0, elect_simple: 0, chair_th: '', chair_en: '', secretary: '', board: '[]', status: 'preparing', opened_at: null, closed_at: null, opening: null, seal: null, hush: 0 },
  holders: { id: null, meeting: null, seq: null, name_th: '', name_en: '', shares: 0, unpaid: 0, mode: null, proxy_name: '', proxy_deposited: 0, id_check: '', came_at: null, last_mode: null, left_at: null, code: null, user: null, seat: null, waiting: null, leaving: null },
  items: { id: null, meeting: null, seq: null, key: '', threshold: 'majority', election: 0, title_en: '', title_th: '', detail_en: '', detail_th: '', talk_en: '', talk_th: '', law: '', conflicts: '[]', status: 'waiting', method: null, result: null, closed_at: null, round: 1 }
};
const hash = (s) => createHash('sha256').update(String(s)).digest('base64url');
const bySeq = (a, b) => a.seq - b.seq || a.id - b.id, byId = (a, b) => a.id - b.id;

export function openStore(disk, { now = Date.now, timeZone = 'Asia/Bangkok' } = {}) {
  const T = (t) => 'sh.' + t, of = (t, id) => disk.all(T(t)).filter((x) => x.meeting === id), one = (t, id) => { const x = disk.get(T(t), id); return x && { ...x }; };
  const full = (t, row) => { for (const k of Object.keys(row)) if (!(k in NEW[t])) throw new Error(`${t} has no ${k}.`); return { ...NEW[t], ...row }; };
  const update = (t, id, f) => { const was = disk.get(T(t), id); if (was && Object.keys(f).length) disk.put(T(t), id, full(t, { ...was, ...f })); };
  const add = (t, row) => { const id = disk.next(T(t)); disk.put(T(t), id, full(t, { ...row, id })); return id; };
  const dayOf = (ms) => new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms));
  const whole = (fn) => disk.whole(fn);

  const raw = (id) => one('meetings', id);
  const holdersOf = (id) => of('holders', id).sort(bySeq).map((h) => ({ ...h, name: h.name_en || h.name_th, waiting: h.waiting ? JSON.parse(h.waiting) : null }));
  const itemsOf = (id) => of('items', id).sort(bySeq);
  const cast = (item) => disk.all(T('ballots')).filter((b) => b.item === item).sort((a, b) => a.holder - b.holder), at = (item, holder) => `${item}/${holder}`;
  const ballotsOf = (item) => Object.fromEntries(cast(item).map((b) => [b.holder, b.choice]));
  const log = (id, kind, vars = {}, when = now()) => add2log({ meeting: id, at: when, kind, vars: JSON.stringify(vars) });
  const add2log = (row) => { const id = disk.next(T('log')); disk.put(T('log'), id, { id, ...row }); };
  const logOf = (id) => of('log', id).sort(byId);

  /** A fingerprint of the closed record. Any later change to who came, what was voted or when gives a different one. */
  function sealOf(id) {
    const pick = (list, columns) => list.map((x) => Object.fromEntries(columns.split(', ').map((c) => [c, x[c]]))), items = of('items', id).sort(byId);
    return createHash('sha256').update(JSON.stringify([
      pick([raw(id)], 'type, kind, number, company_th, company_en, starts_at, chair_th, chair_en, secretary, board, recorded, online, total_shares, method, poll_basis, poll_by, secret, secret_vote, recalled, opening, opened_at, closed_at'),
      pick(of('holders', id).sort(byId), 'id, name_th, name_en, shares, unpaid, mode, proxy_name, proxy_deposited, id_check, came_at, last_mode, left_at'),
      pick(items, 'id, seq, key, law, threshold, election, title_th, title_en, detail_th, detail_en, conflicts, status, method, round, result, closed_at'),
      pick(items.flatMap((i) => cast(i.id)), 'item, holder, choice, by'),
      pick(logOf(id), 'at, kind, vars')])).digest('hex');
  }

  /** The whole state, for the host and for the papers. What a shareholder gets is cut out of it in index.js. */
  function state(id) {
    const a = raw(id);
    if (!a) return null;
    const holders = holdersOf(id);
    a.date = dayOf(a.starts_at); a.held = a.opened_at ? dayOf(a.opened_at) : null;
    a.opening = a.opening ? JSON.parse(a.opening) : null;
    const items = itemsOf(id).map(({ meeting, ...i }) => {
      const conflicts = interested(i.conflicts), out = { ...i, conflicts, result: i.result ? JSON.parse(i.result) : null };
      if (running(i)) {
        // While a vote is open the screen learns who has voted, never how.
        out.voted = cast(i.id).map((b) => b.holder);
        out.voters = holders.filter((h) => h.mode).map((h) => ({ id: h.id, barred: barredReason(a.type, i, h, conflicts), votes: weightOf(a.type, i.method || a.method, h) }));
        out.secret = isSecretVote(a, i);
      } else if (i.status === 'closed' && out.result && !out.result.secret) out.ballots = ballotsOf(i.id);      // an open vote is recorded by name; a secret one keeps only the totals
      return out;
    });
    a.sealed = a.seal ? (a.seal === sealOf(id) ? 'ok' : 'broken') : null;
    return { meeting: { id: a.id, title: a.title, start: a.starts_at, end: a.starts_at + a.minutes * 60000 }, agm: { ...a, secret_all: isSecretVote(a) }, board: boardOf(a, holders), holders, items, quorum: quorum(a, holders),
      checklist: checklist(a, holders, items, dayOf(now())), log: logOf(id).sort((x, y) => x.at - y.at || x.id - y.id).map((l) => ({ at: l.at, kind: l.kind, vars: JSON.parse(l.vars) })) };
  }

  /** Seat a shareholder, or let them go. Somebody who leaves stays in the record: who they were, and when they left. */
  function seat(id, h, { mode, proxy_name = h.proxy_name, proxy_deposited = h.proxy_deposited, id_check = h.id_check, user = null, seatKey = null }, when = now()) {
    // Gone before the meeting opened, and back later: they came when they came back.
    const { opened_at } = raw(id), again = h.left_at && (!opened_at || h.left_at < opened_at), was = one('holders', h.id);
    if (mode) update('holders', h.id, { mode, proxy_name: mode === 'proxy' ? proxy_name : '', proxy_deposited: mode === 'proxy' && proxy_deposited ? 1 : 0, id_check, came_at: again ? when : was?.came_at ?? when, last_mode: mode, left_at: null, leaving: null, waiting: null, user, seat: seatKey });
    else if (h.mode) update('holders', h.id, { mode: null, left_at: when, leaving: null, user: null });
    else return;
    log(id, mode ? (mode === 'proxy' ? 'inProxy' : 'in') : 'out', { th: h.name_th, en: h.name_en, proxy: mode === 'proxy' ? proxy_name : '', shares: h.shares, check: mode ? id_check : h.id_check }, when);
  }

  /** Count one item and keep the result as it stood. */
  function closeItem(id, itemId, casting = null, when = now()) {
    const a = raw(id), i = one('items', itemId), holders = holdersOf(id), conflicts = interested(i.conflicts), method = a.type === 'public' ? 'poll' : i.method || a.method;
    const r = tally({ type: a.type, method, item: i, holders, ballots: ballotsOf(i.id), conflicts, casting });
    if (r.tie && !r.casting && casting !== 'none') {
      // The totals are now known, so nobody may vote again: only the chair's casting vote is left.
      update('items', i.id, { status: 'tied' });
      return { tie: true, result: r };
    }
    r.method = method;
    // Whether an interested chair may break a tie is not settled (CCC 1185 against 1193), so the result says so.
    const chair = [a.chair_th, a.chair_en].map(plainName).filter(Boolean);
    if (r.casting && holders.some((h) => conflicts.includes(h.id) && [h.name_th, h.name_en].map(plainName).some((n) => n && chair.includes(n)))) r.chairInterest = true;
    if (isSecretVote(a, i)) {
      // Keep who voted and the totals, and break the link between them.
      r.secret = true;
      r.cast = Object.entries(r.heads).reduce((n, [c, k]) => n + (c === 'none' ? 0 : k), 0);
      delete r.heads;
      if (r.threshold === 'removal') delete r.shares.for;
      for (const b of cast(i.id)) disk.put(T('ballots'), at(b.item, b.holder), { ...b, choice: 'cast', at: when });
    }
    update('items', i.id, { status: 'closed', result: JSON.stringify(r), closed_at: when });
    log(id, r.passed ? 'passed' : 'failed', { seq: i.seq, for: r.votes.for, against: r.votes.against, abstain: r.votes.abstain }, when);
    // Now the people who left during the vote are gone from the meeting too.
    for (const h of holders.filter((x) => x.leaving)) seat(id, h, { mode: null }, h.leaving);
    return { tie: false, result: r };
  }

  /** The chair closes the meeting: open votes are counted, and the record is fixed. */
  function closeMeeting(id, when = now()) {
    for (const i of of('items', id).sort(byId).filter(running)) closeItem(id, i.id, 'none', when);
    update('meetings', id, { status: 'closed', closed_at: when });
    log(id, 'close', {}, when);
    for (const h of of('holders', id)) update('holders', h.id, { user: null, seat: null, waiting: null });
    update('meetings', id, { seal: sealOf(id) });
  }
  const clearBallots = (iid) => { for (const b of cast(iid)) disk.del(T('ballots'), at(b.item, b.holder)); };
  const dropItem = (iid) => { clearBallots(iid); disk.del(T('items'), iid); };
  const dropBallotsOf = (hid) => { for (const b of disk.all(T('ballots'))) if (b.holder === hid) disk.del(T('ballots'), at(b.item, b.holder)); };
  const paperKey = (id, kind, lang) => `${id}/${kind}/${lang}`;

  return {
    raw, state, log, seat, closeItem, closeMeeting, whole, hash, now,
    /** Nothing to do here: what was written over is not kept beside the table, as SQLite does. */
    scrub() {},
    ids: () => disk.all(T('meetings')).sort((a, b) => a.starts_at - b.starts_at || (a.id < b.id ? -1 : 1)).map((x) => x.id),
    create(id, f) { if (disk.get(T('meetings'), id)) throw new Error('There is one already.'); disk.put(T('meetings'), id, full('meetings', { ...f, id })); },
    set: (id, f) => update('meetings', id, f),
    remove(id) {
      if (!disk.get(T('meetings'), id)) return false;
      for (const i of of('items', id)) dropItem(i.id);
      for (const t of ['holders', 'log']) for (const x of of(t, id)) disk.del(T(t), x.id);
      for (const p of of('papers', id)) disk.del(T('papers'), paperKey(id, p.kind, p.lang));
      return disk.del(T('meetings'), id);
    },
    codes: (id) => of('holders', id).sort(bySeq).map((h) => ({ id: h.id, code: h.code })),
    byCode: (id, code) => of('holders', id).find((h) => same(h.code, code))?.id ?? null,
    addHolder: (id, f) => add('holders', { ...f, meeting: id, seq: of('holders', id).reduce((n, h) => Math.max(n, h.seq), 0) + 1, code: randomBytes(16).toString('base64url') }),
    setHolder: (hid, f) => update('holders', hid, f),
    newCode: (hid) => update('holders', hid, { code: randomBytes(16).toString('base64url'), waiting: null, user: null, seat: null }),
    dropHolder(id, hid) {
      dropBallotsOf(hid); disk.del(T('holders'), hid);
      for (const i of of('items', id)) { const c = interested(i.conflicts); if (c.includes(hid)) update('items', i.id, { conflicts: JSON.stringify(c.filter((x) => x !== hid)) }); }
    },
    addItems(id, list) {
      let n = of('items', id).reduce((m, i) => Math.max(m, i.seq), 0);
      return list.map((i) => add('items', { meeting: id, seq: ++n, key: i.key || '', threshold: i.threshold || 'majority', election: i.election ? 1 : 0, title_en: i.title_en || '', title_th: i.title_th || '', detail_en: i.detail_en || '', detail_th: i.detail_th || '', law: i.law || '', conflicts: typeof i.conflicts === 'string' ? i.conflicts : JSON.stringify(i.conflicts || []) }));
    },
    setItem: (iid, f) => update('items', iid, f),
    dropItem,
    ballot: (iid, hid) => { const b = disk.get(T('ballots'), at(iid, hid)); return b && { ...b }; },
    vote: (iid, hid, choice, by, when = now()) => disk.put(T('ballots'), at(iid, hid), { item: iid, holder: hid, choice, by, at: when }),
    clearBallots,
    /** What the AI wrote from the transcript goes with the transcript: the questions and answers, and those sentences as somebody changed them. */
    forgetTalk(id) {
      for (const i of of('items', id)) update('items', i.id, { talk_th: '', talk_en: '' });
      for (const p of of('papers', id)) { const c = JSON.parse(p.changes); for (const k of Object.keys(c.edits || {})) if (/^q\d+$/.test(k)) delete c.edits[k]; disk.put(T('papers'), paperKey(id, p.kind, p.lang), { ...p, changes: JSON.stringify(c) }); }
    },
    hushed: () => disk.all(T('meetings')).filter((m) => m.hush === 1).map((m) => m.id),
    paper: (id, kind, lang) => { const x = disk.get(T('papers'), paperKey(id, kind, lang)); return x ? JSON.parse(x.changes) : {}; },
    savePaper: (id, kind, lang, o) => disk.put(T('papers'), paperKey(id, kind, lang), { meeting: id, kind, lang, changes: JSON.stringify(o) }),
    close() {},
  };
}
