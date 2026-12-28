// What the pages share: the local "server", the speech model, the summary service and the samples. main.js fills it in.
import { getLang, HOME, setLang, t } from './words.js';
import { ask, esc, toast } from './ui.js';

export const site = { local: null, speech: null, summary: null, samples: { meetings: [], voices: null }, base: new URL('../', import.meta.url).href };

/** The website's own requests: the same routes and answers as the demo's server gives. */
export async function api(method, path, body) {
  let r;
  try { r = await site.local.fetch('/api' + path, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body && JSON.stringify(body) }); } catch (e) { throw Object.assign(new Error(e.message), { code: 'offline' }); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(d.message || r.statusText), { code: d.error || 'failed', status: r.status });
  return d;
}
export const go = (path) => { location.hash = '#/' + path; };

// ---- the two parts the website is built from. Their addresses in the finished site are written here and nowhere else.
const load = { ai: () => import('../parts/ai/transcript.js'), sh: () => import('../parts/holders/holders.js') };
export const parts = (k) => load[k]();

/** A function that always has a valid pass for this meeting. `kind`: 'token' for the transcript, 'holderpass' for a shareholders' meeting. */
export function pass(meeting, key, kind = 'token') {
  let kept = null, until = 0, asking = null;
  return () => (kept && Date.now() < until ? Promise.resolve(kept) : asking ||= api('POST', `/meetings/${meeting}/${kind}`, key ? { key } : {}).then((r) => { kept = r.token; until = Date.now() + (r.seconds - 120) * 1000; return kept; }).finally(() => { asking = null; }));
}

/** What is on the page now, so that a change of page or language reaches it. */
const live = new Set();
export function clear() { live.forEach((x) => { try { x.destroy(); } catch (e) { console.error(e); } }); live.clear(); }
export const relabel = () => live.forEach((x) => x.setLang?.(getLang()));
/** Before going somewhere else: the summary page asks first when there are changes that were not saved. */
export function leaving(on) { const page = [...live].find((x) => x.leave); if (page) page.leave(on); else on(); }
export const keep = (x) => { live.add(x); return x; };
export function unmount(x) { if (x && live.delete(x)) x.destroy(); }
/** Put one of the parts into `el`. */
export async function mount(k, name, el, options) {
  try { return keep((await parts(k))[name](el, { fetch: site.local.fetch, ...(k === 'ai' ? { base: '/ai' } : {}), lang: getLang(), ...options })); }
  catch (e) { console.error(name, e); el.innerHTML = `<p class="wrong">${esc(t('part'))}</p>`; return null; }
}
/** One line to a shareholders' meeting, for everything of it that is on the page. */
export async function lineTo(meeting, key) {
  const link = (await parts('sh')).openMeeting({ fetch: site.local.fetch, base: '/sh', meeting, token: pass(meeting, key, 'holderpass') });
  keep({ destroy: () => link.close() });
  return link;
}

/** Can summaries of the visitor's own words be written? */
export const summaryOn = () => !!site.summary?.on;
/** The one sample that belongs to the shareholders' room, and the ones that are meetings of their own. */
export const roomSample = () => site.samples.meetings.find((m) => m.room === 'shareholders') || null;
export const samples = () => site.samples.meetings.filter((m) => !m.room && m.summary);
/** Reads a stream of news with `on(name, data)`. Comes back when it ends. */
export async function news(path, on, signal) {
  const [{ eventReader }, r] = await Promise.all([parts('ai'), site.local.fetch(path, { signal })]);
  if (!r.ok) throw Object.assign(new Error('news ' + r.status), { status: r.status });
  const read = eventReader(on), from = r.body.getReader(), text = new TextDecoder();
  for (;;) { const { done, value } = await from.read(); if (done) return; read(text.decode(value, { stream: true })); }
}

// ---- the language switch and "Start over"
export const langs = () => `<div class="langs" role="group" aria-label="${t('nav.lang')}">${[['en', 'EN', 'English'], ['th', 'ไทย', 'ภาษาไทย']].map(([l, short, long]) => `<button type="button" lang="${l}" data-lang="${l}" aria-label="${long}" aria-pressed="${getLang() === l}">${short}</button>`).join('')}</div>`;
/** `then` draws the page in the new language; the keyboard stays on the switch. */
export function wireLangs(el, then) {
  el.querySelectorAll('[data-lang]').forEach((b) => { b.onclick = () => { if (b.dataset.lang === getLang()) return; setLang(b.dataset.lang); then(); document.querySelector(`[data-lang="${getLang()}"]`)?.focus({ preventScroll: true }); }; });
}
export async function startOver() {
  if (!await ask({ title: t('reset.ask'), text: t('reset.text'), buttons: [{ v: 'yes', label: t('foot.reset'), cls: 'btn-danger' }] })) return;
  try { await site.local.reset(); } catch (e) { console.error(e); toast(t('failed')); }
}

/** Small things this browser remembers about one meeting. They go with "Start over". */
const NOTE = HOME + ':note-';
export const memory = {
  get(k) { try { return localStorage.getItem(NOTE + k) || ''; } catch { return ''; } },
  set(k, v) { try { if (v) localStorage.setItem(NOTE + k, v); else localStorage.removeItem(NOTE + k); } catch { /* then only for this visit */ } },
  clear() { try { Object.keys(localStorage).filter((k) => k.startsWith(NOTE)).forEach((k) => localStorage.removeItem(k)); } catch { /* nothing was kept */ } }
};
