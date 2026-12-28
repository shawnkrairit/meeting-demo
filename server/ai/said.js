// Was it said? Finds the dates, days, times and amounts in a line of the summary, and looks them up in what was said in the meeting.
import { digits, numbersIn } from './numbers.js';

// Thai people often leave out the end of a month's name: กุมภา, มีนา.
export const MONTHS = ['january|มกรา(?:คม)?|ม\\.ค\\.', 'february|กุมภา(?:พันธ์)?|ก\\.พ\\.', 'march|มีนา(?:คม)?|มี\\.ค\\.', 'april|เมษา(?:ยน)?|เม\\.ย\\.', 'may|พฤษภา(?:คม)?|พ\\.ค\\.', 'june|มิถุนา(?:ยน)?|มิ\\.ย\\.', 'july|กรกฎา(?:คม)?|ก\\.ค\\.', 'august|สิงหา(?:คม)?|ส\\.ค\\.', 'september|กันยา(?:ยน)?|ก\\.ย\\.', 'october|ตุลา(?:คม)?|ต\\.ค\\.', 'november|พฤศจิกา(?:ยน)?|พ\\.ย\\.', 'december|ธันวา(?:คม)?|ธ\\.ค\\.'];
const DAYS = ['monday|จันทร์', 'tuesday|อังคาร', 'wednesday|พุธ', 'thursday|พฤหัส(?:บดี)?', 'friday|ศุกร์', 'saturday|เสาร์', 'sunday|วันอาทิตย์|(?<=เสาร์[ -]?)อาทิตย์'];
const UNIT = { million: 1e6, 'ล้าน': 1e6, 'แสน': 1e5, 'หมื่น': 1e4, 'พัน': 1e3, thousand: 1e3 };
const TIME = /(?<![\d.,:])([01]?\d|2[0-3])(?::([0-5]\d)|\.([0-5]\d)(?= ?น\.))(?!\d)(?: ?น\.)?/g;
const MONTH = MONTHS.map((m) => new RegExp(`(?:(\\d{1,2})(?:st|nd|rd|th)?\\s*(?:of )?)?(?<![a-z])(?:${m})(?![a-z])(?:\\s*(\\d{1,2})(?![\\d:]|,\\d))?`, 'gi')), DAY = DAYS.map((d) => new RegExp(`(?<![a-z])(?:${d})(?![a-z])`, 'gi'));

/** What a line claims: Map of claim -> the words. date 15/2, month 2, day 5 (Friday), time 15:30, number 290. */
export function claims(text) {
  const out = new Map(), add = (k, w) => { if (!out.has(k)) out.set(k, w.trim()); return ' '; };
  let t = digits(text).replace(TIME, (x, h, m, m2) => add(`time ${Number(h)}:${m ?? m2}`, x));
  // "Tuesday, 3" or "วันอังคารที่ 3" without a month, made from "Tuesday at three"
  const alone = (x, w, n) => { add(`dayno ${Number(n)}`, x); return w + ' '; };
  t = t.replace(new RegExp(`((?<![a-z])(?:${DAYS.join('|')}) ?(?:,|ที่|the) ?)(\\d{1,2})(?:st|nd|rd|th)?(?![\\d,:]|\\.\\d| ?(?:of )?(?:${MONTHS.join('|')}))`, 'gi'), alone);
  MONTH.forEach((re, i) => { t = t.replace(re, (x, a, b) => (/^may$/.test(x.trim()) ? x : (a || b) ? add(`date ${Number(a || b)}/${i + 1}`, x) : add(`month ${i + 1}`, x))); });      // "may" is not May
  for (let i = 6; i >= 0; i--) t = t.replace(DAY[i], (x) => add(`day ${i + 1}`, x));      // Sunday first: in เสาร์อาทิตย์ it needs the Saturday
  t.replace(/(\d[\d,]*(?:\.\d+)?)\s*(million|thousand|ล้าน|แสน|หมื่น|พัน)?/gi, (x, n, u) => add(`number ${Math.round(Number(n.replace(/,/g, '')) * (UNIT[u?.toLowerCase()] || 1) * 1e6) / 1e6}`, x));
  return out;
}
/** Those that must be right: a small number can also be something the writer counted. */
export const hard = (claim) => !claim.startsWith('number ') || Number(claim.slice(7)) >= 1000;

/** What was said, ready to be asked. */
export function saidIn(text) {
  const t = digits(text), found = claims(t), numbers = numbersIn(text), months = new Set(), days = new Set();
  for (const k of found.keys()) { const [kind, v] = k.split(' '); if (kind === 'number') numbers.add(Number(v)); if (kind === 'date') numbers.add(Number(v.split('/')[0])); if (kind === 'time') { numbers.add(Number(v.split(':')[0])); numbers.add(Number(v.split(':')[1])); } }
  MONTHS.forEach((m, i) => { if (new RegExp(`(?<![a-z])(?:${m})(?![a-z])`, 'i').test(t)) months.add(i + 1); });
  DAYS.forEach((d, i) => { if (new RegExp(i === 6 ? 'sunday|อาทิตย์' : d, 'i').test(t)) days.add(i + 1); });
  // "the fifteenth", วันที่ 15
  const dates = new Set([...t.matchAll(/\bthe ([a-z]+(?:[ -][a-z]+)?|\d{1,2}(?:st|nd|rd|th))\b|วันที่ ?(\d{1,2})(?!\d)/gi)].flatMap((m) => (m[2] ? [Number(m[2])] : [...numbersIn(m[1])])));
  // "ปี 70" is 2570
  const years = new Set([...t.matchAll(/(?:ปี|พ\.ศ\.|\byear) ?(\d{2})(?![\d,.])/gi)].map((m) => Number(m[1])));
  return { found, numbers, months, days, dates, years };
}
/** The words of a line that nobody said. A day and its month may have been said apart ("the fifteenth", then "in February"). */
export function unsaid(text, said) {
  const n = said.numbers, ok = (k) => {
    if (said.found.has(k)) return true;
    const [kind, v] = k.split(' '), [a, b] = v.split(/[/:]/).map(Number);
    if (kind === 'month') return said.months.has(a);
    if (kind === 'dayno') return [...said.found.keys()].some((x) => x.startsWith(`date ${a}/`)) || said.dates.has(a);
    if (kind === 'day') return said.days.has(a);
    if (kind === 'date') return n.has(a) && said.months.has(b);
    if (kind === 'time') return [a, a - 12, a - 18, a - 6].some((h) => h >= 0 && n.has(h)) && (!b || n.has(b));      // บ่ายสาม is 15:00, สองทุ่ม is 20:00
    return n.has(a) || (a >= 1900 && a < 2700 && (n.has(a + 543) || n.has(a - 543) || said.years.has(a % 100) || said.years.has((a + 543) % 100)));                                // a year, in either calendar
  };
  return [...claims(text)].filter(([k]) => !ok(k)).map(([claim, words]) => ({ claim, words }));
}

const grams = (x) => { const t = x.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ''), s = new Set(); for (let i = 0; i + 3 <= t.length; i++) s.add(t.slice(i, i + 3)); return s; };
/** Looks lines up in the rows of a transcript: how much of a line (0..1) is found in one place, and where. Compared by groups of three letters. */
export function findIn(rows, wide = 2) {
  const all = rows.map(grams);
  return (line) => {
    const a = [...grams(line)], shares = [];
    let best = { share: 0, at: 0 };
    for (let i = 0; i < all.length; i++) {
      const here = all.slice(i, i + wide), share = a.filter((g) => here.some((r) => r.has(g))).length / (a.length || 1);
      shares.push(share); if (share > best.share) best = { share, at: i };
    }
    best.also = shares.flatMap((s, i) => (s && s >= best.share * 0.7 ? [i] : []));      // the rows that fit nearly as well: "and the training" in the agenda, and the training itself
    return best;
  };
}
/** Were the big amounts of a line said about the same thing? Gives how much of its wording is found around the amount (1 if it has none): two rows before
    and after, and up to ten rows before as long as no other big amount came in between ("how much for the marketing?" ... "350,000 baht"). A year is no amount. */
export function amountsIn(rows, near = 2, far = 10) {
  const all = rows.map((r) => grams(r.replace(/\d[\d,.]*/g, ' '))), has = rows.map((r) => numbersIn(r));
  rows.forEach((r, i) => { for (const k of claims(r).keys()) if (k.startsWith('number ')) has[i].add(Number(k.slice(7))); });
  const amount = (n) => n >= 1000 && !(Number.isInteger(n) && n >= 1900 && n < 2700), others = has.map((h) => [...h].filter(amount));
  return (line) => {
    const a = [...grams(line.replace(/\d[\d,.]*/g, ' '))], big = [...claims(line).keys()].filter((k) => k.startsWith('number ')).map((k) => Number(k.slice(7))).filter(amount);
    return Math.min(1, ...big.map((n) => Math.max(0, ...has.map((h, i) => { if (!h.has(n)) return 0; let from = i; while (from > 0 && from > i - far && !others[from - 1].some((x) => x !== n)) from--; const here = all.slice(Math.max(0, Math.min(from, i - near)), i + near + 1); return a.filter((g) => here.some((r) => r.has(g))).length / (a.length || 1); }))));
  };
}
const OTHER = /[^\p{Script=Thai}\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]+/gu;
/** Letters that are neither Thai nor English, and that nobody used: not in `all` (what was said, and the names). */
export const strange = (text, all) => (String(text).match(OTHER) || []).filter((x) => !all.includes(x));
/** A small model now and then puts letters of another alphabet into a Thai word (สาขاپิ่นเกล้า). The right word was said in the meeting: found by the letters
    around it. What is not found is cut out, or stays with `keep`. A name that really is written in other letters is in `all`, and stays. */
export function mend(text, all, keep = false) {
  const other = new RegExp(OTHER.source, 'gu'), esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  for (let i = 0, m; i < 20 && (m = other.exec(text)); i++) {
    if (all.includes(m[0])) continue;
    const before = text.slice(0, m.index), after = text.slice(m.index + m[0].length), a = before.match(/[^\s\d]{1,4}$/)?.[0] || '', b = after.match(/^[^\s\d]{1,4}/)?.[0] || '';
    let right = '';
    for (const [x, y] of [[a, b], [a.slice(-2), b], [a, b.slice(0, 2)], ['', b], [a, '']]) {
      if (x.length + y.length < 3) continue;
      const hit = all.match(new RegExp(`${x ? esc(x) : '(?<!\\p{L})'}([\\p{Script=Thai}\\p{Script=Latin}]{1,${m[0].length + 2}}?)${y ? esc(y) : '(?!\\p{L})'}`, 'u'));
      if (hit) { right = hit[1]; break; }
    }
    if (keep && !right) continue;
    text = before + right + after; other.lastIndex = before.length + right.length;
  }
  return text;
}
