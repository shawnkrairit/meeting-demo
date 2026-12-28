// The AI transcript page: speak, open a recording, hear real voices, or look at a sample. Then the words, and what can be done with them.
import { clock, day, getLang, t, time } from './words.js';
import { ask, esc, icon, menu, toast, wait } from './ui.js';
import { api, go, memory, mount, news, parts, pass, samples, site, summaryOn, unmount } from './site.js';
import { meter, microphone, need, relangModel } from './model.js';
import { asFile, saveFile } from './files.js';

const titleOf = (m) => (typeof m.title === 'string' ? m.title : m.title?.[getLang()] || m.title?.en || '');
/** People have a Thai name as well, where there is one. */
const called = (p, lang = getLang()) => (lang === 'th' && p.th) || p.name;
const thai = (x) => (/[\u0E00-\u0E7F]/.test(x) ? 'th' : 'en');
/** The meetings of this page: made here, by the visitor. How they began is remembered beside them; their own title is only a date, because the model takes a title as a hint. */
const kindOf = (id) => memory.get('kind-' + id), isMine = (m) => !m.sh && (m.source === 'upload' || !!kindOf(m.id)), nameOf = (m) => { const k = kindOf(m.id); return k === 'voices' ? t('ai.voicesTitle') : k ? t('ai.mineTitle', { when: `${day(m.created)} ${time(m.created)}` }) : String(m.title || ''); };

export const speechPage = (el, id, query) => (id === 'sample' ? samplePage(el, query.get('id')) : id ? resultPage(el, id) : startPage(el));

/** With a summary service, the words leave the browser when the recording ends. That is said before anybody speaks. */
const sends = () => (summaryOn() && site.notice ? `<p class="quiet">${esc(site.notice[getLang()])}</p>` : '');

/* ================= the start ================= */
async function startPage(el) {
  let job = null, busy = false;
  const stop = new AbortController(), voices = site.samples.voices;
  function draw() {
    el.innerHTML = `<div class="narrow speech"><h1>${t('ai.h')}</h1>
      <section class="card speak"><div data-main></div><div data-model></div></section>
      <div class="live-words" data-words hidden></div><section class="group mine" data-mine hidden></section></div>`;
    idle(); mine();
  }
  const $ = (s) => el.querySelector(s);
  function idle(say = '', bad = false) {
    const way = (k, ic, sub) => `<button type="button" class="way" data-way="${k}">${icon(ic, 22)}<span><b>${t('ai.' + k)}</b><small>${sub}</small></span></button>`;
    $('.speak').classList.remove('is-live');
    $('[data-main]').innerHTML = `<button type="button" class="speak-go">${icon('mic', 30)}<span>${t('ai.speak')}</span></button><p class="quiet">${t('ai.speak2')}</p>${sends()}<p class="${bad ? 'wrong' : 'say'}" role="${bad ? 'alert' : 'status'}" data-say>${esc(say)}</p>
      <div class="ways">${way('open', 'file', t('ai.open2'))}${voices ? way('voices', 'ear', t('ai.voices2', { n: Math.round(voices.seconds) })) : ''}${samples().length ? way('sample', 'page', t('ai.sample2')) : ''}</div><input type="file" accept="audio/*,video/*,.m4a,.mp3,.wav,.mp4,.aac,.webm,.ogg,.opus" hidden>`;
    $('.speak-go').onclick = () => begin('mic');
    const file = $('input[type=file]');
    file.onchange = () => { const f = file.files[0]; file.value = ''; if (f) begin('file', f); };
    el.querySelectorAll('[data-way]').forEach((b) => { b.onclick = () => (b.dataset.way === 'open' ? file.click() : b.dataset.way === 'sample' ? go('transcript/sample') : begin('voices')); });
  }
  const say = (text, bad) => { if (!$('.speak-go')) idle(); const p = $('[data-say]'); p.className = bad ? 'wrong' : 'say'; p.setAttribute('role', bad ? 'alert' : 'status'); p.textContent = text; };
  // A file can also be dropped on the card.
  const over = (e) => { if (job || busy || !e.dataTransfer?.types?.includes('Files')) return; e.preventDefault(); $('.speak')?.classList.toggle('is-over', e.type === 'dragover' && $('.speak').contains(e.target)); if (e.type === 'drop' && $('.speak')?.contains(e.target) && e.dataTransfer.files[0]) begin('file', e.dataTransfer.files[0]); };
  for (const k of ['dragover', 'dragleave', 'drop']) addEventListener(k, over, { signal: stop.signal });

  async function begin(kind, file) {
    if (busy || job) return;
    busy = true;
    try {
      if (file && !/^(audio|video)\//.test(file.type) && !/\.(m4a|mp3|wav|mp4|aac|webm|ogg|opus|mov|flac)$/i.test(file.name)) return say(t('ai.badfile'), true);
      if (file && file.size > 1024 ** 3) return say(t('ai.toobig'), true);
      const main = $('[data-main]'); main.hidden = true;
      const from = Date.now(), got = await need($('[data-model]'), { signal: stop.signal });
      if (stop.signal.aborted) return;
      main.hidden = false;
      if (!got) { $('.speak-go')?.focus({ preventScroll: true }); return; }
      // After a long download nobody expects the microphone to come on by itself.
      if (kind === 'mic' && got === 'fetched' && Date.now() - from > 8000) { say(t('md.ready')); $('.speak-go').focus(); return; }
      if (kind === 'file') return await send(file);
      await listen(kind);
    } catch (e) { (/^mic-/.test(e.code) ? console.warn : console.error)(e); $('[data-main]').hidden = false; if (!stop.signal.aborted) { idle(); say(t(['mic-denied', 'mic-missing', 'mic-busy', 'no-listening', 'no-files', 'speech-off'].includes(e.code) ? e.code : 'failed'), true); } }
    finally { busy = false; }
  }

  /** A recording: the same way as in a meeting service. The words come on the next page. */
  async function send(file) {
    say(t('loading'));
    const { meeting } = await api('POST', '/recordings', { title: file.name.replace(/\.[^.]+$/, '').slice(0, 200) || t('ai.open'), seconds: 0 });
    const r = await site.local.fetch(`/ai/meetings/${meeting.id}/recording`, { method: 'POST', headers: { Authorization: 'Bearer ' + await pass(meeting.id)(), 'Content-Type': file.type || 'application/octet-stream', 'X-Filename': encodeURIComponent(file.name) }, body: file });
    if (r.ok) return go('transcript/' + meeting.id);
    const d = await r.json().catch(() => ({}));
    await api('DELETE', '/meetings/' + meeting.id).catch(() => {});
    say(t(['bad-file', 'empty'].includes(d.error) ? 'ai.badfile' : d.error === 'too-big' ? 'ai.toobig' : d.error === 'busy' ? 'ai.busy' : 'failed'), true);
  }

  /** The microphone, or the real voices: both go through the same door, one sound track, and nothing else. */
  async function listen(kind) {
    let track, sound = null, stream;
    if (kind === 'mic') { stream = await microphone(); track = stream.getAudioTracks()[0]; } else { sound = await openVoices(voices); stream = sound.stream; track = stream.getAudioTracks()[0]; }
    const quiet = () => { sound?.stop(); stream.getTracks().forEach((x) => x.stop()); };
    if (stop.signal.aborted) return quiet();
    let m = null, me = null, line = new AbortController(), ear = null, level = () => {}, timer = null, part = null, over = null;
    try {
      m = (await api('POST', '/meetings', { title: new Intl.DateTimeFormat('en-GB', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Bangkok' }).format(new Date()), ai: true })).meeting;
      memory.set('kind-' + m.id, kind === 'mic' ? 'spoken' : 'voices');
      me = await api('POST', `/meetings/${m.id}/join`, { name: t('ai.speaker') });
      // Leaving the page by closing it: the room notices that nobody is there, and ends by itself.
      news(`/api/meetings/${m.id}/room?peer=${me.peer}&key=${me.key}`, () => {}, line.signal).catch(() => {});
      const token = pass(m.id, me.key), { transcribe } = await parts('ai'), from = Date.now();
      ear = await transcribe({ fetch: site.local.fetch, base: '/ai', meeting: m.id, token, lang: getLang(), track: () => track, onState: (s) => { const b = $('[data-state]'); if (b && kind === 'mic') b.textContent = t(s === 'speaking' ? 'ai.hearing' : 'ai.listening'); }, onError: (e) => { console.warn(e.code, e.message); const p = $('[data-trouble]'); if (p) p.textContent = e.code in { behind: 1, 'mic-lost': 1, 'speech-off': 1 } ? t(e.code) : e.message; } });
      if (stop.signal.aborted) throw new Error('left');
      const show = () => {
        $('.speak').classList.add('is-live');
        $('[data-main]').innerHTML = `<div class="live-top"><p class="live-state"><i class="live-dot"></i><b data-state role="status">${t(kind === 'mic' ? 'ai.listening' : 'ai.playing')}</b></p><time class="num" data-clock>00:00</time><button type="button" class="btn btn-main btn-big" data-stop>${icon('stop', 18)}${t('ai.stop')}</button></div>
          <div class="live-meter" aria-hidden="true">${'<i></i>'.repeat(64)}</div><p class="wrong" role="alert" data-trouble></p>${kind === 'voices' ? `<p>${t('ai.playing2')}</p><p class="quiet credit">${credit(voices)}</p>` : `<p class="quiet">${t('ai.speak2')}</p>`}${sends()}`;
        $('[data-stop]').onclick = () => finish();
      };
      show(); $('[data-stop]').focus({ preventScroll: true });
      const words = $('[data-words]'); words.hidden = false; $('[data-mine]').hidden = true;
      part = await mount('ai', 'transcriptPanel', words, { meeting: m.id, token, theme: 'light', canEdit: true });
      const past = Array(64).fill(0);
      level = meter(stream, (x) => { past.push(x); past.shift(); const all = $('.live-meter')?.children; if (all) past.forEach((v, n) => { all[n].style.transform = `scaleY(${Math.max(.06, v).toFixed(2)})`; }); });
      timer = setInterval(() => { const c = $('[data-clock]'); if (c) c.textContent = sound ? `${clock(sound.at())} / ${clock(voices.seconds)}` : clock((Date.now() - from) / 1000); }, 250);
      if (kind === 'mic') track.onended = () => { const p = $('[data-trouble]'); if (p) p.textContent = t('mic-lost'); finish(); };
      job = { finish, show };
      sound?.play(() => finish());
    } catch (e) { quiet(); level(); clearInterval(timer); line.abort(); if (me) await end().catch(() => {}); if (m) await api('DELETE', '/meetings/' + m.id).catch(() => {}); if (stop.signal.aborted) return; throw e; }

    /** Close the room: first everybody hears that it ends, then this window says goodbye, and then it is over. */
    async function end() { const done = api('POST', `/meetings/${m.id}/end`, { peer: me.peer, key: me.key }); await api('POST', `/meetings/${m.id}/leave`, { peer: me.peer, key: me.key }).catch(() => {}); return done; }
    function finish() {
      return over ||= (async () => {
        const b = $('[data-stop]'), s = $('[data-state]');
        if (b) b.disabled = true; if (s) s.textContent = t('ai.last');
        track.onended = null; clearInterval(timer); level(); sound?.stop();
        let out = { ended: false };
        // The microphone goes off at once; the last words are here already.
        try { const last = ear(); quiet(); await last; out = await end(); } catch (e) {
          // The window that did the work was closed meanwhile, and nobody knows us any more: in again under the same name, and out.
          console.warn(e.message);
          try { me = await api('POST', `/meetings/${m.id}/join`, { name: t('ai.speaker') }); out = await end(); } catch (x) { console.error(x); }
        }
        quiet(); line.abort(); job = null;
        if (!out.ended) { if (await linesOf(m.id) === 0) await api('DELETE', '/meetings/' + m.id).catch(() => {}); else out.ended = true; }
        if (stop.signal.aborted) return;
        unmount(part); $('[data-words]').hidden = true;
        if (out.ended) return go('transcript/' + m.id);
        idle(); say(t('ai.nothing'), true); $('.speak-go').focus({ preventScroll: true }); mine();
      })();
    }
  }

  /** What was written down here before. */
  async function mine() {
    const box = $('[data-mine]'), all = [], own = (await api('GET', '/meetings')).meetings.filter(isMine);
    // Being spoken in another window, or cut off just now: then it ends by itself in half a minute.
    if (own.some((m) => m.status === 'live') && !job) setTimeout(() => { if (box?.isConnected && !job && !busy) mine().catch(() => {}); }, 5000);
    for (const m of own) {
      // "ready": the window was closed while somebody spoke. What was written down until then is kept; if there is nothing, it goes.
      if (m.status === 'live') all.push(m); else if (m.status !== 'ended' && await linesOf(m.id) === 0) await api('DELETE', '/meetings/' + m.id).catch(() => {}); else all.push(m);
    }
    if (!box?.isConnected) return;
    box.hidden = !all.length || !!job;
    box.innerHTML = `<h2>${t('ai.mine')}</h2><p class="quiet">${t('ai.mine2')}</p><ul class="rows">${all.map((m) => `<li><a href="#/transcript/${esc(m.id)}">${icon('page', 20)}<span><b>${esc(nameOf(m))}</b><small>${m.status === 'live' ? t('ai.saving') : `${day(m.created)} ${time(m.created)}${m.seconds ? ` · ${clock(m.seconds)}` : ''}`}</small></span></a>${m.status === 'live' ? '' : `<button type="button" class="btn btn-icon btn-bare" data-del="${esc(m.id)}" aria-label="${t('delete')}: ${esc(nameOf(m))}">${icon('trash', 18)}</button>`}</li>`).join('')}</ul>`;
    box.querySelectorAll('[data-del]').forEach((b) => { b.onclick = async () => { if (await remove(b.dataset.del)) { await mine(); ($('.mine a') || $('.speak-go'))?.focus(); } }; });
  }

  draw();
  return Object.assign(() => { stop.abort(); job?.finish(); }, { relang() { if (job) { const [a, b] = [$('[data-clock]')?.textContent, $('[data-trouble]')?.textContent]; $('h1').textContent = t('ai.h'); job.show(); $('[data-clock]').textContent = a; $('[data-trouble]').textContent = b; } else if (!busy) draw(); else { const saying = $('[data-say]')?.textContent; $('h1').textContent = t('ai.h'); idle(saying ? t('loading') : ''); mine().catch((e) => console.error(e)); relangModel(); } } });
}
/** How many lines were written down, or -1 when that cannot be said. */
async function linesOf(id) { try { const r = await site.local.fetch('/ai/meetings/' + id, { headers: { Authorization: 'Bearer ' + await pass(id)() } }); return r.ok ? (await r.json()).lines : r.status === 404 ? 0 : -1; } catch { return -1; } }
async function remove(id) {
  if (!await ask({ title: t('ai.delAsk'), text: t('ai.delText'), buttons: [{ v: 'yes', label: t('delete'), cls: 'btn-danger' }] })) return false;
  try { await api('DELETE', '/meetings/' + id); toast(t('ai.deleted')); return true; } catch (e) { console.error(e); toast(t('failed')); return false; }
}
const credit = (v) => { const c = v.credit || {}, text = esc(c.text?.[getLang()] || c.text?.en || ''); return `${text}${c.url ? ` <a href="${esc(c.url)}" target="_blank" rel="noopener noreferrer">${esc(new URL(c.url).hostname)}</a>` : ''}`; };

/** The real voices as a sound track: heard aloud, and handed to the listener like a microphone. */
async function openVoices(v) {
  const ctx = new AudioContext(), out = ctx.createMediaStreamDestination(), src = ctx.createBufferSource();
  try {
    await ctx.resume();
    const r = await fetch(new URL('samples/' + v.file, site.base)); if (!r.ok) throw new Error(v.file + ' ' + r.status);
    src.buffer = await ctx.decodeAudioData(await r.arrayBuffer());
  } catch (e) { ctx.close().catch(() => {}); throw Object.assign(new Error(e.message), { code: 'no-files' }); }
  src.connect(ctx.destination); src.connect(out);
  let from = 0, over = false;
  return { stream: out.stream, at: () => (from ? Math.min(src.buffer.duration, Math.max(0, ctx.currentTime - from)) : 0), play(done) { from = ctx.currentTime + .4; src.start(from); src.onended = () => { if (!over) setTimeout(done, 900); }; }, stop() { if (over) return; over = true; try { src.stop(); } catch { /* it had not begun */ } setTimeout(() => ctx.close().catch(() => {}), 4000); } };
}

/* ================= the words of one recording ================= */
async function resultPage(el, id) {
  let m, gone = false, view = null, state = '', timer = null;
  try { m = (await api('GET', '/meetings/' + id)).meeting; if (!isMine(m)) throw Object.assign(new Error('not one of these'), { status: 404 }); }
  catch (e) { if (e.status !== 404) throw e; el.innerHTML = `<div class="narrow gone"><h1>${t('re.gone')}</h1><p><a class="btn" href="#/transcript">${t('ai.h')}</a></p></div>`; return; }
  const token = pass(id), voices = kindOf(id) === 'voices' ? site.samples.voices : null, about = async (path = '', o) => { const r = await site.local.fetch(`/ai/meetings/${id}${path}`, { ...o, headers: { Authorization: 'Bearer ' + await token() } }); if (!r.ok) throw Object.assign(new Error(path + ' ' + r.status), { status: r.status }); return r.json(); };
  if (m.status !== 'ended' && m.status !== 'live') await about('/end', { method: 'POST' }).catch(() => {});      // it was cut off, see mine()
  const meta = () => [{ icon: 'date', text: `${day(m.created)} ${time(m.created)}` }, m.seconds ? { icon: 'length', text: clock(m.seconds) } : null].filter(Boolean);
  const truth = () => (voices ? `<details class="card said"><summary>${t('ai.said')}</summary><ol>${voices.lines.map((l) => `<li><time class="num">${clock(l.at)}</time><span lang="th">${esc(l.said)}</span></li>`).join('')}</ol></details><p class="quiet credit">${credit(voices)}</p>` : '');

  // With a summary service, the finished part shows everything: progress, summary, corrections, files.
  if (summaryOn()) {
    el.innerHTML = `<div class="wide result"><h1 class="sr">${esc(nameOf(m))}</h1><p class="wrong" role="alert" data-why></p><div data-view></div><div data-truth>${truth()}</div></div>`;
    view = await mount('ai', 'summaryView', el.querySelector('[data-view]'), { meeting: id, token, canEdit: true, title: () => nameOf(m), meta: meta(), onBack: () => go('transcript'), backLabel: () => t('ai.h') });
    // The part knows only that no summary came. The service said why, and when it works again.
    const why = () => { const p = el.querySelector('.dmai-job.is-bad:not([hidden])') && site.summary.problem, text = p && site.why ? site.why(p, getLang()) : '', box = el.querySelector('[data-why]'); if (box.textContent !== text) box.textContent = text; };
    const eye = new MutationObserver(why); eye.observe(el.querySelector('[data-view]'), { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'hidden'] });
    return Object.assign(() => eye.disconnect(), { relang() { el.querySelector('[data-truth]').innerHTML = truth(); why(); } });
  }

  // Without one: the words, the files, and plainly that a summary cannot be written here.
  function draw() {
    const s = samples()[0], sum = s?.summary[getLang()];
    el.innerHTML = `<div class="wide result"><a class="back" href="#/transcript">${icon('back', 18)}${t('ai.h')}</a>
      <div class="head"><div><h1>${esc(nameOf(m))}</h1><p class="quiet num">${meta().map((x) => esc(x.text)).join(' · ')}</p></div><div class="row"><button type="button" class="btn btn-main" data-get aria-haspopup="menu" aria-expanded="false" hidden>${icon('get', 18)}${t('re.get')}${icon('down', 16)}</button><button type="button" class="btn btn-icon" data-del aria-label="${t('delete')}">${icon('trash', 18)}</button></div></div>
      <div data-work></div><div class="cols"><section class="card words"><h2>${t('re.words')}</h2><p class="quiet" data-fix hidden>${t('re.fix')}</p><div data-panel></div></section>
      <aside class="card sum"><h2>${t('re.sum')}</h2><p>${t('re.sumOff')}</p>${sum ? `<p class="quiet">${t('re.sumOff2')}</p><figure class="teaser"><figcaption><em>${t('sa.tag')}</em> ${esc(titleOf(s))}</figcaption><p>${esc(sum.overview)}</p></figure><a class="btn" href="#/transcript/sample">${t('re.sumOff3')}</a>` : ''}</aside></div>${truth()}</div>`;
    el.querySelector('[data-get]').onclick = (e) => menu(e.currentTarget, [['pdf', 're.pdf'], ['doc', 're.word'], ['txt', 're.text']].map(([k, w]) => ({ label: t(w), go: () => get(k) })));
    el.querySelector('[data-del]').onclick = async () => { if (await remove(id)) go('transcript'); };
  }
  const get = async (kind) => {
    try { const d = { kind: t('pp.words'), title: nameOf(m), meta: [[t('pp.date'), `${day(m.created)} ${time(m.created)}`], ...(m.seconds ? [[t('pp.length'), clock(m.seconds)]] : [])], lines: (await about('/transcript')).lines.map((l) => ({ ...l, speaker: '' })), note: voices ? `${t('pp.note')} ${voices.credit?.text?.[getLang()] || ''}` : t('pp.note'), lang: getLang() }; await saveFile(asFile(d, kind)); }
    catch (e) { console.error(e); toast(t('failed')); }
  };
  async function panel() { unmount(view); view = await mount('ai', 'transcriptPanel', el.querySelector('[data-panel]'), { meeting: id, token, theme: 'light', canEdit: true }); }
  /** How far the work is, until it is done. A recording that is being written down shows its words as they come. */
  async function look() {
    let a; try { a = await about(); } catch (e) { if (gone) return; if (e.status === 404) return go('transcript'); timer = setTimeout(look, 2000); return; }
    if (gone) return;
    const { state: s, progress, error } = a.summary, work = el.querySelector('[data-work]'), busy = s === 'transcribing' || (s === 'waiting' && m.source === 'upload' && !a.lines) || (s === 'waiting' && state === 'transcribing'), n = Math.round((progress || 0) * 100);
    const wrong = s === 'failed' && error !== 'llm-off' && !(error === 'failed' && a.lines) ? { 'no-speech': 're.noSpeech', 'bad-file': 're.bad', 'speech-off': 're.off' }[error] || 'failed' : '';
    if (busy) {
      if (!work.querySelector('.bar')) work.innerHTML = `<section class="card job"><p role="status"><b>${t('re.work')}</b> <span class="num" data-n></span></p><div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-label="${t('re.work')}"><i></i></div><p class="quiet">${t('re.stay')}</p></section>`;
      work.querySelector('[data-n]').textContent = n + '%'; work.querySelector('.bar').setAttribute('aria-valuenow', n); work.querySelector('.bar i').style.width = n + '%';
    } else if (wrong) {
      if (state !== s + error) { work.innerHTML = `<section class="card job is-wrong"><p role="alert"><b>${t(wrong)}</b></p>${error === 'speech-off' ? `<div class="row"><button type="button" class="btn btn-main">${t('re.goon')}</button></div><div data-model></div>` : ''}</section>`;
        const b = work.querySelector('button'); if (b) b.onclick = async () => { b.disabled = true; if (await need(work.querySelector('[data-model]'))) { await about('/summary', { method: 'POST' }).catch((e) => console.error(e)); state = ''; work.innerHTML = ''; look(); } else b.disabled = false; }; }
    } else work.innerHTML = '';
    state = busy ? 'transcribing' : s + (error || '');
    el.querySelector('[data-get]').hidden = el.querySelector('[data-fix]').hidden = !a.lines || busy; el.querySelector('.words').hidden = !!wrong && !a.lines;
    if (busy || s === 'waiting' || s === 'writing' || s === 'live') timer = setTimeout(look, 900);
  }
  draw(); await panel(); look();
  return Object.assign(() => { gone = true; clearTimeout(timer); }, { relang() { clearTimeout(timer); state = ''; draw(); panel(); look(); } });
}

/* ================= the sample ================= */
async function samplePage(el, which) {
  const all = samples(), s = all.find((x) => x.id === which) || all[0];
  if (!s) { el.innerHTML = `<div class="narrow gone"><h1>${t('sm.none')}</h1><p><a class="btn" href="#/transcript">${t('ai.h')}</a></p></div>`; return; }
  const paper = (kind, lang, words) => { const x = s.summary[lang]; return asFile({ lang, kind: PAPER('pp.sum'), title: s.title[lang] || s.title.en, meta: [[PAPER('pp.people'), s.speakers.map((p) => called(p, lang)).join(', ')]], summary: x, lines: words ? linesIn(lang) : null, note: PAPER('pp.sample') }, kind); }, PAPER = t;
  const linesIn = (lang) => s.lines.map((l, n) => { const p = s.speakers.find((x) => x.key === l.who); return { seq: n + 1, at: l.at, speaker: p ? called(p, lang) : '', text: l.text }; }), lines = linesIn(getLang());
  /** The finished part asks for a meeting; the sample answers. Nothing is sent anywhere. */
  const answer = async (url, { signal } = {}) => {
    const u = new URL(url, site.base), path = u.pathname.replace(/^.*\/meetings\/[^/]+/, ''), status = { state: 'ready', progress: 1, updatedAt: 1 }, json = (d) => new Response(JSON.stringify(d), { headers: { 'Content-Type': 'application/json' } }), file = path.match(/^\/summary\.(pdf|docx?|txt)$/)?.[1];
    if (path === '/events') return new Response(new ReadableStream({ start(c) { signal?.addEventListener('abort', () => { try { c.close(); } catch { /* closed already */ } }); } }), { headers: { 'Content-Type': 'text/event-stream' } });
    if (file) { const f = paper(file, u.searchParams.get('lang') === 'th' ? 'th' : 'en', u.searchParams.get('transcript') === '1'); return new Response(f.body, { headers: { 'Content-Type': f.type, 'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(f.name)}` } }); }
    return json(path === '/transcript' ? { lines } : path === '/summary' ? { status, summary: { ...s.summary, long: false } } : { id: s.id, title: titleOf(s), lines: lines.length, summary: status });
  };
  const note = () => `<p class="card sample-note"><em>${t('sa.tag')}</em> ${t('sm.note').replace(/^\S+\.?\s/, '')}</p>${all.length > 1 ? `<div class="picks" role="group" aria-label="${t('sm.which')}">${all.map((x) => `<a href="#/transcript/sample?id=${esc(x.id)}"${x === s ? ' aria-current="true"' : ''}>${esc(titleOf(x))}</a>`).join('')}</div>` : ''}`;
  el.innerHTML = `<div class="wide result is-sample"><h1 class="sr">${t('sm.h')}</h1><div data-note>${note()}</div><div data-view></div></div>`;
  await mount('ai', 'summaryView', el.querySelector('[data-view]'), { fetch: answer, meeting: s.id, token: 'sample', canEdit: false, title: s.title, meta: [{ icon: 'people', text: s.speakers.map((p) => called(p)).join(', ') }, { icon: 'length', text: clock(s.lines.at(-1).at + 5) }], onBack: () => go('transcript'), backLabel: () => t('ai.h') });
  return () => {};      // in the other language it is drawn once more, names included
}
