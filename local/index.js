// The server of this website, in the visitor's browser. There is no other one: what is typed, said and voted stays in this browser.
//
//   const local = await startLocal({ speech, media, summary, samples, lang });
//   await local.fetch('/sh/meetings/957025', { headers })      -> Response, as window.fetch gives it: /api/... (host.js), /sh/... and /ai/... (the two add-ons)
//   local.leader                                               true in the window that does the work (windows.js)
//   local.on('leader' | 'reset' | 'kept', fn)                           -> a function that stops it
//   await local.reset()                                        the examples as they were; the visitor's own meetings are gone
import { FONTS } from '../server/holders/papers.js';
import { createShareholders } from '../server/holders/index.js';
import { createAddon } from '../server/ai/index.js';
import { openStore as shStore } from './sh-store.js';
import { openStore as aiStore } from './ai-store.js';
import { randomBytes } from './node/crypto.js';
import { blobAt, useFiles } from './node/fs.js';
import { Disk, browserBack, memoryBack } from './disk.js';
import { browserModels } from './models.js';
import { createHost } from './host.js';
import { openWindows } from './windows.js';
import { door } from './door.js';

const PAPER = new URL('../parts/holders/paper.css', import.meta.url), FONT_FOLDER = new URL('../fonts/', import.meta.url), SAMPLES = new URL('../samples/', import.meta.url);
const faces = () => FONTS.map(([name, file, range]) => `@font-face{font-family:'${name}';font-weight:400 700;src:url(${new URL(file, FONT_FOLDER).href}) format('woff2');unicode-range:${range}}`).join('\n');
const text = async (url) => { const r = await fetch(url); if (!r.ok) throw new Error(`${url} ${r.status}`); return r.text(); };

/**
 * speech, media, summary   the parts of the site that hear and write; each may be missing
 * samples                  what is in samples/samples.json
 * link                     (meetingId) => the address of a meeting, for the notice
 * name                     what the store, the lock and the channel are called
 * The rest is for the tests: where things are kept, the browser's locks and channel, and how long things take.
 */
export async function startLocal({ speech = null, media = null, summary = null, samples = null, lang = 'en', link, name = 'meeting-demo', back = null, locks, Channel, patience, times = {}, asset = null, log = (...a) => console.error('local:', ...a) } = {}) {
  const heard = { leader: new Set(), reset: new Set(), kept: new Set() }, tell = (what) => { for (const fn of [...heard[what]]) { try { fn(what === 'kept' ? kept : local.leader); } catch (e) { log(e); } } };
  const page = globalThis.location ? String(location.href).split('#')[0] : '', linkTo = link || ((id) => `${page}#/meet/${id}?guest=1`);
  const shared = {}; for (const [k, v] of Object.entries({ locks, Channel, patience })) if (v !== undefined) shared[k] = v;
  let kept = true, windows = null;
  /** Is what happens here written down by the browser? The leading window knows, and tells the others. */
  const keeps = (now) => { if (now === kept) return; kept = now; tell('kept'); };

  /** This window does the work: open what is kept, and start the two add-ons and the host on it. */
  async function lead({ lost }) {
    const how = { onLost: lost, onTrouble: (e) => { keeps(false); windows?.say(); log('This browser does not keep everything:', e.message); } };
    let disk;
    try { disk = await Disk.open(back || browserBack(name), how); keeps(true); } catch (e) { how.onTrouble(e); disk = await Disk.open(memoryBack(), how); }
    let secret = disk.get('host', 'secret');
    if (typeof secret !== 'string') disk.put('host', 'secret', secret = randomBytes(32).toString('hex'));
    useFiles({ get: (p) => disk.get('files', p) || null, names: () => disk.keys('files'), put: (p, blob) => { disk.put('files', p, blob); return disk.saved(); }, remove: async (p) => { disk.del('files', p); } });

    // A model that was in use before, and is still kept by this browser, may be loaded again without asking: nothing is downloaded.
    const wasOn = async () => !!disk.get('host', 'speech') && !!(await speech?.kept?.());
    let asking = null;
    const again = () => asking ??= (async () => { if (['off', 'failed'].includes(speech?.state) && await wasOn()) await speech.load(); })().catch((e) => log(e.message)).finally(() => { asking = null; });
    const off = speech?.on?.((s) => { if (s.state === 'ready' && !disk.get('host', 'speech')) disk.put('host', 'speech', true); });
    if (speech?.state === 'ready') disk.put('host', 'speech', true);

    const clock = { at: null }, lines = aiStore(disk);
    const sound = media && { ...Object.fromEntries(['pieces', 'wav', 'kindOf', 'utteranceSeconds'].filter((k) => media[k]).map((k) => [k, media[k]])), openRecording: (path, o) => media.openRecording(blobAt(path) || new Blob(), o) };
    let host = null, looks = null;
    const ai = createAddon({ dir: '/', secret, basePath: '/ai', store: lines, models: browserModels({ speech, summary, retry: again }), ...(sound ? { media: sound } : {}), pageFonts: async () => faces(), ...times.ai,
      log: (m) => (/^(writing|transcribing) (llm-off|speech-off|no-speech)/.test(m) ? console.info(m) : log(m)) });      // those are said on the page: nothing is broken
    const sh = createShareholders({ secret, basePath: '/sh', store: shStore(disk, { now: () => clock.at ?? Date.now() }), now: () => clock.at ?? Date.now(), onSecret: (id) => host.quiet(id), link: linkTo, ...times.sh,
      pageStyle: async () => looks ??= faces() + '\n' + await (asset || text)(PAPER), log: (m) => log(m) });
    const ask = door(ai.handle, sh.handle), file = async (path) => { const r = await fetch(new URL(path, SAMPLES)); if (!r.ok) throw new Error(`${path} ${r.status}`); return r.blob(); };
    host = createHost({ disk, ai, aiStore: lines, sh, clock, ask, samples, file: asset || file, ...times.host, log });
    await host.start(); await disk.saved();
    if (host.rooms.size) again();                  // somebody may be speaking
    const all = door(ai.handle, sh.handle, host.handle);
    return {
      host, disk, ai, sh,
      /** An answer to a change comes when the change is written down: whoever reads it can rely on it, also when this window is closed a moment later. */
      async fetch(path, init) {
        const r = await all(path, init), changes = !['GET', 'HEAD'].includes((init?.method || 'GET').toUpperCase());
        if (changes) await disk.saved();
        if (changes && r.ok && path === '/api/reset') windows.reset();      // every window hears of it
        return r;
      },
      stop() { off?.(); host.stop(); ai.close(); sh.close(); disk.stop(); },
    };
  }

  windows = openWindows({ name, tell, log, kept: () => kept, keeps, ...shared, async lead(o) { const w = await lead(o); local.work = w; return { ...w, stop() { if (local.work === w) local.work = null; w.stop(); } }; } });
  const local = {
    get leader() { return windows.leader; },
    /** false when this browser keeps nothing (some private windows): then everything is gone with the last window. */
    get kept() { return kept; },
    lang,
    fetch: (path, init) => { const u = String(path instanceof URL ? path.pathname + path.search : path); return windows.fetch(u, init); },
    on(what, fn) { if (!heard[what]) throw new Error('There is no news called ' + what); heard[what].add(fn); return () => heard[what].delete(fn); },
    async reset() { const r = await local.fetch('/api/reset', { method: 'POST' }); if (!r.ok) throw new Error('The examples could not be put back.'); },
    close: () => windows.close(),
    work: null,
  };
  await windows.ready();
  return local;
}
