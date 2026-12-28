// What the model writes is checked before it becomes a caption. Given silence or a cough, it still answers with a small word,
// even "ค่ะ" (yes), and in a meeting that would look like someone agreeing.
const RATE = 16000, FRAME = 640, HOP = 320;      // 40 ms, every 20 ms

/** Is a voice in it? Speech repeats itself 75 to 400 times a second; silence, hiss, keys and claps do not. */
export function hasVoice(x) {
  let run = 0;
  for (let at = 0; at + FRAME + 214 <= x.length; at += HOP) {
    let e0 = 0;
    for (let i = 0; i < FRAME; i++) e0 += x[at + i] ** 2;
    let voiced = false;
    if (Math.sqrt(e0 / FRAME) > 0.003) {
      const r = [];
      for (let lag = 39; lag <= 214; lag++) {
        let s = 0, e = 0;
        for (let i = 0; i < FRAME; i += 2) { const b = x[at + i + lag]; s += x[at + i] * b; e += b * b; }
        r.push(s / Math.sqrt(e0 / 2 * e || 1));
      }
      for (let k = 1; k < r.length - 1 && !voiced; k++) voiced = r[k] > 0.5 && r[k] >= r[k - 1] && r[k] > r[k + 1];
    }
    run = voiced ? run + 1 : 0;
    if (run >= 4) return true;                    // for at least a tenth of a second
  }
  return false;
}

/** Only "um", "ah" and the like: nothing was said. */
export const isFiller = (text) => /^(?:อ[่้]?ะ?|[่้]?ะ|อ่า+|เอ่อ+|อื[อม]+|h?m+|u[hm]+|a+h+)*$/.test(text.toLowerCase().replace(/[\s'.,]/g, ''));

/** Pauses of at least 0.18 s, as [start, end] in seconds. */
export function pauses(x) {
  const lv = [];
  for (let at = 0; at + HOP <= x.length; at += HOP) { let e = 0; for (let i = 0; i < HOP; i++) e += x[at + i] ** 2; lv.push(Math.sqrt(e / HOP)); }
  const sorted = [...lv].sort((a, b) => a - b), q = (p) => sorted[Math.floor((sorted.length - 1) * p)] || 0;
  const limit = Math.max(q(0.05) * 2.5, q(0.9) * 0.06), out = [];
  let from = -1;
  for (let i = 0; i <= lv.length; i++) {
    if (i < lv.length && lv[i] < limit) { if (from < 0) from = i; continue; }
    if (from > 0 && i < lv.length && i - from >= 9) out.push([from * HOP / RATE, i * HOP / RATE]);
    from = -1;
  }
  return out;
}

/** Thai puts a space between phrases, not words: one where the speaker paused, and one around English words. */
export function spaced(text, words, x) {
  const starts = [];
  let at = 0;
  for (const w of words) { const i = text.indexOf(w.text, at); if (i < 0) return text; starts.push(i); at = i + w.text.length; }
  const cut = new Set();
  for (const [a, b] of pauses(x)) {
    let best = -1, far = 0.12;                    // the word edge inside the pause, or closest to it
    for (let i = 1; i < words.length; i++) { const t = words[i].start, d = t < a ? a - t : t > b ? t - b : 0; if (d < far) { best = i; far = d; } }
    if (best > 0) cut.add(starts[best]);
  }
  let out = '';
  for (let i = 0; i < text.length; i++) out += (cut.has(i) && out && !out.endsWith(' ') && text[i] !== ' ' ? ' ' : '') + text[i];
  return out.replace(/([฀-๿])(?=[a-z]{2})/gi, '$1 ').replace(/([a-z]{2})(?=[฀-๿])/gi, '$1 ').replace(/ {2,}/g, ' ').trim();
}
