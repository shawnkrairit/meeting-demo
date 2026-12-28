// How it works and what is not real, and whose work is in it.
import { getLang, t } from './words.js';
import { esc, toast } from './ui.js';
import { site, summaryOn } from './site.js';

const TEXT = {
  en: (on) => ({ h: 'How it works, and what is not real', parts: [
    ['It runs in your browser', [`There is no account${on ? '' : ' and no server behind it'}. Meetings, votes, chat and transcripts are kept in this browser until you press Start over or clear your browser’s data. ${on ? 'Only what a summary needs is sent (see below)' : 'They are not sent anywhere'}, and a link you copy works only in this browser.`, `Whoever uses this browser can see all of it, and so could another page at ${location.host}. Do not enter anything confidential.`]],
    ['Shareholder meetings', ['The checks before the meeting, the quorum, the counting of votes and the papers are worked out for real, from what is entered. A Thai lawyer has to check the rules and every paper before real use.', 'The other people are not real. Moonfinch Tea and its shareholders are made up; they arrive and vote by themselves. No picture or sound goes from one window to another, no invitation is sent, and nothing is recorded, also where the papers of the example say so.', 'The conversation at the item on the accounts is a sample. It was written beforehand, and so were the questions and answers it gives for the minutes.']],
    ['AI transcript', ['A speech model of 57\u00a0MB is downloaded once and runs on your computer, so your voice is not sent anywhere. The first words can take a moment on a slow computer.', 'It makes mistakes: most of all with a microphone that is far away, with several people talking at once, and with names. Check the words before you use them.']],
    ['Summaries', on ? [`A summary is written when a recording is finished. ${site.notice?.en || ''} Do not say anything confidential.`, 'A language model writes it, and it can be wrong. Check every summary.'] : ['Summaries of your own recordings are not switched on yet. The sample shows a finished one. It was written earlier by a language model, and it can be wrong.']]
  ] }),
  th: (on) => ({ h: 'วิธีทำงาน และสิ่งที่ไม่ใช่ของจริง', parts: [
    ['ทำงานในเบราว์เซอร์ของคุณ', [`ไม่ต้องมีบัญชี${on ? '' : ' และไม่มีเซิร์ฟเวอร์อยู่เบื้องหลัง'} การประชุม คะแนนเสียง แชต และบันทึกคำพูดเก็บไว้ในเบราว์เซอร์นี้ จนกว่าคุณจะกดเริ่มใหม่ทั้งหมดหรือล้างข้อมูลเบราว์เซอร์ ${on ? 'ส่งออกเฉพาะข้อความที่ต้องใช้เขียนสรุป (ดูด้านล่าง)' : 'ข้อมูลไม่ถูกส่งไปที่ใด'} และลิงก์ที่คัดลอกจะใช้ได้เฉพาะในเบราว์เซอร์นี้`, `ผู้ที่ใช้เบราว์เซอร์นี้เห็นข้อมูลทั้งหมดได้ และหน้าเว็บอื่นที่อยู่ภายใต้ ${location.host} ก็อาจอ่านได้ โปรดอย่ากรอกข้อมูลที่เป็นความลับ`]],
    ['ประชุมผู้ถือหุ้น', ['รายการตรวจสอบก่อนประชุม องค์ประชุม การนับคะแนน และเอกสาร คำนวณจริงจากข้อมูลที่กรอก ก่อนใช้งานจริงต้องให้ทนายความไทยตรวจสอบกฎเกณฑ์และเอกสารทุกฉบับ', 'บุคคลอื่นไม่ใช่คนจริง มูนฟินช์ ที และผู้ถือหุ้นเป็นเรื่องสมมติ เข้าประชุมและลงคะแนนเองโดยอัตโนมัติ ไม่มีภาพหรือเสียงส่งระหว่างหน้าต่าง ไม่มีการส่งคำเชิญ และไม่มีการบันทึกการประชุมจริง แม้เอกสารตัวอย่างจะระบุว่ามี', 'บทสนทนาในวาระงบการเงินเป็นตัวอย่างที่เขียนไว้ล่วงหน้า รวมถึงคำถามและคำตอบที่ใส่ในรายงานการประชุม']],
    ['ถอดเสียงด้วย AI', ['ดาวน์โหลดโมเดลถอดเสียงขนาด 57\u00a0MB ครั้งเดียว แล้วโมเดลจะทำงานในคอมพิวเตอร์ของคุณ เสียงของคุณจึงไม่ถูกส่งไปที่ใด คำแรก ๆ อาจใช้เวลาสักครู่หากคอมพิวเตอร์ช้า', 'โมเดลอาจถอดเสียงผิด โดยเฉพาะเมื่อไมโครโฟนอยู่ไกล มีหลายคนพูดพร้อมกัน หรือเป็นชื่อเฉพาะ โปรดตรวจสอบข้อความก่อนใช้งาน']],
    ['สรุป', on ? [`ระบบจะเขียนสรุปเมื่อการบันทึกเสร็จ ${site.notice?.th || ''} โปรดอย่าพูดเรื่องที่เป็นความลับ`, 'สรุปเขียนโดยโมเดลภาษาและอาจผิดพลาดได้ โปรดตรวจสอบทุกครั้ง'] : ['ยังไม่เปิดใช้การสรุปสำหรับบันทึกของคุณเอง ดูสรุปที่เสร็จแล้วได้ในตัวอย่าง ซึ่งเขียนไว้ก่อนหน้านี้โดยโมเดลภาษา และอาจผิดพลาดได้']]
  ] })
};
export function aboutPage(el) {
  const x = TEXT[getLang()](summaryOn());
  el.innerHTML = `<article class="narrow read"><h1>${x.h}</h1>${x.parts.map(([h, all]) => `<h2>${h}</h2>${all.map((p) => `<p>${p}</p>`).join('')}`).join('')}<p data-model hidden><button type="button" class="btn">${t('ab.model')}</button></p></article>`;
  const box = el.querySelector('[data-model]');
  Promise.resolve(site.speech?.kept?.()).then((yes) => { box.hidden = !yes; }).catch(() => {});
  box.firstChild.onclick = async () => { await site.speech.forget(); box.hidden = true; toast(t('ab.gone')); };
}

const L = { en: { licence: 'Licence', full: 'full text', changes: 'Changes', based: 'Based on', ours: 'Everything else, and the drawn portraits, was made for this demo.' }, th: { licence: 'สัญญาอนุญาต', full: 'ข้อความเต็ม', changes: 'การดัดแปลง', based: 'พัฒนาต่อจาก', ours: 'ส่วนอื่น ๆ และภาพวาดบุคคล จัดทำขึ้นสำหรับเดโมนี้' } };
export async function creditsPage(el) {
  const l = L[getLang()], pick = (x) => x?.[getLang()] || x?.en || '', link = (to, text) => (/^https:\/\//.test(to || '') ? `<a href="${esc(to)}" target="_blank" rel="noopener noreferrer">${esc(text)}</a>` : esc(text));
  el.innerHTML = `<article class="narrow read"><h1>${t('foot.credits')}</h1><div data-all></div><p>${l.ours}</p></article>`;
  const { credits } = await (await fetch(new URL('samples/credits.json', site.base))).json();
  const box = el.querySelector('[data-all]'); if (!box.isConnected) return;
  box.innerHTML = credits.map((c) => `<section class="credit-one"><h2>${esc(pick(c.what))}</h2><p>${link(c.link, c.name)}<br>${esc(c.credit)}</p><p class="quiet">${l.licence}: ${link(c.licenceUrl, c.licence)}${/^licences\/[\w.-]+$/.test(c.licenceFile || '') ? ` (<a href="samples/${esc(c.licenceFile)}" target="_blank">${l.full}</a>)` : ''}${c.basedOn ? `<br>${l.based}: ${link(c.basedOn.link, c.basedOn.name)}, ${esc(c.basedOn.by)}, ${link(c.basedOn.licenceUrl, c.basedOn.licence)}` : ''}${c.changes ? `<br>${l.changes}: ${esc(pick(c.changes))}` : ''}</p></section>`).join('');
}
