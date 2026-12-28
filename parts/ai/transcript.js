// Live transcript and meeting summary: what is shown on the page. Everything that comes from outside is written as text, never as HTML.

// ---------------------------------------------------------------- words
export const WORDS = {
  en: {
    transcript: 'Transcript', overview: 'Overview', points: 'Key points', decisions: 'Decisions', nothing: 'None',
    make: 'Make summary', view: 'View', getPdf: 'Download PDF', noSummary: 'No summary yet', noSummaryLong: 'There is no summary for this meeting yet.',
    live: 'Meeting is on', liveLong: 'The meeting is still going. The summary is written when it ends.',
    waiting: 'Waiting…', transcribing: 'Transcribing…', writing: 'Writing…', uploading: 'Uploading…',
    waitingLong: 'Waiting to start', transcribingLong: 'Turning speech into text', writingLong: 'Writing the summary', uploadingLong: 'Uploading the recording',
    goesOn: 'Keep this window open until it is done.', stayHere: 'Keep this page open until the upload is done.',
    'speech-off': 'Speech service is off', 'llm-off': 'Summary service is off', 'no-speech': 'No speech found', 'bad-file': 'File cannot be read', failed: 'Something went wrong',
    'speech-off-long': 'The speech service is not running, so the recording was not transcribed.', 'llm-off-long': 'The summary service is not running, so the summary was not written.',
    'no-speech-long': 'No speech was found in this meeting.', 'bad-file-long': 'This file could not be read. Please choose another one.', 'failed-long': 'The summary could not be made. Please try again.',
    tryAgain: 'Try again', choose: 'Choose a recording', 'too-big': 'The file is larger than 1 GB', busy: 'This meeting is being worked on', 'has-transcript': 'This meeting already has a transcript', 'no-browser': 'PDF cannot be made here. Please use Word.', 'no-access': 'You do not have access to this.', ended: 'The meeting has ended.',
    aiNote: 'Written by AI. Check before use.', aiLong: 'Written by AI from a long meeting. Check dates and amounts before use.', again: 'Write again', corrected: 'The transcript was corrected.', replaces: 'Your edits will be replaced.',
    edit: 'Edit', save: 'Save', saving: 'Saving…', cancel: 'Cancel', add: 'Add', remove: 'Remove', 'only-en': 'You are editing the English version only.', 'only-th': 'You are editing the Thai version only.', discard: 'Discard your changes?', discardYes: 'Discard', discardNo: 'Keep editing',
    notSaved: 'Not saved. Please try again.', elsewhere: 'This summary was changed somewhere else. Saving replaces that version.',
    download: 'Download', preparing: 'Preparing…', text: 'Text', withTranscript: 'Include transcript', notDownloaded: 'Could not download. Please try again.',
    search: 'Search transcript', clear: 'Clear', found: '{n} found', notFound: 'Nothing found', showAll: 'Show all {n} lines', noLines: 'No transcript yet.',
    speakHere: 'Words appear here as people speak.', newLines: 'New lines', fixLine: 'Correct this line', edited: 'Edited',
    lost: 'Reconnecting…', expired: 'Your access has ended. Please open this page again.', noLoad: 'Could not load the summary.', back: 'Back', language: 'Summary language',
    'mic-denied': 'Allow the microphone to use the transcript.', 'mic-missing': 'No microphone was found.', 'mic-lost': 'The microphone was disconnected.', offline: 'This did not work. Please try again.', behind: 'The transcript is falling behind; some words were left out.',
    'no-listening': 'The transcript could not start.', 'no-meeting': 'The transcript is not set up for this meeting.'
  },
  th: {
    transcript: 'บันทึกคำพูด', overview: 'ภาพรวม', points: 'ประเด็นสำคัญ', decisions: 'ข้อสรุป', nothing: 'ไม่มี',
    make: 'สร้างสรุป', view: 'ดูสรุป', getPdf: 'ดาวน์โหลด PDF', noSummary: 'ยังไม่มีสรุป', noSummaryLong: 'การประชุมนี้ยังไม่มีสรุป',
    live: 'กำลังประชุม', liveLong: 'การประชุมยังไม่จบ ระบบจะสรุปให้เมื่อจบการประชุม',
    waiting: 'รอคิว…', transcribing: 'กำลังถอดเสียง…', writing: 'กำลังสรุป…', uploading: 'กำลังอัปโหลด…',
    waitingLong: 'อยู่ในคิว รอเริ่มทำงาน', transcribingLong: 'กำลังถอดเสียงเป็นข้อความ', writingLong: 'กำลังเขียนสรุป', uploadingLong: 'กำลังอัปโหลดไฟล์บันทึก',
    goesOn: 'โปรดเปิดหน้าต่างนี้ไว้จนกว่าจะเสร็จ', stayHere: 'โปรดเปิดหน้านี้ไว้จนกว่าจะอัปโหลดเสร็จ',
    'speech-off': 'ระบบถอดเสียงไม่ทำงาน', 'llm-off': 'ระบบสรุปไม่ทำงาน', 'no-speech': 'ไม่พบเสียงพูด', 'bad-file': 'เปิดไฟล์ไม่ได้', failed: 'เกิดข้อผิดพลาด',
    'speech-off-long': 'ระบบถอดเสียงไม่ทำงาน จึงยังไม่ได้ถอดเสียง', 'llm-off-long': 'ระบบสรุปไม่ทำงาน จึงยังไม่ได้เขียนสรุป',
    'no-speech-long': 'ไม่พบเสียงพูดในการประชุมนี้', 'bad-file-long': 'เปิดไฟล์นี้ไม่ได้ โปรดเลือกไฟล์อื่น', 'failed-long': 'สร้างสรุปไม่สำเร็จ โปรดลองอีกครั้ง',
    tryAgain: 'ลองอีกครั้ง', choose: 'เลือกไฟล์บันทึก', 'too-big': 'ไฟล์มีขนาดเกิน 1 GB', busy: 'ระบบกำลังทำงานอยู่', 'has-transcript': 'การประชุมนี้มีบันทึกคำพูดแล้ว', 'no-browser': 'สร้าง PDF ที่นี่ไม่ได้ โปรดใช้ Word', 'no-access': 'คุณไม่มีสิทธิ์เข้าถึงส่วนนี้', ended: 'การประชุมจบแล้ว',
    aiNote: 'สรุปโดย AI โปรดตรวจสอบก่อนใช้งาน', aiLong: 'สรุปโดย AI จากการประชุมที่ยาว โปรดตรวจสอบวันที่และตัวเลขก่อนใช้งาน', again: 'สรุปใหม่', corrected: 'แก้ไขบันทึกคำพูดแล้ว', replaces: 'ข้อความที่แก้ไขไว้จะถูกแทนที่',
    edit: 'แก้ไข', save: 'บันทึก', saving: 'กำลังบันทึก…', cancel: 'ยกเลิก', add: 'เพิ่ม', remove: 'ลบ', 'only-en': 'กำลังแก้ไขเฉพาะฉบับภาษาอังกฤษ', 'only-th': 'กำลังแก้ไขเฉพาะฉบับภาษาไทย', discard: 'ทิ้งการแก้ไขนี้หรือไม่', discardYes: 'ทิ้ง', discardNo: 'แก้ไขต่อ',
    notSaved: 'บันทึกไม่สำเร็จ โปรดลองอีกครั้ง', elsewhere: 'สรุปนี้ถูกแก้ไขจากที่อื่น หากบันทึก ฉบับนั้นจะถูกแทนที่',
    download: 'ดาวน์โหลด', preparing: 'กำลังเตรียมไฟล์…', text: 'ไฟล์ข้อความ', withTranscript: 'รวมบันทึกคำพูด', notDownloaded: 'ดาวน์โหลดไม่สำเร็จ โปรดลองอีกครั้ง',
    search: 'ค้นหาในบันทึกคำพูด', clear: 'ล้าง', found: 'พบ {n} รายการ', notFound: 'ไม่พบข้อความที่ค้นหา', showAll: 'แสดงทั้งหมด {n} รายการ', noLines: 'ยังไม่มีบันทึกคำพูด',
    speakHere: 'คำพูดจะแสดงที่นี่เมื่อมีคนพูด', newLines: 'ข้อความใหม่', fixLine: 'แก้ไขข้อความนี้', edited: 'แก้ไขแล้ว',
    lost: 'กำลังเชื่อมต่อใหม่…', expired: 'หมดเวลาการเข้าใช้งาน โปรดเปิดหน้านี้ใหม่', noLoad: 'โหลดสรุปไม่สำเร็จ', back: 'กลับ', language: 'ภาษาของสรุป',
    'mic-denied': 'โปรดอนุญาตให้ใช้ไมโครโฟนเพื่อถอดเสียง', 'mic-missing': 'ไม่พบไมโครโฟน', 'mic-lost': 'ไมโครโฟนหลุดการเชื่อมต่อ', offline: 'ทำรายการไม่สำเร็จ โปรดลองอีกครั้ง', behind: 'ถอดเสียงไม่ทัน ข้อความบางส่วนอาจขาดไป',
    'no-listening': 'เริ่มถอดเสียงไม่ได้', 'no-meeting': 'การประชุมนี้ยังไม่ได้ตั้งค่าให้ถอดเสียง'
  }
};

// Material Design Icons (Apache 2.0). Drawn here so no icon font is needed.
const ICONS = {
  summary: 'M5,3C3.89,3 3,3.89 3,5V19C3,20.11 3.89,21 5,21H19C20.11,21 21,20.11 21,19V5C21,3.89 20.11,3 19,3H5M5,5H19V19H5V5M7,7V9H17V7H7M7,11V13H17V11H7M7,15V17H14V15H7Z',
  transcript: 'M15,20A1,1 0 0,0 16,19V4H8A1,1 0 0,0 7,5V16H5V5A3,3 0 0,1 8,2H19A3,3 0 0,1 22,5V6H20V5A1,1 0 0,0 19,4A1,1 0 0,0 18,5V9L18,19A3,3 0 0,1 15,22H5A3,3 0 0,1 2,19V18H13A2,2 0 0,0 15,20M9,6H14V8H9V6M9,10H14V12H9V10M9,14H14V16H9V14Z',
  points: 'M7,5H21V7H7V5M7,13V11H21V13H7M4,4.5A1.5,1.5 0 0,1 5.5,6A1.5,1.5 0 0,1 4,7.5A1.5,1.5 0 0,1 2.5,6A1.5,1.5 0 0,1 4,4.5M4,10.5A1.5,1.5 0 0,1 5.5,12A1.5,1.5 0 0,1 4,13.5A1.5,1.5 0 0,1 2.5,12A1.5,1.5 0 0,1 4,10.5M7,19V17H21V19H7M4,16.5A1.5,1.5 0 0,1 5.5,18A1.5,1.5 0 0,1 4,19.5A1.5,1.5 0 0,1 2.5,18A1.5,1.5 0 0,1 4,16.5Z',
  decisions: 'M12 2C6.5 2 2 6.5 2 12S6.5 22 12 22 22 17.5 22 12 17.5 2 12 2M12 20C7.59 20 4 16.41 4 12S7.59 4 12 4 20 7.59 20 12 16.41 20 12 20M16.59 7.58L10 14.17L7.41 11.59L6 13L10 17L18 9L16.59 7.58Z',
  next: 'M22,12A10,10 0 0,1 12,22A10,10 0 0,1 2,12A10,10 0 0,1 12,2A10,10 0 0,1 22,12M20,12A8,8 0 0,0 12,4A8,8 0 0,0 4,12A8,8 0 0,0 12,20A8,8 0 0,0 20,12M6,13V11H14L10.5,7.5L11.92,6.08L17.84,12L11.92,17.92L10.5,16.5L14,13H6Z',
  tick: 'M21,7L9,19L3.5,13.5L4.91,12.09L9,16.17L19.59,5.59L21,7Z',
  back: 'M20,11V13H8L13.5,18.5L12.08,19.92L4.16,12L12.08,4.08L13.5,5.5L8,11H20Z',
  down: 'M7.41,8.58L12,13.17L16.59,8.58L18,10L12,16L6,10L7.41,8.58Z',
  jump: 'M11,4H13V16L18.5,10.5L19.92,11.92L12,19.84L4.08,11.92L5.5,10.5L11,16V4Z',
  download: 'M5,20H19V18H5M19,9H15V3H9V9H5L12,16L19,9Z',
  pencil: 'M14.06,9L15,9.94L5.92,19H5V18.08L14.06,9M17.66,3C17.41,3 17.15,3.1 16.96,3.29L15.13,5.12L18.88,8.87L20.71,7.04C21.1,6.65 21.1,6 20.71,5.63L18.37,3.29C18.17,3.09 17.92,3 17.66,3M14.06,6.19L3,17.25V21H6.75L17.81,9.94L14.06,6.19Z',
  close: 'M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z',
  plus: 'M19,13H13V19H11V13H5V11H11V5H13V11H19V13Z',
  search: 'M9.5,3A6.5,6.5 0 0,1 16,9.5C16,11.11 15.41,12.59 14.44,13.73L14.71,14H15.5L20.5,19L19,20.5L14,15.5V14.71L13.73,14.44C12.59,15.41 11.11,16 9.5,16A6.5,6.5 0 0,1 3,9.5A6.5,6.5 0 0,1 9.5,3M9.5,5C7,5 5,7 5,9.5C5,12 7,14 9.5,14C12,14 14,12 14,9.5C14,7 12,5 9.5,5Z',
  info: 'M11,9H13V7H11M12,20C7.59,20 4,16.41 4,12C4,7.59 7.59,4 12,4C16.41,4 20,7.59 20,12C20,16.41 16.41,20 12,20M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M11,17H13V11H11V17Z',
  warn: 'M11,15H13V17H11V15M11,7H13V13H11V7M12,2C6.47,2 2,6.5 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M12,20A8,8 0 0,1 4,12A8,8 0 0,1 12,4A8,8 0 0,1 20,12A8,8 0 0,1 12,20Z',
  date: 'M19 3H18V1H16V3H8V1H6V3H5C3.89 3 3 3.9 3 5V19C3 20.11 3.9 21 5 21H19C20.11 21 21 20.11 21 19V5C21 3.9 20.11 3 19 3M19 19H5V9H19V19M19 7H5V5H19V7Z',
  time: 'M12,20A8,8 0 0,0 20,12A8,8 0 0,0 12,4A8,8 0 0,0 4,12A8,8 0 0,0 12,20M12,2A10,10 0 0,1 22,12A10,10 0 0,1 12,22C6.47,22 2,17.5 2,12A10,10 0 0,1 12,2M12.5,7V12.25L17,14.92L16.25,16.15L11,13V7H12.5Z',
  length: 'M12,20A7,7 0 0,1 5,13A7,7 0 0,1 12,6A7,7 0 0,1 19,13A7,7 0 0,1 12,20M19.03,7.39L20.45,5.97C20,5.46 19.55,5 19.04,4.56L17.62,6C16.07,4.74 14.12,4 12,4A9,9 0 0,0 3,13A9,9 0 0,0 12,22C17,22 21,17.97 21,13C21,10.88 20.26,8.93 19.03,7.39M11,14H13V8H11M15,1H9V3H15V1Z',
  people: 'M13.07 10.41A5 5 0 0 0 13.07 4.59A3.39 3.39 0 0 1 15 4A3.5 3.5 0 0 1 15 11A3.39 3.39 0 0 1 13.07 10.41M5.5 7.5A3.5 3.5 0 1 1 9 11A3.5 3.5 0 0 1 5.5 7.5M7.5 7.5A1.5 1.5 0 1 0 9 6A1.5 1.5 0 0 0 7.5 7.5M16 17V19H2V17S2 13 9 13 16 17 16 17M14 17C13.86 16.22 12.67 15 9 15S4.07 16.31 4 17M15.95 13A5.32 5.32 0 0 1 18 17V19H22V17S22 13.37 15.94 13Z'
};
const icon = (name, size = 18) => {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  for (const [k, v] of Object.entries({ viewBox: '0 0 24 24', width: size, height: size, 'aria-hidden': 'true', class: 'dmai-icon dmai-icon--' + name })) s.setAttribute(k, v);
  p.setAttribute('d', ICONS[name]); s.append(p);
  return s;
};

// ---------------------------------------------------------------- small tools
/** Seconds as 04:07, or 1:04:07. */
export const clock = (s) => { s = Math.max(0, Math.floor(Number(s) || 0)); const p = (n) => String(n).padStart(2, '0'), h = Math.floor(s / 3600); return (h ? h + ':' : '') + p(Math.floor(s / 60) % 60) + ':' + p(s % 60); };
/** Two letters for a name. Thai vowels that are written before the consonant are skipped: เกียรติ gives ก. */
export const initials = (name) => String(name || '').trim().split(/\s+/).slice(0, 2).map((w) => [...w].find((c) => /[\p{L}\p{N}]/u.test(c) && !/[เแโใไ]/.test(c)) || '').join('').toUpperCase();
const percent = (x) => Math.max(0, Math.min(100, Math.round((Number(x) || 0) * 100)));
/** Text cut where the search words are: [plain, match, plain, match, …]. */
export const pieces = (text, q) => (q ? String(text).split(new RegExp('(' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'giu')) : [String(text)]);
const WORKING = ['waiting', 'transcribing', 'writing'], NO = ['expired', 'no-access'];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
/** The word to show for an error; `long` for the page, short for a table. */
const wordFor = (code, long) => (long && WORDS.en[code + '-long'] ? code + '-long' : WORDS.en[code] ? code : long ? 'failed-long' : 'failed');
const problem = (code, extra = {}) => Object.assign(new Error(WORDS.en[code + '-long'] || WORDS.en[code] || code), { code, ...extra });

/** Makes elements whose words follow the chosen language. t: a word, tl: a label for icon buttons, tp: a placeholder, n: the number in it. */
function kit(first) {
  const k = { lang: first === 'th' ? 'th' : 'en' };
  k.t = (key, n) => (WORDS[k.lang][key] ?? key).replace('{n}', n ?? '');
  const put = (e) => {
    const d = e.dataset;
    if (d.dmaiT) e.textContent = k.t(d.dmaiT, d.dmaiN);
    if (d.dmaiTl) { e.setAttribute('aria-label', k.t(d.dmaiTl)); if (e.tagName === 'BUTTON') e.title = k.t(d.dmaiTl); }
    if (d.dmaiTp) { e.placeholder = k.t(d.dmaiTp); e.setAttribute('aria-label', k.t(d.dmaiTp)); }
  };
  k.word = (e, key, n) => { e.dataset.dmaiT = key; if (n != null) e.dataset.dmaiN = n; put(e); return e; };
  k.h = (tag, props = {}, ...kids) => {
    const e = document.createElement(tag);
    if (tag === 'button') e.type = 'button';
    for (const [key, v] of Object.entries(props)) {
      if (v == null || v === false) continue;
      if (key.startsWith('on')) e.addEventListener(key.slice(2), v);
      else if (key === 't' || key === 'tl' || key === 'tp' || key === 'n') e.dataset['dmai' + key[0].toUpperCase() + key.slice(1)] = v;
      else e.setAttribute(key, v === true ? '' : v);
    }
    put(e);
    e.append(...kids.flat().filter((x) => x != null && x !== false));
    return e;
  };
  k.setLang = (root, lang) => { k.lang = lang === 'th' ? 'th' : 'en'; root.lang = k.lang; root.querySelectorAll('[data-dmai-t], [data-dmai-tl], [data-dmai-tp]').forEach(put); };
  k.pick = (x) => (typeof x === 'function' ? x(k.lang) : x && typeof x === 'object' && !(x instanceof Node) && ('en' in x || 'th' in x) ? x[k.lang] ?? x.en ?? x.th : x);
  k.button = (key, props = {}, ic = null) => k.h('button', { ...props, class: 'dmai-btn ' + (props.class || '') }, ic && icon(ic, 16), k.h('span', { t: key }));
  return k;
}

/** The add-on's own box inside the host's element. Nothing outside it is touched. */
function mount(ui, el, cls, theme) {
  const root = ui.h('div', { class: `dmai-root ${cls}${theme === 'dark' ? ' dmai-dark' : ''}`, lang: ui.lang });
  let link = document.querySelector('link[href*="parts/ai/transcript.css"]');
  if (!link) { link = ui.h('link', { rel: 'stylesheet', href: new URL('transcript.css', import.meta.url).href }); document.head.append(link); }
  if (!link.sheet) { root.style.visibility = 'hidden'; for (const e of ['load', 'error']) link.addEventListener(e, () => { root.style.visibility = ''; }, { once: true }); }
  el.append(root);
  return root;
}

// ---------------------------------------------------------------- talking to the server
/** What a token says about its holder. Only for deciding what to show: the server checks it. */
export function claims(token) {
  try { return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(token.split('.')[0].replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)))) || {}; } catch { return {}; }
}
const refused = (status, d) => problem(status === 401 ? 'expired' : status === 403 ? 'no-access' : status === 413 ? 'too-big' : d.error === 'empty' ? 'bad-file' : typeof d.error === 'string' && d.error ? d.error : 'failed', { status, detail: d.message });
function client({ base = '/ai', meeting, token, fetch: own = null }) {
  const c = { base: String(base).replace(/\/+$/, ''), meeting: String(meeting), token, renews: typeof token === 'function', skew: 0, own }, fetch = own || ((...a) => globalThis.fetch(...a));
  let held = c.renews ? '' : String(token || ''), asking = null;
  const root = `${c.base}/meetings/${encodeURIComponent(c.meeting)}`;
  c.pass = async (fresh) => {
    if (c.renews && (fresh || !held || (claims(held).exp || Infinity) * 1000 < Date.now() + c.skew + 20000)) {
      asking ||= Promise.resolve().then(token).finally(() => { asking = null; });
      try { held = String((await asking) || ''); } catch { throw problem('offline'); }
    }
    return held;
  };
  c.role = () => claims(held).r || '';
  c.url = (path) => root + path;
  /** A fetch with the token. When the token has run out, it asks for a new one and tries again, once. `ms`: how long to wait for the answer to begin. */
  c.fetch = async (path, { method = 'GET', body, type, signal, ms = 30000 } = {}) => {
    for (let again = false; ; again = true) {
      const pass = await c.pass(again), stop = new AbortController(), off = () => stop.abort();
      let late = false;
      const timer = setTimeout(() => { late = true; off(); }, ms);
      if (signal?.aborted) off(); else signal?.addEventListener('abort', off, { once: true });
      let r;
      try { r = await fetch(root + path, { method, body, signal: stop.signal, cache: 'no-store', headers: { Authorization: 'Bearer ' + pass, ...(type ? { 'Content-Type': type } : {}) } }); }
      catch { throw problem('offline', { late }); } finally { clearTimeout(timer); }
      const now = Date.parse(r.headers.get('date') || '');
      if (now) c.skew = Math.abs(now - Date.now()) > 2000 ? now - Date.now() : 0;      // this computer's clock may be wrong
      if (r.status === 401 && !again && c.renews) { r.body?.cancel().catch(() => {}); continue; }
      if (r.ok) return r;
      const d = await r.json().catch(() => ({}));
      throw refused(r.status, d);
    }
  };
  c.json = async (path, o = {}) => (await c.fetch(path, 'json' in o ? { ...o, body: JSON.stringify(o.json), type: 'application/json' } : o)).json().catch(() => { throw problem('failed'); });
  return c;
}

/** Server-sent events from a fetch: unlike EventSource it can renew the token and keeps it out of the address. */
export function eventReader(onEvent) {
  let rest = '', name = '', data = [];
  return (chunk) => {
    const lines = (rest + chunk).split('\n');
    rest = lines.pop();
    for (const raw of lines) {
      const l = raw.replace(/\r$/, '');
      if (!l) { if (data.length) { let d; try { d = JSON.parse(data.join('\n')); } catch { d = null; } if (d) onEvent(name || 'message', d); } name = ''; data = []; }
      else if (l.startsWith('event:')) name = l.slice(6).trim();
      else if (l.startsWith('data:')) data.push(l.slice(5).replace(/^ /, ''));
    }
  };
}

/** Lines by number, so a line that comes twice (stream and list) is kept once. */
export class Lines {
  constructor() { this.map = new Map(); this.fresh = null; }
  put(l) {
    if (!l || l.seq == null) return false;
    this.fresh?.add(l.seq);
    const was = this.map.get(l.seq);
    if (was && was.text === l.text && was.speaker === l.speaker && was.at === l.at && !!was.edited === !!l.edited) return false;
    this.map.set(l.seq, l);
    return true;
  }
  /** Before asking for the whole list: what the stream brings from now on is newer than that list. */
  asking() { this.fresh = new Set(); }
  merge(list) {
    const newer = this.fresh || new Set(), there = new Set((list || []).map((l) => l.seq));
    let changed = false;
    this.fresh = null;
    for (const l of list || []) if (!newer.has(l.seq) && this.put(l)) changed = true;
    for (const seq of this.map.keys()) if (!there.has(seq) && !newer.has(seq)) { this.map.delete(seq); changed = true; }      // another recording was sent: the old lines are gone
    return changed;
  }
  get all() { return [...this.map.values()].sort((a, b) => a.at - b.at || a.seq - b.seq); }
}

const feeds = new Set(), buttons = new Set();
/** Tell everything on this page that shows this meeting to look again. */
const tell = (c) => { for (const f of feeds) if (f.c.base === c.base && f.c.meeting === c.meeting) f.look(); for (const b of buttons) if (b.c.base === c.base && b.c.meeting === c.meeting) b.look(); };

/** One live connection for each meeting and token, shared by all views on the page: a browser allows only six to one server. */
function follow(c, on) {
  let f = [...feeds].find((x) => x.c.base === c.base && x.c.meeting === c.meeting && x.c.token === c.token);
  if (!f) { f = openFeed(c); feeds.add(f); }
  f.subs.add(on);
  if (f.loaded) queueMicrotask(() => { if (f.subs.has(on)) { on('lines'); if (f.status) on('status', f.status); on('net', f.net); } });
  return { lines: f.lines, close() { f.subs.delete(on); if (!f.subs.size) { feeds.delete(f); f.close(); } } };
}
function openFeed(c) {
  const f = { c, lines: new Lines(), subs: new Set(), status: null, net: 'ok', loaded: false, unknown: false }, say = (...a) => [...f.subs].forEach((s) => s(...a));
  let open = true, stream = null, wake = () => {}, hideTimer = 0, news = 0;
  const net = (x) => { if (x !== f.net) { f.net = x; say('net', x); } };
  const nap = (ms) => new Promise((r) => { const t = setTimeout(r, ms); wake = () => { clearTimeout(t); r(); }; });
  const onEvent = (name, d) => {
    if (!open) return;
    if (name === 'status') { const was = f.status?.state; news++; f.status = d; say('status', d); if (was && was !== d.state) f.look(); }
    if (name === 'cleared') f.look();      // another recording takes the place of the old one
    if ((name === 'line' || name === 'edit') && f.lines.put(d)) say(name, d);
  };
  const load = async () => {
    f.lines.asking();
    const before = news;
    let d, m;
    try { [d, m] = await Promise.all([c.json('/transcript'), c.json('')]); f.unknown = false; }
    catch (e) { if (e.status !== 404) throw e; f.unknown = true; d = { lines: [] }; m = { summary: { state: 'none', progress: 0 } }; }      // the site has not told the add-on about this meeting yet
    if (!open) return;
    const changed = f.lines.merge(d.lines);
    if (changed || !f.loaded) { f.loaded = true; say('lines'); }
    if (m.summary && news === before) { f.status = m.summary; say('status', m.summary); }
  };
  f.look = () => { load().catch(() => {}); };
  const run = async () => {
    let tries = 0;
    await load().catch(() => {});
    while (open) {
      if (document.hidden && !stream) { await new Promise((r) => { wake = r; }); continue; }      // nobody is looking: leave the connection to others
      const mine = stream = new AbortController();
      let quiet = 0;
      try {
        // The stream first, then the list: nothing can fall in between. Without a stream (a proxy in the way) this loop keeps asking instead.
        const r = await c.fetch('/events', { signal: mine.signal, ms: 8000 }).catch((e) => { if (e.status === 401 || e.status === 403 || !open) throw e; return null; });
        await load();
        net(f.unknown ? 'no-meeting' : 'ok');
        if (r) {
          tries = 0;
          const read = eventReader(onEvent), reader = r.body.getReader(), text = new TextDecoder();
          const alive = () => { clearTimeout(quiet); quiet = setTimeout(() => mine.abort(), 45000); };      // the server says something every 15 s
          for (alive(); ;) { const { done, value } = await reader.read(); if (done) break; alive(); read(text.decode(value, { stream: true })); }
        }
      } catch (e) {
        if (!open) return;
        if (e.status === 401 || e.status === 403) { net(e.code); if (!c.renews) { stream = null; return; } } else if (e.code && tries) net('lost');
      } finally { clearTimeout(quiet); mine.abort(); }
      stream = null;
      if (open && !document.hidden) await nap(Math.min(15000, 500 * 2 ** tries++) * (0.8 + Math.random() * 0.4));
    }
  };
  const seen = () => {
    clearTimeout(hideTimer);
    if (document.hidden) hideTimer = setTimeout(() => stream?.abort(), 20000); else wake();
  };
  const online = () => wake();
  document.addEventListener('visibilitychange', seen); window.addEventListener('online', online);
  f.close = () => { open = false; clearTimeout(hideTimer); document.removeEventListener('visibilitychange', seen); window.removeEventListener('online', online); stream?.abort(); wake(); };
  run();
  return f;
}

/** Send a recording, with progress: fetch cannot tell how much has been sent. */
async function upload(c, file, onProgress, signal) {
  if (file.size > 1024 ** 3) throw problem('too-big');
  const leaving = (e) => { e.preventDefault(); e.returnValue = ''; };
  window.addEventListener('beforeunload', leaving);
  try {
    for (let again = false; ; again = true) {
      const pass = await c.pass(again);
      const [status, d] = c.own ? await c.own(c.url('/recording'), { method: 'POST', body: file, signal, headers: { Authorization: 'Bearer ' + pass, 'Content-Type': file.type || 'application/octet-stream', 'X-Filename': encodeURIComponent(file.name || 'recording') } })
        .then(async (r) => [r.status, await r.json().catch(() => ({}))], () => { throw problem('offline'); }) : await new Promise((ok, no) => {
        const x = new XMLHttpRequest();
        x.open('POST', c.url('/recording'));
        x.setRequestHeader('Authorization', 'Bearer ' + pass);
        x.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
        x.setRequestHeader('X-Filename', encodeURIComponent(file.name || 'recording'));
        x.upload.onprogress = (e) => { if (e.lengthComputable) onProgress(e.loaded / e.total); };
        x.onload = () => { let d = {}; try { d = JSON.parse(x.responseText); } catch { /* the status says enough */ } ok([x.status, d]); };
        x.onerror = x.onabort = () => no(problem('offline'));
        signal?.addEventListener('abort', () => x.abort(), { once: true });
        x.send(file);
      });
      if (status === 401 && !again && c.renews) continue;
      if (status >= 200 && status < 300) return d;
      throw refused(status, d);
    }
  } finally { window.removeEventListener('beforeunload', leaving); }
}

/** A server that cannot make a PDF sends the finished page: then this browser prints it, or saves it as a PDF. `name` is the file name it offers.
    The page goes into a frame of its own in which no script runs. Its looks are set by script, so a strict Content-Security-Policy does not stop them. */
let printed = null;
export async function printPage(html, name) {
  printed?.();
  const from = new DOMParser().parseFromString(html, 'text/html'), frame = document.createElement('iframe'), was = document.title;
  frame.setAttribute('sandbox', 'allow-same-origin allow-modals'); frame.setAttribute('aria-hidden', 'true'); frame.tabIndex = -1; frame.title = name;
  Object.assign(frame.style, { position: 'fixed', right: '0', bottom: '0', width: '0', height: '0', border: '0', visibility: 'hidden' });
  const there = new Promise((ok) => { frame.onload = ok; setTimeout(ok, 3000); });
  frame.srcdoc = '<!DOCTYPE html>'; document.body.append(frame); await there;
  const win = frame.contentWindow, doc = win.document, css = [...from.querySelectorAll('style')].map((s) => s.textContent).join('\n');
  let looks = null;
  try { looks = new win.CSSStyleSheet(); looks.replaceSync(css); doc.adoptedStyleSheets = [looks]; } catch { const s = doc.createElement('style'); s.textContent = css; doc.head.append(s); }
  doc.title = name; doc.documentElement.lang = from.documentElement.lang;
  doc.body.replaceChildren(...[...from.body.childNodes].map((n) => doc.importNode(n, true)));
  await Promise.race([Promise.all([...doc.fonts].map((f) => f.load().catch(() => {}))), new Promise((ok) => setTimeout(ok, 6000))]);
  await new Promise((ok) => { let n = 0; const t = setTimeout(ok, 300), step = () => (++n > 1 ? (clearTimeout(t), ok()) : requestAnimationFrame(step)); requestAnimationFrame(step); });
  // Some browsers take the name from the page around the frame.
  let over = false;
  const done = printed = () => { if (over) return; over = true; if (printed === done) printed = null; if (document.title === name) document.title = was; frame.remove(); };
  document.title = name;
  // Some browsers come back from print() at once and are still reading the page: it goes when they say so, or after ten minutes.
  win.addEventListener('afterprint', () => setTimeout(done, 500)); setTimeout(done, 600000);
  win.focus(); win.print();
}
/** Fetch a file and hand it to the browser to save. */
async function save(c, format, lang, transcript, signal) {
  const r = await c.fetch(`/summary.${format}?lang=${lang}&transcript=${transcript ? 1 : 0}`, { ms: 120000, signal }), page = format === 'pdf' && /^text\/html/.test(r.headers.get('content-type') || ''), blob = page ? null : await r.blob();
  const head = r.headers.get('content-disposition') || '', star = /filename\*=UTF-8''([^;]+)/i.exec(head), plain = /filename="?([^";]+)"?/i.exec(head);
  let name = `summary.${format}`;
  try { name = star ? decodeURIComponent(star[1]) : plain ? plain[1] : name; } catch { /* keep the simple name */ }
  if (page) return printPage(await r.text(), name.replace(/\.pdf$/, ''));
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}

// ---------------------------------------------------------------- listening
/**
 * Cuts a stream of samples into spoken pieces. A piece ends after 0.7 s of quiet. Somebody who talks without stopping is cut at a short
 * breath after 9 s, and at 15 s in the quietest moment of the last two seconds, so words are not cut in half.
 */
export class Utterances {
  constructor({ rate = 16000, quietMs = 700, breathMs = 240, softMs = 9000, maxMs = 15000, minMs = 180, padMs = 240 } = {}) {
    const n = (ms) => Math.round(ms / 20);
    Object.assign(this, { rate, frame: rate / 50, quiet: n(quietMs), breath: n(breathMs), soft: n(softMs), max: n(maxMs), min: n(minMs), pad: n(padMs), rest: new Float32Array(0), floor: 0.004, before: [], now: null, silent: 0, voiced: 0 });
  }
  /** Give it samples; get back what was just said: { samples, ago }, ago = ms since the speaker began. */
  push(samples) {
    const all = new Float32Array(this.rest.length + samples.length), done = [];
    all.set(this.rest); all.set(samples, this.rest.length);
    let i = 0;
    for (; i + this.frame <= all.length; i += this.frame) {
      const s = all.slice(i, i + this.frame);
      let e = 0;
      for (const x of s) e += x * x;
      const level = Math.sqrt(e / s.length), speech = level > Math.max(0.008, this.floor * 3), f = { s, level, speech };
      if (!speech) this.floor = this.floor * 0.95 + level * 0.05;          // follow the room's own noise
      if (!this.now) {
        this.before.push(f);
        if (this.before.length > this.pad) this.before.shift();
        if (speech) { this.now = this.before; this.before = []; this.voiced = 1; this.silent = 0; }
        continue;
      }
      this.now.push(f);
      if (speech) { this.voiced++; this.silent = 0; } else this.silent++;
      if (this.silent >= (this.now.length > this.soft ? this.breath : this.quiet)) done.push(...this.flush());
      else if (this.now.length >= this.max) done.push(...this.split());
    }
    this.rest = all.slice(i);
    return done;
  }
  split() {
    const n = this.now.length, from = n - 100, sum = (k) => { let x = 0; for (let j = k; j < k + 5; j++) x += this.now[j].level; return x; };
    let best = from;
    for (let k = from; k < n - 5; k++) if (sum(k) < sum(best)) best = k;
    const rest = this.now.slice(best + 3), out = this.flush(this.now.slice(0, best + 3), rest.length);
    this.now = rest; this.voiced = rest.filter((f) => f.speech).length; this.silent = 0;
    return out;
  }
  /** End whatever is being said now. */
  flush(parts = this.now, after = 0) {
    const ok = parts && parts.filter((f) => f.speech).length >= this.min;
    this.now = null; this.silent = 0; this.voiced = 0;
    if (!ok) return [];
    const samples = new Float32Array(parts.length * this.frame);
    parts.forEach((f, n) => samples.set(f.s, n * this.frame));
    return [{ samples, ago: (parts.length + after - Math.min(this.pad, parts.findIndex((f) => f.speech))) * 20 }];
  }
}

/** 16-bit mono WAV. */
export function wav(samples, rate = 16000) {
  const b = new DataView(new ArrayBuffer(44 + samples.length * 2)), str = (at, s) => [...s].forEach((c, n) => b.setUint8(at + n, c.charCodeAt(0)));
  str(0, 'RIFF'); b.setUint32(4, 36 + samples.length * 2, true); str(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true);
  b.setUint32(24, rate, true); b.setUint32(28, rate * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); str(36, 'data'); b.setUint32(40, samples.length * 2, true);
  for (let n = 0; n < samples.length; n++) b.setInt16(44 + n * 2, Math.max(-1, Math.min(1, samples[n])) * 0x7FFF, true);
  return b.buffer;
}

/** From the sound card's rate to 16 kHz, for browsers that will not do it themselves. A low-pass filter first, so high sounds do not fold back as noise. */
export class To16k {
  constructor(from) {
    this.step = from / 16000; this.at = 0; this.kept = new Float32Array(0);
    const half = Math.ceil(this.step * 12), cut = Math.min(1, 1 / this.step) * 0.94;
    this.taps = Float32Array.from({ length: half * 2 + 1 }, (_, i) => { const x = i - half, w = 0.54 + 0.46 * Math.cos((Math.PI * x) / half); return (x ? Math.sin(Math.PI * cut * x) / (Math.PI * x) : cut) * w; });
  }
  push(samples) {
    const all = new Float32Array(this.kept.length + samples.length), out = [], n = this.taps.length;
    all.set(this.kept); all.set(samples, this.kept.length);
    for (; Math.floor(this.at) + n <= all.length; this.at += this.step) { const from = Math.floor(this.at); let x = 0; for (let j = 0; j < n; j++) x += all[from + j] * this.taps[j]; out.push(x); }
    const used = Math.min(Math.floor(this.at), all.length);
    this.kept = all.slice(used); this.at -= used;
    return Float32Array.from(out);
  }
}

/** Runs in the browser's sound thread: hands over the microphone's samples in small packets. */
function tap() {
  globalThis.registerProcessor('dmai-tap', class extends globalThis.AudioWorkletProcessor {
    constructor() { super(); this.b = new Float32Array(1024); this.n = 0; }
    process([input]) { const c = input[0]; if (c) for (const x of c) { this.b[this.n++] = x; if (this.n === 1024) { this.port.postMessage(this.b.slice()); this.n = 0; } } return true; }
  });
}
if (globalThis.registerProcessor) tap();      // this file itself was loaded as the audio worklet, see addTap
async function addTap(ctx, own) {
  if (own) return ctx.audioWorklet.addModule(import.meta.url);      // a page that has no server: nothing to gain by trying the other way first
  const url = URL.createObjectURL(new Blob([`(${tap})()`], { type: 'text/javascript' }));
  // A page whose Content-Security-Policy forbids scripts made on the spot gets the same few lines from this file.
  try { await ctx.audioWorklet.addModule(url); } catch { await ctx.audioWorklet.addModule(import.meta.url); } finally { URL.revokeObjectURL(url); }
}

/** Listen to this person until stop() is called. See the top of this file. */
export async function transcribe({ track = null, muted = () => false, onLine = () => {}, onState = () => {}, onError = () => {}, ...o }) {
  const c = client(o), words = WORDS[o.lang === 'th' ? 'th' : 'en'], fail = (e) => { e.message = words[e.code + '-long'] || words[e.code] || e.detail || e.message; return e; };
  const now = typeof track === 'function' ? track : () => track;
  let own = null, ctx = null, node = null, source = null, heard = null, cut = new Utterances(), state = '', timer = 0, ended = null, more = null, over = false, last = false, lanes = 1, tries = 0, hold = 0;
  const waiting = [], going = new Set();
  const tellState = (s) => { if (s !== state) { state = s; onState(s); } };

  const send = ({ samples, ago }) => {
    if (over) return;
    if (waiting.length >= 20) return onError(fail(problem('behind')));
    waiting.push({ at: Date.now() - ago, body: wav(samples) });
    next();
  };
  // One at a time, so that a slow model does not use up the page's connections. At the end everything goes at once: the server takes last
  // words for a few seconds only. Nothing here is awaited by the call itself.
  const next = () => {
    while (!hold && waiting.length && going.size < lanes) { const job = deliver(waiting.shift()).finally(() => { going.delete(job); next(); }); going.add(job); }
  };
  const goOn = () => { clearTimeout(hold); hold = 0; next(); };
  const deliver = async (job) => {
    job.when ??= Math.round(job.at + c.skew);      // the same each time: this is how the server knows a sentence that comes twice
    try {
      const d = await c.json('/audio?at=' + job.when, { method: 'POST', type: 'audio/wav', body: job.body, ms: 120000 });
      tries = 0;
      if (d.line) onLine(d.line);
    } catch (e) {
      if (over) return;
      if (e.code === 'ended') { over = true; waiting.length = 0; off(); tellState('stopped'); }
      else if (!e.status || e.status >= 500 || e.status === 429) {
        // The connection is gone, or the server starts again. The words wait and go again, for as long as the server takes them.
        if (last) { if (!job.again) { job.again = true; await wait(1200); waiting.unshift(job); return; } }
        else if (Date.now() - job.at < 570000) {
          waiting.unshift(job); hold = setTimeout(goOn, Math.min(15000, 2000 * 2 ** tries));
          if (++tries !== 2) return;              // one miss is nobody's business; the second is told, once
        } else e = problem('behind');
      }
      onError(fail(e));
    }
  };
  const hear = (samples) => {
    if (muted()) { cut.flush().forEach(send); return tellState('muted'); }
    cut.push(more ? more.push(samples) : samples).forEach(send);
    tellState(cut.now ? 'speaking' : 'listening');
  };
  const connect = (t) => {
    source?.disconnect(); source = null; heard = t;
    if (!t || t.readyState === 'ended') { cut.flush().forEach(send); return tellState('waiting'); }
    source = ctx.createMediaStreamSource(own || new MediaStream([t]));
    source.connect(node);
    tellState(muted() ? 'muted' : 'listening');
  };
  const wake = () => { if (ctx && ctx.state !== 'running' && ctx.state !== 'closed') ctx.resume().catch(() => {}); };
  const off = () => {
    clearInterval(timer); timer = 0;
    for (const e of ['pointerdown', 'keydown']) document.removeEventListener(e, wake);
    window.removeEventListener('online', goOn);
    if (node) node.port.onmessage = null;
    source?.disconnect();
    if (ctx && ctx.state !== 'closed') ctx.close().catch(() => {});
    own?.getTracks().forEach((t) => t.stop());      // only a microphone that was opened here; the call keeps its own
  };
  const open = async (options) => { ctx = new AudioContext(options); await addTap(ctx, !!c.own); node = new AudioWorkletNode(ctx, 'dmai-tap', { numberOfInputs: 1, numberOfOutputs: 0 }); node.port.onmessage = (e) => hear(e.data); };

  if (!track) {
    try { own = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 } }); }
    catch (e) { throw fail(problem(e?.name === 'NotFoundError' ? 'mic-missing' : 'mic-denied')); }
  }
  // If listening cannot start, the microphone must not stay on.
  try {
    const first = own ? own.getAudioTracks()[0] : now();
    await open({ sampleRate: 16000 });
    try { connect(first); }
    catch { await ctx.close(); await open(); more = new To16k(ctx.sampleRate); connect(first); }      // Firefox: a microphone keeps its own rate
  } catch (e) { off(); throw fail(problem('no-listening', { detail: e.message })); }      // also on a page that is not https
  wake();
  for (const e of ['pointerdown', 'keydown']) document.addEventListener(e, wake);      // some browsers keep sound asleep until the first click
  window.addEventListener('online', goOn);
  let lost = false;
  timer = setInterval(() => {
    wake();
    const t = own ? own.getAudioTracks()[0] : now();
    if (own && t.readyState === 'ended' && !lost) { lost = true; connect(null); onError(fail(problem('mic-lost'))); }
    else if (!own && (t || null) !== heard && !(heard === null && t?.readyState === 'ended')) connect(t || null);
    else if (heard && heard.readyState === 'ended') connect(null);
  }, 500);
  c.json('').catch(() => {});      // learns the server's clock, so everybody's words get the right time

  return () => ended ||= (async () => { last = true; lanes = 6; cut.flush().forEach(send); off(); goOn(); while (going.size) await Promise.all(going); tellState('stopped'); })();
}

// ---------------------------------------------------------------- transcript lines, used by the panel and the summary page
function lineList(ui, c, { canEdit, onEdited = () => {} }) {
  const { h } = ui, el = h('ol', { class: 'dmai-lines' }), rows = new Map();
  let editing = 0;
  const words = (text, q) => pieces(text, q).map((x, i) => (i % 2 ? h('mark', {}, x) : x));
  const lang = (text) => (/[\u0E00-\u0E7F]/.test(text) ? 'th' : 'en');

  const row = (l, q) => {
    const li = h('li', { class: 'dmai-line' + (l.speaker ? '' : ' dmai-line--mixed') });
    const text = h('p', { class: 'dmai-said', lang: lang(l.text) }, words(l.text, q), l.edited && ' ', l.edited && h('span', { class: 'dmai-edited', t: 'edited', lang: ui.lang }));
    li.append(h('span', { class: 'dmai-time' }, clock(l.at)), ...(l.speaker ? [h('span', { class: 'dmai-face', 'aria-hidden': 'true' }, initials(l.speaker)), h('span', { class: 'dmai-who', title: l.speaker }, words(l.speaker, q))] : []), text);
    if (canEdit) { const pen = h('button', { class: 'dmai-tool dmai-pen', tl: 'fixLine', onclick: () => edit(l, li, text, pen) }, icon('pencil', 16)); li.append(pen); }
    return li;
  };
  const edit = (l, li, text, pen) => {
    if (li.classList.contains('is-editing')) return;
    const area = h('textarea', { rows: 1, tl: 'fixLine', lang: lang(l.text) }), note = h('span', { class: 'dmai-bad', role: 'alert' });
    const ok = ui.button('save', { class: 'dmai-btn--primary dmai-btn--sm', onclick: () => done(true) }), no = ui.button('cancel', { class: 'dmai-btn--ghost dmai-btn--sm', onclick: () => done(false) });
    const box = h('div', { class: 'dmai-fix' }, area, h('div', { class: 'dmai-row' }, note, no, ok));
    const close = () => { editing--; rows.delete(l.seq); li.remove(); };      // show() draws it again
    const done = async (keep) => {
      const said = area.value.replace(/\s+/g, ' ').trim();
      if (keep && said && said !== l.text) {
        ok.disabled = no.disabled = area.readOnly = true;
        try {
          const d = await c.json('/transcript/' + encodeURIComponent(l.seq), { method: 'PATCH', json: { text: said } }), now = d.line || d;
          close(); onEdited(now && now.seq != null ? now : { ...l, text: said, edited: true });
        } catch (e) { ok.disabled = no.disabled = area.readOnly = false; ui.word(note, e.code === 'expired' ? 'expired' : 'notSaved'); area.focus(); return; }
      } else { close(); onEdited(null); }
      el.querySelector(`[data-dmai-seq="${CSS.escape(String(l.seq))}"] .dmai-pen`)?.focus();
    };
    editing++; li.classList.add('is-editing');
    area.value = l.text;
    text.replaceWith(box);
    grows(area);
    area.addEventListener('input', () => { ok.disabled = !area.value.trim(); });
    area.addEventListener('keydown', (e) => {
      e.stopPropagation();      // the room has its own keys
      if (e.isComposing) return;
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); done(true); }
      if (e.key === 'Escape') { e.preventDefault(); done(false); }
    });
    area.focus(); area.setSelectionRange(area.value.length, area.value.length);
  };

  return {
    el, get editing() { return editing > 0; },
    /** Bring the list on screen in line with `lines`. Rows that did not change are not touched, so nothing jumps and typing goes on. */
    show(lines, q = '', isNew = false) {
      let before = null, at = el.firstChild;
      const keep = new Set();
      for (const l of lines) {
        let r = rows.get(l.seq);
        if (!r || ((r.l !== l || r.q !== q) && !r.li.classList.contains('is-editing'))) {
          const li = row(l, q);
          li.dataset.dmaiSeq = l.seq;
          if (isNew && !r) li.classList.add('is-new');
          if (r?.li.parentNode) { if (at === r.li) at = r.li.nextSibling; r.li.remove(); }
          rows.set(l.seq, r = { l, q, li });
        }
        keep.add(l.seq);
        // The same person going on: no need to say the name again, for a minute.
        const same = !q && l.speaker && before && before.speaker === l.speaker && l.at - before.named < 60;
        r.li.classList.toggle('dmai-line--same', !!same);
        before = { speaker: l.speaker, named: same ? before.named : l.at };
        if (r.li === at) at = at.nextSibling; else el.insertBefore(r.li, at);
      }
      for (const [seq, r] of rows) if (!keep.has(seq)) { if (r.li.classList.contains('is-editing')) editing--; r.li.remove(); rows.delete(seq); }
    }
  };
}
/** A text box as tall as its text. */
function grows(area) { const fit = () => { area.style.height = 'auto'; area.style.height = area.scrollHeight + 2 + 'px'; }; area.addEventListener('input', fit); fit(); requestAnimationFrame(fit); return fit; }

// ---------------------------------------------------------------- the live transcript in the meeting room
export function transcriptPanel(el, { theme = 'dark', canEdit = false, empty = null, ...o }) {
  const ui = kit(o.lang), { h } = ui, c = client(o), root = mount(ui, el, 'dmai-panel', theme);
  const list = lineList(ui, c, { canEdit, onEdited: (l) => { if (l) feed.lines.put(l); draw(); } });
  const nothing = h('div', { class: 'dmai-empty' }, icon('transcript', 28), h('p', { t: 'speakHere' }), empty);
  const scroll = h('div', { class: 'dmai-scroll', tabindex: 0, role: 'region', tl: 'transcript' }, list.el);
  const jump = h('button', { class: 'dmai-jump', hidden: true, onclick: () => { end = true; toEnd(); scroll.focus({ preventScroll: true }); } }, icon('jump', 16), h('span', { t: 'newLines' }));
  const note = h('p', { class: 'dmai-net', role: 'status', hidden: true });
  const heard = h('div', { class: 'dmai-sr', role: 'log' });      // read out by screen readers: new lines only, not the whole list
  let end = true, first = true, alive = true;
  root.append(note, nothing, scroll, jump, heard);

  const toEnd = () => { if (end && !list.editing) { scroll.scrollTop = scroll.scrollHeight; jump.hidden = true; } };
  const draw = () => {
    const lines = feed.lines.all;
    nothing.hidden = lines.length > 0; scroll.hidden = !lines.length;
    list.show(lines, '', !first);
    if (lines.length) first = false;
    toEnd();
  };
  const feed = follow(c, (what, d) => {
    if (!alive) return;
    if (what === 'lines' || what === 'edit') draw();
    if (what === 'line') {
      draw();
      if (!end || list.editing) jump.hidden = false;
      heard.replaceChildren(h('p', { lang: /[\u0E00-\u0E7F]/.test(d.text) ? 'th' : 'en' }, (d.speaker ? d.speaker + ': ' : '') + d.text));
    }
    if (what === 'net') { note.hidden = d === 'ok'; if (d !== 'ok') ui.word(note, d); }
  });
  scroll.addEventListener('scroll', () => { end = scroll.scrollHeight - scroll.scrollTop - scroll.clientHeight < 40; if (end) jump.hidden = true; }, { passive: true });
  const size = new ResizeObserver(toEnd);      // opened, or made smaller: stay at the newest line
  size.observe(scroll);
  nothing.hidden = false; scroll.hidden = true;

  return { destroy() { alive = false; size.disconnect(); feed.close(); root.remove(); }, setLang(l) { ui.setLang(root, l); } };
}

// ---------------------------------------------------------------- the summary page
const HALF = { overview: '', points: [], decisions: [], next: [] }, LISTS = ['points', 'decisions', 'next'];      // `next` (who does what) comes from the server and is kept, but it is not shown
const list = (x) => (Array.isArray(x) ? x : x ? [x] : []).map((s) => String(s));
const half = (x) => ({ ...HALF, overview: String(x?.overview || ''), ...Object.fromEntries(LISTS.map((k) => [k, list(x?.[k])])) });
const tidy = (x) => ({ overview: x.overview.trim(), ...Object.fromEntries(LISTS.map((k) => [k, x[k].map((s) => s.trim()).filter(Boolean)])) });

export function summaryView(el, { canEdit = false, title = '', meta = [], onBack = null, backLabel = null, ...o }) {
  const ui = kit(o.lang), { h } = ui, c = client(o), root = mount(ui, el, 'dmai-page'), gone = new AbortController();
  let alive = true, feed = null, doc = ui.lang, status = null, sum = null, known = '', news = 0, base = null, draft = null, changed = false, corrected = false, sending = null, own = '', error = '', q = '', all = false, turn = 0, words = false;

  // ---- top: back, title, what the meeting was, and what can be done
  const head = h('div', { class: 'dmai-head' }), info = h('div', { class: 'dmai-meta' }), name = h('h2', { class: 'dmai-title' });
  const tabs = ['en', 'th'].map((l) => h('button', { lang: l, onclick: () => { doc = l; paint(true); } }, l === 'th' ? 'ไทย' : 'English'));
  const toggle = h('div', { class: 'dmai-lang', role: 'group', tl: 'language' }, tabs);
  const editBtn = ui.button('edit', { class: 'dmai-btn--outline', onclick: () => begin() }, 'pencil');
  const getWord = h('span', { t: 'download' }), get = h('button', { class: 'dmai-btn dmai-btn--primary', 'aria-haspopup': 'menu', 'aria-expanded': 'false', onclick: () => (menu.hidden ? openMenu() : closeMenu()) }, icon('download', 16), getWord, icon('down', 16));
  const item = (format, word, key) => h('button', { role: 'menuitem', tabindex: -1, onclick: () => download(format) }, h('span', key ? { t: key } : {}, key ? null : word));
  const withWords = h('button', { role: 'menuitemcheckbox', 'aria-checked': 'false', tabindex: -1, class: 'dmai-check', onclick: () => { words = !words; withWords.setAttribute('aria-checked', String(words)); } }, h('span', { class: 'dmai-box' }, icon('tick', 14)), h('span', { t: 'withTranscript' }));
  const menu = h('div', { class: 'dmai-menu', role: 'menu', tl: 'download', hidden: true }, item('pdf', 'PDF'), item('doc', 'Word'), item('txt', '', 'text'), h('div', { class: 'dmai-rule', role: 'separator' }), withWords);
  const actions = h('div', { class: 'dmai-actions' }, toggle, editBtn, h('div', { class: 'dmai-drop' }, get, menu));
  const back = onBack && h('button', { class: 'dmai-back', onclick: () => leave(onBack) }, icon('back', 18), h('span', backLabel ? {} : { t: 'back' }));
  head.append(...[back, h('div', { class: 'dmai-bar' }, h('div', { class: 'dmai-titles' }, name, info), actions)].filter(Boolean));
  const texts = () => {
    if (backLabel) back?.lastChild.replaceChildren(String(ui.pick(backLabel) ?? ''));
    name.textContent = ui.pick(title) || own;
    const rows = [].concat(ui.pick(meta) ?? []).map((m) => (m && typeof m === 'object' && 'text' in m ? [m.icon, ui.pick(m.text)] : ['', ui.pick(m)])).filter((m) => m[1]);
    info.replaceChildren(...rows.map(([ic, text]) => h('span', {}, ICONS[ic] && icon(ic, 16), String(text)))); info.hidden = !rows.length;
  };

  // ---- one quiet line: written by AI
  const noteText = h('span', { t: 'aiNote' }), noteYes = ui.button('again', { class: 'dmai-btn--text', onclick: () => (sum?.edited && !asked ? ask(true) : again()) }), noteNo = ui.button('cancel', { class: 'dmai-btn--text dmai-quiet', hidden: true, onclick: () => ask(false) });
  const note = h('div', { class: 'dmai-note' }, icon('info', 16), noteText, noteYes, noteNo);
  let asked = false;
  const ask = (yes) => { asked = yes; paint(); (yes ? noteNo : noteYes).focus(); };

  // ---- while it is being made, or when it could not be
  const jobWord = h('p', { class: 'dmai-job-word', role: 'status' }), jobPct = h('span', { class: 'dmai-pct', 'aria-hidden': 'true' }), fill = h('i'), bar = h('div', { class: 'dmai-progress', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100 }, fill), hint = h('p', { class: 'dmai-hint' });
  const retry = ui.button('tryAgain', { class: 'dmai-btn--outline', onclick: () => again() }), pick = ui.button('choose', { class: 'dmai-btn--outline', onclick: () => file.click() });
  const file = h('input', { type: 'file', accept: 'audio/*,video/*,.m4a,.mp3,.wav,.mp4,.aac', hidden: true, onchange: () => { const f = file.files[0]; file.value = ''; if (f) send(f); } });
  const jobIcon = h('span', { class: 'dmai-job-icon' }), jobDo = h('div', { class: 'dmai-job-do' }, retry, pick), job = h('section', { class: 'dmai-card dmai-job' }, h('div', { class: 'dmai-job-top' }, jobIcon, jobWord, jobPct), bar, hint, jobDo, file);

  // ---- the summary itself
  const grid = h('div', { class: 'dmai-grid' });
  const card = (key, body) => h('section', { class: 'dmai-card' }, h('h3', { class: 'dmai-h' }, icon(key === 'overview' ? 'summary' : key, 18), h('span', {}, WORDS[doc][key])), body);
  const area = (value, onText, label) => { const a = h('textarea', { rows: 1, 'aria-label': label }); a.value = value; a.addEventListener('input', () => { changed = true; onText(a.value); }); a.addEventListener('keydown', (e) => e.stopPropagation()); fits.push(grows(a)); return a; };
  let fits = [];
  const editList = (key) => {
    const items = draft[doc][key], ul = h('ul', { class: 'dmai-list dmai-list--edit' }), read = () => { changed = true; items.splice(0, items.length, ...[...ul.querySelectorAll('textarea')].map((a) => a.value)); };
    const row = (text, after = null) => {
      const a = area(text, read, WORDS[doc][key]), li = h('li', {}, a, h('button', { class: 'dmai-tool', tl: 'remove', onclick: () => { const to = li.nextElementSibling || li.previousElementSibling; li.remove(); read(); (to?.querySelector('textarea') || more).focus(); } }, icon('close', 16)));
      a.addEventListener('keydown', (e) => {
        if (e.isComposing) return;
        if (e.key === 'Enter') { e.preventDefault(); const rest = a.value.slice(a.selectionEnd); a.value = a.value.slice(0, a.selectionStart); a.dispatchEvent(new Event('input')); const b = row(rest, li); read(); b.focus(); b.setSelectionRange(0, 0); }
        if (e.key === 'Backspace' && !a.value && ul.children.length > 1) { e.preventDefault(); const to = (li.previousElementSibling || li.nextElementSibling).querySelector('textarea'); li.remove(); read(); to.focus(); }
      });
      a.addEventListener('paste', (e) => {
        const parts = (e.clipboardData?.getData('text') || '').split(/\r?\n/).map((x) => x.replace(/^\s*[-•*]\s+/, '').trim()).filter(Boolean);
        if (parts.length < 2) return;
        e.preventDefault(); a.setRangeText(parts[0], a.selectionStart, a.selectionEnd, 'end'); a.dispatchEvent(new Event('input'));
        let last = li; for (const x of parts.slice(1)) last = row(x, last).parentNode; read(); last.querySelector('textarea').focus();
      });
      if (after) after.after(li); else ul.append(li);
      return a;
    };
    const more = ui.button('add', { class: 'dmai-btn--text', onclick: () => { row('').focus(); read(); } }, 'plus');
    items.forEach((x) => row(x));
    return h('div', {}, ul, more);
  };
  const paintDoc = () => {
    fits = [];
    grid.hidden = !sum; grid.lang = doc;
    if (!sum) return grid.replaceChildren();
    const x = draft ? draft[doc] : sum[doc], none = () => h('p', { class: 'dmai-none' }, WORDS[doc].nothing);
    const body = (key) => (draft ? editList(key) : x[key].length ? h('ul', { class: 'dmai-list' + (key === 'decisions' ? ' dmai-list--tick' : '') }, x[key].map((s) => h('li', {}, key === 'decisions' && icon('tick', 18), h('span', {}, s)))) : none());
    grid.replaceChildren(
      h('div', { class: 'dmai-col' }, card('overview', draft ? area(x.overview, (v) => { draft[doc].overview = v; }, WORDS[doc].overview) : x.overview ? h('p', { class: 'dmai-overview' }, x.overview) : none()), card('points', body('points'))),
      h('div', { class: 'dmai-col' }, card('decisions', body('decisions'))));
    fits.forEach((f) => f());
  };
  const refit = () => fits.forEach((f) => f());

  // ---- editing
  const editNote = h('span', { class: 'dmai-edit-note', role: 'status' }), editNo = ui.button('cancel', { class: 'dmai-btn--ghost', onclick: () => stopEdit() }), editYes = ui.button('save', { class: 'dmai-btn--primary', onclick: () => keep() });
  const editBar = h('div', { class: 'dmai-editbar', hidden: true }, editNote, editNo, editYes);
  let leaving = null, busy = false;
  const guard = (e) => { if (changed) { e.preventDefault(); e.returnValue = ''; } };
  const begin = () => { if (!sum) return; base = sum; draft = { th: half(sum.th), en: half(sum.en) }; changed = false; error = ''; window.addEventListener('beforeunload', guard); paint(true); grid.querySelector('textarea')?.focus(); };
  const finish = () => { draft = base = null; changed = busy = false; leaving = null; window.removeEventListener('beforeunload', guard); paint(true); editBtn.focus(); };
  /** Go somewhere else, but ask first when there is something to lose. */
  const leave = (go) => { if (!draft || !changed) return go(); leaving = go; paint(); editYes.focus(); };
  const stopEdit = () => { const go = leaving || (() => {}); if (leaving || !changed) { finish(); go(); } else leave(go); };
  const keep = async () => {
    if (leaving) { leaving = null; paint(); grid.querySelector('textarea')?.focus(); return; }
    const json = {};
    for (const l of ['th', 'en']) { const now = tidy(draft[l]); if (JSON.stringify(now) !== JSON.stringify(tidy(base[l]))) json[l] = now; }
    if (!Object.keys(json).length) return finish();
    busy = true; error = ''; paint();
    try {
      await c.json('/summary', { method: 'PATCH', json });
      if (!alive) return;
      sum = { ...sum, ...Object.fromEntries(Object.entries(json).map(([l, x]) => [l, half(x)])), edited: true };
      finish(); tell(c); load();
    } catch (e) { if (!alive) return; busy = false; error = NO.includes(e.code) ? e.code : 'notSaved'; paint(); }
  };

  // ---- download menu
  const items = () => [...menu.querySelectorAll('button')];
  const outside = (e) => { if (!menu.parentNode.contains(e.target)) closeMenu(); };
  const openMenu = () => { menu.hidden = false; get.setAttribute('aria-expanded', 'true'); document.addEventListener('pointerdown', outside, true); items()[0].focus(); };
  const closeMenu = (focus) => { if (menu.hidden) return; menu.hidden = true; get.setAttribute('aria-expanded', 'false'); document.removeEventListener('pointerdown', outside, true); if (focus) get.focus(); };
  menu.addEventListener('keydown', (e) => {
    const all = items(), i = all.indexOf(root.ownerDocument.activeElement), to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: all.length - 1 }[e.key];
    if (to != null) { e.preventDefault(); all[(to + all.length) % all.length].focus(); }
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeMenu(true); }
    if (e.key === 'Tab') closeMenu();
  });
  get.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown' && menu.hidden) { e.preventDefault(); openMenu(); } });
  const download = async (format) => {
    closeMenu(true);
    get.disabled = true; ui.word(getWord, 'preparing'); error = ''; paint();
    try { await save(c, format, doc, words, gone.signal); } catch (e) { if (alive) error = ['expired', 'no-access', 'no-browser'].includes(e.code) ? e.code : 'notDownloaded'; }
    if (alive) { get.disabled = false; ui.word(getWord, 'download'); paint(); }
  };

  // ---- making it
  const again = async () => {
    asked = false; error = ''; noteYes.disabled = retry.disabled = true;
    const before = news;
    try { const s = await c.json('/summary', { method: 'POST' }); if (!alive) return; corrected = false; setStatus(s.state ? s : { state: 'waiting', progress: 0 }, before); tell(c); }
    catch (e) { if (alive) { error = wordFor(e.code, true); paint(); } }
    noteYes.disabled = retry.disabled = false;
  };
  const send = async (f) => {
    sending = 0; error = ''; paint();
    const before = news;
    try { const s = await upload(c, f, (x) => { sending = x; if (alive) paint(); }, gone.signal); if (!alive) return; sending = null; setStatus(s.state ? s : { state: 'waiting', progress: 0 }, before); paint(); tell(c); }
    catch (e) { if (alive) { sending = null; error = wordFor(e.code, true); paint(); } }
  };

  // ---- transcript
  const rows = lineList(ui, c, { canEdit, onEdited: (l) => { if (l) { feed.lines.put(l); corrected = true; paint(); tell(c); } drawLines(); } });
  const find = h('input', { type: 'search', tp: 'search', oninput: () => { clearTimeout(typing); typing = setTimeout(() => { q = find.value.normalize('NFC').trim(); drawLines(); }, 120); } }), count = h('span', { class: 'dmai-count', role: 'status' });
  find.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape' && find.value) { e.preventDefault(); find.value = q = ''; drawLines(); } });
  const more = h('button', { class: 'dmai-btn dmai-btn--ghost dmai-more', onclick: () => { const next = rows.el.children.length; all = true; drawLines(); rows.el.children[next]?.querySelector('button')?.focus(); } }, h('span'));
  const finder = h('label', { class: 'dmai-search' }, icon('search', 18), find), noneFound = h('p', { class: 'dmai-none' });
  const said = h('section', { class: 'dmai-card dmai-said-card', hidden: true }, h('div', { class: 'dmai-h-row' }, h('h3', { class: 'dmai-h' }, icon('transcript', 18), h('span', { t: 'transcript' })), count, finder), rows.el, noneFound, more);
  let typing = 0;
  const drawLines = () => {
    const lines = feed.lines.all, hits = q ? lines.filter((l) => pieces(l.text, q).length > 1 || (l.speaker && pieces(l.speaker, q).length > 1)) : lines, some = q || all || hits.length <= 34 ? hits : hits.slice(0, 30);
    rows.show(some, q);
    said.hidden = !lines.length;
    more.hidden = some.length === hits.length; ui.word(more.firstChild, 'showAll', hits.length);
    count.hidden = !q || !hits.length; ui.word(count, 'found', hits.length);
    noneFound.hidden = !q || hits.length > 0; ui.word(noneFound, 'notFound');
  };

  // ---- putting it together
  const load = async () => {
    const mine = ++turn, before = news;
    try {
      const d = await c.json('/summary', { signal: gone.signal });
      if (!alive || mine !== turn) return;
      sum = d.summary ? { ...d.summary, th: half(d.summary.th), en: half(d.summary.en) } : null;
      if (d.status && news === before) status = d.status;
      known = mark(d.status || status); if (error === 'noLoad') error = '';
    } catch (e) {
      if (!alive || mine !== turn) return;
      if (e.status === 404) status = { state: 'none', progress: 0 }; else error = e.status === 401 || e.status === 403 ? e.code : 'noLoad';
    }
    paint(true);
  };
  const mark = (s) => (s ? `${s.state} ${s.updatedAt}` : '');
  /** `before`: how much news there was when this was asked for. */
  const setStatus = (s, before = news) => { if (news !== before) return; news++; const was = status?.state; status = s; if (s.state === 'ready' && mark(s) !== known) load(); else if (s.state !== was && !WORKING.includes(s.state)) load(); paint(); };

  const paint = (fresh) => {
    const s = status?.state, working = sending != null || WORKING.includes(s), failed = s === 'failed' && !working;
    if (fresh) { const typing = draft && grid.contains(document.activeElement); paintDoc(); if (typing) grid.querySelector('textarea')?.focus(); }
    tabs.forEach((b, i) => b.setAttribute('aria-pressed', String((i ? 'th' : 'en') === doc)));
    toggle.hidden = !sum; get.parentNode.hidden = !sum || !!draft; editBtn.hidden = !sum || !canEdit || !!draft || working;
    actions.hidden = !sum;

    note.hidden = !sum || !!draft || working;
    ui.word(noteText, asked ? 'replaces' : corrected ? 'corrected' : sum?.long ? 'aiLong' : 'aiNote');
    noteYes.hidden = !canEdit || failed; noteNo.hidden = !asked; note.classList.toggle('is-asking', asked || corrected);

    // The card for everything that is not a finished summary.
    const word = error || (sending != null ? 'uploadingLong' : working ? s + 'Long' : failed ? wordFor(status.error, true) : !sum && s === 'live' ? 'liveLong' : !sum && s ? 'noSummaryLong' : '');
    job.hidden = !word;
    if (word && jobWord.dataset.dmaiT !== word) ui.word(jobWord, word);
    const bad = !!error || failed, pic = bad ? 'warn' : 'summary';
    job.classList.toggle('is-bad', bad);
    if (jobIcon.dataset.pic !== pic) { jobIcon.dataset.pic = pic; jobIcon.replaceChildren(icon(pic, 20)); }
    const p = sending ?? status?.progress ?? 0, still = sending == null && s === 'waiting', n = percent(p);
    bar.hidden = !working || !!error; jobPct.hidden = bar.hidden || still; jobPct.textContent = n + '%';
    bar.classList.toggle('is-still', still); fill.style.width = (still ? 0 : n) + '%';
    ui.word(jobWord, word || 'waitingLong'); bar.setAttribute('aria-label', jobWord.textContent);
    if (still) bar.removeAttribute('aria-valuenow'); else bar.setAttribute('aria-valuenow', n);
    hint.hidden = bar.hidden; ui.word(hint, sending != null ? 'stayHere' : 'goesOn');
    pick.hidden = !canEdit || working || NO.includes(error) || !((failed && ['bad-file', 'no-speech'].includes(status.error)) || (s === 'none' && !sum && !feed?.lines.map.size) || error === 'too-big');
    retry.hidden = !canEdit || working || !pick.hidden || ['expired', 'no-access', 'notDownloaded', 'no-browser'].includes(error) || !(failed || (error && !sum) || (s === 'none' && !sum));
    ui.word(retry.lastChild, s === 'none' && !error ? 'make' : 'tryAgain');
    jobDo.hidden = pick.hidden && retry.hidden;

    editBar.hidden = !draft;
    if (draft) {
      ui.word(editNote, error && error !== 'noLoad' ? error : leaving ? 'discard' : base !== sum && sum ? 'elsewhere' : 'only-' + doc);
      editNote.classList.toggle('dmai-bad', !!error);
      ui.word(editNo.lastChild, leaving ? 'discardYes' : 'cancel'); ui.word(editYes.lastChild, leaving ? 'discardNo' : busy ? 'saving' : 'save');
      editYes.disabled = editNo.disabled = busy; job.hidden = true;
    }
  };

  root.append(head, note, job, grid, editBar, said);
  feed = follow(c, (what, d) => {
    if (!alive) return;
    if (what === 'lines' || what === 'line' || what === 'edit') { drawLines(); if (status?.state === 'none') paint(); }
    if (what === 'status') setStatus(d);
    if (what === 'net' && NO.includes(d) !== NO.includes(error)) { error = NO.includes(d) ? d : ''; paint(); }
  });
  texts(); paint(true); load();
  if (!ui.pick(title)) c.json('', { signal: gone.signal }).then((m) => { own = m.title || ''; texts(); }).catch(() => {});
  window.addEventListener('resize', refit);

  return {
    destroy() { alive = false; closeMenu(); clearTimeout(typing); gone.abort(); feed.close(); window.removeEventListener('resize', refit); window.removeEventListener('beforeunload', guard); root.remove(); },
    setLang(l) { ui.setLang(root, l); doc = ui.lang; texts(); paint(true); },
    leave
  };
}

// ---------------------------------------------------------------- the button in a table or on a meeting card
export function summaryButton(el, { onOpen = () => {}, onUpload = null, look = el.closest('table') ? 'pill' : 'card', theme = 'light', ...o }) {
  const ui = kit(o.lang), { h } = ui, c = client(o), root = mount(ui, el, 'dmai-spot dmai-spot--' + look, theme), gone = new AbortController();
  let alive = true, status = null, sending = null, error = '', timer = 0, tries = 0, busy = false, drawn = '';
  const file = h('input', { type: 'file', accept: 'audio/*,video/*,.m4a,.mp3,.wav,.mp4,.aac', hidden: true, onchange: () => { const f = file.files[0]; file.value = ''; if (f) send(f); } });
  const box = h('span', { class: 'dmai-spot-in' });
  root.append(box, file);

  const button = (key, onclick, ic) => ui.button(key, { class: look === 'pill' ? 'dmai-btn--pill' : 'dmai-btn--ghost dmai-btn--sm dmai-btn--blue', onclick }, look === 'card' ? ic : null);
  const bad = (key) => h('span', { class: 'dmai-bad', role: 'status', t: key });
  const mayMake = () => c.role() !== 'guest';

  const paint = () => {
    if (!alive) return;
    const s = status?.state, working = sending != null || WORKING.includes(s), n = percent(sending ?? status?.progress), still = sending == null && s === 'waiting';
    const now = [s, sending != null, status?.error, error, busy, mayMake(), working && still].join();
    if (now !== drawn) {
      drawn = now;
      const had = box.contains(document.activeElement), kids = [];
      if (working) {
        const key = sending != null ? 'uploading' : s;
        kids.push(h('span', { class: 'dmai-work', tabindex: -1 }, h('span', { class: 'dmai-work-text' }, h('span', { role: 'status', t: key }), !still && h('span', { class: 'dmai-pct', 'aria-hidden': 'true' })), h('span', { class: 'dmai-progress' + (still ? ' is-still' : ''), role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100, tl: key }, h('i'))));
      } else if (s === 'ready') {
        kids.push(button('view', () => onOpen(c.meeting), 'summary'), h('button', { class: 'dmai-pdf', tl: 'getPdf', disabled: busy, onclick: () => pdf() }, icon('download', 18), busy ? h('span', { t: 'preparing' }) : 'PDF'));
        if (error) kids.push(bad(error));
      } else if (s === 'live') kids.push(h('span', { class: 'dmai-soft', t: 'live' }));
      else if (s === 'failed') {
        const why = error || wordFor(status.error);
        kids.push(bad(why));
        if (mayMake()) kids.push(['bad-file', 'no-speech'].includes(status.error) || error === 'too-big' ? button('choose', make, 'summary') : button('tryAgain', again, 'summary'));
      } else if (s) kids.push(...(error ? [bad(error)] : []), mayMake() ? button('make', make, 'summary') : h('span', { class: 'dmai-soft', t: 'noSummary' }));
      else if (error) kids.push(bad(error));
      box.replaceChildren(...kids);
      if (had) box.querySelector('button:not(:disabled), [tabindex]')?.focus();
    }
    const bar = box.querySelector('.dmai-progress'), pct = box.querySelector('.dmai-pct');
    if (bar) { bar.firstChild.style.width = (still ? 0 : n) + '%'; if (!still) bar.setAttribute('aria-valuenow', n); }
    if (pct) pct.textContent = ' ' + n + '%';
  };
  // It asks now and then instead of holding a connection: a table may have many of these.
  const look2 = async () => {
    clearTimeout(timer);
    if (!alive || document.hidden) return;
    try { const m = await c.json('', { signal: gone.signal }); status = m.summary || { state: 'none' }; if (tries) error = ''; tries = 0; }
    catch (e) { if (!alive) return; if (e.status === 404) status = { state: 'none' }; else { tries++; if (!status || e.status === 401 || e.status === 403) error = wordFor(e.code); } }
    paint();
    clearTimeout(timer);
    const s = status?.state;
    if (alive && (tries ? c.renews || !NO.includes(error) : WORKING.includes(s) || s === 'live')) timer = setTimeout(look2, tries ? Math.min(30000, 2000 * 2 ** tries) : s === 'live' ? 10000 : 1500);
  };
  const go = async (work) => {
    error = ''; busy = true;
    try { const s = await work(); if (!alive) return; status = s?.state ? s : { state: 'waiting', progress: 0 }; }
    catch (e) { if (!alive) return; error = wordFor(e.code); }
    sending = null; busy = false; paint(); tell(c);
  };
  const again = () => go(() => c.json('/summary', { method: 'POST' }));
  const send = (f) => { sending = 0; paint(); return go(() => upload(c, f, (x) => { sending = x; paint(); }, gone.signal)); };
  const make = async () => {
    if (busy) return;
    if (!onUpload) return file.click();
    busy = true; paint();
    let f = null;
    try { f = await onUpload(c.meeting); } catch (e) { if (alive) { error = wordFor(e?.code); } }
    if (!alive) return;
    busy = false;
    if (f instanceof Blob) return send(f);
    if (f?.state) { status = f; paint(); }
    look2();
  };
  const pdf = async () => {
    busy = true; error = ''; paint();
    try { await save(c, 'pdf', ui.lang, false, gone.signal); } catch (e) { error = ['expired', 'no-access', 'no-browser'].includes(e.code) ? e.code : 'notDownloaded'; }
    busy = false; paint();
  };
  const seen = () => { if (!document.hidden) look2(); };
  document.addEventListener('visibilitychange', seen);
  const me = { c, look: look2 };
  buttons.add(me);
  look2();
  return { destroy() { alive = false; clearTimeout(timer); buttons.delete(me); gone.abort(); document.removeEventListener('visibilitychange', seen); root.remove(); }, setLang(l) { ui.setLang(root, l); } };
}

if (globalThis.window) window.MeetingTranscript = { transcribe, transcriptPanel, summaryView, summaryButton };
