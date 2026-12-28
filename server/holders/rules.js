// The rules of a Thai shareholders' meeting, as plain functions with no database and no screen.
//   private  บริษัทจำกัด        Civil and Commercial Code (CCC)
//   public   บริษัทมหาชนจำกัด   Public Limited Companies Act B.E. 2535 (PLCA)
// Read from the Council of State's consolidated Thai text on 22 December 2026. Section numbers are
// kept beside each rule. All vote arithmetic is in whole numbers, so 3/4 is exact.

export const THRESHOLDS = ['ack', 'majority', 'special', 'twothirds', 'removal'];

/** A vote's weight: one per shareholder on a show of hands, one per share on a poll (CCC 1182).
 *  A public company always counts one per share (PLCA 102 with 33). */
export const weightOf = (type, method, h) => (type === 'private' && method === 'hands' ? 1 : h.shares);

const sum = (list, f) => list.reduce((a, x) => a + f(x), 0);

/** A name without its title, so "นายสมชาย ใจดี" and "สมชาย ใจดี" are one person. */
export const plainName = (n) => String(n || '').normalize('NFC').trim().toLowerCase().replace(/^(นางสาว|นาย|นาง|น\.ส\.|ดร\.|mrs?\.?\s|ms\.?\s|miss\s|dr\.?\s|khun\s|คุณ)\s*/, '').replace(/\s+/g, ' ');
const namesOf = (h) => [...new Set([h.name, h.name_th, h.name_en].map(plainName).filter(Boolean))];
/** Names typed as a list: commas, semicolons, new lines, "and". */
export const nameList = (text) => [...new Set(String(text || '').split(/[,;\n]|\sและ\s|\sand\s/).map(plainName).filter(Boolean))];

/** A proxy counts only once the signed form is with the chair (CCC 1189, PLCA 102 with 34). */
export const counts = (h) => !!h.mode && (h.mode !== 'proxy' || !!h.proxy_deposited);

/** How many different people are in the room. One person may hold shares and several proxies. */
function peopleIn(here) {
  const own = here.filter((h) => h.mode === 'self').map(namesOf), proxies = new Set();
  for (const h of here.filter((x) => x.mode === 'proxy')) {
    const n = plainName(h.proxy_name) || `proxy:${h.id}`;
    if (!own.some((names) => names.includes(n))) proxies.add(n);
  }
  return own.length + proxies.size;
}

/** Who is in the meeting, and whether it may pass resolutions. */
export function quorum({ type, recalled = false, total_shares }, holders) {
  const here = holders.filter(counts);
  const people = peopleIn(here), shares = sum(here, (h) => h.shares), listed = sum(holders, (h) => h.shares);
  const known = total_shares > 0, total = known ? total_shares : listed, all = holders.length;
  const need = type === 'public'
    // PLCA 103: 25 people, or half of all shareholders; and one third of the shares sold.
    ? { people: Math.min(25, Math.ceil(all / 2)), shares: Math.ceil(total / 3), fraction: '1/3', law: 'PLCA 103' }
    // CCC 1178: two people, and a quarter of the capital.
    : { people: 2, shares: Math.ceil(total / 4), fraction: '1/4', law: 'CCC 1178' };
  // A meeting called again after a missed quorum needs none (CCC 1179, PLCA 103), but somebody has to be there.
  const met = recalled ? people > 0 : known && people >= need.people && shares >= need.shares;
  return { met, recalled: !!recalled, known, people, holders: here.length, self: here.filter((h) => h.mode === 'self').length,
    proxy: here.filter((h) => h.mode === 'proxy').length, noform: holders.filter((h) => h.mode && !counts(h)).length, shares, total, all, need };
}

/** Why a shareholder in the room may not vote on an item, or null. */
export function barredReason(type, item, h, conflicts) {
  if (!counts(h)) return 'noform';                                          // CCC 1189, PLCA 102 with 34
  if (type === 'private' && h.unpaid) return 'unpaid';                      // CCC 1184
  if (conflicts.includes(h.id)) {
    if (type === 'public' && item.election) return null;                    // PLCA 33 para 2: not for electing directors
    return 'interest';                                                      // CCC 1185, PLCA 102 with 33 para 2
  }
  return null;
}

const KINDS = ['for', 'against', 'abstain', 'void', 'none'];
/**
 * Count one resolution.
 * ballots: { [holderId]: 'for' | 'against' | 'abstain' | 'void' }. casting: the chair's extra vote on a tie.
 * Bases: ordinary = votes for and against; special = every vote present and entitled, abstentions included;
 * directors' pay in a public company = every vote present; removing a director early = people, and their shares.
 *
 * Shares of a shareholder with a special interest stay in the base of a special resolution. The words of the law point
 * to leaving them out, but Supreme Court decision 1507/2566 counted them in, so the stricter count decides. When the
 * other count would pass, `doubt` says so.
 */
export function tally({ type, method, item, holders, ballots, conflicts = [], casting = null }) {
  const w = (h) => weightOf(type, method, h);
  const all = holders.filter((h) => h.mode), here = all.filter(counts);
  const barred = all.map((h) => ({ id: h.id, reason: barredReason(type, item, h, conflicts) })).filter((x) => x.reason);
  const out = new Map(barred.map((x) => [x.id, x.reason]));
  const entitled = here.filter((h) => !out.has(h.id)), interested = here.filter((h) => out.get(h.id) === 'interest');
  const by = (c) => entitled.filter((h) => (ballots[h.id] || 'none') === c);
  const votes = Object.fromEntries(KINDS.map((c) => [c, sum(by(c), w)]));
  const heads = Object.fromEntries(KINDS.map((c) => [c, by(c).length]));
  const present = sum(here, w), can = sum(entitled, w), interest = sum(interested, w);
  const r = { threshold: item.threshold, votes, heads, present, entitled: can, voters: entitled.map((h) => h.id),
    barred: barred.map((x) => ({ ...x, votes: w(holders.find((h) => h.id === x.id)) })),
    base: 0, need: 0, passed: false, unanimous: can > 0 && votes.for === can, tie: false, casting: null, doubt: null, law: null };

  if (item.threshold === 'majority') {
    r.base = votes.for + votes.against;
    r.need = Math.floor(r.base / 2) + 1;
    r.law = type === 'public' ? 'PLCA 107(1)' : null;                       // the Code gives no formula of its own
    r.tie = r.base > 0 && votes.for === votes.against;
    if (r.tie && (casting === 'for' || casting === 'against')) { r.casting = casting; r.passed = casting === 'for'; }
    else r.passed = votes.for > votes.against;
  } else if (item.threshold === 'special') {
    const enough = (base) => can > 0 && votes.for * 4 >= base * 3;
    r.base = can + interest;
    r.need = Math.ceil((r.base * 3) / 4);
    r.law = type === 'public' ? item.law || null : 'CCC 1194';
    r.passed = enough(r.base);
    if (interest && !r.passed && enough(can)) r.doubt = { base: can, need: Math.ceil((can * 3) / 4) };
  } else if (item.threshold === 'twothirds') {
    const enough = (base) => base > 0 && votes.for * 3 >= base * 2;
    r.base = present;
    r.need = Math.ceil((present * 2) / 3);
    r.law = 'PLCA 90';
    r.passed = enough(present);
    if (interest && !r.passed && enough(present - interest)) r.doubt = { base: present - interest, need: Math.ceil(((present - interest) * 2) / 3) };
  } else if (item.threshold === 'removal') {
    // PLCA 76 has two tests: three quarters of the people, who also hold at least half of the shares.
    const S = (list) => sum(list, (h) => h.shares), yes = S(by('for'));
    const enough = (people, shares) => entitled.length > 0 && heads.for * 4 >= people * 3 && yes * 2 >= shares;
    const base = [entitled.length + interested.length, S(entitled) + S(interested)];
    r.votes = heads;                                                        // this one is counted in people
    r.base = base[0];
    r.need = Math.ceil((base[0] * 3) / 4);
    r.shares = { for: yes, base: base[1], need: Math.ceil(base[1] / 2) };
    r.law = 'PLCA 76';
    r.unanimous = entitled.length > 0 && heads.for === entitled.length;
    r.passed = enough(...base);
    if (interested.length && !r.passed && enough(entitled.length, S(entitled))) r.doubt = { base: entitled.length, need: Math.ceil((entitled.length * 3) / 4) };
  }
  r.unanimous = r.unanimous && r.passed;
  return r;
}

// ---------------------------------------------------------------- dates
const parse = (d) => { const [y, m, x] = d.split('-').map(Number); return new Date(Date.UTC(y, m - 1, x)); };
const iso = (d) => d.toISOString().slice(0, 10);
export const addDays = (d, n) => { const x = parse(d); x.setUTCDate(x.getUTCDate() + n); return iso(x); };
export const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / 86400000);
/** The last day of a period that runs from an event: the day of the event is not counted (CCC 193/3), and
 *  a period in months ends the day before the matching date (CCC 193/5). */
export function lastDay(from, { days = 0, months = 0 }) {
  if (days) return addDays(from, days);
  const s = parse(addDays(from, 1));
  const y = s.getUTCFullYear(), m = s.getUTCMonth() + months, d = s.getUTCDate();
  const end = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();                // days in the target month
  if (d > end) return iso(new Date(Date.UTC(y, m, end)));                  // no matching date: the month's last day
  return addDays(iso(new Date(Date.UTC(y, m, d))), -1);
}

const isSpecial = (i) => i.threshold === 'special';
/** Days of notice the law asks for. */
export const noticeNeeds = (type, items) => (type === 'private' && items.some(isSpecial) ? 14 : 7);   // CCC 1175, PLCA 101

/** What has to be registered or sent once a matter is approved: days from the meeting, and the section. */
const REGISTER = {
  private: { articles: ['CCC 1146', 14], memorandum: ['CCC 1145, 1146', 14], increase: ['CCC 1228', 14], reduce: ['CCC 1228', 14], merge: ['CCC 1239', 14], dissolve: ['CCC 1254', 14], directors: ['CCC 1157', 14] },
  public: { articles: ['PLCA 31', 14], increase: ['PLCA 136', 14], reduce: ['PLCA 139', 14], dissolve: ['PLCA 161', 7], directors: ['PLCA 40', 14], remove: ['PLCA 40', 14] }
};
const CREDITORS = { private: { merge: ['CCC 1240', 14] }, public: { reduce: ['PLCA 141', 14], merge: ['PLCA 147', 14] } };

/**
 * The checklist before, during and after the meeting. Each entry: id, state (ok, warn, bad, todo, info), law, vars.
 * The wording lives with the screen texts, in English and Thai.
 */
export function checklist(a, holders, items, today) {
  const out = [];
  const add = (id, group, state, law, vars = {}) => out.push({ id, group, state, law, vars });
  const pub = a.type === 'public', day = a.date, ordinary = a.kind === 'ordinary';
  const C = (priv, publ) => (pub ? publ : priv);

  // ---- before
  const need = noticeNeeds(a.type, items), special = items.some(isSpecial), noticeBy = addDays(day, -(need + 1));
  // The company's own Articles may ask for more than the law does.
  add('articles', 'before', 'info', C('CCC 1175, 1177', 'PLCA 107(3)'));
  // The board decides to call the meeting before the notice goes out.
  add('board', 'before', !a.board_on ? 'todo' : !a.notice_on || a.board_on <= a.notice_on ? 'ok' : 'bad', !pub && !ordinary ? 'CCC 1172' : '', { on: a.board_on || '' });
  if (!a.notice_on) add(pub ? 'noticePub' : 'notice', 'before', daysBetween(today, day) - 1 < need ? 'bad' : 'todo', C('CCC 1175', 'PLCA 101'), { need, by: noticeBy });
  else {
    // As the Department of Business Development counts: day 1 is the day after sending, and the meeting is held after the last day.
    const clear = daysBetween(a.notice_on, day) - 1;
    add(pub ? 'noticePub' : 'notice', 'before', clear >= need ? 'ok' : 'bad', C('CCC 1175', 'PLCA 101'), { need, clear, on: a.notice_on });
    if (!pub) add('sent', 'before', a.notice_by === 'email' ? 'warn' : 'ok', 'CCC 1175, 1244');
  }
  if (!a.address_th && !a.address_en) add('place', 'before', 'todo', C('CCC 1175', 'PLCA 101'));
  // Three days in a row, all before the meeting.
  if (pub) add('publish', 'before', !a.publish_on ? 'todo' : daysBetween(a.publish_on, day) - 1 >= 3 ? 'ok' : 'bad', 'PLCA 6, 101', { on: a.publish_on || '', by: addDays(day, -4) });
  const missing = items.filter((i) => isSpecial(i) && !(i.detail_th || i.detail_en));
  if (special && !pub) add('wording', 'before', missing.length ? 'bad' : 'ok', 'CCC 1175', { n: missing.length });
  const listed = sum(holders, (h) => h.shares);
  add('register', 'before', !a.total_shares ? 'todo' : listed === a.total_shares ? 'ok' : 'bad', C('CCC 1138', 'PLCA 103'), { listed, total: a.total_shares });
  if (a.recalled) {
    // A meeting the shareholders asked for ends when there is no quorum. It is not called again.
    if (a.by_holders) add('recalled', 'before', 'bad', C('CCC 1179', 'PLCA 103'));
    else if (!pub) { const due = a.first_on ? addDays(a.first_on, 14) : ''; add('recalledBy', 'before', !a.first_on ? 'todo' : day <= due ? 'ok' : 'bad', 'CCC 1179', { due }); }
    if (special && !pub) add('recalledSpecial', 'before', 'warn', 'CCC 1175, 1179');
  }
  if (ordinary && a.fy_end) {
    const due = lastDay(a.fy_end, { months: 4 });
    add('fourMonths', 'before', day <= due ? 'ok' : 'bad', C('CCC 1197', 'PLCA 98'), { due });
  }
  if (ordinary && !pub && a.last_ordinary) {
    const due = lastDay(a.last_ordinary, { months: 12 });
    add('yearly', 'before', day <= due ? 'ok' : 'bad', 'CCC 1171', { due });
  }
  if (ordinary) add('accounts', 'before', !a.accounts_on ? 'todo' : pub ? (a.notice_on && a.accounts_on <= a.notice_on ? 'ok' : 'warn') : daysBetween(a.accounts_on, day) - 1 >= 3 ? 'ok' : 'bad',
    C('CCC 1197', 'PLCA 113'), { on: a.accounts_on || '', by: pub ? a.notice_on || noticeBy : addDays(day, -4) });
  if (!pub && a.method === 'poll') add('poll', 'before', a.poll_basis === 'articles' || (a.poll_basis === 'request' && nameList(a.poll_by).length >= 2) ? 'ok' : 'warn', 'CCC 1182, 1190');
  if (pub && a.secret_vote) add('secretVote', 'during', 'ok', 'PLCA 33, 102');
  if (pub && items.some((i) => i.election)) add('election', 'before', a.elect_simple ? 'ok' : 'warn', 'PLCA 70');

  // ---- in the meeting
  if (a.online) add('backup', 'before', a.backup ? 'ok' : 'todo', 'E-Meeting Notification 9', { how: a.backup || '' });
  const q = quorum(a, holders);
  if (a.status !== 'closed' || !a.opening) add('quorum', 'during', q.met ? 'ok' : a.status === 'preparing' ? 'todo' : 'bad', q.need.law, { people: q.people, needPeople: q.need.people, shares: q.shares, total: q.total, fraction: q.need.fraction });
  else add('quorum', 'during', a.opening.met ? 'ok' : 'bad', q.need.law, { people: a.opening.people, shares: a.opening.shares, total: a.opening.total });
  const proxies = holders.filter((h) => h.mode === 'proxy');
  if (proxies.length) add('proxies', 'during', q.noform ? 'bad' : 'ok', C('CCC 1187, 1189', 'PLCA 34, 102'), { n: proxies.length, missing: q.noform });
  if (a.online) {
    const came = holders.filter((h) => h.mode || h.last_mode), unchecked = came.filter((h) => !h.id_check).length;
    add('identity', 'during', !came.length ? 'todo' : unchecked ? 'bad' : 'ok', 'E-Meeting Decree 9(1)', { n: came.length, missing: unchecked });
    if (a.secret) {
      add('recording', 'during', 'info', 'E-Meeting Notification 22');
      // A secret matter needs a meeting system built to ETDA's standard for secret matters, which this demo does not claim to meet.
      add('secretSystem', 'during', 'warn', 'E-Meeting Notification 22');
    } else if (a.status === 'preparing') add('recording', 'during', a.recording ? 'ok' : 'bad', 'E-Meeting Decree 9(4)');
    else add('recorded', 'during', a.recorded ? 'ok' : 'bad', 'E-Meeting Decree 9(4)');
    add('traffic', 'during', came.length ? 'ok' : 'todo', 'E-Meeting Decree 9(5)');
  }

  // ---- after: counted from the day it was really held
  const held = a.held || day, done = a.status === 'closed', state = (due) => (!done ? 'info' : today > due ? 'warn' : 'todo');
  const live = items.filter((i) => !done || i.result?.passed);
  const due = (o) => lastDay(held, o);
  const task = (id, law, by, vars = {}) => add(id, 'after', state(by), law, { due: by, ...vars });
  if (a.online) task(a.secret ? 'evidenceSecret' : 'evidence', 'E-Meeting Notification 17', due({ days: 7 }));
  if (pub) task('minutesDue', 'PLCA 96', due({ days: 14 }));
  if (ordinary) task('holderList', C('CCC 1139', 'PLCA 64'), due(pub ? { months: 1 } : { days: 14 }));
  for (const [id, table] of [['reg', REGISTER], ['creditors', CREDITORS]]) for (const [key, [law, days]] of Object.entries(table[a.type]))
    if (live.some((i) => i.key === key || (key === 'directors' && i.election))) task(id, law, due({ days }), { what: key });
  if (ordinary) task('fileAccounts', C('CCC 1199', 'PLCA 127'), due({ months: 1 }));
  if (live.some((i) => i.key === 'dividend')) task('payDividend', C('CCC 1201', 'PLCA 115'), due({ months: 1 }));
  add('challenge', 'after', 'info', C('CCC 1195', 'PLCA 108'), { due: due({ months: 1 }) });
  return out;
}

// ---------------------------------------------------------------- agenda templates
const I = (key, threshold, en, th, more = {}) => ({ key, threshold, title_en: en, title_th: th, ...more });
export const AGENDA = {
  private: [
    I('minutes', 'majority', 'Adopt the minutes of the previous meeting', 'พิจารณารับรองรายงานการประชุมครั้งก่อน'),
    I('report', 'ack', 'Directors’ report for the past year', 'รับทราบรายงานของคณะกรรมการเกี่ยวกับกิจการของบริษัทในรอบปีที่ผ่านมา', { law: 'CCC 1198' }),
    I('accounts', 'majority', 'Approve the balance sheet and the profit and loss account', 'พิจารณาอนุมัติงบดุลและบัญชีกำไรขาดทุน', { law: 'CCC 1197' }),
    I('dividend', 'majority', 'Allocate profit to the legal reserve and declare a dividend', 'พิจารณาจัดสรรกำไรเป็นทุนสำรองและอนุมัติจ่ายเงินปันผล', { law: 'CCC 1201, 1202' }),
    I('directors', 'majority', 'Elect directors to replace those retiring by rotation', 'พิจารณาเลือกตั้งกรรมการแทนกรรมการที่ออกตามวาระ', { election: 1, law: 'CCC 1151, 1152' }),
    I('pay', 'majority', 'Set the directors’ remuneration', 'พิจารณากำหนดค่าตอบแทนกรรมการ', { law: 'CCC 1150' }),
    I('auditor', 'majority', 'Appoint the auditor and set the audit fee', 'พิจารณาแต่งตั้งผู้สอบบัญชีและกำหนดค่าสอบบัญชี', { law: 'CCC 1209, 1210' }),
    I('other', 'ack', 'Other business', 'เรื่องอื่น ๆ (ถ้ามี)')
  ],
  public: [
    I('minutes', 'majority', 'Adopt the minutes of the previous meeting', 'พิจารณารับรองรายงานการประชุมครั้งก่อน'),
    I('report', 'ack', 'Board’s annual report', 'รับทราบรายงานประจำปีของคณะกรรมการ', { law: 'PLCA 113' }),
    I('accounts', 'majority', 'Approve the balance sheet and the profit and loss account', 'พิจารณาอนุมัติงบดุลและบัญชีกำไรขาดทุน', { law: 'PLCA 112' }),
    I('dividend', 'majority', 'Allocate profit to the legal reserve and declare a dividend', 'พิจารณาจัดสรรกำไรเป็นทุนสำรองและอนุมัติจ่ายเงินปันผล', { law: 'PLCA 115, 116' }),
    I('directors', 'majority', 'Elect directors to replace those retiring', 'พิจารณาเลือกตั้งกรรมการแทนกรรมการที่ออกตามวาระ', { election: 1, law: 'PLCA 70, 71' }),
    I('pay', 'twothirds', 'Set the directors’ remuneration', 'พิจารณากำหนดค่าตอบแทนกรรมการ', { law: 'PLCA 90' }),
    I('auditor', 'majority', 'Appoint the auditor and set the audit fee', 'พิจารณาแต่งตั้งผู้สอบบัญชีและกำหนดค่าสอบบัญชี', { law: 'PLCA 120' }),
    I('other', 'ack', 'Other business', 'เรื่องอื่น ๆ (ถ้ามี)')
  ]
};
/** Matters that need a special resolution, offered when adding an item. */
export const SPECIAL = {
  private: [
    I('articles', 'special', 'Amend the Articles of Association', 'พิจารณาแก้ไขเพิ่มเติมข้อบังคับของบริษัท', { law: 'CCC 1145' }),
    I('memorandum', 'special', 'Amend the Memorandum of Association', 'พิจารณาแก้ไขเพิ่มเติมหนังสือบริคณห์สนธิ', { law: 'CCC 1145' }),
    I('increase', 'special', 'Increase the capital by issuing new shares', 'พิจารณาอนุมัติเพิ่มทุนโดยออกหุ้นใหม่', { law: 'CCC 1220' }),
    I('reduce', 'special', 'Reduce the capital', 'พิจารณาอนุมัติลดทุน', { law: 'CCC 1224' }),
    I('merge', 'special', 'Amalgamate with another company', 'พิจารณาอนุมัติการควบรวมบริษัท', { law: 'CCC 1238' }),
    I('dissolve', 'special', 'Dissolve the company', 'พิจารณาอนุมัติเลิกบริษัท', { law: 'CCC 1236(4)' })
  ],
  public: [
    I('articles', 'special', 'Amend the Memorandum or Articles of Association', 'พิจารณาแก้ไขเพิ่มเติมหนังสือบริคณห์สนธิหรือข้อบังคับ', { law: 'PLCA 31' }),
    I('increase', 'special', 'Increase the registered capital', 'พิจารณาอนุมัติเพิ่มทุนจดทะเบียน', { law: 'PLCA 136' }),
    I('reduce', 'special', 'Reduce the registered capital', 'พิจารณาอนุมัติลดทุนจดทะเบียน', { law: 'PLCA 139' }),
    I('business', 'special', 'Sell or acquire a whole or important part of a business', 'พิจารณาอนุมัติการขายหรือรับโอนกิจการทั้งหมดหรือบางส่วนที่สำคัญ', { law: 'PLCA 107(2)' }),
    I('merge', 'special', 'Amalgamate with another company', 'พิจารณาอนุมัติการควบบริษัท', { law: 'PLCA 146' }),
    I('remove', 'removal', 'Remove a director before the end of the term', 'พิจารณาถอดถอนกรรมการก่อนครบวาระ', { law: 'PLCA 76' }),
    I('dissolve', 'special', 'Dissolve the company', 'พิจารณาอนุมัติเลิกบริษัท', { law: 'PLCA 154' })
  ]
};
