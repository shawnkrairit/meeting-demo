// The summary service, seen from the page. The same three questions as models.js of the add-on: answer, room, count.
// The other side is site/worker: it knows the instructions and the forms by itself, so only their number and the meeting's text are sent.
// Without an address nothing is switched on, and nothing is sent anywhere.

/** `code` as in models.js. `why`: off | away | older | model | today | visitor | busy | length | failed. `until` (ms): when it works again, if that is known. */
export class SummaryError extends Error { constructor(why, until = null) { super(WORDS[why]?.en[0] || why); this.code = ['length', 'failed'].includes(why) ? 'failed' : 'llm-off'; this.why = why; this.until = until; } }

/** What the page says: [without a time, with a time]. */
const WORDS = {
  off: { en: ['Summaries of your own meetings are not switched on yet.'], th: ['ยังไม่เปิดให้สรุปการประชุมของคุณเอง'] },
  away: { en: ['The summary service cannot be reached.'], th: ['ติดต่อระบบสรุปไม่ได้'] },
  older: { en: ['The summary service has to be updated first.'], th: ['ต้องอัปเดตระบบสรุปก่อน'] },
  model: { en: ['The summary service is not available at the moment.'], th: ['ระบบสรุปยังใช้ไม่ได้ในขณะนี้'] },
  today: { en: ['The free summaries for today are used up.', 'The free summaries for today are used up. New ones from {t}.'], th: ['สรุปฟรีของวันนี้หมดแล้ว', 'สรุปฟรีของวันนี้หมดแล้ว เริ่มใหม่เวลา {t}'] },
  visitor: { en: ['You have used your free summaries for today.', 'You have used your free summaries for today. New ones from {t}.'], th: ['คุณใช้สรุปฟรีของวันนี้ครบแล้ว', 'คุณใช้สรุปฟรีของวันนี้ครบแล้ว เริ่มใหม่เวลา {t}'] },
  busy: { en: ['The summary service is busy. Try again in a minute.'], th: ['ระบบสรุปกำลังทำงานเต็มที่ ลองใหม่ในอีกสักครู่'] },
  failed: { en: ['The summary could not be written. Try again.'], th: ['เขียนสรุปไม่สำเร็จ ลองอีกครั้ง'] },
  length: { en: ['This was too long for the summary service.'], th: ['เนื้อหายาวเกินไปสำหรับระบบสรุป'] },
};
/** One plain sentence about an error or a state ({ why, until }), with the time in the visitor's own clock. */
export function words(e, lang = 'en') {
  const [plain, timed] = (WORDS[e?.why] || WORDS[e?.code === 'llm-off' ? 'away' : 'failed'])[lang === 'th' ? 'th' : 'en'];
  return e?.until && timed ? timed.replace('{t}', new Date(e.until).toLocaleTimeString(lang === 'th' ? 'th-TH' : 'en-GB', { hour: '2-digit', minute: '2-digit' }) + (lang === 'th' ? ' น.' : '')) : plain;
}
/** To be shown before a meeting's words leave the browser. */
export const NOTICE = {
  en: 'To write the summary, the text of this meeting is sent to a language model at Cloudflare. Your voice is not sent. The text is not kept there.',
  th: 'ในการเขียนสรุป ระบบจะส่งข้อความของการประชุมนี้ไปยังโมเดลภาษาที่ Cloudflare โดยไม่ส่งเสียงของคุณ และไม่เก็บข้อความไว้ที่นั่น',
};

/** About how many tokens, a little on the high side. The service counts in the same way (worker/src/size.js). */
export function tokens(text) {
  let n = 0, run = 0, gap = false;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i), letter = (c > 64 && c < 91) || (c > 96 && c < 123); run = letter ? run + 1 : 0;
    n += c >= 0xe00 && c <= 0xe7f ? 0.4 : letter && run > 1 && run <= 20 ? 0.2 : c === 32 && !gap ? 0 : c < 0x80 ? 1 : c < 0x800 ? 2 : 3;
    gap = c === 32;
  }
  return Math.ceil(n);
}
const idOf = async (system, schema) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify([system, schema]))))].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 24);
const wait = (ms, signal) => new Promise((ok, no) => { const t = setTimeout(ok, ms); signal?.addEventListener('abort', () => { clearTimeout(t); no(signal.reason); }, { once: true }); });

/** `url`: the address of the service, '' when there is none. `fetch` and `pauses` (ms before asking a busy service again) are for tests. */
export function createSummary({ url = '', fetch = (...a) => globalThis.fetch(...a), pauses = [6000, 20000, 40000], silence = 45000 } = {}) {
  let at = '';
  try { const u = new URL(url); if (u.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(u.hostname)) at = u.href; } catch {}
  let seen = null, full = null, problem = null;      // full: the allowance is used up until then, so there is no need to ask

  async function get(signal) {
    if (!at) return { on: false, why: 'off' };
    if (full && Date.now() < full.until) return { on: false, why: full.why, until: full.until };
    if (seen && Date.now() - seen.t < 60000) return seen.d;
    let d; try { const r = await fetch(at, { signal, credentials: 'omit', referrerPolicy: 'no-referrer' }); d = await r.json(); } catch (e) { if (signal?.aborted) throw e; return { on: false, why: 'away' }; }
    if (typeof d?.on !== 'boolean') return { on: false, why: 'away' };
    if (!d.on && !WORDS[d.why]) d.why = 'off';
    seen = { t: Date.now(), d }; return d;
  }
  async function room() { const d = await get(); if (d.on) return Number(d.room) || 8192; problem = { why: d.why, until: d.until ?? null }; throw new SummaryError(d.why, d.until); }

  /** One question, once. */
  async function ask(q, user, signal, onProgress) {
    const stop = new AbortController(), end = () => stop.abort(signal?.reason); if (signal?.aborted) throw signal.reason;
    signal?.addEventListener('abort', end, { once: true });
    let clock; const heard = () => { clearTimeout(clock); clock = setTimeout(() => stop.abort(new Error('silence')), silence); }; heard();
    try {
      const r = await fetch(at, { method: 'POST', signal: stop.signal, credentials: 'omit', referrerPolicy: 'no-referrer', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ q, user }) });
      if (!r.ok) { const { error } = await r.json().catch(() => ({})); throw new SummaryError(error?.why === 'question' ? 'older' : error?.why === 'size' ? 'length' : WORDS[error?.why] ? error.why : r.status >= 500 || r.status === 429 ? 'busy' : 'away', error?.until); }
      const reader = r.body.getReader(), dec = new TextDecoder(); let rest = '';
      for (;;) {
        const { done, value } = await reader.read(); heard();
        const rows = (rest + (done ? dec.decode() : dec.decode(value, { stream: true }))).split('\n'); rest = done ? '' : rows.pop();
        for (const row of rows) if (row) {
          const d = JSON.parse(row);
          if (d.answer) return d.answer;
          if (d.error) throw new SummaryError(WORDS[d.error.why] ? d.error.why : 'failed', d.error.until);
          onProgress(Math.min(2600, Math.round(d.wait * 60)));      // the answer comes in one piece, so this is only a guess from the time: about 60 letters a second
        }
        if (done) throw Object.assign(new SummaryError('busy'), { broken: true });      // it stopped in the middle, and may have cost something
      }
    } catch (e) { if (signal?.aborted) throw signal.reason; throw e instanceof SummaryError ? e : new SummaryError('away'); } finally { clearTimeout(clock); signal?.removeEventListener('abort', end); stop.abort(); }
  }
  async function answer({ system, user, schema, signal, onProgress = () => {} }) {
    if (!at) throw new SummaryError('off');
    const q = await idOf(system, schema);
    for (let i = 0; ; i++) {
      if (full && Date.now() < full.until) throw new SummaryError(full.why, full.until);
      try { const a = await ask(q, user, signal, onProgress); problem = null; return a; } catch (e) {
        if (signal?.aborted) throw e;
        problem = { why: e.why, until: e.until };
        if (['today', 'visitor'].includes(e.why)) { seen = null; if (e.until > Date.now()) full = { why: e.why, until: e.until }; }
        if (e.why !== 'busy' || i >= Math.min(pauses.length, e.broken ? 1 : 9)) throw e;
        await wait(pauses[i], signal);      // other people are first
      }
    }
  }
  return {
    on: !!at, answer, room, count: async (text) => tokens(text),
    /** { on, why, until, left, model }: for the page, to say what is possible before anybody asks. */
    state: () => get(),
    /** What went wrong last ({ why, until }), or null: words(summary.problem, lang) is the sentence for the page after a summary has failed. */
    get problem() { return problem; },
    /** As the `llm` part of models.health(). */
    health: async () => { const d = await get(); return { ok: d.on, model: d.model || '' }; },
  };
}
