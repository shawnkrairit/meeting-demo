// The boardroom of a shareholders' meeting: the table over the full width, and the meeting's folder beside it.
// Real here: who is in the room, the votes, the chat, your own microphone and camera. No picture or sound goes from one window to another.
import { clock, getLang, t } from './words.js';
import { ask, closeAsk, copy, esc, icon, initials, mark, toast, wait } from './ui.js';
import { api, clear, go, langs, lineTo, memory, mount, news, parts, pass, relabel, roomSample, site, unmount, wireLangs } from './site.js';
import { companyOf, faceIn, isExample, numberOf, personalLink } from './holders.js';
import { meter, microphone, need, ready } from './model.js';

const HOST = ['Arisa Thongdee', 'อริสา ทองดี'], shown = (name) => (name === HOST[0] && getLang() === 'th' ? HOST[1] : name), called = (p) => (getLang() === 'th' && p.th) || p.name;

export async function roomPage(el, id, query) {
  const guest = query.has('guest'), code = query.get('sh') || '', as = query.get('as') || '';
  let gone = false, hangUp = null;

  async function start() {
    el.innerHTML = '<div class="room-card-page"></div>';
    let m, about = null;
    try { m = (await api('GET', '/meetings/' + id)).meeting; about = (await api('GET', '/shareholders')).meetings.find((x) => x.id === id) || null; }
    catch (e) { if (gone) return; if (e.status !== 404) throw e; return note(t('sh.gone')); }
    if (gone) return;
    document.title = `${about ? companyOf(about) : m.title} · ${t('name')}`;
    if (!m.sh) return note(t('sh.gone'));
    if (m.status === 'ended') return ended(m, about, 'over');
    door(m, about);
  }
  const note = (text) => { el.innerHTML = `<div class="room-card-page"><section class="card room-card">${mark(40)}<h1>${esc(text)}</h1><a class="btn" href="#/shareholders">${t('sh.back')}</a></section></div>`; };
  const heading = (m, about) => (about ? `${esc(companyOf(about))}<small>${t('sh.kind.' + about.kind)} ${esc(numberOf(about))}</small>` : esc(m.title));

  /* ---------- 1. at the door ---------- */
  function door(m, about) {
    const mine = isExample(id) && !guest, name = guest ? as || memory.get('name') : HOST[0];
    el.innerHTML = `<div class="room-card-page"><div class="room-card-top"><a class="back" href="#/shareholders">${icon('back', 18)}${t('sh.back')}</a>${langs()}</div><section class="card room-card"><h1>${heading(m, about)}</h1>
      <p>${esc(guest ? `${as ? t('in.as', { name }) + ' ' : ''}${t(code ? 'in.guest' : 'in.visitor')}` : mine ? t('in.host', { name: shown(name) }) : t('in.hostOwn'))}</p>
      <form novalidate>${mine || as ? '' : `<label class="field"><span>${t('in.name')}</span><input name="name" maxlength="60" autocomplete="off" value="${esc(guest ? name : '')}" aria-describedby="in-err"></label>`}<p class="wrong" id="in-err" role="alert"></p>
      <button type="submit" class="btn btn-main btn-big">${t('in.go')}</button></form><p class="quiet">${t(isExample(id) ? 'in.note' : 'in.noteOwn')}</p>${site.local.kept === false ? `<p class="wrong">${t('keepsNot')}</p>` : ''}</section></div>`;
    if (guest) el.querySelector('.back').remove();
    wireLangs(el, () => door(m, about));
    const f = el.querySelector('form'), field = f.elements.name && f.querySelector('input'), err = el.querySelector('#in-err');
    f.onsubmit = async (e) => {
      e.preventDefault();
      const who = field ? field.value.trim() : name, b = f.querySelector('button');
      if (!who) { err.textContent = t('in.noname'); field.setAttribute('aria-invalid', 'true'); field.focus(); return; }
      b.disabled = true;
      try {
        const j = await api('POST', `/meetings/${id}/join`, { name: who, guest });
        if (gone) return api('POST', `/meetings/${id}/leave`, { peer: j.peer, key: j.key });
        if (guest && !as) memory.set('name', who);
        await inside(m, about, j, who);
      } catch (x) { console.error(x); b.disabled = false; if (x.code === 'over') return start(); err.textContent = t(x.code === 'full' ? 'rm.full' : x.code === 'offline' ? 'offline' : 'failed'); }
    };
    (field || f.querySelector('button')).focus({ preventScroll: true });
  }

  /* ---------- 2. in the room ---------- */
  async function inside(m, about, me, name) {
    const host = me.role === 'host', offset = Date.now() - me.room.now, away = new AbortController(), timers = new Set(), sample = isExample(id) ? roomSample() : null;
    let snap = me.room, over = false, tab = host ? 'door' : 'agenda', part = null, table = null, line = await lineTo(id, me.key), token = pass(id, me.key), modelBox = null, heard = false;
    const mic = { on: false, stream: null, stop: null, meter: null, speaking: false }, cam = { stream: null, video: null }, talk = { lines: [], timer: null, now: null, until: 0, from: 0 };
    const $ = (s) => el.querySelector(s), post = (what) => api('POST', `/meetings/${id}/peer`, { peer: me.peer, key: me.key, ...what }).catch(() => {});
    const tabs = () => [...(host ? ['door'] : []), 'agenda', 'words', 'chat'];

    function paint() {
      const face = faceIn(id)(name);
      el.innerHTML = `<div class="room">
        <header class="room-top">${mark(28)}<h1>${heading(m, about)}</h1><time class="num" id="rm-clock" title="${t('rm.clock')}">00:00</time>${langs()}</header>
        <section class="room-stage"><div class="room-table" id="rm-table"></div><div class="room-said" id="rm-said"></div></section>
        <aside class="folder" id="rm-folder" aria-label="${t('rm.folder')}"><div class="folder-tabs" role="tablist">${tabs().map((k) => `<button type="button" role="tab" id="tab-${k}" data-tab="${k}" aria-controls="rm-page">${t('rm.' + k)}<i data-n></i></button>`).join('')}</div><div class="folder-page" id="rm-page" role="tabpanel" tabindex="-1"></div></aside>
        <footer class="room-place"><div class="my-plate"><span class="my-face" aria-hidden="true">${face ? `<img src="${esc(face)}" alt="">` : esc(initials(name))}</span><span><b>${esc(shown(name))}</b><small>${t(host ? 'rm.host' : 'rm.guest')}</small></span></div>
          <button type="button" class="turn" role="switch" id="rm-mic">${icon('mic')}<span>${t('rm.mic')}</span><i></i></button><button type="button" class="turn" role="switch" id="rm-cam">${icon('cam')}<span>${t('rm.cam')}</span><i></i></button>
          <button type="button" class="btn room-leave" id="rm-leave">${t('rm.leave')}</button></footer></div>`;
      wireLangs(el, () => { const said = $('.folder-page input')?.value; relabel(); relive(said); });
      $('#rm-mic').onclick = () => setMic(!mic.on); $('#rm-cam').onclick = () => setCam(!cam.stream); $('#rm-leave').onclick = leaving;
      const bar = $('.folder-tabs');
      bar.onclick = (e) => { const b = e.target.closest('[data-tab]'); if (b) { open(b.dataset.tab); if (matchMedia('(max-width: 920px)').matches) toFolder('start'); } };
      bar.onkeydown = (e) => { const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key], all = tabs(); if (!step) return; e.preventDefault(); open(all[(all.indexOf(tab) + step + all.length) % all.length]); $('#tab-' + tab).focus(); };
      switches(); tick();
    }
    /** In the other language, with everything where it was. */
    async function relive(said) { paint(); await sit(); await open(tab); if (said && tab === 'chat') $('.folder-page input').value = said; draw(); spoken(); }
    async function sit(again) {
      unmount(table); table = null;
      // Back under a new key after the connection was lost: the old line would go on speaking for somebody who has left.
      if (again) { line.close(); line = await lineTo(id, me.key); token = pass(id, me.key); }
      const box = $('#rm-table'); if (over || !box) return;
      // Somebody who sits at the head and is also a proxy has two seats: the picture goes to the first one, and stays there.
      table = await mount('sh', 'meetingTable', box, { link: line, face: faceIn(id), code, name, tile: (who, same) => (cam.video && same(name) === who && !(cam.video.isConnected && cam.video.closest('.dmsh-head')) ? cam.video : null), onDoor: () => { open('door'); toFolder('nearest'); }, onPapers: papers });
      line.on(counts); counts();
    }
    /** How many wait at the door, and what the agenda says now. */
    function counts() {
      const s = line.state(); if (!s || over) return;
      const n = s.holders.filter((h) => h.waiting).length, badge = $('#tab-door [data-n]');
      if (badge && badge.textContent !== (n ? String(n) : '')) { badge.textContent = n || ''; $('#tab-door').setAttribute('aria-label', n ? `${t('rm.door')}, ${t('rm.waiting', { n })}` : t('rm.door')); }
      if (tab === 'agenda') agenda();
      if (tab === 'door') mei();
      spoken();
    }

    /* -- the folder -- */
    /** On a small screen it lies under the table: brought into sight. */
    const toFolder = (block) => $('#rm-folder').scrollIntoView({ block, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    async function open(k) {
      tab = tabs().includes(k) ? k : 'agenda';
      unmount(part); part = null; modelBox?.abort(); modelBox = null;
      el.querySelectorAll('[data-tab]').forEach((b) => { const on = b.dataset.tab === tab; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
      const box = $('#rm-page'), mine = tab; box.setAttribute('aria-labelledby', 'tab-' + tab); box.className = 'folder-page is-' + tab;
      if (tab === 'agenda') { box.innerHTML = '<ol class="agenda"></ol>'; agenda(); }
      if (tab === 'chat') {
        box.innerHTML = `<div class="chat" role="log"></div><form class="chat-say"><input maxlength="500" autocomplete="off" placeholder="${t('ch.ph')}" aria-label="${t('ch.ph')}"><button type="submit" class="btn btn-main btn-icon" aria-label="${t('ch.send')}">${icon('send', 18)}</button></form>`;
        box.querySelector('form').onsubmit = (e) => { e.preventDefault(); const i = e.target.querySelector('input'); if (i.value.trim()) post({ chat: i.value }); i.value = ''; i.focus(); };
        chat(); draw();
      }
      if (tab === 'door') {
        box.innerHTML = '<div class="door-list"></div><div class="mei"></div>'; mei();
        const p = await mount('sh', 'doorPanel', box.firstChild, { link: line, face: faceIn(id), personalLink: personalLink(id), theme: 'light' });
        if (tab === mine && box.isConnected) part = p; else unmount(p);
      }
      if (tab === 'words') {
        if (!m.ai) { box.innerHTML = `<p class="quiet pad">${t('rm.secret2')}</p>`; return; }
        box.innerHTML = '<div class="talked"></div><section class="own"><div class="own-say"></div><div class="own-words"></div></section>';
        spoken(); own();
        const p = await mount('ai', 'transcriptPanel', box.querySelector('.own-words'), { meeting: id, token, theme: 'light', canEdit: host });
        if (tab === mine && box.isConnected) part = p; else unmount(p);
      }
    }
    function agenda() {
      const s = line.state(), ol = $('.agenda'); if (!s || !ol) return;
      const html = s.items.map((i) => { const now = i.status === 'open' || i.status === 'tied', word = now ? 'ag.now' : i.result ? (i.result.passed ? 'ag.passed' : 'ag.failed') : i.status === 'closed' ? 'ag.noted' : ''; return `<li class="${now ? 'is-now' : word ? 'is-done' : ''}"${now ? ' aria-current="step"' : ''}><b class="num">${i.seq}</b><span>${esc((getLang() === 'th' ? i.title_th || i.title_en : i.title_en || i.title_th) || '')}</span>${word ? `<small class="${word === 'ag.passed' ? 'is-ok' : ''}">${t(word)}</small>` : ''}</li>`; }).join('');
      if (ol.dataset.was !== html) { ol.dataset.was = html; ol.innerHTML = html; }
    }
    function chat() {
      const box = $('.chat'); if (!box || box.dataset.n === String(snap.chat.length)) return;
      box.dataset.n = snap.chat.length;
      box.innerHTML = snap.chat.length ? snap.chat.map((c) => `<div class="msg"><p><b>${esc(shown(c.name))}</b>${c.host ? ` <small>${t('rm.host')}</small>` : ''} <time class="num">${new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Bangkok' }).format(new Date(c.at))}</time></p><p>${esc(c.text)}</p></div>`).join('') : `<p class="quiet none">${t('ch.none')}</p>`;
      box.scrollTop = box.scrollHeight;
    }
    /** For trying it alone: the personal link of one made-up shareholder, opened beside this window. */
    function mei() {
      const box = $('.mei'), h = line.state()?.holders.find((x) => x.name_en === 'Mei Lin'), can = host && isExample(id) && h && !h.mode && !h.waiting && line.state().agm.status !== 'closed';
      if (!box || box.dataset.on === String(!!can)) return;
      box.dataset.on = !!can; box.innerHTML = can ? `<p>${t('rm.mei2')}</p><button type="button" class="btn">${icon('window', 18)}${t('rm.mei')}</button>` : '';
      if (can) box.querySelector('button').onclick = async () => {
        const w = window.open('', '_blank', 'width=1100,height=800');      // before anything is waited for, or the browser takes it for an advertisement
        try { const { codes } = await (await line.ask('/codes')).json(), url = personalLink(id, 'Mei Lin')(codes.find((c) => c.id === h.id).code); if (w) w.location.href = url; else toast(t(await copy(url) ? 'rm.meiCopy' : 'rm.meiNo')); } catch (e) { console.error(e); w?.close(); toast(t('failed')); }
      };
    }

    /* -- your own words -- */
    async function own() {
      const box = $('.own-say'); if (!box) return;
      const there = await ready(); if (!box.isConnected || (!there && box.querySelector('.model'))) return;      // what is being asked there stays
      if (there) { box.innerHTML = `<p class="quiet">${t(mic.on ? 'own.on' : 'own.mic')}</p>`; return; }
      box.innerHTML = `<div class="own-ask"><b>${t('own.h')}</b><button type="button" class="btn">${t('own.turnon')}</button></div>`;
      box.querySelector('button').onclick = async () => {
        modelBox = new AbortController(); const mine = modelBox;
        const got = await need(box, { signal: mine.signal });
        if (over || mine.signal.aborted) return;
        if (got && mic.on && !mic.stop) listen();
        own();
      };
      if (site.speech?.state === 'loading') box.querySelector('button').click();      // the download goes on while another page of the folder is open
    }
    async function listen() {
      if (mic.stop || !mic.stream || !m.ai) return;
      const { transcribe } = await parts('ai');
      const starting = transcribe({ fetch: site.local.fetch, base: '/ai', meeting: id, token: () => token(), lang: getLang(), track: () => mic.stream?.getAudioTracks()[0] || null, muted: () => !mic.on, onError: (e) => { console.warn('transcript:', e.code, e.message); if (!heard) { heard = true; toast(e.code in { behind: 1, 'mic-lost': 1, 'speech-off': 1 } ? t(e.code) : e.message); } }, onLine: () => { heard = false; } });
      mic.stop = () => starting.then((stop) => stop()).catch(() => {});
      starting.catch((e) => { console.error(e); mic.stop = null; toast(t('no-listening')); });
    }
    async function setMic(on) {
      const b = $('#rm-mic'); if (b) b.disabled = true;
      if (on && !mic.stream) {
        try {
          const s = await microphone();
          if (over) return s.getTracks().forEach((x) => x.stop());
          mic.stream = s;
          s.getAudioTracks()[0].onended = () => { micOff(); setMic(false); toast(t('mic-lost')); };
          mic.meter = meter(s, (_, speaking) => { const now = mic.on && speaking; if (now !== mic.speaking) { mic.speaking = now; draw(); post({ speaking: now }); } });
        } catch (e) { micOff(); toast(t(e.code || 'mic-denied')); switches(); return; }
      }
      mic.on = on; if (!on) mic.speaking = false;
      mic.stream?.getAudioTracks().forEach((x) => { x.enabled = on; });
      switches(); draw(); post({ mic: on, speaking: false });
      if (on && !mic.stop && await ready()) listen();
      if (tab === 'words') own();
    }
    /** The microphone goes off at once. The last words are here already: they are sent afterwards, however long that takes. */
    function micOff() { const s = mic.stop, stream = mic.stream; mic.meter?.(); mic.stop = mic.meter = mic.stream = null; const sent = s?.(); stream?.getTracks().forEach((x) => { x.onended = null; x.stop(); }); return Promise.resolve(sent); }
    async function setCam(on) {
      $('#rm-cam').disabled = true;
      if (on) {
        try {
          const s = await navigator.mediaDevices.getUserMedia({ video: { width: 1280, height: 720 } });
          if (over) return s.getTracks().forEach((x) => x.stop());
          const v = document.createElement('video'); v.autoplay = v.muted = v.playsInline = true; v.srcObject = s; v.className = 'my-video';
          s.getVideoTracks()[0].onended = () => setCam(false);
          cam.stream = s; cam.video = v; table?.refresh();
        } catch (e) { console.warn(e.message); toast(t('cam-denied')); }
      } else { camOff(); }
      switches();
    }
    const camOff = () => { cam.stream?.getTracks().forEach((x) => { x.onended = null; x.stop(); }); cam.video?.remove(); cam.stream = cam.video = null; };
    function switches() { for (const [k, on] of [['mic', mic.on], ['cam', !!cam.stream]]) { const b = $('#rm-' + k); if (!b) continue; b.disabled = false; b.setAttribute('aria-checked', on); b.querySelector('i').textContent = t(on ? 'rm.on' : 'rm.off'); } }

    /* -- the sample conversation: written words, each shown at the time it is said -- */
    const speakerOf = (k) => sample.speakers.find((s) => s.key === k), seconds = (l) => Math.max(3, Math.min(9, l.text.length / 13));
    async function showSample() {
      if (talk.timer || !sample) return;
      try { await api('POST', `/meetings/${id}/sample`, { peer: me.peer, key: me.key, id: sample.id }); } catch (e) { console.error(e); toast(t('failed')); return; }
      if (over) return;
      memory.set('sample-' + id, '1');
      follow(true); if (tab !== 'words') open('words');
    }
    /** Runs through the lines. The host's window also says who is speaking, so every window marks the same seat. */
    function follow(leads) {
      clearInterval(talk.timer); talk.lines = []; talk.now = null; talk.from = Date.now(); let at = 0, last = null;
      const first = sample.lines[0]?.at || 0;
      talk.timer = setInterval(() => {
        const s = (Date.now() - talk.from) / 1000 + first - .6;
        while (sample.lines[at] && sample.lines[at].at <= s) { talk.now = sample.lines[at++]; talk.lines.push(talk.now); talk.until = talk.now.at + seconds(talk.now); }
        const who = talk.now && s < talk.until ? talk.now.who : null;
        if (who !== last) { last = who; if (leads) post({ voices: who ? [who] : [] }); }
        spoken();
        if (at >= sample.lines.length && s > talk.until + 1.5) finish(leads);
      }, 200);
      spoken();
    }
    function finish(leads) {
      clearInterval(talk.timer); talk.timer = null; talk.now = null; spoken();
      if (leads) api('POST', `/meetings/${id}/sample`, { peer: me.peer, key: me.key, stop: true }).catch(() => {});
    }
    /** What is said now, under the table; and everything said so far, in the folder. Always marked as a sample. */
    function spoken() {
      const box = $('#rm-said'); if (!box || over) return;
      const s = line.state(), item = s?.items.find((i) => i.key === (sample?.discussion?.[0]?.item || 'accounts')), then = item && s.agm.status === 'open' && !item.closed_at && !s.items.some((i) => i.seq < item.seq && !i.closed_at);
      let html = '';
      if (talk.timer) {
        const l = talk.now, who = l && speakerOf(l.who), face = who && faceIn(id)(who.name);
        html = `<div class="line">${who ? `<span class="my-face" aria-hidden="true">${face ? `<img src="${esc(face)}" alt="">` : esc(initials(who.name))}</span><p><small>${esc(called(who))} <em>${t('sa.tag')}</em></small><span lang="${/[\u0E00-\u0E7F]/.test(l.text) ? 'th' : 'en'}">${esc(l.text)}</span></p>` : `<p><small><em>${t('sa.tag')}</em></small></p>`}${host ? `<button type="button" class="btn btn-small" data-stop>${t('sa.stop')}</button>` : ''}</div>`;
      } else if (host && m.ai && sample && then && !talk.lines.length) html = `<div class="line offer"><p><b>${t('sa.offer')}</b><small>${t('sa.offer2')}</small></p><button type="button" class="btn btn-small" data-show>${t('sa.show')}</button></div>`;
      if (box.dataset.was !== html) { const had = box.contains(document.activeElement); box.dataset.was = html; box.innerHTML = html; if (had) box.querySelector('button')?.focus({ preventScroll: true }); }
      const b = box.querySelector('button'); if (b) b.onclick = () => ('stop' in b.dataset ? finish(true) : showSample());
      const list = $('.talked'); if (!list) return;
      const show = talk.lines.length || talk.timer, told = `${talk.lines.length}${!!talk.timer}${getLang()}${!!(host && sample)}`;
      if (list.dataset.was === told) return; list.dataset.was = told;
      list.innerHTML = show ? `<p class="talked-note">${icon('info', 18)}${t('sa.note')}</p><ol role="log">${talk.lines.map((l) => `<li><p><b>${esc(speakerOf(l.who) ? called(speakerOf(l.who)) : l.who)}</b> <time class="num">${clock(l.at)}</time></p><p lang="${/[\u0E00-\u0E7F]/.test(l.text) ? 'th' : 'en'}">${esc(l.text)}</p></li>`).join('')}</ol>${talk.timer ? '' : `<p class="quiet">${t('sa.over')}</p>`}`
        : host && sample ? `<button type="button" class="btn">${icon('talk', 18)}${t('sa.show')}</button>` : '';
      const go = !show && list.querySelector('button'); if (go) go.onclick = showSample;
      if (show) { const page = $('#rm-page'); page.scrollTop = list.offsetHeight - page.clientHeight + 40; }
    }

    /* -- news from the room -- */
    function draw() {
      const talks = snap.peers.filter((p) => (p.id === me.peer ? mic.on && mic.speaking : p.speaking)).map((p) => p.name);
      table?.speaking(talks);
      if (tab === 'chat') chat(); else { const n = snap.chat.length - (seen.chat || 0), b = $('#tab-chat [data-n]'); if (b) b.textContent = n > 0 ? n : ''; }
      if (tab === 'chat') { seen.chat = snap.chat.length; const b = $('#tab-chat [data-n]'); if (b) b.textContent = ''; }
    }
    const seen = { chat: snap.chat.length };
    const tick = () => { const c = $('#rm-clock'); if (c) c.textContent = clock((Date.now() - offset - snap.startedAt) / 1000); };
    function onNews(what, d) {
      if (over) return;
      if (what === 'room') {
        const was = snap.sample; snap = d;
        if (!host && sample && snap.sample && !was && !talk.timer) follow(false);
        if (!snap.sample && was && talk.timer) finish(false);
        if (m.ai && snap.ai === false) { m.ai = false; micQuiet(); finish(false); talk.lines = []; toast(t('rm.secret')); if (tab === 'words') open('words'); }
        draw();
      }
      if (what === 'ended') { if (d.reset) { shut(); if (guest) ended(m, about, 'gone'); else go('shareholders'); } else { shut(); ended(m, about, 'ending'); } }
    }
    const micQuiet = () => { const s = mic.stop; mic.stop = null; s?.(); };
    async function listenToRoom() {
      while (!over) {
        try { await news(`/api/meetings/${id}/room?peer=${me.peer}&key=${me.key}`, onNews, away.signal); } catch (e) { if (over) return; if (e.status !== 403 && e.status !== 404) console.warn('room:', e.message); }
        if (over) return;
        // The window that did the work was closed, and this one or another takes over: come in again under the same name.
        toast(t('rm.lost')); await wait(1200);
        while (!over) {
          try { const j = await api('POST', `/meetings/${id}/join`, { name, guest }); me = { ...me, peer: j.peer, key: j.key }; snap = j.room; micQuiet(); await sit(true); await open(tab); post({ mic: mic.on }); if (mic.on && await ready()) listen(); break; }
          catch (x) { if (x.code === 'over' && !over) { shut(); return ended(m, about, 'over'); } await wait(2000); }
        }
      }
    }
    // Another page in the same tab: the browser may keep this one asleep with its line open. Coming back starts afresh.
    const sleep = () => away.abort(), back = (e) => { if (e.persisted) location.reload(); };
    addEventListener('pagehide', sleep); addEventListener('pageshow', back);

    /* -- going -- */
    /** The meeting is closed, so the room can be: on to the papers. */
    function papers() { api('POST', `/meetings/${id}/end`, { peer: me.peer, key: me.key }).catch((e) => console.error(e)); shut(); go(`shareholders/${id}?tab=docs`); }
    async function leaving() {
      const v = await ask({ title: t('lv.h'), text: t(host ? 'lv.host' : 'lv.guest'), buttons: [{ v: 'leave', label: t('lv.leave'), cls: host ? '' : 'btn-main' }, ...(host ? [{ v: 'end', label: t('lv.end'), cls: 'btn-danger' }] : [])] });
      if (!v || over) return;
      if (v === 'leave') { shut(); return ended(m, about, 'left'); }
      const done = api('POST', `/meetings/${id}/end`, { peer: me.peer, key: me.key }).catch((e) => { console.error(e); });
      shut(); ended(m, about, 'ending', done);
    }
    /** Stop everything here, send the last words, then say goodbye. */
    function shut() {
      if (over) return Promise.resolve();
      over = true; hangUp = null; closeAsk(); modelBox?.abort();
      timers.forEach(clearInterval); clearInterval(talk.timer); removeEventListener('pagehide', sleep); removeEventListener('pageshow', back);
      if (snap.sample?.by === me.peer) api('POST', `/meetings/${id}/sample`, { peer: me.peer, key: me.key, stop: true }).catch(() => {});
      camOff();
      // The line to the room stays open until the last words are sent, so the others know somebody is still sending.
      return Promise.race([micOff(), wait(50000)]).then(() => api('POST', `/meetings/${id}/leave`, { peer: me.peer, key: me.key }).catch(() => {})).then(() => away.abort());
    }
    hangUp = shut;

    paint(); listenToRoom(); timers.add(setInterval(tick, 500));
    await sit(); await open(tab); draw();
  }

  /* ---------- 3. afterwards ---------- */
  async function ended(m, about, how, done) {
    closeAsk(); clear();
    let state = how === 'ending' ? 'en.ending' : how === 'left' ? 'en.left' : 'en.over', now = m, stop = false;
    const draw = () => {
      const over = now.status === 'ended', held = state !== 'en.ending';
      el.innerHTML = `<div class="room-card-page"><div class="room-card-top">${langs()}</div><section class="card room-card">${mark(40)}<h1 tabindex="-1">${t(state)}<small>${about ? esc(companyOf(about)) : esc(m.title)}</small></h1>
        ${how === 'gone' || !held ? '' : guest ? `<p>${over ? t('en.thanks') : ''}</p>` : over ? `<button type="button" class="btn btn-main btn-big" data-papers>${icon('page')}${t('en.papers')}</button>` : how === 'left' ? '' : `<p>${t('en.notHeld')}</p>`}
        ${held && !over && how !== 'gone' ? `<button type="button" class="btn btn-big" data-again>${t('en.again')}</button>` : ''}${guest ? '' : `<a class="back" href="#/shareholders">${icon('back', 18)}${t('en.back')}</a>`}</section></div>`;
      wireLangs(el, draw);
      const p = el.querySelector('[data-papers]'), a = el.querySelector('[data-again]');
      if (p) p.onclick = () => go(`shareholders/${id}?tab=docs`);
      if (a) a.onclick = () => { stop = true; start(); };
    };
    draw(); el.querySelector('h1').focus({ preventScroll: true });
    if (how === 'gone') return;
    if (done) await done;
    // Until the meeting is really over for everybody.
    for (;;) {
      try { now = (await api('GET', '/meetings/' + id)).meeting; } catch (e) { if (e.status === 404) return; }
      if (gone || stop) return;
      if (now.status !== 'live') break;
      await wait(how === 'left' ? 3000 : 700);
      if (gone || stop) return;
    }
    if (how !== 'left' || now.status === 'ended') state = 'en.over';
    draw();
  }

  await start();
  return () => { gone = true; hangUp?.(); };
}
