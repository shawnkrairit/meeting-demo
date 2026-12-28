// Starts the website: the parts that do the work, then the frame and the pages by address.
import { getLang, HOME, t } from './words.js';
import { closeAsk, closeMenu, esc, mark, toast } from './ui.js';
import { clear, go, langs, leaving, memory, relabel, site, startOver, wireLangs } from './site.js';
import { homePage } from './home.js';
import { holdersPage } from './holders.js';
import { roomPage } from './room.js';
import { speechPage } from './speech.js';
import { aboutPage, creditsPage } from './about.js';

const box = document.getElementById('site'), meta = (n) => document.querySelector(`meta[name="${n}"]`)?.content || '';

/** The real parts. The speech model and the summary service may be missing: then the page says so, and the rest works. */
async function start() {
  const dev = meta('dev');                               // only dev.mjs writes this line
  if (dev) return Object.assign(site, await (await import(dev)).default({ lang: getLang() }));
  const maybe = (p) => p.catch((e) => { console.error(e); return null; }), at = (path) => new URL(path, site.base).href;
  const [{ startLocal }, hear, sum, samples] = await Promise.all([import('../local/index.js'), maybe(import('../speech/index.js')), maybe(import('../summary/index.js')),
    maybe(fetch(at('samples/samples.json')).then((r) => (r.ok ? r.json() : Promise.reject(new Error('samples ' + r.status)))))]);
  site.samples = samples || site.samples;
  site.speech = hear?.createSpeech({ base: at('speech/') }) || null;
  site.reasons = hear?.REASONS || {};
  site.notice = sum?.NOTICE || null;
  site.why = sum?.words || null;
  site.summary = sum?.createSummary({ url: meta('summary-service') }) || { on: false };
  site.local = await startLocal({ speech: site.speech, media: hear?.media, summary: site.summary, samples: site.samples, lang: getLang(), name: HOME });
}

const PAGES = { '': ['', homePage], shareholders: ['nav.holders', holdersPage], transcript: ['nav.speech', speechPage], about: ['foot.about', aboutPage], credits: ['foot.credits', creditsPage], meet: ['', roomPage] };
let leavePage = null, here = '', main = null, turn = 0;

function frame(name) {
  const link = (k, word) => `<a href="#/${k}"${name === k ? ' aria-current="page"' : ''}>${t(word)}</a>`;
  box.className = name === 'meet' ? 'in-room' : '';
  if (name === 'meet') return box.replaceChildren(main);
  box.innerHTML = `<a class="skip" href="#main">${t('nav.skip')}</a>
    <header class="top"><div class="wide"><a class="brand" href="#/">${mark()}<span>${t('name')}</span></a><nav aria-label="${t('nav.main')}">${link('shareholders', 'nav.holders')}${link('transcript', 'nav.speech')}</nav>${langs()}</div></header>`;
  const foot = document.createElement('footer');
  foot.className = 'foot';
  foot.innerHTML = `<div class="wide"><p id="kept">${t(site.local.kept === false ? 'keepsNot' : 'foot.demo')}</p><nav>${link('about', 'foot.about')}${link('credits', 'foot.credits')}<button type="button" id="reset">${t('foot.reset')}</button></nav></div>`;
  box.append(main, foot);
  box.querySelector('.skip').onclick = (e) => { e.preventDefault(); main.focus(); };
  box.querySelector('#reset').onclick = startOver;
  wireLangs(box, relang);
}
/** A page that has something going on gives back `leave.relang`; every other one is simply drawn again. */
function relang() {
  if (!leavePage?.relang) return route(true);
  const [name] = where();
  titled(name); frame(name); relabel(); leavePage.relang();
}

const plain = (x) => { try { return decodeURIComponent(x); } catch { return x; } };      // an address that was cut off in the middle
const where = () => { const [path, q] = location.hash.replace(/^#\/?/, '').split('?'), [name, id = ''] = path.split('/'); return [Object.hasOwn(PAGES, name) ? name : '', plain(id), new URLSearchParams(q || '')]; };
const titled = (name) => { document.title = PAGES[name][0] ? `${t(PAGES[name][0])} · ${t('name')}` : t('name'); };
async function route(same) {
  const mine = ++turn, [name, id, query] = where();
  here = location.hash;
  closeMenu(); closeAsk(); document.querySelectorAll('dialog[open]').forEach((d) => { d.close(); d.remove(); });
  const left = leavePage; leavePage = null; left?.();
  clear();
  main = document.createElement('main'); main.id = 'main'; main.tabIndex = -1; main.className = `page page-${name || 'home'}`;
  titled(name); frame(name);
  if (!same) { scrollTo(0, 0); if (mine > 1) main.focus({ preventScroll: true }); }
  try { const leave = await PAGES[name][1](main, id, query); if (typeof leave === 'function') { if (mine === turn) leavePage = leave; else leave(); } }
  catch (e) { console.error(e); if (mine === turn) main.innerHTML = `<div class="narrow gone"><h1>${esc(t('failed'))}</h1><p><a class="btn" href="#/">${t('home')}</a></p></div>`; }
}
addEventListener('hashchange', () => {
  if (!site.local || location.hash === here) return;      // still starting: the first page is the one that is in the address then
  // The browser's own Back button: ask as well, and go there only after a yes.
  const to = location.hash;
  let now = false;
  leaving(() => { now = true; if (location.hash === to) route(); else location.hash = to; });
  if (!now) history.pushState(null, '', here);
});

// Every form here is answered by the page itself; none is ever sent.
addEventListener('submit', (e) => e.preventDefault(), true);

box.innerHTML = `<p class="plain" role="status">${t('loading')}</p>`;
try {
  await start();
  site.local.on?.('reset', () => { memory.clear(); toast(t('reset.done')); if (where()[0] === 'meet') return; if (where()[1]) go(where()[0]); else route(true); });
  site.local.on?.('kept', (kept) => { const p = document.getElementById('kept'); if (p) p.textContent = t(kept ? 'foot.demo' : 'keepsNot'); if (!kept) toast(t('keepsNot')); });
  route();
} catch (e) {
  console.error(e);
  box.innerHTML = `<div class="plain">${mark(44)}<h1>${t('no.browser')}</h1><p>${t('no.browser2')}</p></div>`;
}
