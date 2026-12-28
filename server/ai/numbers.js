// Speech recognition writes numbers as words. "สามแสนห้าหมื่นบาท" and "three hundred and fifty thousand baht" become 350,000 here,
// before a language model sees them: small models make mistakes with long numbers, and this does not.
// Anything that is not clearly a number stays as it was.

const pretty = (n) => (Number.isInteger(n) ? n.toLocaleString('en-US') : n.toLocaleString('en-US', { maximumFractionDigits: 6 }));

// ---------------------------------------------------------------- Thai
const D = { 'ศูนย์': 0, 'หนึ่ง': 1, 'เอ็ด': 1, 'สอง': 2, 'ยี่': 2, 'สาม': 3, 'สี่': 4, 'ห้า': 5, 'หก': 6, 'เจ็ด': 7, 'แปด': 8, 'เก้า': 9 };
const U = { 'สิบ': 10, 'ร้อย': 100, 'พัน': 1000, 'หมื่น': 1e4, 'แสน': 1e5, 'ล้าน': 1e6 };
// Number words that are the beginning of other words: ห้าง (mall), ห้าม (do not; but not ห้ามีนาคม, 5 March), สามารถ (can), เก้าอี้ (chair), พันธุ์, เรียบร้อย (done).
const WORD = '(?:หนึ่ง|เอ็ด|สอง|ยี่|สาม(?!ารถ|ัญ|ี)|สี่(?!แยก)|ห้า(?!ง(?!าน|วด)|ม(?!ีนา|กรา|ิถุ|ื้อ|้วน|ัด))|หก(?!ล้ม)|เจ็ด|แปด|เก้า(?!อี้)|ศูนย์(?=หนึ่ง|สอง|สาม|สี่|ห้า|หก|เจ็ด|แปด|เก้า)|สิบ|(?<!เรียบ)ร้อย|พัน(?!ธ)|หมื่น|แสน|ล้าน)';
// "สองล้านครึ่ง" is 2.5 million, but "สองล้านครึ่งปีแรก" is two million in the first half of the year.
const HALF = '(?:(?<=พัน|หมื่น|แสน|ล้าน)ครึ่ง(?! ?(?:หนึ่ง|นึง|ปี|เดือน|วัน|ชั่วโมง|แรก|หลัง|ทาง)))';
const THAI = new RegExp(`${WORD}+(?:${HALF}|จุด(?:ศูนย์|หนึ่ง|สอง|สาม(?!ารถ)|สี่|ห้า(?!ง)|หก|เจ็ด|แปด|เก้า)+)?`, 'g'), ONE = /ศูนย์|หนึ่ง|เอ็ด|สอง|ยี่|สาม|สี่|ห้า|หก|เจ็ด|แปด|เก้า|สิบ|ร้อย|พัน|หมื่น|แสน|ล้าน/g;
const COUNTED = /^ ?(บาท|สตางค์|คน|ท่าน|ราย|วัน|สัปดาห์|อาทิตย์|เดือน|ปี|ชั่วโมง|นาที|วินาที|โมง|ทุ่ม|ครั้ง|รอบ|สาขา|ตัว|ชิ้น|อัน|กระป๋อง|แก้ว|กล่อง|ลัง|ใบ|เครื่อง|เปอร์เซ็นต์|เปอร์เซนต์|เรื่อง|ข้อ|แบบ|เจ้า|หน้า|ชั้น|ห้อง|ฉบับ|เมตร|กิโล|ตัน|ลิตร|ชุด|เมนู|มกราคม|กุมภาพันธ์|มีนาคม|เมษายน|พฤษภาคม|มิถุนายน|กรกฎาคม|สิงหาคม|กันยายน|ตุลาคม|พฤศจิกายน|ธันวาคม)/;

function thaiValue(words) {
  const t = words.match(ONE);
  let total = 0, group = 0, digit = null, last = Infinity, unit = 0;
  for (const [i, w] of t.entries()) {
    if (w in D) { if (digit !== null) return null; digit = D[w]; continue; }               // "สองสาม" is "two or three", not a number
    const u = U[w];
    if (u === 1e6) { if (total || (i && !group && digit === null)) return null; total = (i ? group + (digit ?? 0) : 1) * 1e6; group = 0; digit = null; last = Infinity; unit = u; continue; }
    if (u >= last || (digit === null && i > 0 && u !== 10)) return null;
    group += (digit ?? 1) * u; digit = null; last = unit = u;
  }
  if (t.length === 1 && !(t[0] in D) && t[0] !== 'สิบ') return null;                        // a bare "ล้าน" or "ร้อย"
  // "สองล้านสี่" is how people say 2.4 million, and "พันห้า" 1,500.
  if (digit !== null && unit >= 1000 && t.at(-1) !== 'เอ็ด') return total + group + digit * unit / 10;
  return total + group + (digit ?? 0);
}
// "สองถึงสามแสน" is 200,000 to 300,000: both share the unit.
const RANGE = /(?<!สิบ|ร้อย|พัน|หมื่น|แสน|ล้าน|วันที่ ?)(หนึ่ง|สอง|สาม|สี่|ห้า|หก|เจ็ด|แปด)( ?(?:ถึง|หรือ) ?)(?=(สอง|สาม|สี่|ห้า|หก|เจ็ด|แปด|เก้า)((?:สิบ|ร้อย|พัน|หมื่น|แสน)?ล้าน|ร้อย|พัน(?!ธ)|หมื่น|แสน))/g;
function thai(text) {
  text = text.replace(/ครึ่ง(พัน(?!ธ)|หมื่น|แสน|ล้าน)/g, (x, u, at) => (/(พัน|หมื่น|แสน|ล้าน)$/.test(text.slice(0, at)) ? x : `${/[ก-๙]$/.test(text.slice(0, at)) ? ' ' : ''}${pretty(U[u] / 2)}${/^[ก-๙]/.test(text.slice(at + x.length)) ? ' ' : ''}`))
    .replace(RANGE, (x, a, to, b, units, at, t) => (D[a] < D[b] ? `${/[ก-๙]$/.test(t.slice(0, at)) ? ' ' : ''}${pretty(D[a] * units.match(ONE).reduce((n, u) => n * U[u], 1))} ${to.trim()}` : x));
  return text.replace(THAI, (all, at) => {
    const half = /ครึ่ง$/.test(all), [whole, part] = all.replace(/ครึ่ง$/, '').split('จุด'), before = text.slice(0, at), after = text.slice(at + all.length), count = whole.match(ONE).length;
    let n = thaiValue(whole);
    if (half) n = (n ?? (count === 1 ? U[whole] : NaN)) + U[whole.match(ONE).at(-1)] / 2;
    if (n === null || Number.isNaN(n)) return all;
    if (part) n = Number(`${n}.${part.match(ONE).map((w) => D[w]).join('')}`);
    else if (count === 1 && !half && !/วันที่ ?$/.test(before) && !(whole === 'หนึ่ง' ? /^ ?\S+คม|^ ?\S+ยน|^ ?กุมภา/ : COUNTED).test(after)) return all;
    const year = n >= 2400 && n < 2700 && /(ปี|พ\.ศ\.|ศักราช|คม|ยน|พันธ์) ?$/.test(before);
    return (/[ก-๙]$/.test(before) ? ' ' : '') + (year ? String(n) : pretty(n)) + (/^[ก-๙]/.test(after) ? ' ' : '');
  });
}

// ---------------------------------------------------------------- English
const E = Object.fromEntries('zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ').map((w, i) => [w, i]));
const TENS = Object.fromEntries('twenty thirty forty fifty sixty seventy eighty ninety'.split(' ').map((w, i) => [w, (i + 2) * 10])), BIG = { thousand: 1e3, million: 1e6, billion: 1e9 };
const EW = [...Object.keys(E), ...Object.keys(TENS), 'hundred', ...Object.keys(BIG)].join('|');
const ENGLISH = new RegExp(`\\b(?:an? (?=hundred|thousand|million))?(?:${EW})\\b(?:[ -](?:${EW})\\b|(?<=hundred|thousand|million|billion) and (?:${EW})\\b)*(?: point(?: (?:${Object.keys(E).slice(0, 10).join('|')})\\b)+(?: (?:thousand|million|billion)\\b)?)?`, 'gi');

function englishValue(t) {
  let total = 0, group = 0, room = Infinity;                       // room: how big the next word may be, so "five six" and "twenty thirty" are not numbers
  for (const w of t) {
    if (w in BIG) { if (!group) return null; total += group * BIG[w]; group = 0; room = Infinity; } else if (w === 'hundred') { if (!group || group > 99) return null; group *= 100; room = 100; } else {
      const v = E[w] ?? TENS[w];
      if (v >= room) return null;
      group += v; room = w in TENS ? 10 : 0;
    }
  }
  return total + group;
}
const ORDINAL = Object.fromEntries('first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth thirteenth fourteenth fifteenth sixteenth seventeenth eighteenth nineteenth twentieth'.split(' ').map((w, i) => [w, i + 1]).concat([['thirtieth', 30]]));
const MONTH = 'january|february|march|april|may|june|july|august|september|october|november|december', SMALL = Object.keys(E).slice(1).join('|'), TEN = Object.keys(TENS).join('|');
// "The twenty second of march" is the 22nd, but "a twenty second pause" is not.
const TENTH = new RegExp(`(\\b(?:the|${MONTH}) )?\\b(twenty|thirty)[ -](first|second|third|fourth|fifth|sixth|seventh|eighth|ninth)\\b(?=( of\\b| (?:${MONTH})\\b)?)`, 'gi');
// "One and a half million", "half a million", "a million and a half".
const HALVES = [new RegExp(`\\b(?:((?:(?:${TEN})[ -])?(?:${SMALL})|${TEN}|\\d+) and a half|half an?) (hundred|thousand|million|billion)\\b`, 'gi'), new RegExp(`\\b(an?|(?:(?:${TEN})[ -])?(?:${SMALL})|${TEN}|\\d+) (thousand|million|billion) and a half\\b`, 'gi')];
// "Two to three hundred thousand": both share the unit.
const SHARED = new RegExp(`\\b((?:(?:${TEN})[ -])?(?:${SMALL})|${TEN})( (?:to|or) )(?=((?:(?:${TEN})[ -])?(?:${SMALL})|${TEN}) ((?:hundred )?(?:thousand|million|billion))\\b)`, 'gi');
const plain = (w) => (/^\d/.test(w) ? Number(w) : /^an?$/i.test(w) ? 1 : englishValue(w.toLowerCase().split(/[ -]/)));
const units = (w) => w.toLowerCase().split(' ').reduce((n, u) => n * (u === 'hundred' ? 100 : BIG[u]), 1);
function english(text) {
  text = text.replace(TENTH, (x, lead, ten, one, tail) => { const o = one.toLowerCase(), n = TENS[ten.toLowerCase()] + ORDINAL[o]; return o === 'second' && !lead && !tail ? x : `${lead || ''}${n}${o === 'first' ? 'st' : o === 'second' ? 'nd' : o === 'third' ? 'rd' : 'th'}`; })
    .replace(HALVES[0], (x, n, u) => pretty(((n ? plain(n) : 0) + 0.5) * units(u))).replace(HALVES[1], (x, n, u) => pretty((plain(n) + 0.5) * units(u)))
    .replace(SHARED, (x, a, to, b, u) => (plain(a) < plain(b) ? pretty(plain(a) * units(u)) + to : x));
  return text.replace(ENGLISH, (all) => {
    const [whole, rest] = all.toLowerCase().split(' point '), t = whole.replace(/^an? /, 'one ').split(/[ -]/).filter((w) => w && w !== 'and');
    // "twenty twenty seven" is a year.
    if (!rest && /^(nineteen|twenty)$/.test(t[0]) && t.length > 1 && (t[1] in TENS || E[t[1]] >= 10)) { const y = englishValue(t.slice(1)); return y !== null && y < 100 ? `${t[0] === 'twenty' ? 20 : 19}${y}` : all; }
    const n = englishValue(t);
    if (n === null) return all;
    if (rest) { const r = rest.split(' '), big = r.at(-1) in BIG ? BIG[r.pop()] : 1; return pretty(Math.round(Number(`${n}.${r.map((w) => E[w]).join('')}`) * big * 1e6) / 1e6); }
    return n < 10 && t.length === 1 ? all : pretty(n);
  // "Three hundred k". Not "4k", which is a screen.
  }).replace(/(?<![\d.,])(\d{1,3}(?:\.\d+)?) ?k(?![\p{L}\p{N}])/giu, (x, n) => (Number(n) >= 10 ? pretty(Number(n) * 1000) : x));
}

/** Numbers written as words, or in Thai digits, as digits. */
export const digits = (text) => english(thai(String(text).replace(/มราคม/g, 'มกราคม').replace(/[๐-๙]/g, (d) => String(d.charCodeAt(0) - 0x0E50))));

/** Every number in a text, however it was said: digits, words, "fifteenth", "ครึ่ง", "บ่ายโมง". For looking up whether a number was said at all. */
export function numbersIn(text) {
  const out = new Set(), t = String(text).toLowerCase(), plainly = digits(t);
  for (const x of plainly.match(/\d[\d,]*(?:\.\d+)?/g) || []) out.add(Number(x.replace(/,/g, '')));
  for (const [x] of t.matchAll(THAI)) {
    const w = x.replace(/ครึ่ง$/, '').split('จุด')[0], n = thaiValue(w), all = w.match(ONE);
    if (n !== null) { out.add(n); continue; }
    for (const v of all) if (v in D) out.add(D[v]);
    // "สองสามแสน": two or three hundred thousand
    const unit = all.filter((v) => v in U).reduce((k, v) => k * U[v], 1);
    if (all.length > 2 && all[0] in D && all[1] in D && all.slice(2).every((v) => v in U)) { out.add(D[all[0]] * unit); out.add(D[all[1]] * unit); }
  }
  const w = t.match(/[a-z]+/g) || [];
  w.forEach((x, i) => {
    const n = ORDINAL[x] ?? E[x] ?? TENS[x], next = ORDINAL[w[i + 1]] ?? E[w[i + 1]];
    if (n === undefined) return;
    if (n < 10 && n > 0 && w[i - 1] in TENS) { out.add(TENS[w[i - 1]] + n); return; }
    if (x in TENS && next > 0 && next < 10 && (w[i + 1] !== 'second' || plainly.includes(`${n + 2}nd`))) return;      // "twenty fifth" is not 20
    out.add(n);
  });
  for (const [, n] of plainly.matchAll(/(?<![\d.,])(\d) ?k(?![\p{L}\p{N}])/gu)) out.add(n * 1000);
  // Times of the day that are said without a number.
  if (/ครึ่ง|\bhalf\b/.test(t)) { out.add(0.5); out.add(30); }
  if (/เที่ยง(?!คืน)|\b(noon|midday)\b/.test(t)) out.add(12);
  if (/เที่ยงคืน|\bmidnight\b/.test(t)) { out.add(0); out.add(24); }
  if (/บ่ายโมง/.test(t)) { out.add(1); out.add(13); }
  if (/ทุ่ม(?!เท)/.test(t)) out.add(19);
  if (/\bquarter\b/.test(t)) { out.add(15); out.add(45); }
  for (const [, m, h] of t.matchAll(/\b(five|ten|quarter|twenty|twenty five) to ([a-z]+)/g)) if (E[h] >= 1 && E[h] <= 12) { out.add(E[h] - 1 || 12); out.add(60 - (m === 'quarter' ? 15 : m === 'twenty five' ? 25 : E[m] ?? TENS[m])); }
  return out;
}
