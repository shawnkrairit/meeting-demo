// Asking for the speech model: 57 MB, once. Shown where the visitor pressed, not in a window over the page.
import { getLang, t } from './words.js';
import { esc, icon, wait } from './ui.js';
import { site } from './site.js';

const MB = (n) => Math.round(n / 1e6);
/** Is the model there for a request from this window? In a second window the first one has it. */
export async function ready() {
  if (site.local.leader !== false) return site.speech?.state === 'ready';
  try { return !!(await (await site.local.fetch('/ai/health')).json()).speech?.ok; } catch { return false; }
}
export const kept = async () => { try { return !!(await site.speech?.kept?.()); } catch { return false; } };

const asking = new Set();
/** What is being asked just now, once more in the other language. */
export const relangModel = () => asking.forEach((f) => f());

/**
 * Makes sure the model is there. Draws in `box` what the visitor has to know or decide; empties it at the end.
 * -> 'ready' (it was there, or came from this browser's own store), 'fetched' (after a download), or '' when the visitor said no.
 */
export async function need(box, { signal } = {}) {
  if (await ready()) return 'ready';
  let fetched = false, done = () => {}, last = () => {};
  let opening = false, left = false;
  const off = [], over = new Promise((ok) => { done = ok; });
  signal?.addEventListener('abort', () => done(''), { once: true });
  /** Every word comes from a function, so that the card can be drawn once more in the other language. */
  const card = (cls, ...words) => { last = () => { const had = box.contains(document.activeElement); paint(cls, ...words.map((w) => (typeof w === 'function' ? w() : w))); if (had) box.querySelector('button')?.focus({ preventScroll: true }); }; last(); box.scrollIntoView({ block: 'nearest' }); };
  const paint = (cls, h, p, buttons, bar = false) => {
    box.innerHTML = `<section class="card model ${cls}"><h2 tabindex="-1">${h}</h2>${p ? `<p>${p}</p>` : ''}${bar ? `<div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-label="${esc(h)}"><i></i></div><p class="quiet num" data-n></p>` : ''}${buttons ? `<div class="row">${buttons}</div>` : ''}</section>`;
    box.querySelectorAll('[data-go]').forEach((b) => { b.onclick = load; }); box.querySelectorAll('[data-no]').forEach((b) => { b.onclick = () => { left = true; if (fetched && site.speech?.state === 'loading') site.speech.close(); done(''); }; });
  };
  const no = () => `<button type="button" class="btn" data-no>${t('cancel')}</button>`;
  const draw = (s) => {
    if (s.state === 'loading') {
      const all = s.total || 56904080, open = s.loaded >= all;
      if (open !== opening) { opening = open; if (box.querySelector('.is-loading')) last(); }
      if (!box.querySelector('.is-loading')) card('is-loading', () => t(fetched && !opening ? 'md.loading' : 'md.opening'), '', () => (fetched && !opening ? no() : ''), true);
      const bar = box.querySelector('.bar'), n = Math.round((s.loaded / all) * 100);
      bar.classList.toggle('is-still', !s.loaded || open); bar.firstChild.style.width = n + '%';
      if (open || !s.loaded) bar.removeAttribute('aria-valuenow'); else bar.setAttribute('aria-valuenow', n);
      box.querySelector('[data-n]').textContent = fetched && !open ? t('md.of', { n: MB(s.loaded), total: MB(all) }) : '';
    }
    if (s.state === 'failed') { const why = site.reasons?.[s.error?.code]; card('is-wrong', () => t('md.failed'), () => esc(why?.[getLang()] || t('md.failed2')), () => `<button type="button" class="btn btn-main" data-go>${t('again')}</button>${no()}`); box.querySelector('h2').focus({ preventScroll: true }); }
  };
  const again = () => { last(); if (site.speech?.now && box.querySelector('.is-loading')) draw(site.speech.now); };
  async function load() {
    fetched ||= !(await kept());
    try { await site.speech.load(); done(fetched ? 'fetched' : 'ready'); } catch (e) { if (left) return; console.error(e); draw({ state: 'failed', error: e }); }
  }
  async function begin() {
    if (site.local.leader === false) {
      card('', () => t('md.other'), () => t('md.other2'), no);
      // Turned on in the other window, or that window was closed.
      while (site.local.leader === false && box.isConnected && !signal?.aborted) { await wait(1500); if (await ready()) return done('ready'); }
      if (!box.isConnected || signal?.aborted) return done('');
      if (await ready()) return done('ready');
    }
    if (!site.speech) return card('is-wrong', () => t('md.failed'), () => t('md.failed2'), no);
    const now = site.speech.state;
    if (now === 'loading') { fetched = !(await kept()); draw(site.speech.now || { state: 'loading', loaded: 0 }); return load(); }
    if (await kept()) return load();
    card('', () => t('md.ask'), () => t('md.why'), () => `<button type="button" class="btn btn-main" data-go>${icon('get', 18)}${t('md.go')}</button>${no()}`);
    box.querySelector('[data-go]').focus({ preventScroll: true });
  }
  if (site.speech) off.push(site.speech.on((s) => { if (box.isConnected) draw(s); }));
  begin().catch((e) => { console.error(e); done(''); });
  asking.add(again);
  try { return await over; } finally { asking.delete(again); off.forEach((f) => f?.()); box.replaceChildren(); }
}

/** The microphone, or an error whose code is a word in words.js. */
export async function microphone() {
  if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error('no microphone here'), { code: 'no-listening' });
  try { return await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } }); }
  catch (e) { throw Object.assign(new Error(e.message), { code: e.name === 'NotFoundError' ? 'mic-missing' : e.name === 'NotReadableError' ? 'mic-busy' : 'mic-denied' }); }
}
/** Calls `on(level 0..1, speaking)` eight times a second. Gives back the way to stop it. */
export function meter(stream, on) {
  const ctx = new AudioContext(), a = ctx.createAnalyser(), buf = new Float32Array(a.fftSize = 1024);
  let until = 0;
  ctx.createMediaStreamSource(stream).connect(a); ctx.resume().catch(() => {});
  const timer = setInterval(() => {
    a.getFloatTimeDomainData(buf);
    let e = 0; for (const x of buf) e += x * x;
    const level = Math.sqrt(e / buf.length);
    if (level > 0.015) until = Date.now() + 500;
    on(Math.min(1, level * 7), Date.now() < until);
  }, 120);
  return () => { clearInterval(timer); ctx.close().catch(() => {}); };
}
