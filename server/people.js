// The two example meetings and their other shareholders. They come in through the same door as everybody else, with a pass and a
// personal link of their own, and wait for the host. Every name, number and share is made up.
import { setTimeout, setInterval, clearInterval } from '../local/node/timers.js';
import { AGENDA, SPECIAL } from './holders/rules.js';

export const NEXT = '957025', PAST = '938816';
const DAY = 86400000, iso = (ms) => new Date(ms + 7 * 3600e3).toISOString().slice(0, 10), at = (day, h, min = 0) => Date.parse(`${day}T${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}:00+07:00`);
const plus = (day, n) => iso(at(day, 12) + n * DAY), workday = (d, step) => { while ([0, 6].includes(new Date(d + 'T00:00:00Z').getUTCDay())) d = plus(d, step); return d; };
/** The month-end about three months before: the financial year the accounts are for. */
const yearEnd = (day) => { const [y, m] = day.split('-').map(Number); return new Date(Date.UTC(y, m - 3, 0)).toISOString().slice(0, 10); };

const COMPANY = { company_th: 'บริษัท มูนฟินช์ ที จำกัด', company_en: 'Moonfinch Tea Co., Ltd.', reg_no: '0105500000000', address_th: 'เลขที่ 99/9 ถนนตัวอย่าง แขวงตัวอย่าง เขตตัวอย่าง กรุงเทพมหานคร 10000', address_en: '99/9 Example Road, Example Subdistrict, Example District, Bangkok 10000',
  capital: 10000000, total_shares: 100000, method: 'poll', poll_basis: 'articles', backup: '02 000 0000',
  board: [{ role: 'chair', name_th: 'นายวิชัย ศรีสมบัติ', name_en: 'Mr Wichai Srisombat' }, { role: 'director', name_th: 'นางสาวกมลวรรณ อินทรวงศ์', name_en: 'Ms Kamonwan Intharawong' }, { role: 'director', name_th: 'นางณัฐยา บุญมี', name_en: 'Mrs Nattaya Bunmee' }, { role: 'auditor', name_th: 'นายอนันต์ ธีรวัฒน์', name_en: 'Mr Anan Theerawat' }, { role: 'secretary', name_th: 'นางสาวอริสา ทองดี', name_en: 'Ms Arisa Thongdee' }] };
const HOLDERS = { wichai: ['นายวิชัย ศรีสมบัติ', 'Wichai Srisombat', 30000], advisory: ['บริษัท ริเวอร์ไซด์ แอดไวซอรี จำกัด', 'Riverside Advisory Co., Ltd.', 21000], daniel: ['นายแดเนียล ฮาร์เปอร์', 'Daniel Harper', 25000], mei: ['นางสาวเหม่ย หลิน', 'Mei Lin', 10000],
  kamonwan: ['นางสาวกมลวรรณ อินทรวงศ์', 'Kamonwan Intharawong', 8000], thana: ['นายธนา รุ่งเรือง', 'Thana Rungrueang', 4000], arunee: ['นางอรุณี แก้วมณี', 'Arunee Kaewmanee', 2000] };
export const HOST = 'Arisa Thongdee', GUEST = 'Mei Lin';
/** Who comes by themselves. The host lets in the last two; Mei Lin is left for a second window. */
const COMING = [['wichai', 'Wichai Srisombat', 'self', true], ['kamonwan', 'Kamonwan Intharawong', 'self', true], ['daniel', 'Daniel Harper', 'self'], ['advisory', 'Suda Phromma', 'proxy']];
const VOTES = { dividend: { daniel: 'against' }, articles: { kamonwan: 'abstain' } };
export const NAMES = [...Object.values(HOLDERS).slice(0, 7).flatMap(([th, en]) => [en, th.replace(/^(นางสาว|นาย|นาง)/, '')]), 'Suda Phromma', 'สุดา พรหมมา', 'Moonfinch Tea', 'มูนฟินช์ ที'];

export function shareholders({ sh, port, clock, fetch }) {
  const stay = ['u-arisa', ...COMING.map(([k]) => 'demo-' + k)];
  const pass = (m, u, n, r) => sh.token({ m, u, n, r, exp: Math.floor(Date.now() / 1000) + 3600 });
  async function ask(method, id, path, body, who = pass(id, 'site', 'Site', 'server')) {
    const r = await fetch(`http://localhost/sh/meetings/${id}${path}`, { method, headers: { Authorization: 'Bearer ' + who, 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) }), d = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(d.message || r.statusText), { status: r.status, code: d.error });
    return d;
  }
  const idOf = (s, k) => s.holders.find((h) => h.name_en === HOLDERS[k][1])?.id, keyOf = (h) => Object.keys(HOLDERS).find((k) => HOLDERS[k][1] === h.name_en);

  async function company(id, o, dates) {
    await ask('PUT', id, '', { title: `${COMPANY.company_en} ${o.kind}`, company: COMPANY.company_en, kind: o.kind, startsAt: o.at, minutes: o.minutes, recording: id === PAST, recorded: id === PAST });
    await ask('PATCH', id, '', { ...COMPANY, ...dates });
    let s = await ask('POST', id, '/holders', { paste: Object.values(HOLDERS).map(([, en, n]) => `${en}; ${n}`).join('\n') });
    for (const k of Object.keys(HOLDERS)) s = await ask('PATCH', id, '/holders/' + idOf(s, k), { name_th: HOLDERS[k][0], name_en: HOLDERS[k][1] });
    return s;
  }
  const tpl = (k) => [...AGENDA.private, ...SPECIAL.private].find((i) => i.key === k);

  /** The meeting to try: the annual one, three working days from now. */
  async function next() {
    const day = workday(plus(iso(Date.now()), 3), 1);
    let s = await company(NEXT, { kind: 'ordinary', at: at(day, 10), minutes: 90 }, { fy_end: yearEnd(day), last_ordinary: plus(day, -359), board_on: plus(day, -20), notice_on: plus(day, -17), accounts_on: plus(day, -17) });
    const more = { report: ['คณะกรรมการรายงานผลการดำเนินงานและฐานะของบริษัทในรอบปีบัญชีที่ผ่านมา', 'The directors report on the company’s business and position in the past financial year.'], accounts: ['อนุมัติงบดุลและบัญชีกำไรขาดทุนที่ผู้สอบบัญชีตรวจสอบแล้ว', 'To approve the audited balance sheet and profit and loss account.'],
      dividend: ['จัดสรรกำไรเป็นทุนสำรอง 100,000 บาท และจ่ายเงินปันผลหุ้นละ 5 บาท รวม 500,000 บาท', 'To set aside THB 100,000 as legal reserve and pay a dividend of THB 5 a share, THB 500,000 in total.'], directors: ['เลือกตั้งนางสาวกมลวรรณ อินทรวงศ์ กลับเข้าดำรงตำแหน่งกรรมการอีกวาระหนึ่ง', 'To re-elect Ms Kamonwan Intharawong as a director for another term.'],
      pay: ['กำหนดเบี้ยประชุมกรรมการคนละ 10,000 บาทต่อครั้ง', 'To set a meeting fee of THB 10,000 for each director for each meeting.'], auditor: ['แต่งตั้งผู้สอบบัญชีคนเดิม และกำหนดค่าสอบบัญชี 120,000 บาท', 'To reappoint the current auditor for a fee of THB 120,000.'] };
    for (const [k, [th, en]] of Object.entries(more)) await ask('PATCH', NEXT, '/items/' + s.items.find((i) => i.key === k).id, { detail_th: th, detail_en: en });
    s = await ask('POST', NEXT, '/items', { key: 'articles', title_th: 'พิจารณาแก้ไขเพิ่มเติมข้อบังคับของบริษัท ข้อ 12', title_en: 'Amend Article 12 of the Articles of Association',
      detail_th: 'ให้ยกเลิกความในข้อ 12 และใช้ความต่อไปนี้แทน “ข้อ 12 บริษัทอาจส่งคำบอกกล่าวเรียกประชุมและเอกสารประกอบการประชุมให้ผู้ถือหุ้นโดยจดหมายอิเล็กทรอนิกส์เพิ่มเติมได้”', detail_en: 'To replace Article 12 with: “12. The company may also send notices of meetings and meeting papers to shareholders by email.”' });
  }
  /** One that is over, ten weeks ago: held through the same door, with the add-on's clock set back. */
  async function past() {
    const day = workday(plus(iso(Date.now()), -70), -1); let t = at(day, 13, 50);
    const tick = (min) => { t += min * 60000; clock.at = t; };
    try {
      clock.at = t;
      let s = await company(PAST, { kind: 'extraordinary', at: at(day, 14), minutes: 60 }, { board_on: plus(day, -19), notice_on: plus(day, -16) });
      await ask('POST', PAST, '/items', { title_th: 'พิจารณาอนุมัติการเช่าอาคารสำนักงานจากนายวิชัย ศรีสมบัติ', title_en: 'Approve the lease of an office building from Mr Wichai Srisombat', detail_th: 'เช่าอาคารสำนักงานมีกำหนด 3 ปี ค่าเช่าเดือนละ 80,000 บาท', detail_en: 'A three-year lease at THB 80,000 a month.', conflicts: [idOf(s, 'wichai')] });
      s = await ask('POST', PAST, '/items', { ...tpl('increase'), detail_th: 'เพิ่มทุนจาก 10,000,000 บาท เป็น 12,000,000 บาท โดยออกหุ้นสามัญใหม่ 20,000 หุ้น มูลค่าหุ้นละ 100 บาท', detail_en: 'From THB 10,000,000 to THB 12,000,000, by issuing 20,000 new ordinary shares of THB 100 each.' });
      const { codes } = await ask('GET', PAST, '/codes'), who = { wichai: 'Wichai Srisombat', advisory: 'Suda Phromma', daniel: 'Daniel Harper', mei: HOST, kamonwan: 'Kamonwan Intharawong' }, own = (k) => pass(PAST, 'demo-' + k, who[k], 'guest');
      for (const [k, name] of Object.entries(who)) {
        const hid = idOf(s, k); tick(1);
        await ask('POST', PAST, '/claim', { code: codes.find((c) => c.id === hid).code, mode: name === HOLDERS[k][1] ? 'self' : 'proxy', name }, own(k));
        await ask('POST', PAST, `/holders/${hid}/admit`, { at: t, id_check: 'video', proxy_deposited: true });
      }
      tick(5); s = await ask('POST', PAST, '/open');
      for (const [n, votes, min] of [[0, {}, 4], [1, { daniel: 'against', wichai: null }, 11], [2, { daniel: 'against' }, 17]]) {
        const i = s.items[n]; tick(min); await ask('POST', PAST, `/items/${i.id}/open`); tick(1);
        for (const k of ['wichai', 'advisory', 'daniel', 'mei', 'kamonwan']) if (votes[k] !== null) await ask('POST', PAST, `/items/${i.id}/ballot`, { holder: idOf(s, k), round: 1, choice: votes[k] || 'for' }, own(k));
        tick(2); s = await ask('POST', PAST, `/items/${i.id}/close`, { round: 1 });
      }
      tick(6); await ask('POST', PAST, `/items/${s.items[3].id}/open`); tick(2); await ask('POST', PAST, '/close');
    } finally { clock.at = null; }
  }
  const gone = (id) => ask('DELETE', id, '').catch((e) => { if (e.status !== 404) throw e; });
  /** Fresh examples: at the first start, after "Reset demo", and when the date of the coming meeting has gone by. */
  /** Nobody is in a room any more. With `keep`, a meeting that is open goes on where it was: the host and the made-up shareholders still sit in it. */
  const empty = (m, keep) => ask('POST', m.id, '/left', { all: true, ...(keep && m.status === 'open' ? { but: stay } : {}) });
  async function seed(force, keep) {
    const have = Object.fromEntries(sh.list().map((m) => [m.id, m]));
    if (force || !have[NEXT] || (have[NEXT].start < Date.now() - DAY && have[NEXT].status !== 'closed')) { await gone(NEXT); await next(); }
    if (force || !have[PAST]) { await gone(PAST); await past(); }
    // Nobody is in a room when the server starts.
    for (const m of sh.list()) if (m.status !== 'closed') await empty(m, keep);
  }

  // ---- the other shareholders of the demo, while somebody is in the room
  const rooms = new Map();
  async function arrive(id, onPeer) {
    if (id !== NEXT || rooms.has(id)) return;
    const r = { here: [], timer: null, busy: false, over: false }; rooms.set(id, r);
    const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), host = pass(id, 'u-arisa', HOST, 'host');
    try {
      let s = await ask('GET', id, ''); if (s.agm.status === 'closed') return;
      const { codes } = await ask('GET', id, '/codes'), arunee = s.holders.find((h) => keyOf(h) === 'arunee');
      if (!arunee.mode && !s.items.some((i) => i.voters)) await ask('POST', id, `/holders/${arunee.id}/here`, { mode: 'proxy', proxy_name: HOST, proxy_deposited: true, id_check: 'paper' }, host);
      for (const [k, name, mode, inside] of COMING) {
        await wait(900); if (r.over) return;
        const u = 'demo-' + k, own = pass(id, u, name, 'guest'), hid = idOf(s, k); onPeer({ id: u, name });
        const got = await ask('POST', id, '/claim', { code: codes.find((c) => c.id === hid).code, mode, name }, own); r.here.push({ k, u, name });
        if (inside && got.status === 'waiting') { s = await ask('GET', id, ''); const w = s.holders.find((h) => h.id === hid).waiting; if (!s.items.some((i) => i.voters)) await ask('POST', id, `/holders/${hid}/admit`, { at: w.at, id_check: 'video' }); }
      }
      // They vote on their own screens, one after another, a moment after the vote opens.
      r.timer = setInterval(async () => {
        if (r.busy) return; r.busy = true;
        try {
          for (const p of r.here) {
            const st = await ask('GET', id, '', null, pass(id, p.u, p.name, 'guest')), i = st.items.find((x) => x.status === 'open'), h = st.holders.find((x) => x.me);
            if (!i) { r.item = null; break; }
            if (r.item !== `${i.id}:${i.round}`) { r.item = `${i.id}:${i.round}`; r.from = Date.now(); break; }
            if (Date.now() - r.from < 1200 || !h || i.voted.includes(h.id) || i.voters.find((v) => v.id === h.id)?.barred) continue;
            await ask('POST', id, `/items/${i.id}/ballot`, { holder: h.id, round: i.round, choice: VOTES[i.key]?.[p.k] || 'for' }, pass(id, p.u, p.name, 'guest')); break;
          }
        } catch { /* the vote closed meanwhile */ } finally { r.busy = false; }
      }, 900);
    } catch (e) { console.error('shareholders:', e.message); }
  }
  /** The call is over: an open meeting is closed, and the record is fixed. */
  async function end(id) {
    const r = rooms.get(id); if (r) { r.over = true; clearInterval(r.timer); rooms.delete(id); }
    const s = await ask('GET', id, '').catch(() => null);
    if (s?.agm.status === 'open') await ask('POST', id, '/close');
    else if (s?.agm.status === 'preparing') for (const u of new Set(['u-arisa', ...(r?.here || []).map((p) => p.u)])) await ask('POST', id, '/left', { user: u }).catch(() => {});
    return s?.agm.status !== 'preparing';
  }
  return { ask, pass, seed, empty, arrive, end, left: (id, user) => ask('POST', id, '/left', { user }).catch((e) => { if (e.status !== 404) console.error('shareholders:', e.message); }), stop() { for (const r of rooms.values()) { r.over = true; clearInterval(r.timer); } rooms.clear(); } };
}
