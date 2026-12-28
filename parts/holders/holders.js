// Shareholders’ meetings: preparing one, the table in the room, who asks to come in, and the papers.
// Whatever people typed is escaped before it is drawn. While a vote is open no screen learns how anybody votes.
import { AGM } from './words.js';

// ---------------------------------------------------------------- words
const MORE = {
  en: { back: 'Back', join: 'Join', more: 'More', cancel: 'Cancel', save: 'Save', close: 'Close', remove: 'Remove', yes: 'Yes', copied: 'Link copied. It works only in this browser.', offline: 'No connection. Trying again…', failed: 'Something went wrong. Please try again.',
    asks: 'asks to join as', asksProxy: 'asks to join as proxy for', letIn: 'Let in', refuse: 'Not this person', door: 'Waiting to join', nobody: 'Nobody is waiting.', nobodyTip: 'Use ⋮ beside a name to check somebody in.', formTip: 'Without it, these shares are not counted.', removeAsk: 'Remove {name}?', enter: 'Enter', here: 'In the meeting', away: 'Not here', doorBtn: { one: '{n} person is waiting', other: '{n} people are waiting' },
    copyLink: 'Copy personal link', newLink: 'Make a new link', newLinkText: 'The old link stops working, also for somebody who is using it now.', linkTip: 'Each shareholder has a link of their own. In this demo it works only in this browser.', ownScreen: 'Own screen', byHand: 'Paper votes',
    whose: 'This link is for', iAm: 'I am this shareholder', iProxy: 'I am their proxy', yourName: 'Your name', ask: 'Ask to join', taken: 'Somebody is already here for these shares. The host will check again.', checking: 'The host is checking who you are.',
    refused: 'The host did not confirm who you are. Speak to the host, then ask again.', elsewhere: 'These shares are used in another window or on another device now.', sentOut: 'The host has marked you as not here. You can ask to join again.', again: 'Ask again', guest: 'You are here as a guest. Only shareholders vote.', votesFor: 'You vote on behalf of {name}: {n} shares', youAre: 'You are {name}: {n} shares', noform: 'Your proxy form has not been handed in yet, so these shares do not count.',
    opens: 'The chair opens the vote.', soon: 'The meeting begins soon.', papers: 'Papers', others: 'Shareholders here', undo: 'Undo my changes', pdf: 'Print or save as PDF', making: 'Preparing…', logo: 'Logo', saved: 'Changes are kept', lang: 'Language of the paper',
    hush: 'What was written down before this meeting became secret could not be deleted yet. It is tried again.', yourVote: 'Your vote', closeNow: 'Close the vote?', closeNowText: { one: '{n} person has not voted yet.', other: '{n} people have not voted yet.' }, draft: 'Draft questions and answers', drafting: 'Writing…', drafted: 'Written by AI from the transcript. Check every sentence.', noDraft: 'No questions or answers were found in the transcript.', noDraftErr: 'The draft could not be written.', del: 'Delete this meeting', delText: 'The votes, the record and the papers are deleted too. This cannot be undone.' },
  th: { back: 'กลับ', join: 'เข้าร่วม', more: 'เพิ่มเติม', cancel: 'ยกเลิก', save: 'บันทึก', close: 'ปิด', remove: 'ลบ', yes: 'ใช่', copied: 'คัดลอกลิงก์แล้ว ใช้ได้เฉพาะในเบราว์เซอร์นี้', offline: 'ขาดการเชื่อมต่อ กำลังลองใหม่…', failed: 'เกิดข้อผิดพลาด โปรดลองอีกครั้ง',
    asks: 'ขอเข้าร่วมในฐานะ', asksProxy: 'ขอเข้าร่วมในฐานะผู้รับมอบฉันทะของ', letIn: 'ให้เข้าร่วม', refuse: 'ไม่ใช่บุคคลนี้', door: 'รอเข้าร่วม', nobody: 'ไม่มีผู้รอเข้าร่วม', nobodyTip: 'กด ⋮ ข้างชื่อเพื่อบันทึกการเข้าประชุม', formTip: 'หากยังไม่ส่ง หุ้นเหล่านี้จะไม่ถูกนับ', removeAsk: 'ลบ {name} หรือไม่', enter: 'กรอก', here: 'อยู่ในที่ประชุม', away: 'ยังไม่มา', doorBtn: { one: 'มีผู้รอเข้าร่วม {n} คน', other: 'มีผู้รอเข้าร่วม {n} คน' },
    copyLink: 'คัดลอกลิงก์ส่วนตัว', newLink: 'สร้างลิงก์ใหม่', newLinkText: 'ลิงก์เดิมจะใช้ไม่ได้อีก รวมถึงผู้ที่กำลังใช้อยู่', linkTip: 'ผู้ถือหุ้นแต่ละรายมีลิงก์ของตนเอง ในเดโมนี้ใช้ได้เฉพาะในเบราว์เซอร์นี้', ownScreen: 'ลงคะแนนเอง', byHand: 'บัตรกระดาษ',
    whose: 'ลิงก์นี้เป็นของ', iAm: 'ฉันคือผู้ถือหุ้นรายนี้', iProxy: 'ฉันเป็นผู้รับมอบฉันทะ', yourName: 'ชื่อของคุณ', ask: 'ขอเข้าร่วม', taken: 'มีผู้เข้าร่วมแทนหุ้นนี้อยู่แล้ว ผู้จัดประชุมจะตรวจสอบอีกครั้ง', checking: 'ผู้จัดประชุมกำลังตรวจสอบตัวตนของคุณ',
    refused: 'ผู้จัดประชุมยังไม่ยืนยันตัวตนของคุณ โปรดพูดคุยกับผู้จัดประชุมแล้วขอใหม่', elsewhere: 'ขณะนี้มีการใช้หุ้นนี้ในหน้าต่างหรืออุปกรณ์อื่น', sentOut: 'ผู้จัดประชุมระบุว่าคุณไม่อยู่ในที่ประชุม คุณขอเข้าร่วมใหม่ได้', again: 'ขออีกครั้ง', guest: 'คุณเข้าร่วมในฐานะแขก เฉพาะผู้ถือหุ้นเท่านั้นที่ลงคะแนนได้', votesFor: 'คุณลงคะแนนแทน {name}: {n} หุ้น', youAre: 'คุณคือ {name}: {n} หุ้น', noform: 'ยังไม่ได้ส่งหนังสือมอบฉันทะ หุ้นเหล่านี้จึงยังไม่นับ',
    opens: 'ประธานจะเป็นผู้เปิดการลงคะแนน', soon: 'การประชุมจะเริ่มในไม่ช้า', papers: 'เอกสาร', others: 'ผู้ถือหุ้นในที่ประชุม', undo: 'ยกเลิกการแก้ไข', pdf: 'พิมพ์หรือบันทึกเป็น PDF', making: 'กำลังเตรียม…', logo: 'โลโก้', saved: 'บันทึกการแก้ไขแล้ว', lang: 'ภาษาของเอกสาร',
    hush: 'ยังลบข้อความที่ถอดไว้ก่อนเป็นการประชุมลับไม่สำเร็จ ระบบกำลังลองใหม่', yourVote: 'คะแนนของคุณ', closeNow: 'ปิดการลงคะแนนหรือไม่', closeNowText: { one: 'ยังไม่ลงคะแนน {n} คน', other: 'ยังไม่ลงคะแนน {n} คน' }, draft: 'ร่างคำถามและคำตอบ', drafting: 'กำลังเขียน…', drafted: 'เขียนโดย AI จากบันทึกคำพูด โปรดตรวจสอบทุกประโยค', noDraft: 'ไม่พบคำถามหรือคำตอบในบันทึกคำพูด', noDraftErr: 'เขียนร่างไม่สำเร็จ', del: 'ลบการประชุมนี้', delText: 'คะแนนเสียง บันทึก และเอกสารจะถูกลบด้วย และกู้คืนไม่ได้' }
};
// What the server says when something cannot be done. In English it says so itself.
const WHY = { 'over-total': 'จำนวนหุ้นในรายชื่อมากกว่าจำนวนหุ้นของบริษัท โปรดแก้ไขก่อนเปิดประชุม', secret: 'การประชุมนี้เป็นการประชุมลับแล้ว โปรดเปิดเอกสารใหม่ก่อนเขียนสิ่งที่พูดกัน', hush: 'ยังลบข้อความที่ถอดไว้ก่อนเป็นการประชุมลับไม่สำเร็จ โปรดลองอีกครั้งในอีกสักครู่', 'other-round': 'เริ่มลงคะแนนวาระนี้ใหม่แล้ว โปรดดูหน้าจออีกครั้ง', closed: 'การประชุมปิดแล้ว แก้ไขบันทึกไม่ได้', 'vote-open': 'โปรดปิดการลงคะแนนที่เปิดอยู่ก่อน', 'no-total': 'โปรดกรอกจำนวนหุ้นทั้งหมดของบริษัทก่อน', 'no-quorum': 'ยังไม่ครบองค์ประชุม', 'vote-closed': 'ไม่ได้เปิดลงคะแนนวาระนี้อยู่', voted: 'มีการลงคะแนนสำหรับหุ้นนี้แล้วด้วยวิธีอื่น โปรดพูดคุยกับผู้จัดประชุม',
  barred: 'ผู้ถือหุ้นรายนี้ลงคะแนนในวาระนี้ไม่ได้', 'not-yours': 'คุณลงคะแนนได้เฉพาะหุ้นของคุณ', 'not-here': 'ผู้ถือหุ้นรายนี้ไม่ได้อยู่ในที่ประชุม', 'item-done': 'วาระนี้ลงมติแล้ว', 'item-started': 'เริ่มลงคะแนนวาระนี้แล้ว', 'agenda-fixed': 'เปิดประชุมแล้ว วาระต้องเป็นไปตามหนังสือเชิญประชุม', 'list-fixed': 'เปิดประชุมแล้ว แก้ไขรายชื่อผู้ถือหุ้นไม่ได้',
  'count-fixed': 'เปลี่ยนวิธีนับคะแนนหรือจำนวนหุ้นไม่ได้แล้ว', 'no-name': 'โปรดกรอกชื่อ', 'no-shares': 'โปรดกรอกจำนวนหุ้น', 'paste-line': 'มีบรรทัดที่ไม่มีชื่อหรือจำนวนหุ้น', 'paste-unsure': 'มีบรรทัดที่อ่านได้สองแบบ โปรดคั่นชื่อกับจำนวนหุ้นด้วยเครื่องหมาย ;', 'paste-empty': 'โปรดวางรายชื่ออย่างน้อยหนึ่งราย', 'bad-date': 'วันที่ไม่ถูกต้อง', 'bad-number': 'โปรดกรอกเป็นจำนวนเต็ม',
  changed: 'มีผู้ขอเข้าร่วมรายใหม่ โปรดตรวจสอบอีกครั้ง', 'no-check': 'โปรดเลือกวิธีตรวจสอบตัวตน', 'no-proxy': 'โปรดกรอกชื่อผู้รับมอบฉันทะ', 'bad-link': 'ลิงก์ส่วนตัวนี้ใช้ไม่ได้ โปรดขอลิงก์ใหม่จากผู้จัดประชุม', 'one-chair': 'การประชุมมีประธานได้หนึ่งคน', 'one-secretary': 'การประชุมมีเลขานุการได้หนึ่งคน', 'poll-late': 'เลยเวลาขอลงคะแนนลับสำหรับวาระนี้แล้ว', 'poll-two': 'โปรดเลือกผู้ถือหุ้นสองรายที่อยู่ในที่ประชุม',
  cumulative: 'บริษัทมหาชนเลือกตั้งกรรมการด้วยคะแนนเสียงสะสม เว้นแต่ข้อบังคับกำหนดเป็นอย่างอื่น รุ่นนี้ยังไม่รองรับ', 'secret-five': 'โปรดกรอกผู้ถือหุ้นห้ารายที่ขอลงคะแนนลับ และที่ประชุมลงมติเห็นชอบแล้ว', 'public-proxy': 'บริษัทมหาชนต้องใช้แบบหนังสือมอบฉันทะของนายทะเบียน', 'no-browser': 'เซิร์ฟเวอร์นี้ไม่มี Chrome หรือ Edge สำหรับสร้าง PDF', expired: 'หมดเวลาการเข้าใช้งาน โปรดเข้าร่วมใหม่', 'not-allowed': 'เฉพาะผู้จัดประชุมเท่านั้น', 'no-text': 'โปรดกรอกข้อความ', 'no-item-title': 'โปรดกรอกชื่อวาระ' };

// Material Design Icons (Apache 2.0).
const ICONS = {
  check: 'M21,7L9,19L3.5,13.5L4.91,12.09L9,16.17L19.59,5.59L21,7Z', x: 'M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z',
  alert: 'M11,15H13V17H11V15M11,7H13V13H11V7M12,2C6.47,2 2,6.5 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M12,20A8,8 0 0,1 4,12A8,8 0 0,1 12,4A8,8 0 0,1 20,12A8,8 0 0,1 12,20Z',
  info: 'M11,9H13V7H11M12,20C7.59,20 4,16.41 4,12C4,7.59 7.59,4 12,4C16.41,4 20,7.59 20,12C20,16.41 16.41,20 12,20M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M11,17H13V11H11V17Z',
  clock: 'M12,20A8,8 0 0,0 20,12A8,8 0 0,0 12,4A8,8 0 0,0 4,12A8,8 0 0,0 12,20M12,2A10,10 0 0,1 22,12A10,10 0 0,1 12,22C6.47,22 2,17.5 2,12A10,10 0 0,1 12,2M12.5,7V12.25L17,14.92L16.25,16.15L11,13V7H12.5Z',
  pencil: 'M14.06,9L15,9.94L5.92,19H5V18.08L14.06,9M17.66,3C17.41,3 17.15,3.1 16.96,3.29L15.13,5.12L18.88,8.87L20.71,7.04C21.1,6.65 21.1,6 20.71,5.63L18.37,3.29C18.17,3.09 17.92,3 17.66,3M14.06,6.19L3,17.25V21H6.75L17.81,9.94L14.06,6.19Z',
  more: 'M12,16A2,2 0 0,1 14,18A2,2 0 0,1 12,20A2,2 0 0,1 10,18A2,2 0 0,1 12,16M12,10A2,2 0 0,1 14,12A2,2 0 0,1 12,14A2,2 0 0,1 10,12A2,2 0 0,1 12,10M12,4A2,2 0 0,1 14,6A2,2 0 0,1 12,8A2,2 0 0,1 10,6A2,2 0 0,1 12,4Z',
  plus: 'M19,13H13V19H11V13H5V11H11V5H13V11H19V13Z', back: 'M20,11V13H8L13.5,18.5L12.08,19.92L4.16,12L12.08,4.08L13.5,5.5L8,11H20Z', right: 'M8.59,16.58L13.17,12L8.59,7.41L10,6L16,12L10,18L8.59,16.58Z',
  link: 'M3.9,12C3.9,10.29 5.29,8.9 7,8.9H11V7H7A5,5 0 0,0 2,12A5,5 0 0,0 7,17H11V15.1H7C5.29,15.1 3.9,13.71 3.9,12M8,13H16V11H8V13M17,7H13V8.9H17C18.71,8.9 20.1,10.29 20.1,12C20.1,13.71 18.71,15.1 17,15.1H13V17H17A5,5 0 0,0 22,12A5,5 0 0,0 17,7Z',
  lock: 'M12,17A2,2 0 0,0 14,15C14,13.89 13.1,13 12,13A2,2 0 0,0 10,15A2,2 0 0,0 12,17M18,8A2,2 0 0,1 20,10V20A2,2 0 0,1 18,22H6A2,2 0 0,1 4,20V10C4,8.89 4.9,8 6,8H7V6A5,5 0 0,1 12,1A5,5 0 0,1 17,6V8H18M12,3A3,3 0 0,0 9,6V8H15V6A3,3 0 0,0 12,3Z',
  video: 'M15,8V16H5V8H15M16,6H4A1,1 0 0,0 3,7V17A1,1 0 0,0 4,18H16A1,1 0 0,0 17,17V13.5L21,17.5V6.5L17,10.5V7A1,1 0 0,0 16,6Z', download: 'M5,20H19V18H5M19,9H15V3H9V9H5L12,16L19,9Z',
  page: 'M6,2A2,2 0 0,0 4,4V20A2,2 0 0,0 6,22H18A2,2 0 0,0 20,20V8L14,2H6M6,4H13V9H18V20H6V4M8,12V14H16V12H8M8,16V18H13V16H8Z', vote: 'M18,13L21,16V20A2,2 0 0,1 19,22H5A2,2 0 0,1 3,20V16L6,13H6.83L8.83,15H7.8L5.8,17H18.2L16.2,15H15.32L17.32,13H18M19,20V19H5V20H19M12.05,14.53L8.5,11C8.12,10.61 8.11,10 8.5,9.59L13.45,4.64C13.84,4.25 14.47,4.26 14.86,4.65L18.4,8.18C18.8,8.57 18.79,9.2 18.4,9.6L13.46,14.53C13.07,14.92 12.44,14.92 12.05,14.53M14.15,6.75L10.59,10.31L12.71,12.43L16.27,8.87L14.15,6.75Z',
  people: 'M16 17V19H2V17S2 13 9 13 16 17 16 17M12.5 7.5A3.5 3.5 0 1 0 9 11A3.5 3.5 0 0 0 12.5 7.5M15.94 13A5.32 5.32 0 0 1 18 17V19H22V17S22 13.37 15.94 13M15 4A3.39 3.39 0 0 0 13.07 4.59A5 5 0 0 1 13.07 10.41A3.39 3.39 0 0 0 15 11A3.5 3.5 0 0 0 15 4Z', play: 'M8,5.14V19.14L19,12.14L8,5.14Z'
};
const icon = (k, size = 18) => `<svg class="dmsh-ic" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true"><path d="${ICONS[k]}"/></svg>`;

// ---------------------------------------------------------------- small tools
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const num = (n) => Number(n || 0).toLocaleString('en-US');
/** A percentage cut, not rounded, so 74.999 % never reads as 75 %. */
export const pct = (n, base, d = 2) => { if (!base) return (0).toFixed(d); const k = 10 ** d; return (Math.floor((n * 100 * k) / base) / k).toFixed(d); };
const plain = (n) => String(n || '').normalize('NFC').trim().toLowerCase().replace(/^(นางสาว|นาย|นาง|น\.ส\.|ดร\.|mrs?\.?\s|ms\.?\s|miss\s|dr\.?\s|khun\s|คุณ)\s*/, '').replace(/\s+/g, ' ');
/** A name plate has little room, so it leaves out Mr, Ms, นาย and นางสาว. */
const short = (n) => String(n || '').replace(/^(นางสาว|นาย|นาง|mrs?\.?\s|ms\.?\s|miss\s)\s*/i, '');
const initials = (n) => short(n).trim().split(/\s+/).slice(0, 2).map((w) => [...w].find((c) => /[\p{L}\p{N}]/u.test(c) && !/[เแโใไ]/.test(c)) || '').join('').toUpperCase();
const busy = (i) => i.status === 'open' || i.status === 'tied';

/** The words, dates and numbers of one language. */
function words(L) {
  const t = (key, vars) => { const x = key in MORE.en ? MORE[L][key] : AGM[L][key] ?? AGM.en[key] ?? key, s = typeof x === 'object' ? x[vars?.n === 1 ? 'one' : 'other'] : x; return s.replace(/\{(\w+)\}/g, (_, k) => vars?.[k] ?? ''); };
  const fmt = (at, o) => new Intl.DateTimeFormat(L === 'th' ? 'th-TH' : 'en-GB', { timeZone: 'Asia/Bangkok', ...o }).format(new Date(at));
  return { L, t, pick: (o, k) => (L === 'th' ? o[k + '_th'] || o[k + '_en'] : o[k + '_en'] || o[k + '_th']) || '', day: (d) => (d ? fmt(typeof d === 'string' ? d + 'T12:00:00+07:00' : d, { day: 'numeric', month: 'short', year: 'numeric' }) : ''),
    time: (at) => fmt(at, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }), year: (d) => Number(d.slice(0, 4)) + (L === 'th' ? 543 : 0), why: (e) => (L === 'th' ? WHY[e.code] : e.code in MORE.en ? '' : e.message) || t(e.code === 'offline' ? 'offline' : 'failed'),
    /** "CCC 1175" as it is written in each language. */
    law: (x) => (!x ? '' : L !== 'th' ? x.replace(/^E-Meeting Decree /, 'E-Meeting Decree s. ').replace(/^E-Meeting Notification /, 'E-Meeting Notification cl. ')
      : x.replace(/^CCC /, 'ป.พ.พ. มาตรา ').replace(/^PLCA /, 'พ.ร.บ. บริษัทมหาชน มาตรา ').replace(/^E-Meeting Decree /, 'พ.ร.ก. ประชุมผ่านสื่ออิเล็กทรอนิกส์ มาตรา ').replace(/^E-Meeting Notification /, 'ประกาศมาตรฐานการประชุมฯ ข้อ ')) };
}

let looks = null;
function loadLooks() {
  looks ||= Promise.all(['holders.css'].map((f) => new Promise((ok) => {
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL('./' + f, import.meta.url).href; l.onload = l.onerror = ok; document.head.append(l);
  })));
  return looks;
}

// ---------------------------------------------------------------- the line to the server
const problem = (code, message = '') => Object.assign(new Error(message || code), { code });
export function openMeeting({ base = '/sh', meeting, token, every = 2000, fetch = (...a) => globalThis.fetch(...a) }) {
  const root = `${String(base).replace(/\/+$/, '')}/meetings/${encodeURIComponent(meeting)}`, hear = new Set(), renews = typeof token === 'function';
  let held = renews ? '' : String(token || ''), state = null, over = false, timer = null, lost = false;
  async function ask(path, { method = 'GET', body } = {}) {
    for (let again = false; ; again = true) {
      if (renews && (!held || again)) held = String(await Promise.resolve().then(token).catch(() => { throw problem('offline'); }) || '');
      let r;
      try { r = await fetch(root + path, { method, cache: 'no-store', headers: { Authorization: 'Bearer ' + held, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body && JSON.stringify(body) }); } catch { throw problem('offline'); }
      if (r.status === 401 && !again && renews) continue;
      if (r.ok) return r;
      const d = await r.json().catch(() => ({}));
      throw problem(d.error || 'failed', d.message);
    }
  }
  // "boot.turn.hour": an answer that was on its way for longer does not replace a newer one.
  const older = (v) => { const [a, n] = v.split('.'), [b, m] = (state?.v || '').split('.'); return a === b && Number(n) < Number(m); };
  const take = (s) => { if (!s?.v || over || older(s.v)) return; state = s; lost = false; hear.forEach((fn) => fn(state)); };
  async function look() {
    clearTimeout(timer);
    try { const r = await ask(state ? `?v=${encodeURIComponent(state.v)}` : ''); if (r.status !== 204) take(await r.json()); else if (lost) { lost = false; hear.forEach((fn) => fn(state)); } }
    catch (e) { if (e.code === 'offline') lost = true; else if (!state) throw e; } finally { if (!over && state) timer = setTimeout(() => look().catch(() => {}), document.hidden ? every * 5 : every); }
    return state;
  }
  const seen = () => { if (!document.hidden && state && !over) look().catch(() => {}); };
  document.addEventListener('visibilitychange', seen);
  return {
    meeting, ready: () => (state ? Promise.resolve(state) : look()), state: () => state, look,
    on(fn) { hear.add(fn); return () => hear.delete(fn); },
    /** Do something. The answer is the new state, which everything on the page gets at once. */
    async send(method, path, body) { const r = await ask(path, { method, body }), s = await r.json(); if (s.v) take(s); return s; },
    ask, close() { over = true; clearTimeout(timer); hear.clear(); document.removeEventListener('visibilitychange', seen); }
  };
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

// ---------------------------------------------------------------- dialogs, menus, messages
function toast(text) {
  const el = document.createElement('div');
  el.className = 'dmsh-root dmsh-toast'; el.setAttribute('role', 'status'); el.textContent = text;
  (document.querySelector('dialog.dmsh-dialog[open]') || document.body).append(el);
  setTimeout(() => el.remove(), 4500);
}
/** A question or a small form. `onSubmit` may send something; what goes wrong is shown in the dialog, and it stays open. */
function dialog(w, { title, text = '', body = '', submit, wide = false, danger = false, onSubmit = () => true }) {
  return new Promise((done) => {
    const d = document.createElement('dialog');
    d.className = `dmsh-root dmsh-dialog${wide ? ' is-wide' : ''}`; d.setAttribute('aria-labelledby', 'dmsh-dt');
    d.innerHTML = `<form novalidate><div class="dmsh-d-head"><h2 id="dmsh-dt">${esc(title)}</h2><button type="button" class="dmsh-tool" data-x aria-label="${esc(w.t('close'))}">${icon('x', 20)}</button></div><div class="dmsh-d-body">${text ? `<p>${esc(text)}</p>` : ''}${body}<p class="dmsh-err" role="alert" hidden></p></div>
      <div class="dmsh-d-foot"><button type="button" class="dmsh-btn dmsh-btn--ghost" data-x>${esc(w.t('cancel'))}</button><button type="submit" class="dmsh-btn dmsh-btn--${danger ? 'danger' : 'primary'}">${esc(submit)}</button></div></form>`;
    const from = document.activeElement, end = (v) => { d.close(); d.remove(); if (from?.isConnected) from.focus({ preventScroll: true }); done(v); };
    d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-x]')) end(null); });
    d.addEventListener('cancel', (e) => { e.preventDefault(); end(null); });
    d.querySelector('form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const b = d.querySelector('[type=submit]'), err = d.querySelector('.dmsh-err');
      b.disabled = true; err.hidden = true;
      try { const v = await onSubmit(e.target); if (v) return end(v); } catch (x) { err.textContent = w.why(x); err.hidden = false; }
      b.disabled = false;
    });
    document.body.append(d); d.showModal();
    (d.querySelector('.dmsh-d-body :is(input, select, textarea)') || d.querySelector('[type=submit]')).focus();
  });
}
let closeMenu = () => {};
function menu(anchor, items) {
  const again = anchor.getAttribute('aria-expanded') === 'true';
  closeMenu(); if (again) return;
  const m = document.createElement('div'), r = anchor.getBoundingClientRect(), list = items.filter(Boolean), dark = anchor.closest('.dmsh-dark');
  m.className = `dmsh-root dmsh-menu${dark ? ' dmsh-dark' : ''}`; m.setAttribute('role', 'menu');
  m.innerHTML = list.map((x, i) => (x === '-' ? '<hr>' : `<button type="button" role="menuitem" data-i="${i}"${x.danger ? ' class="is-danger"' : ''}>${x.on !== undefined ? `<span class="dmsh-tick">${x.on ? icon('check', 16) : ''}</span>` : ''}${esc(x.label)}</button>`)).join('');
  document.body.append(m);
  const over = r.bottom + m.offsetHeight + 8 > innerHeight;
  m.style.left = Math.max(8, Math.min(innerWidth - m.offsetWidth - 8, r.right - m.offsetWidth)) + 'px'; m.style.top = Math.max(8, over ? r.top - m.offsetHeight - 4 : r.bottom + 4) + 'px';
  anchor.setAttribute('aria-expanded', 'true');
  const all = [...m.querySelectorAll('button')], away = (e) => { if (!m.contains(e.target)) closeMenu(); };
  closeMenu = () => { m.remove(); anchor.setAttribute('aria-expanded', 'false'); document.removeEventListener('pointerdown', away, true); closeMenu = () => {}; };
  m.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { closeMenu(); anchor.focus({ preventScroll: true }); list[+b.dataset.i].go(); } });
  m.addEventListener('keydown', (e) => { const at = all.indexOf(document.activeElement); if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); closeMenu(); anchor.focus(); } if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); all[(at + (e.key === 'ArrowDown' ? 1 : -1) + all.length) % all.length].focus(); } });
  all[0].focus({ preventScroll: true });
  setTimeout(() => document.addEventListener('pointerdown', away, true), 0);
}
const copy = async (text) => { try { await navigator.clipboard.writeText(text); return true; } catch { return false; } };

const F = (label, control, hint = '') => `<label class="dmsh-field"><span>${esc(label)}</span>${control}${hint ? `<small>${esc(hint)}</small>` : ''}</label>`;
const input = (name, value = '', more = '') => `<input name="${name}" value="${esc(value)}" autocomplete="off" ${more}>`;
const select = (name, list, now) => `<select name="${name}">${list.map(([v, l]) => `<option value="${esc(v)}"${String(v) === String(now ?? '') ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
const tick = (name, label, on, value = '') => `<label class="dmsh-check"><input type="checkbox" name="${name}"${value !== '' ? ` value="${esc(value)}"` : ''}${on ? ' checked' : ''}><span>${esc(label)}</span></label>`;
const avatar = (name, face, cls = '') => { const src = face?.(name); return `<span class="dmsh-av ${cls}" aria-hidden="true">${src ? `<img src="${esc(src)}" alt="">` : esc(initials(name))}</span>`; };

/** The way every part begins and ends: its box, its language, and the news from the server. */
function part(el, { link, lang = 'en' }, cls) {
  const box = document.createElement('div'); let draw = () => {}, gone = false, off = () => {};
  box.className = `dmsh-root ${cls}`; box.lang = lang; el.append(box);
  box.addEventListener('keydown', (e) => { if (e.repeat && (e.key === 'Enter' || e.key === ' ') && e.target.closest('button')) e.preventDefault(); }, true);
  box.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && tooSoon(b)) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  const p = { box, w: words(lang), async begin(fn) { draw = fn; await loadLooks(); if (gone) return; off = link.on(() => draw()); await link.ready(); if (!gone) draw(); },
    /** Send, and say what went wrong. */
    async send(...a) { try { return await link.send(...a); } catch (e) { toast(p.w.why(e)); return null; } },
    api: { setLang(L) { p.w = words(L); box.lang = L; draw(true); }, destroy() { gone = true; off(); closeMenu(); box.remove(); } } };
  return p;
}
const NAMES = ['open', 'close', 'vote', 'casting', 'change', 'paper', 'poll', 'do', 'in', 'out'], nameOf = (b) => NAMES.map((k) => (k in b.dataset ? `${k}=${b.dataset[k]}` : '')).join(''), born = new WeakMap();
/** The second half of a double click, or a key that is held down, must not press what has just appeared in the same place. A button that only opens something to look at can be pressed at once. */
const tooSoon = (b) => { if ('do' in b.dataset && !['open', 'close', 'self', 'proxy'].includes(b.dataset.do)) return false; const box = b.closest('.dmsh-live'), at = box && born.get(box)?.get(nameOf(b)); return at !== undefined && performance.now() - at < 600; };
/** Draws only what changed, and keeps the keyboard where it was. If its button is gone, the keyboard waits at the box: it never moves to another button. */
function put(box, html) {
  if (box._html === html) return false;
  const a = document.activeElement, sel = a && box.contains(a) ? ['data-open', 'data-close', 'data-vote', 'data-casting', 'data-toggle', 'data-more', 'data-do', 'data-tab', 'data-h', 'data-in', 'data-out'].map((k) => (a.hasAttribute(k) ? `[${k}="${CSS.escape(a.getAttribute(k))}"]` : null)).find(Boolean) : null;
  box.innerHTML = html; box._html = html;
  // Set by script: a page with a strict Content-Security-Policy takes no styles written in the HTML.
  for (const k of ['width', 'left']) box.querySelectorAll(`[data-${k}]`).forEach((x) => { x.style[k] = x.dataset[k]; });
  const was = born.get(box) || new Map(), now = new Map(); box.classList.add('dmsh-live');
  box.querySelectorAll('button').forEach((b) => { const k = nameOf(b); if (k) now.set(k, was.get(k) ?? performance.now()); }); born.set(box, now);
  if (sel) { const same = box.querySelector(sel); if (same) same.focus({ preventScroll: true }); else { box.tabIndex = -1; box.focus({ preventScroll: true }); } }
  return true;
}

// ---------------------------------------------------------------- one agenda item and its vote
const COUNTS = ['for', 'against', 'abstain', 'void', 'none'];
/** The count of a decided item: one bar per answer, and the line that decided it. */
function counted(w, i) {
  const r = i.result;
  // Ordinary resolutions count only votes for and against; the others count everyone entitled or present.
  const rows = COUNTS.filter((c) => c === 'for' || c === 'against' || r.votes[c]).map((c) => {
    const on = r.base !== undefined && (r.threshold !== 'majority' || c === 'for' || c === 'against');
    if (r.base === undefined) return `<div class="dmsh-row dmsh-row--${c}"><span>${esc(w.t('agm.v.' + c))}</span><span class="dmsh-n">${num(r.votes[c])}</span></div>`;      // a shareholder sees the votes, not how many shares are here
    return `<div class="dmsh-row dmsh-row--${c}"><span>${esc(w.t('agm.v.' + c))}</span><span class="dmsh-n">${num(r.votes[c])}</span><span class="dmsh-n dmsh-quiet">${on ? pct(r.votes[c], r.base) + '%' : '–'}</span>
      <span class="dmsh-bar"><i data-width="${on && r.base ? (r.votes[c] / r.base) * 100 : 0}%"></i>${c === 'for' && on && r.threshold !== 'majority' ? `<b data-left="${r.threshold === 'twothirds' ? 66.667 : 75}%"></b>` : ''}</span></div>`;
  }).join('');
  return `<div class="dmsh-rows">${rows}</div>${r.shares && 'for' in r.shares ? `<p class="dmsh-note">${icon('info', 16)}${esc(w.t('agm.v.shares', { for: num(r.shares.for), need: num(r.shares.need) }))}</p>` : ''}`;
}
const verdict = (w, r) => `<span class="dmsh-chip ${r.passed ? 'is-green' : 'is-grey'}">${icon(r.passed ? 'check' : 'x', 14)}${esc(w.t(r.passed ? 'agm.v.passed' : 'agm.v.failed'))}</span>`;
const kindOf = (w, a) => `${w.t('agm.kind.' + a.kind)} ${a.number}/${w.year(a.date)}`;

/** Everything that can be pressed in an agenda, for the page and for the table. */
function votes(p, link, { full = false } = {}) {
  const changing = new Set();      // a sent vote may be changed until the vote is closed
  const nameIn = (s, id) => { const h = s.holders.find((x) => x.id === id); return h ? p.w.pick(h, 'name') : ''; };
  const rule = (s, i) => `${esc(p.w.t('agm.t.' + i.threshold))} · ${esc(p.w.t(i.threshold === 'removal' ? 'agm.count.hands' : 'agm.count.' + (s.agm.type === 'public' ? 'poll' : i.method || s.agm.method)))}${i.secret ? ` · ${esc(p.w.t('agm.v.secret'))}` : ''}`;
  function body(s, i, { sheet = false } = {}) {
    const { t, pick } = p.w, r = i.result, tied = i.status === 'tied', host = s.role === 'host';
    if (busy(i)) {
      const can = i.voters.filter((v) => !v.barred), waiting = can.filter((v) => !i.voted.includes(v.id)), n = i.count || { voted: can.length - waiting.length, total: can.length };
      // On a tie nobody votes again: the chair has one more vote.
      const mine = tied ? [] : s.holders.filter((h) => h.me && h.mode && can.some((v) => v.id === h.id));
      return `${sheet ? '' : `<p class="dmsh-quiet dmsh-sm">${rule(s, i)}</p>`}<p class="dmsh-count">${esc(t('agm.v.voted', { n: n.voted, total: n.total }))}${host && waiting.length && !sheet ? ` <span class="dmsh-quiet">· ${esc(t('agm.v.waiting', { names: waiting.slice(0, 3).map((v) => nameIn(s, v.id)).join(', ') + (waiting.length > 3 ? ` +${waiting.length - 3}` : '') }))}</span>` : ''}</p>
        ${i.voters.filter((v) => v.barred).map((v) => `<p class="dmsh-note">${icon('info', 16)}${esc(t('agm.v.barredNow.' + v.barred, { name: nameIn(s, v.id) }))}</p>`).join('')}
        ${mine.map((h) => { const key = `${i.id}:${h.id}:${i.round}`; return `<div class="dmsh-mine"><p><b>${esc(h.mode === 'self' ? t('yourVote') : t('agm.v.voteFor', { name: pick(h, 'name') }))}</b> <span class="dmsh-quiet">${esc(t('agm.v.voteForShares', { n: num(can.find((v) => v.id === h.id).votes) }))}</span></p>
          ${i.voted.includes(h.id) && !changing.has(key) ? `<p class="dmsh-sent">${icon('check')}${esc(t('agm.v.yours'))}<button class="dmsh-btn dmsh-btn--text" type="button" data-change="${key}">${esc(t('agm.v.change'))}</button></p>` : `<div class="dmsh-btns">${['for', 'against', 'abstain'].map((c) => `<button class="dmsh-btn dmsh-btn--vote is-${c}" type="button" data-vote="${key}:${c}">${esc(t('agm.v.' + c))}</button>`).join('')}</div>`}</div>`; }).join('')}
        ${tied && host ? `<div class="dmsh-mine"><p><b>${esc(t('agm.v.tie'))}</b></p><p>${esc(t('agm.v.tieText'))}</p><div class="dmsh-btns">${['for', 'against'].map((c) => `<button class="dmsh-btn dmsh-btn--vote is-${c}" type="button" data-casting="${i.id}:${c}:${i.round}">${esc(t('agm.v.' + c))}</button>`).join('')}</div></div>` : tied ? `<p class="dmsh-note">${esc(t('agm.v.tie'))}</p>` : ''}
        ${host && !tied ? `<div class="dmsh-btns dmsh-acts">${waiting.length ? `<button class="dmsh-btn dmsh-btn--sm dmsh-btn--ghost" type="button" data-paper="${i.id}:${i.round}" aria-haspopup="menu">${esc(t('agm.v.paper'))}</button>` : ''}<button class="dmsh-btn dmsh-btn--sm dmsh-btn--${waiting.length ? 'outline' : 'primary'}" type="button" data-close="${i.id}:${i.round}">${esc(t('agm.v.close'))}</button></div>` : ''}`;
    }
    if (!r) return '';
    const line = r.casting ? t('agm.v.casting') : r.threshold === 'majority' || r.need === undefined ? t('agm.v.lineMaj', { for: num(r.votes.for), against: num(r.votes.against) }) : t('agm.v.line', { for: num(r.votes.for), need: num(r.need) });
    return `${r.base === undefined ? `<p class="dmsh-quiet dmsh-sm">${esc(t('agm.t.' + r.threshold))}</p>` : ''}<p class="dmsh-count">${esc(line)}${full && (r.law || i.law) ? ` <span class="dmsh-law">${esc(p.w.law(r.law || i.law))}</span>` : ''}</p>${counted(p.w, i)}
      ${r.doubt ? `<p class="dmsh-note is-amber">${icon('alert', 16)}${esc(t('agm.v.doubt', { need: num(r.doubt.need) }))}</p>` : ''}${r.chairInterest ? `<p class="dmsh-note is-amber">${icon('alert', 16)}${esc(t('agm.v.chairInterest'))}</p>` : ''}
      ${host && s.agm.type === 'private' && r.method === 'hands' && s.agm.status === 'open' && !s.items.some((x) => busy(x) || (x.closed_at || 0) > i.closed_at) ? `<button class="dmsh-btn dmsh-btn--sm dmsh-btn--outline" type="button" data-poll="${i.id}">${esc(t('agm.v.askPoll'))}</button>` : ''}
      ${r.barred.map((b) => `<p class="dmsh-note">${icon('info', 16)}${esc(t('agm.v.barred.' + b.reason, { name: nameIn(s, b.id) }))}</p>`).join('')}`;
  }
  const opener = (s, i, sm = '') => `<button class="dmsh-btn ${sm} dmsh-btn--${i === s.items.find((x) => x.status === 'waiting') ? 'primary' : 'outline'}" type="button" data-open="${i.id}"${s.quorum.met && !s.items.some(busy) ? '' : ' disabled'}>${esc(p.w.t(i.threshold === 'ack' ? 'agm.v.noted' : 'agm.v.open'))}</button>`;
  async function press(e) {
    const b = e.target.closest('button'), d = b?.dataset, s = link.state();
    if (!b || b.disabled) return false;
    const { t, pick } = p.w;
    if (d.do === 'open') p.send('POST', '/open');
    else if (d.do === 'close') { if (await dialog(p.w, { title: t('agm.v.closeMeeting'), text: t('agm.v.closeText'), submit: t('agm.v.closeMeeting') })) p.send('POST', '/close'); }
    else if (d.do === 'note') dialog(p.w, { title: t('agm.v.incident'), submit: t('save'), body: input('x', '', `placeholder="${esc(t('agm.v.incidentPh'))}" aria-label="${esc(t('agm.v.incident'))}" maxlength="500"`), onSubmit: (f) => link.send('POST', '/note', { text: f.elements.x.value }) });
    else if (d.open) p.send('POST', `/items/${d.open}/open`);
    else if (d.close) {
      const [iid, round] = d.close.split(':').map(Number), i = s.items.find((x) => x.id === iid), left = i?.voters?.filter((x) => !x.barred && !i.voted.includes(x.id)).length;
      if (!left || await dialog(p.w, { title: t('closeNow'), text: t('closeNowText', { n: left }), submit: t('agm.v.close') })) p.send('POST', `/items/${iid}/close`, { round });
    }
    else if (d.casting) { const [iid, casting, round] = d.casting.split(':'); p.send('POST', `/items/${iid}/close`, { casting, round: +round }); }
    else if (d.change) { changing.add(d.change); link.look(); return 'draw'; }
    else if (d.vote) { const [iid, holder, round, choice] = d.vote.split(':'); b.closest('.dmsh-btns').querySelectorAll('button').forEach((x) => { x.disabled = true; }); if (await p.send('POST', `/items/${iid}/ballot`, { holder: +holder, round: +round, choice })) changing.delete(`${iid}:${holder}:${round}`); return 'draw'; }
    else if (d.poll) dialog(p.w, { title: t('agm.v.askPoll'), text: t('agm.v.askPollText'), submit: t('agm.v.askPollGo'), body: `<fieldset><legend>${esc(t('agm.co.by'))}</legend>${s.holders.filter((h) => h.mode).map((h) => tick('by', pick(h, 'name'), false, h.id)).join('')}</fieldset>`,
      onSubmit: (f) => link.send('POST', `/items/${d.poll}/poll`, { by: [...f.querySelectorAll('[name=by]:checked')].map((x) => +x.value) }) });
    else if (d.paper) {
      const [iid, round] = d.paper.split(':').map(Number), i = s.items.find((x) => x.id === iid);
      menu(b, i.voters.filter((v) => !v.barred && !i.voted.includes(v.id)).slice(0, 60).map((v) => ({ label: nameIn(s, v.id), go: () => dialog(p.w, { title: nameIn(s, v.id), submit: t('save'), body: F(t('agm.v.paper'), select('c', ['for', 'against', 'abstain', 'void'].map((x) => [x, t('agm.v.' + x)]))), onSubmit: (f) => link.send('POST', `/items/${i.id}/ballot`, { holder: v.id, round, choice: f.elements.c.value, paper: true }) }) })));
    } else return false;
    return true;
  }
  return { body, opener, press, rule, nameIn };
}

// ---------------------------------------------------------------- who is there: used by the page and by the panel in the call
function attendance(p, link, { personalLink } = {}) {
  /** "In person · 25,000 shares", "asks to join as proxy for Example Co., Ltd. · 21,000 shares" */
  const wants = (h) => { const { t, pick } = p.w, w = h.waiting, n = t('agm.b.shares', { n: num(h.shares) }); return w.mode === 'self' && [h.name_en, h.name_th].map(plain).includes(plain(w.name)) ? `${t('agm.h.self')} · ${n}` : `${t(w.mode === 'proxy' ? 'asksProxy' : 'asks')} ${pick(h, 'name')} · ${n}`; };
  const checks = (now) => F(p.w.t('agm.h.check'), select('id_check', ['video', 'login', 'paper'].map((k) => [k, p.w.t('agm.id.' + k)]), now || 'video'));
  const admit = (h) => { const { t } = p.w, w = h.waiting; return dialog(p.w, { title: w.name, text: wants(h), submit: t('letIn'), body: `${checks()}${w.mode === 'proxy' ? `${tick('form', t('agm.h.deposited'), false)}<p class="dmsh-quiet dmsh-sm">${esc(t('formTip'))}</p>` : ''}`,
    onSubmit: (f) => link.send('POST', `/holders/${h.id}/admit`, { at: w.at, id_check: f.elements.id_check.value, proxy_deposited: !!f.elements.form?.checked }) }); };
  const here = (h, mode) => { const { t, pick } = p.w; return dialog(p.w, { title: t('agm.h.setHere', { name: pick(h, 'name') }), submit: t('save'), body: `${mode === 'proxy' ? `${F(t('agm.h.proxyName'), input('proxy_name', h.proxy_name, 'maxlength="200"'))}${tick('form', t('agm.h.deposited'), h.proxy_deposited)}<p class="dmsh-quiet dmsh-sm">${esc(t('formTip'))}</p>` : ''}${checks(h.id_check)}`,
    onSubmit: (f) => link.send('POST', `/holders/${h.id}/here`, { mode, proxy_name: f.elements.proxy_name?.value, proxy_deposited: !!f.elements.form?.checked, id_check: f.elements.id_check.value }) }); };
  const getLink = async (h) => { try { const { codes } = await (await link.ask('/codes')).json(), url = personalLink(codes.find((c) => c.id === h.id).code); toast(await copy(url) ? p.w.t('copied') : url); } catch (e) { toast(p.w.why(e)); } };
  const choose = (b, h) => { const { t } = p.w; menu(b, [{ label: t('agm.h.self'), on: h.mode === 'self', go: () => here(h, 'self') }, { label: t('agm.h.proxy'), on: h.mode === 'proxy', go: () => here(h, 'proxy') }, { label: t('agm.h.away'), on: !h.mode, go: () => h.mode && p.send('POST', `/holders/${h.id}/here`, { mode: null }) },
    ...(personalLink ? ['-', { label: t('copyLink'), go: () => getLink(h) }] : [])]); };
  return { wants, admit, here, getLink, choose, refuse: (h) => p.send('POST', `/holders/${h.id}/refuse`, { at: h.waiting?.at }) };
}

// ================================================================ in the call, for the host: who asks to come in, who is there
export function doorPanel(el, { link, lang, face, personalLink, theme = 'dark' }) {
  const p = part(el, { link, lang }, `dmsh-door${theme === 'dark' ? ' dmsh-dark' : ''}`), at = attendance(p, link, { personalLink });
  const draw = () => {
    const s = link.state(), { t, pick } = p.w, asks = s.holders.filter((h) => h.waiting), inn = s.holders.filter((h) => h.mode), out = s.holders.filter((h) => !h.mode && !h.waiting), over = s.agm.status === 'closed';
    const how = (h) => [t('agm.b.shares', { n: num(h.shares) }), h.mode === 'proxy' ? t('agm.h.proxyOf', { name: h.proxy_name }) : '', h.mode && !h.own ? t('byHand') : ''].filter(Boolean).join(' · ');
    const row = (h) => `<li>${avatar(h.mode === 'proxy' ? h.proxy_name : h.name_en || h.name_th, face, 'is-sm')}<span><b>${esc(pick(h, 'name'))}</b><small>${esc(how(h))}</small>${h.mode === 'proxy' && !h.proxy_deposited ? `<small class="is-red">${esc(t('agm.h.noform'))}</small>` : ''}</span>${over ? '' : `<button type="button" class="dmsh-tool" data-h="${h.id}" aria-haspopup="menu" aria-label="${esc(t('agm.h.setHere', { name: pick(h, 'name') }))}">${icon('more')}</button>`}</li>`;
    put(p.box, `<p class="dmsh-door-q${s.quorum.met ? ' is-met' : ''}">${s.quorum.met ? icon('check') : icon('clock')}<span><b>${esc(t(s.quorum.met ? 'agm.tb.quorum' : 'agm.v.noQuorum'))}</b><small>${esc(t('agm.tb.here', { shares: num(s.quorum.shares), total: num(s.quorum.total) }))}</small></span></p>
      ${over ? '' : `<h3>${esc(t('door'))}${asks.length ? ` <i>${asks.length}</i>` : ''}</h3>${asks.length ? `<ul class="dmsh-asks">${asks.map((h) => `<li>${avatar(h.waiting.name, face, 'is-sm')}<span><b>${esc(h.waiting.name)}</b><small>${esc(at.wants(h))}</small></span><div class="dmsh-btns"><button type="button" class="dmsh-btn dmsh-btn--sm dmsh-btn--primary" data-in="${h.id}">${esc(t('letIn'))}</button><button type="button" class="dmsh-btn dmsh-btn--sm dmsh-btn--ghost" data-out="${h.id}">${esc(t('refuse'))}</button></div></li>`).join('')}</ul>` : `<p class="dmsh-quiet">${esc(t('nobody'))}${out.length ? ` ${esc(t('nobodyTip'))}` : ''}</p>`}`}
      ${inn.length ? `<h3>${esc(t('here'))} <i>${inn.length}</i></h3><ul>${inn.slice(0, 200).map(row).join('')}</ul>` : ''}${out.length ? `<h3>${esc(t('away'))} <i>${out.length}</i></h3><ul>${out.slice(0, 200).map(row).join('')}</ul>` : ''}`);
  };
  p.box.addEventListener('click', (e) => { const b = e.target.closest('button'), d = b?.dataset || {}, h = link.state()?.holders.find((x) => x.id === +(d.in || d.out || d.h)); if (!h) return; if (d.in) at.admit(h); else if (d.out) at.refuse(h); else at.choose(b, h); });
  p.begin(draw).catch((e) => put(p.box, `<p class="dmsh-quiet">${esc(p.w.why(e))}</p>`));
  return p.api;
}

// ================================================================ in the call: the table
const FLOOR = 6, RANK = { chair: 0, director: 1, adviser: 2, auditor: 3, secretary: 4 };
export function meetingTable(el, { link, lang, face, code = '', name = '', tile = () => null, onDoor, onPapers }) {
  const p = part(el, { link, lang }, 'dmsh-tb'), v = votes(p, link), KEY = `meeting-seat-${link.meeting}`;
  p.box.innerHTML = '<ul class="dmsh-seats dmsh-head"></ul><div class="dmsh-table"><section class="dmsh-sheet"></section></div><ul class="dmsh-seats dmsh-floor"></ul>';
  const [head, floor, sheet] = ['.dmsh-head', '.dmsh-floor', '.dmsh-sheet'].map((x) => p.box.querySelector(x));
  // With a personal link: whose shares it is for, and how far letting in has come.
  let claim = null, asked = false, proxy = false, talking = [], seated = false, lost = false;
  const seatKey = () => { try { return sessionStorage.getItem(KEY) || ''; } catch { return ''; } };
  async function ask(more = {}) {
    try { const r = await link.send('POST', '/claim', { code, seat: seatKey(), ...more }); claim = r; if (r.seat) { asked = true; try { sessionStorage.setItem(KEY, r.seat); } catch { /* a reload then needs a second check */ } } await link.look(); draw(true); }
    catch (e) { claim = { error: p.w.why(e) }; draw(true); }
  }

  /** The chair sits in the middle of the top row, directors on both sides, the secretary and the auditor at the ends. */
  function seating(s) {
    const { pick } = p.w, at = (...n) => n.map(plain).filter(Boolean).includes(plain(name)), board = s.board.map((x, n) => ({ ...x, n, name: pick(x, 'name'), holder: s.holders.find((h) => h.id === x.holder_id && h.mode === 'self'), you: at(x.name_en, x.name_th) }));
    const row = [];
    [...board].sort((a, b) => RANK[a.role] - RANK[b.role] || a.n - b.n).forEach((x, n) => (n % 2 ? row.push(x) : row.unshift(x)));
    const top = new Set(board.map((x) => x.holder?.id).filter(Boolean)), here = [...s.holders.filter((h) => h.mode && !top.has(h.id)), ...(s.floor || [])];
    return { row, here: here.map((h) => ({ holder: h.id ? h : null, name: pick(h, 'name'), face: h.mode === 'proxy' ? h.proxy_name : h.name_en || h.name_th, by: h.mode === 'proxy' ? h.proxy_name : '', shares: h.shares, you: h.me || (h.mode === 'self' && at(h.name_en, h.name_th)), away: h.mode === 'proxy' && board.some((x) => [x.name_en, x.name_th].map(plain).includes(plain(h.proxy_name))) })).sort((a, b) => (b.shares || 0) - (a.shares || 0) || !!b.you - !!a.you) };
  }
  function seat(s, x, top) {
    const { t } = p.w, i = s.items.find(busy), vt = x.holder && i?.voters.find((q) => q.id === x.holder.id), mark = !vt ? '' : vt.barred ? 'out' : i.voted.includes(vt.id) ? 'voted' : 'waiting', who = top ? x.name_en || x.name_th : x.face, src = face?.(who);
    const sub = top ? [t('agm.b.' + x.role), x.holder ? t('agm.b.shares', { n: num(x.holder.shares) }) : ''].filter(Boolean).join(' · ') : x.shares ? t('agm.b.shares', { n: num(x.shares) }) : t('agm.h.' + (x.by ? 'proxy' : 'self')), third = top || !x.by ? '' : t('agm.tb.by', { name: short(x.by) });
    return `<li class="dmsh-seat${top && x.role === 'chair' ? ' is-chair' : ''}${x.away ? ' is-away' : ''}" data-who="${esc(plain(who))}"><div class="dmsh-view">${src ? `<img src="${esc(src)}" alt="">` : `<span class="dmsh-av">${esc(initials(who))}</span>`}</div>
      <div class="dmsh-plate" title="${esc([x.name, sub, third].filter(Boolean).join(' · '))}"><b>${esc(short(x.name))}${x.you && !x.by ? ` (${esc(t('agm.tb.you'))})` : ''}</b><span>${esc(sub)}</span>${third ? `<span>${esc(third)}</span>` : ''}${mark ? `<i class="dmsh-mark is-${mark}" role="img" aria-label="${esc(t('agm.tb.' + mark))}" title="${esc(t('agm.tb.' + mark))}">${mark === 'voted' ? icon('check', 11) : ''}</i>` : ''}</div></li>`;
  }

  /** The sheet of paper: one step at a time. Open the meeting, vote on the item, see the result, go on to the next. */
  function paper(s) {
    const { t, pick } = p.w, a = s.agm, q = s.quorum, host = s.role === 'host', mine = s.holders.filter((h) => h.me && h.mode), asks = host ? s.holders.filter((h) => h.waiting).length : 0, kind = kindOf(p.w, a);
    const top = `<p class="dmsh-s-top"><b>${esc(pick(a, 'company') || s.meeting.title)}</b><span>${esc(kind)}</span></p>`, here = `<p class="dmsh-s-here">${[host ? esc(t('agm.tb.here', { shares: num(q.shares), total: num(q.total) })) : '', q.met ? `${icon('check', 16)}${esc(t('agm.tb.quorum'))}` : ''].filter(Boolean).join(' · ')}</p>`;
    // Somebody who has just come in with a personal link.
    if (!host && code && !mine.length && a.status !== 'closed') {
      const waiting = s.holders.some((h) => h.waiting);
      if (!claim) return `${top}<div class="dmsh-s-mid"><p class="dmsh-quiet">…</p></div>`;
      if (claim.error) return `${top}<div class="dmsh-s-mid"><p class="dmsh-err">${esc(claim.error)}</p></div>`;
      const whose = `<p class="dmsh-quiet">${esc(t('whose'))}</p><h2>${esc(pick(claim.holder, 'name'))}</h2><p>${esc(t('agm.b.shares', { n: num(claim.holder.shares) }))}</p>`;
      if (waiting) return `${top}<div class="dmsh-s-mid">${whose}<p class="dmsh-s-here">${icon('clock', 16)}${esc(t('checking'))}</p></div>`;
      return `${top}<div class="dmsh-s-mid">${whose}${lost ? `<p class="dmsh-err">${esc(t(claim.taken ? 'elsewhere' : 'sentOut'))}</p>` : asked ? `<p class="dmsh-err">${esc(t('refused'))}</p>` : claim.taken ? `<p class="dmsh-quiet">${esc(t('taken'))}</p>` : ''}
        ${proxy ? `<form class="dmsh-s-form" data-proxy>${F(t('yourName'), input('n', name, 'maxlength="200"'))}<button class="dmsh-btn dmsh-btn--primary" type="submit">${esc(t('ask'))}</button></form>` : `<div class="dmsh-btns"><button class="dmsh-btn dmsh-btn--primary" type="button" data-do="self">${esc(t('iAm'))}</button><button class="dmsh-btn dmsh-btn--outline" type="button" data-do="proxy">${esc(t('iProxy'))}</button></div>`}</div>`;
    }
    const door = asks && onDoor ? `<button class="dmsh-btn dmsh-btn--outline" type="button" data-do="door">${icon('people')}${esc(t('doorBtn', { n: asks }))}</button>` : '';
    const own = host ? '' : mine.length ? mine.map((h) => `<p class="dmsh-s-own">${esc(h.mode === 'proxy' && !h.proxy_deposited ? t('noform') : t(h.mode === 'proxy' ? 'votesFor' : 'youAre', { name: pick(h, 'name'), n: num(h.shares) }))}</p>`).join('') : `<p class="dmsh-s-own">${esc(t('guest'))}</p>`;
    if (a.status === 'preparing') return `${top}<div class="dmsh-s-mid"><h2>${esc(kind)}</h2>${here}${own}</div>${host ? `<div class="dmsh-s-foot"><button class="dmsh-btn dmsh-btn--primary" type="button" data-do="open"${q.met ? '' : ' disabled'}>${icon('play')}${esc(t('agm.v.openMeeting'))}</button>${door}${q.met ? '' : `<span class="dmsh-quiet">${esc(t('agm.v.noQuorum'))}</span>`}</div>` : `<div class="dmsh-s-foot"><span class="dmsh-quiet">${esc(t('soon'))}</span></div>`}`;
    const now = s.items.find(busy), next = s.items.find((x) => x.status === 'waiting'), last = s.items.filter((x) => x.status === 'closed').sort((x, y) => (x.closed_at || 0) - (y.closed_at || 0) || x.seq - y.seq).pop(), show = now || last || next;
    const main = show ? `<p class="dmsh-s-no">${esc(t('agm.tb.item', { n: show.seq, total: s.items.length }))}</p><h2>${esc(pick(show, 'title'))}${show.result ? ` ${verdict(p.w, show.result)}` : show.status === 'closed' ? ` <span class="dmsh-chip is-grey">${icon('check', 14)}${esc(t('agm.v.notedDone'))}</span>` : ''}</h2>${!show.result && pick(show, 'detail') ? `<p class="dmsh-s-detail">${esc(pick(show, 'detail'))}</p>` : ''}${busy(show) ? `<p class="dmsh-quiet dmsh-sm">${v.rule(s, show)}</p>` : ''}` : '';
    const vote = show && (now || show.result) ? `<div class="dmsh-s-vote">${v.body(s, show, { sheet: true })}</div>` : '';
    const foot = a.status === 'closed' ? `<span class="dmsh-quiet">${esc(t('agm.tb.closed'))}</span>${host && onPapers ? `<button class="dmsh-btn dmsh-btn--primary" type="button" data-do="papers">${icon('page')}${esc(t('papers'))}</button>` : ''}`
      : now ? (door && host ? door : '') : show === next && next ? (host ? `${v.opener(s, next)}${door}<span class="dmsh-quiet">${esc(t('agm.t.' + next.threshold))}</span>` : `<span class="dmsh-quiet">${esc(t('opens'))}</span>`)
        : next ? `<span class="dmsh-s-next"><small>${esc(t('agm.tb.next', { n: next.seq }))}</small><b>${esc(pick(next, 'title'))}</b></span>${host ? v.opener(s, next) : ''}`
          : host ? `<span class="dmsh-quiet">${esc(t('agm.tb.done'))}</span><button class="dmsh-btn dmsh-btn--primary" type="button" data-do="close">${esc(t('agm.v.closeMeeting'))}</button>` : `<span class="dmsh-quiet">${esc(t('agm.tb.done'))}</span>`;
    return `${top}<div class="dmsh-s-mid${vote ? ' has-vote' : ''}"><div class="dmsh-s-main">${main}</div>${vote}</div>${own && a.status === 'open' && !(now && mine.length) ? own : ''}${foot ? `<div class="dmsh-s-foot">${foot}</div>` : ''}`;
  }

  /** Whoever is seated gets their own video, if the call has one for them. */
  const videos = () => p.box.querySelectorAll('.dmsh-seat').forEach((li) => { const x = tile(li.dataset.who, plain), view = li.querySelector('.dmsh-view'); if (x && x.parentElement !== view) view.append(x); view.classList.toggle('is-talking', talking.includes(li.dataset.who)); });
  function draw(all) {
    const s = link.state(); if (!s) return;
    // The seat is gone: somebody else uses the link now, or the host took it away. Only looking: asked with the seat key, two windows would take it from each other for ever.
    const mine = s.role === 'guest' && s.holders.some((h) => h.me && h.mode);
    if (mine) { seated = true; lost = false; } else if (seated && code && s.agm.status !== 'closed') { seated = asked = false; lost = true; claim = null; ask({ seat: '' }); }
    const { t } = p.w, { row, here } = seating(s), shown = here.length > FLOOR ? here.slice(0, FLOOR - 1) : here;
    if (all) [head, floor, sheet].forEach((x) => { if (x !== sheet || !sheet.contains(document.activeElement) || document.activeElement.tagName !== 'INPUT') x._html = null; });
    // A name that is being typed stays.
    if (!(sheet.querySelector('form') && proxy && document.activeElement?.closest?.('.dmsh-s-form') && sheet.contains(document.activeElement))) put(sheet, paper(s));
    head.setAttribute('aria-label', t('agm.tb.head')); floor.setAttribute('aria-label', t('agm.tb.floor')); sheet.setAttribute('aria-label', t('agm.v.agenda'));
    head.classList.toggle('is-many', row.length > 5);
    put(head, row.map((x) => seat(s, x, true)).join(''));
    put(floor, shown.map((x) => seat(s, x, false)).join('') + (here.length > shown.length ? `<li class="dmsh-seat is-more"><button type="button" class="dmsh-btn" data-do="door"${onDoor && s.role === 'host' ? '' : ' disabled'}>${esc(t('agm.tb.more', { n: num(here.length - shown.length) }))}</button></li>` : '') || `<li class="dmsh-empty">${esc(t('agm.tb.empty'))}</li>`);
    videos();
  }
  p.box.addEventListener('click', async (e) => {
    const d = e.target.closest('button')?.dataset.do;
    if (d === 'self') { lost = false; return ask({ mode: 'self' }); }
    if (d === 'proxy') { proxy = true; lost = false; draw(true); sheet.querySelector('input')?.focus(); return; }
    if (d === 'door') return onDoor?.();
    if (d === 'papers') return onPapers?.();
    if (await v.press(e) === 'draw') { sheet._html = null; draw(); }
  });
  p.box.addEventListener('submit', (e) => { if (!e.target.matches('[data-proxy]')) return; e.preventDefault(); const n = e.target.elements.n.value; proxy = false; document.activeElement?.blur(); ask({ mode: 'proxy', name: n }); });
  p.begin(draw).then(() => { if (code && link.state()?.role === 'guest') ask(); }).catch((e) => put(sheet, `<p class="dmsh-err">${esc(p.w.why(e))}</p>`));
  return { ...p.api, speaking(names) { talking = names.map(plain); videos(); }, refresh: videos };
}

// ================================================================ preparing the meeting, and its papers
const TABS = ['check', 'holders', 'votes', 'docs'], DOCS = ['notice', 'proxy', 'minutes', 'results'];
export function meetingPage(el, { link, lang, face, onJoin, onBack, onGone, personalLink = (c) => c, draft, tab = '', onTab = () => {}, logo = false }) {
  const p = part(el, { link, lang }, 'dmsh-page'), v = votes(p, link, { full: true }), at = attendance(p, link, { personalLink }), open = new Set();
  let now = TABS.includes(tab) ? tab : '', doc = DOCS.includes(tab) ? tab : '', paperBox = null;
  if (doc) now = 'docs';
  p.box.innerHTML = '<div data-top></div><div data-body role="tabpanel"></div>';
  const top = p.box.querySelector('[data-top]'), main = p.box.querySelector('[data-body]');
  const form = (f, flags = []) => { const b = Object.fromEntries(new FormData(f)); flags.forEach((k) => { if (f.elements[k]) b[k] = f.elements[k].checked; }); return b; };

  function drawTop(s) {
    const { t, pick } = p.w, a = s.agm, q = a.status === 'closed' && a.opening ? a.opening : s.quorum;      // a closed meeting keeps the numbers it opened with
    const facts = [[t('agm.f.present'), num(q.shares), t('agm.f.of', { total: num(q.total), pct: pct(q.shares, q.total) })], [t('agm.f.people'), num(q.people), t('agm.f.peopleSub', { self: q.self, proxy: q.proxy })],
      [t('agm.f.quorum'), t(q.met ? 'agm.f.met' : 'agm.f.notMet'), !q.known && !q.recalled ? t('agm.f.noTotal') : q.recalled ? t('agm.f.recalled') : t('agm.f.quorumSub', { people: q.need.people, fraction: q.need.fraction }), q.met]];
    put(top, `${onBack ? `<button type="button" class="dmsh-back" data-do="back">${icon('back')}${esc(t(doc ? 'agm.tab.docs' : 'back'))}</button>` : ''}
      <header class="dmsh-title"><div><h1>${esc(doc ? t('agm.d.' + doc) : pick(a, 'company') || s.meeting.title)}</h1><p>${esc(kindOf(p.w, a))} · ${esc(p.w.day(s.meeting.start))} · ${p.w.time(s.meeting.start)}–${p.w.time(s.meeting.end)} <span class="dmsh-chip is-${{ preparing: 'grey', open: 'blue', closed: 'green' }[a.status]}">${esc(t('agm.status.' + a.status))}</span></p></div>
        ${doc ? '' : `<div class="dmsh-btns">${a.status !== 'closed' && onJoin ? `<button type="button" class="dmsh-btn dmsh-btn--primary" data-do="join">${icon('video')}${esc(t('join'))}</button>` : ''}<button type="button" class="dmsh-btn dmsh-btn--ghost is-icon" data-do="menu" aria-haspopup="menu" aria-label="${esc(t('more'))}">${icon('more')}</button></div>`}</header>
      ${a.hush ? `<p class="dmsh-note is-amber" role="alert">${icon('alert', 16)}${esc(t('hush'))}</p>` : ''}${doc ? '' : `<div class="dmsh-facts">${facts.map(([l, x, sub, ok]) => `<div><span>${esc(l)}</span><b${ok ? ' class="is-green"' : ''}>${ok ? icon('check', 20) : ''}${esc(x)}</b><small>${esc(sub)}</small></div>`).join('')}</div>
      <div class="dmsh-tabs" role="tablist">${TABS.map((k) => `<button type="button" role="tab" data-tab="${k}" aria-selected="${k === now}">${esc(t('agm.tab.' + k))}</button>`).join('')}</div>`}`);
  }

  function checkHtml(s) {
    const { t, pick, day, law } = p.w, a = s.agm, ic = { ok: 'check', warn: 'alert', bad: 'alert', todo: 'clock', info: 'info' }, row = (l, x) => (x ? `<dt>${esc(l)}</dt><dd>${esc(x)}</dd>` : ''), pen = (k, label) => (a.status === 'closed' ? '' : `<button type="button" class="dmsh-tool" data-do="${k}" aria-label="${esc(label)}" title="${esc(label)}">${icon('pencil')}</button>`);
    const line = (c) => {
      const x = { ...c.vars };
      for (const k of ['on', 'by', 'due']) if (/^\d{4}-/.test(x[k] || '')) x[k] = day(x[k]);
      for (const k of ['shares', 'total', 'listed']) if (k in x) x[k] = num(x[k]);
      if (x.what) x.what = t('agm.m.' + x.what);
      const enter = c.state === 'todo' && ['place', 'register'].includes(c.id) && a.status !== 'closed' ? ` <button type="button" class="dmsh-btn dmsh-btn--text" data-do="company">${esc(t('enter'))}</button>` : '';
      return `<li class="is-${c.state}">${icon(ic[c.state])}<span>${esc(t(c.group === 'after' ? `agm.c.${c.id}.x` : `agm.c.${c.id}.${c.state}`, x))}${enter}</span><small class="dmsh-law">${esc(law(c.law))}</small></li>`;
    };
    return `<div class="dmsh-cols"><div>${['before', 'during', 'after'].map((g) => { const list = s.checklist.filter((c) => c.group === g); return list.length ? `<section class="dmsh-card"><h2>${esc(t('agm.c.' + g))}</h2><ul class="dmsh-ck">${list.map(line).join('')}</ul>${g === 'after' ? `<p class="dmsh-quiet dmsh-sm">${esc(t('agm.c.holiday'))}</p>` : ''}</section>` : ''; }).join('')}</div>
      <div><section class="dmsh-card"><h2>${esc(t('agm.b.title'))}${pen('board', t('agm.b.edit'))}</h2>${s.board.length ? `<ul class="dmsh-people">${s.board.map((x) => { const h = s.holders.find((y) => y.id === x.holder_id); return `<li>${avatar(x.name_en || x.name_th, face)}<span><b>${esc(pick(x, 'name'))}</b><small>${esc(t('agm.b.' + x.role))}${h ? ` · ${esc(t('agm.b.shares', { n: num(h.shares) }))}` : ''}</small></span></li>`; }).join('')}</ul>` : `<p class="dmsh-quiet">${esc(t('agm.b.none'))}</p>`}</section>
      <section class="dmsh-card"><h2>${esc(t('agm.co'))}${pen('company', t('agm.co.edit'))}</h2><dl>${row(t('agm.new.type'), t('agm.type.' + a.type))}${row(t('agm.co.reg'), a.reg_no)}${row(t('agm.co.capital'), a.capital ? t('agm.co.baht', { n: num(a.capital) }) : '')}${row(t('agm.co.shares'), a.total_shares ? num(a.total_shares) : '')}${row(t('agm.co.fy'), day(a.fy_end))}${row(t('agm.co.count'), t('agm.count.' + a.method))}${row(t('agm.co.notice'), day(a.notice_on))}</dl></section></div></div>`;
  }
  function editCompany() {
    const s = link.state(), a = s.agm, { t } = p.w, pub = a.type === 'public', d = (k) => input(k, a[k] ?? '', 'type="date"'), x = (k, more) => input(k, a[k] ?? '', more), two = (...c) => `<div class="dmsh-two">${c.join('')}</div>`, whole = 'inputmode="numeric"';
    const flags = ['elect_simple', 'secret_vote', 'secret_ok', 'secret', 'recalled', 'by_holders'];
    dialog(p.w, { title: t('agm.co.edit'), submit: t('save'), wide: true, body: two(F(t('agm.co.nameTh'), x('company_th')), F(t('agm.co.nameEn'), x('company_en')))
      + two(F(t('agm.new.type'), select('type', [['private', t('agm.type.private')], ['public', t('agm.type.public')]], a.type)), F(t('agm.new.kind'), select('kind', [['ordinary', t('agm.kind.ordinary')], ['extraordinary', t('agm.kind.extraordinary')]], a.kind)))
      + two(F(t('agm.co.shares'), x('total_shares', whole)), F(t('agm.co.capital'), x('capital', whole))) + two(F(t('agm.co.number'), x('number', whole)), F(t('agm.co.reg'), x('reg_no')))
      + two(F(t('agm.co.board'), d('board_on')), F(t('agm.co.accounts'), d('accounts_on'))) + two(F(t('agm.co.notice'), d('notice_on')), F(t('agm.co.noticeBy'), select('notice_by', [['post', t('agm.by.post')], ['hand', t('agm.by.hand')], ['email', t('agm.by.email')]], a.notice_by)))
      + two(F(t('agm.co.fy'), d('fy_end')), pub ? F(t('agm.co.publish'), d('publish_on')) : F(t('agm.co.last'), d('last_ordinary')))
      + (pub ? tick('elect_simple', t('agm.co.electSimple'), a.elect_simple) : two(F(t('agm.co.count'), select('method', [['hands', t('agm.count.hands')], ['poll', t('agm.count.poll')]], a.method), t(a.method === 'hands' ? 'agm.count.handsTip' : 'agm.count.pollTip')), F(t('agm.co.basis'), select('poll_basis', [['', '–'], ['articles', t('agm.basis.articles')], ['request', t('agm.basis.request')]], a.poll_basis))))
      + F(t('agm.co.by'), x('poll_by'), t(pub ? 'agm.co.byPub' : 'agm.co.byPriv')) + two(F(`${t('agm.co.address')} (TH)`, x('address_th')), F(`${t('agm.co.address')} (EN)`, x('address_en'))) + F(t('agm.co.backup'), x('backup', `placeholder="${esc(t('agm.co.backupPh'))}"`))
      + tick('secret_vote', `${t('agm.co.secretVote')}: ${t('agm.co.secretVoteTip')}`, a.secret_vote) + (pub ? tick('secret_ok', t('agm.co.secretOk'), a.secret_ok) : '') + tick('secret', `${t('agm.co.secret')}: ${t('agm.co.secretTip')}`, a.secret) + tick('recalled', t('agm.co.recalled'), a.recalled) + (a.recalled ? F(t('agm.co.first'), d('first_on')) : '') + tick('by_holders', t('agm.co.byHolders'), a.by_holders),
    onSubmit: (f) => link.send('PATCH', '', form(f, flags)) });
  }
  function editBoard() {
    const { t } = p.w, line = (x = {}) => `<div class="dmsh-b-row">${input('name_th', x.name_th, `placeholder="${esc(t('agm.co.nameTh'))}" aria-label="${esc(t('agm.co.nameTh'))}"`)}${input('name_en', x.name_en, `placeholder="${esc(t('agm.co.nameEn'))}" aria-label="${esc(t('agm.co.nameEn'))}"`)}${select('role', ['chair', 'director', 'secretary', 'auditor', 'adviser'].map((k) => [k, t('agm.b.' + k)]), x.role || 'director')}<button type="button" class="dmsh-tool" data-del aria-label="${esc(t('agm.b.remove'))}">${icon('x')}</button></div>`, s = link.state();
    dialog(p.w, { title: t('agm.b.edit'), submit: t('save'), wide: true, body: `<div data-rows>${(s.board.length ? s.board : [{ role: 'chair' }]).map(line).join('')}</div><button type="button" class="dmsh-btn dmsh-btn--sm dmsh-btn--outline" data-add>${icon('plus')}${esc(t('agm.b.add'))}</button>`,
      onSubmit: (f) => link.send('PATCH', '', { board: [...f.querySelectorAll('.dmsh-b-row')].map((r) => Object.fromEntries(['name_th', 'name_en', 'role'].map((k) => [k, r.querySelector(`[name=${k}]`).value]))) }) });
    const d = document.querySelector('dialog.dmsh-dialog[open]'), rows = d.querySelector('[data-rows]');
    d.addEventListener('click', (e) => { if (e.target.closest('[data-add]')) { rows.insertAdjacentHTML('beforeend', line()); rows.lastElementChild.querySelector('input').focus(); } e.target.closest('[data-del]')?.closest('.dmsh-b-row').remove(); });
  }

  function holdersHtml(s) {
    const { t, pick } = p.w, over = s.agm.status === 'closed', sum = s.holders.reduce((n, h) => n + h.shares, 0);
    return `<section class="dmsh-card is-flush"><div class="dmsh-bar2"><p class="dmsh-quiet dmsh-sm">${esc(t('linkTip'))}</p>${over ? '' : `<div class="dmsh-btns"><button type="button" class="dmsh-btn dmsh-btn--sm dmsh-btn--ghost" data-do="paste">${esc(t('agm.h.paste'))}</button><button type="button" class="dmsh-btn dmsh-btn--sm dmsh-btn--primary" data-do="add">${icon('plus')}${esc(t('agm.h.add'))}</button></div>`}</div>
      ${s.holders.length ? `<div class="dmsh-scroll"><table><thead><tr><th>${esc(t('agm.h.name'))}</th><th class="dmsh-n">${esc(t('agm.h.shares'))}</th><th class="dmsh-n">%</th><th>${esc(t('agm.h.here'))}</th><th></th></tr></thead><tbody>${s.holders.map((h) => `<tr><td><div class="dmsh-who">${avatar(h.name_en || h.name_th, face, 'is-sm')}<b>${esc(pick(h, 'name'))}</b>${h.unpaid ? `<span class="dmsh-chip is-amber" title="${esc(t('agm.h.unpaidTip'))}">${esc(t('agm.h.unpaid'))}</span>` : ''}</div></td><td class="dmsh-n">${num(h.shares)}</td><td class="dmsh-n">${pct(h.shares, s.quorum.total)}%</td>
          <td>${h.waiting && !over ? `<button type="button" class="dmsh-btn dmsh-btn--sm dmsh-btn--primary" data-in="${h.id}">${esc(t('letIn'))}: ${esc(h.waiting.name)}</button>` : `<button type="button" class="dmsh-btn dmsh-btn--sm dmsh-btn--ghost${h.mode ? ' is-here' : ''}" data-h="${h.id}" aria-haspopup="menu"${over ? ' disabled' : ''}>${h.mode ? icon('check', 16) : ''}${esc(t('agm.h.' + ((over ? h.last_mode : h.mode) || 'away')))}</button>`}${(over ? h.last_mode : h.mode) === 'proxy' ? `<small>${esc(t('agm.h.proxyOf', { name: h.proxy_name }))}</small>${h.proxy_deposited ? '' : `<small class="is-red">${esc(t('agm.h.noform'))}</small>`}` : ''}</td>
          <td class="dmsh-n">${over ? '' : `<button type="button" class="dmsh-tool" data-link="${h.id}" title="${esc(t('copyLink'))}" aria-label="${esc(t('copyLink'))}: ${esc(pick(h, 'name'))}">${icon('link')}</button><button type="button" class="dmsh-tool" data-more="h${h.id}" aria-haspopup="menu" aria-label="${esc(t('more'))}: ${esc(pick(h, 'name'))}">${icon('more')}</button>`}</td></tr>`).join('')}</tbody>
        <tfoot><tr><td>${esc(t('agm.h.total'))}</td><td class="dmsh-n">${num(sum)}</td><td class="dmsh-n">${pct(sum, s.quorum.total)}%</td><td colspan="2">${s.agm.total_shares || over ? '' : `<button type="button" class="dmsh-btn dmsh-btn--sm dmsh-btn--outline" data-do="total">${esc(t('agm.h.isTotal'))}</button>`}</td></tr></tfoot></table></div>` : `<p class="dmsh-none">${icon('people', 28)}${esc(t('agm.h.none'))}</p>`}</section>`;
  }
  const editHolder = (h) => { const { t } = p.w; return dialog(p.w, { title: t(h ? 'agm.h.edit' : 'agm.h.addTitle'), submit: t(h ? 'save' : 'agm.h.add'), body: `${h ? `${F(t('agm.co.nameTh'), input('name_th', h.name_th))}${F(t('agm.co.nameEn'), input('name_en', h.name_en))}` : F(t('agm.h.name'), input('name'))}${F(t('agm.h.shares'), input('shares', h?.shares ?? '', 'inputmode="numeric"'))}${link.state().agm.type === 'private' ? tick('unpaid', t('agm.h.unpaid'), h?.unpaid) : ''}`,
    onSubmit: (f) => link.send(h ? 'PATCH' : 'POST', '/holders' + (h ? '/' + h.id : ''), form(f, ['unpaid'])) }); };

  function votesHtml(s) {
    const { t, pick, law, time } = p.w, a = s.agm;
    const item = (i) => {
      const live = busy(i), body = v.body(s, i), more = live || i.result || open.has(i.id), detail = more ? pick(i, 'detail') : '';
      const act = i.result ? verdict(p.w, i.result) : i.status === 'closed' ? `<span class="dmsh-chip is-grey">${esc(t('agm.v.notedDone'))}</span>` : !live && a.status === 'open' ? v.opener(s, i, 'dmsh-btn--sm') : '';
      return `<li${live ? ' class="is-open"' : ''}><span class="dmsh-no">${i.seq}</span><div><button type="button" class="dmsh-toggle" data-toggle="${i.id}" aria-expanded="${!!more}">${esc(pick(i, 'title'))}</button>${i.status === 'waiting' ? `<small>${esc(t('agm.t.' + i.threshold))}${i.law ? ` · <span class="dmsh-law">${esc(law(i.law))}</span>` : ''}</small>` : ''}
        ${detail ? `<p class="dmsh-detail">${esc(detail)}</p>` : ''}${i.election && a.type === 'public' && i.status === 'waiting' && !a.elect_simple ? `<p class="dmsh-note is-amber">${icon('alert', 16)}${esc(t('agm.v.cumulative'))}</p>` : ''}${body}</div><div class="dmsh-btns">${act}${i.status === 'waiting' && a.status !== 'closed' ? `<button type="button" class="dmsh-tool" data-more="i${i.id}" aria-haspopup="menu" aria-label="${esc(t('more'))}: ${esc(pick(i, 'title'))}">${icon('more')}</button>` : ''}</div></li>`;
    };
    const line = (l) => { const x = { ...l.vars, by: p.w.L === 'th' ? l.vars.by : l.vars.by_en || l.vars.by, name: pick({ name_th: l.vars.th, name_en: l.vars.en }, 'name'), check: t('agm.id.' + (l.vars.check || 'none')) }; for (const k of ['shares', 'total']) if (k in x) x[k] = num(x[k]); return `<li><time>${time(l.at)}</time><span>${esc(t('agm.log.' + l.kind, x))}</span></li>`; };
    return `<div class="dmsh-cols"><section class="dmsh-card is-flush">${a.status === 'closed' ? '' : `<div class="dmsh-bar2">${a.status === 'preparing' ? `<div class="dmsh-btns"><button type="button" class="dmsh-btn dmsh-btn--primary" data-do="open"${s.quorum.met ? '' : ' disabled'}>${icon('play')}${esc(t('agm.v.openMeeting'))}</button>${s.quorum.met ? '' : `<span class="dmsh-quiet">${esc(t('agm.v.noQuorum'))}</span>`}</div><button type="button" class="dmsh-btn dmsh-btn--sm dmsh-btn--outline" data-do="item" aria-haspopup="menu">${icon('plus')}${esc(t('agm.v.addItem'))}</button>` : `<div class="dmsh-btns"><button type="button" class="dmsh-btn dmsh-btn--outline" data-do="close">${esc(t('agm.v.closeMeeting'))}</button><button type="button" class="dmsh-btn dmsh-btn--ghost" data-do="note">${esc(t('agm.v.incident'))}</button></div>`}</div>`}<ol class="dmsh-items">${s.items.map(item).join('')}</ol></section>
      <section class="dmsh-card"><h2>${esc(t('agm.log'))}</h2>${s.log.length ? `<ul class="dmsh-log">${[...s.log].reverse().slice(0, 300).map(line).join('')}</ul>` : `<p class="dmsh-quiet">${esc(t('agm.log.none'))}</p>`}${a.sealed ? `<p class="dmsh-seal is-${a.sealed}" title="${esc(a.seal)}">${icon(a.sealed === 'ok' ? 'lock' : 'alert', 16)}${esc(t('agm.seal.' + a.sealed))}</p>` : ''}</section></div>`;
  }
  const editItem = (i) => {
    const { t, pick } = p.w, s = link.state(), fixed = s.agm.status !== 'preparing', area = (k) => `<textarea name="${k}" rows="3">${esc(i?.[k])}</textarea>`, two = (...c) => `<div class="dmsh-two">${c.join('')}</div>`, kinds = ['ack', 'majority', 'special', ...(s.agm.type === 'public' ? ['twothirds', 'removal'] : [])];
    // Once the meeting is open only a special interest can still be added.
    return dialog(p.w, { title: fixed ? t('agm.v.conflicts') : t(i ? 'agm.v.editItem' : 'agm.v.addItem'), submit: t('save'), wide: !fixed, body: `${fixed ? '' : `${two(F(t('agm.v.titleTh'), input('title_th', i?.title_th)), F(t('agm.v.titleEn'), input('title_en', i?.title_en)))}${two(F(t('agm.v.textTh'), area('detail_th')), F(t('agm.v.textEn'), area('detail_en')))}${F(t('agm.v.kind'), select('threshold', kinds.map((k) => [k, t('agm.t.' + k)]), i?.threshold || 'majority'))}${tick('election', t('agm.v.election'), i?.election)}`}
      ${s.holders.length ? `<fieldset><legend>${esc(t('agm.v.conflicts'))}</legend>${s.holders.map((h) => tick('conf', pick(h, 'name'), i?.conflicts?.includes(h.id), h.id)).join('')}</fieldset>` : ''}`,
    onSubmit: (f) => { const b = fixed ? {} : form(f, ['election']); delete b.conf; b.conflicts = [...f.querySelectorAll('[name=conf]:checked')].map((c) => +c.value); return link.send(i ? 'PATCH' : 'POST', '/items' + (i ? '/' + i.id : ''), b); } });
  };

  // ---- papers
  function docsHtml(s) {
    const { t } = p.w, done = s.agm.status === 'closed', pub = s.agm.type === 'public', card = (k, ic, off = '') => `<li><button type="button" data-doc="${k}"${off ? ' disabled' : ''}>${icon(ic, 24)}<span><b>${esc(t('agm.d.' + k))}</b><small>${esc(off || t(`agm.d.${k}Sub`))}</small></span>${off ? '' : icon('right')}</button></li>`;
    const later = done ? '' : t('agm.d.after'), cards = [card('minutes', 'page', later), card('results', 'vote', later), card('notice', 'page'), card('proxy', 'people', pub ? t('agm.d.publicProxy') : '')];
    if (!done) cards.push(...cards.splice(0, 2));
    return `<ul class="dmsh-docs">${cards.join('')}</ul><p class="dmsh-quiet dmsh-sm">${esc(t('agm.d.draft'))}</p>`;
  }
  /** One paper on the screen as it will be printed. Click a sentence to change it. */
  async function showPaper() {
    const { t, pick } = p.w, kind = doc, o = paperBox?.kind === kind ? paperBox.o : { lang: p.w.L, holder: '' }, box = { kind, o }; let sheet = null, later = null, edits = {}, changed = {};
    paperBox = box; box.secret = link.state().agm.secret; main._html = null;
    const s = link.state(), field = (k, label) => F(label, input(k, '', 'maxlength="200"'));
    main.innerHTML = `<div class="dmsh-paper-cols"><form class="dmsh-card"><div class="dmsh-field"><span>${esc(t('lang'))}</span><div class="dmsh-seg">${[['th', 'ไทย'], ['en', 'English']].map(([k, l]) => `<button type="button" data-pl="${k}" aria-pressed="${o.lang === k}">${l}</button>`).join('')}</div></div>
        ${kind === 'proxy' ? F(t('agm.d.for'), select('holder', [['', t('agm.d.blank')], ...s.holders.map((h) => [h.id, pick(h, 'name')])], o.holder)) : ''}${kind === 'results' ? field('counter', t('agm.d.counter')) : kind === 'proxy' ? '' : field('signer', t('agm.d.signer')) + field('signRole', t('agm.d.signRole'))}${logo ? tick('logo', t('logo'), false) : ''}
        <p class="dmsh-quiet dmsh-sm">${icon('pencil', 16)} ${esc(t('agm.d.edit'))}</p>${kind === 'minutes' && draft && !s.agm.secret ? `<button type="button" class="dmsh-btn dmsh-btn--outline" data-do="draft">${esc(t('draft'))}</button><p class="dmsh-quiet dmsh-sm" data-note role="status"${s.items.some((i) => i.talk_en || i.talk_th) ? '' : ' hidden'}>${esc(t('drafted'))}</p>` : ''}
        <button type="button" class="dmsh-btn dmsh-btn--primary" data-do="pdf">${icon('download')}<span>${esc(t('pdf'))}</span></button><button type="button" class="dmsh-btn dmsh-btn--text" data-do="undo" hidden>${esc(t('undo'))}</button></form><div class="dmsh-paper-box"></div></div>`;
    // In a box of its own: no style of the page around it changes the paper, so it looks as it will be printed.
    const room = main.querySelector('.dmsh-paper-box'), inner = room.attachShadow({ mode: 'open' }), page = document.createElement('article'), css = document.createElement('link');
    css.rel = 'stylesheet'; css.href = new URL('./paper.css', import.meta.url).href; page.className = 'dmsh-paper'; page.hidden = true; css.onload = css.onerror = () => { page.hidden = false; }; inner.append(css, page);
    const f = main.querySelector('form'), fit = () => { page.style.zoom = String(Math.max(.8, Math.min(1, (room.clientWidth - 2) / 794))); };      // on a phone it is moved sideways: smaller nobody can read it
    new ResizeObserver(fit).observe(room);
    f.addEventListener('submit', (e) => e.preventDefault());      // Enter in a field; not written in the HTML, because of strict Content-Security-Policies
    const flush = async () => { clearTimeout(later); if (!Object.keys(changed).length) return; const now = changed; changed = {}; await link.ask('/papers/' + kind, { method: 'POST', body: { lang: o.lang, holder: o.holder, secret: sheet?.secret, edits: now } }).catch((e) => { if (e.code !== 'secret') changed = { ...now, ...changed }; toast(p.w.why(e)); }); };
    const load = async (more = {}) => {
      await flush();
      try {
        const r = await (await link.ask('/papers/' + kind, { method: 'POST', body: { lang: o.lang, holder: o.holder, secret: sheet?.secret, ...more } })).json();
        if (paperBox !== box || !page.isConnected) return;
        // The server escaped every word on it.
        edits = r.edits; page.lang = o.lang; page.innerHTML = r.html; sheet = r;
        page.querySelectorAll('[data-logo]').forEach((x) => { x.src = ''; });
        for (const k of ['signer', 'signRole', 'counter']) if (f.elements[k]) { if (document.activeElement !== f.elements[k]) f.elements[k].value = r.chosen[k]; f.elements[k].placeholder = r[k] || ''; }
        if (f.elements.logo) f.elements.logo.checked = r.chosen.logo;
        f.querySelector('[data-do=undo]').hidden = !Object.keys(edits).length; fit();
      } catch (e) { toast(p.w.why(e)); }
    };
    page.addEventListener('input', (e) => { const x = e.target.closest('[data-e]'); if (!x) return; edits[x.dataset.e] = changed[x.dataset.e] = x.innerText.replace(/\u00A0/g, ' ').trimEnd(); f.querySelector('[data-do=undo]').hidden = false; clearTimeout(later); later = setTimeout(flush, 700); });
    f.addEventListener('change', async (e) => { const x = e.target; if (x.name === 'holder') { await flush(); o.holder = x.value; load(); } else load({ [x.name]: x.type === 'checkbox' ? x.checked : x.value }); });
    f.addEventListener('click', async (e) => {
      const b = e.target.closest('button'), d = b?.dataset;
      if (!b) return;
      if (d.pl) { await flush(); o.lang = d.pl; f.querySelectorAll('[data-pl]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.pl === o.lang))); load(); }
      if (d.do === 'undo') { changed = {}; load({ reset: true }); }
      if (d.do === 'pdf') {
        const label = b.querySelector('span'); b.disabled = true; await flush(); label.textContent = p.w.t('making');
        try { const r = await link.ask(`/papers/${kind}.pdf`, { method: 'POST', body: { lang: o.lang, holder: o.holder, ...Object.fromEntries(['signer', 'signRole', 'counter'].filter((k) => f.elements[k]).map((k) => [k, f.elements[k].value])), logo: !!f.elements.logo?.checked } }), file = sheet?.file || kind + '.pdf';
          if (/^text\/html/.test(r.headers.get('content-type') || '')) await printPage(await r.text(), file.replace(/\.pdf$/, ''));
          else { const a = document.createElement('a'); a.href = URL.createObjectURL(await r.blob()); a.download = file; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); } }
        catch (x) { toast(p.w.why(x)); } finally { b.disabled = false; label.textContent = p.w.t('pdf'); }
      }
      if (d.do === 'draft') {
        const note = f.querySelector('[data-note]'), t2 = p.w.t; b.disabled = true; b.textContent = t2('drafting'); note.hidden = true;
        try {
          const st = link.state(), got = (await draft(st.items.map((i) => ({ id: i.id, seq: i.seq, th: i.title_th, en: i.title_en, closed: i.closed_at })), { opened: st.agm.opened_at, closed: st.agm.closed_at, chair: [st.agm.chair_en, st.agm.chair_th],
            people: [...st.board, ...st.holders.filter((h) => h.last_mode === 'self')].map((x) => ({ th: x.name_th, en: x.name_en })) })) || [];
          if (got.length) await link.send('POST', '/talk', { items: got });
          note.textContent = t2(got.length ? 'drafted' : 'noDraft'); note.hidden = false; if (got.length) await load({ edits: Object.fromEntries(got.map((x) => ['q' + x.id, null])) });
        } catch (x) { console.error(x); note.textContent = t2('noDraftErr'); note.hidden = false; } finally { b.disabled = false; b.textContent = t2('draft'); }
      }
    });
    await load();
  }

  function draw(all) {
    const s = link.state(); if (!s) return;
    now ||= { preparing: 'check', open: 'votes', closed: 'docs' }[s.agm.status];
    drawTop(s);
    if (doc) { if (all || paperBox?.kind !== doc || paperBox.secret !== s.agm.secret || !main.querySelector('.dmsh-paper-box')) showPaper(); return; }
    paperBox = null;
    put(main, { check: checkHtml, holders: holdersHtml, votes: votesHtml, docs: docsHtml }[now](s));
  }
  const gone = async (name, path) => { if (await dialog(p.w, { title: p.w.t('removeAsk', { name }), submit: p.w.t('remove'), danger: true })) p.send('DELETE', path); };
  const show = (k, d = '') => { now = k; doc = d; onTab(d || k); main._html = null; draw(); };
  p.box.addEventListener('click', async (e) => {
    const b = e.target.closest('button'), d = b?.dataset, s = link.state(), { t, pick } = p.w;
    if (!b || b.disabled || !s) return;
    if (d.tab) return show(d.tab);
    if (d.doc) { show('docs', d.doc); p.box.scrollIntoView({ block: 'start' }); return; }
    if (d.toggle) { const id = +d.toggle; open.has(id) ? open.delete(id) : open.add(id); return draw(); }
    if (d.link) return at.getLink(s.holders.find((h) => h.id === +d.link));
    if (d.in) return at.admit(s.holders.find((h) => h.id === +d.in));
    if (d.h) return at.choose(b, s.holders.find((h) => h.id === +d.h));
    if (d.more?.[0] === 'h') { const h = s.holders.find((x) => x.id === +d.more.slice(1)); return menu(b, [{ label: t('newLink'), go: async () => { if (await dialog(p.w, { title: t('newLink'), text: t('newLinkText'), submit: t('newLink') })) { await p.send('POST', `/holders/${h.id}/code`); at.getLink(h); } } }, { label: t('agm.h.edit'), go: () => editHolder(h) }, '-', { label: t('agm.h.remove'), danger: true, go: () => gone(pick(h, 'name'), '/holders/' + h.id) }]); }
    if (d.more?.[0] === 'i') {
      const i = s.items.find((x) => x.id === +d.more.slice(1)), n = s.items.indexOf(i), fixed = s.agm.status !== 'preparing';
      return menu(b, [{ label: t(fixed ? 'agm.v.conflicts' : 'agm.v.editItem'), go: () => editItem(i) }, !fixed && n > 0 && { label: t('agm.v.up'), go: () => p.send('PATCH', '/items/' + i.id, { move: 'up' }) }, !fixed && n < s.items.length - 1 && { label: t('agm.v.down'), go: () => p.send('PATCH', '/items/' + i.id, { move: 'down' }) }, !fixed && '-', !fixed && { label: t('agm.v.remove'), danger: true, go: () => gone(pick(i, 'title'), '/items/' + i.id) }]);
    }
    const go = { back: () => (doc ? show('docs') : onBack?.()), join: () => onJoin?.(), company: editCompany, board: editBoard, add: () => editHolder(null), total: () => p.send('PATCH', '', { total_shares: s.holders.reduce((n, h) => n + h.shares, 0) }),
      paste: () => dialog(p.w, { title: t('agm.h.paste'), text: t('agm.h.pasteTip'), submit: t('agm.h.add'), body: `<textarea name="paste" rows="8" aria-label="${esc(t('agm.h.paste'))}" placeholder="นางสาวตัวอย่าง ใจดี, 1000&#10;Example Co., Ltd., 2500"></textarea>`, onSubmit: (f) => link.send('POST', '/holders', { paste: f.elements.paste.value }) }),
      menu: () => menu(b, [s.agm.status !== 'closed' && { label: t('agm.co.edit'), go: editCompany }, s.agm.status !== 'closed' && { label: t('agm.b.edit'), go: editBoard }, { label: t('del'), danger: true, go: async () => { if (await dialog(p.w, { title: t('del'), text: t('delText'), submit: t('del'), danger: true, onSubmit: async () => { await (onGone ? onGone() : link.send('DELETE', '')); return true; } })) onBack?.(); } }]),
      item: async () => { const tpl = await (await link.ask('/templates')).json(), have = new Set(s.items.map((x) => x.key)); menu(b, [...[...tpl.agenda, ...tpl.special].filter((x) => !have.has(x.key)).map((x) => ({ label: pick(x, 'title'), go: () => p.send('POST', '/items', { key: x.key }) })), '-', { label: t('agm.v.own'), go: () => editItem(null) }]); } }[d.do];
    if (go) return go();
    if (await v.press(e) === 'draw') { main._html = null; draw(); }
  });
  p.begin(draw).catch((e) => { put(main, `<p class="dmsh-none">${esc(p.w.why(e))}</p>`); });
  return p.api;
}

if (typeof window !== 'undefined') window.MeetingHolders = { openMeeting, meetingPage, meetingTable, doorPanel };
