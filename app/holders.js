// Shareholders' meetings: the list, a new one, and one meeting with its papers. What is in a meeting is drawn by the shareholders' part.
import { dayOf, getLang, monthOf, t, time, today, weekday, yearOf } from './words.js';
import { ask, esc, icon } from './ui.js';
import { api, go, lineTo, memory, mount, pass, roomSample, site, startOver, summaryOn } from './site.js';

/** Drawn faces, only for the made-up people of the two examples. Everybody else has initials. */
const FACES = { wichai: ['wichai srisombat', 'วิชัย ศรีสมบัติ'], kamonwan: ['kamonwan intharawong', 'กมลวรรณ อินทรวงศ์'], nattaya: ['nattaya bunmee', 'ณัฐยา บุญมี'], anan: ['anan theerawat', 'อนันต์ ธีรวัฒน์'], daniel: ['daniel harper', 'แดเนียล ฮาร์เปอร์'],
  suda: ['suda phromma', 'สุดา พรหมมา'], mei: ['mei lin', 'เหม่ย หลิน'], arunee: ['arunee kaewmanee', 'อรุณี แก้วมณี'], thana: ['thana rungrueang', 'ธนา รุ่งเรือง'] };
export const plain = (n) => String(n || '').normalize('NFC').trim().toLowerCase().replace(/^(นางสาว|นาย|นาง|mrs?\.?\s|ms\.?\s)\s*/, '').replace(/\s+/g, ' ');
export const EXAMPLES = ['957025', '938816'], isExample = (id) => EXAMPLES.includes(id);
export const faceIn = (id) => (isExample(id) ? (name) => { const k = Object.keys(FACES).find((x) => FACES[x].includes(plain(name))); return k ? `${site.base}img/faces/${k}.svg` : ''; } : () => '');
const page = () => location.href.split('#')[0];
export const personalLink = (id, as = '') => (code) => `${page()}#/meet/${id}?guest=1&sh=${encodeURIComponent(code)}${as ? `&as=${encodeURIComponent(as)}` : ''}`;
export const companyOf = (m) => (getLang() === 'th' ? m.company_th || m.company_en : m.company_en || m.company_th) || m.title || '';
export const numberOf = (m) => `${m.number}/${Number(m.date.slice(0, 4)) + (getLang() === 'th' ? 543 : 0)}`;

// ---- the list
function row(m) {
  const over = m.status === 'closed', state = m.live ? ['is-live', t('sh.live')] : over ? ['', m.held === false ? t('sh.notHeld') : t('sh.passed', { n: m.passed, total: m.votes })] : m.todo ? ['is-todo', t('sh.todo', { n: m.todo })] : ['is-ok', t('sh.ready')];
  return `<li class="meet"><time class="meet-day" datetime="${new Date(m.start).toISOString()}"><b>${esc(dayOf(m.start))}</b><span>${esc(monthOf(m.start))}</span>${yearOf(m.start) === yearOf(Date.now()) ? '' : `<span>${esc(yearOf(m.start))}</span>`}</time>
    <div class="meet-what"><h3><a href="#/shareholders/${esc(m.id)}">${esc(companyOf(m))}</a></h3><p>${t('sh.kind.' + m.kind)} ${esc(numberOf(m))}</p><p class="meet-when">${esc(weekday(m.start))} ${time(m.start)}${isExample(m.id) ? ` · ${t('sh.example')}` : ''}</p></div>
    <p class="meet-state ${state[0]}">${esc(state[1])}</p>
    <div class="row">${over ? `<a class="btn" href="#/shareholders/${esc(m.id)}?tab=docs">${t('sh.papers')}</a>` : `<a class="btn" href="#/shareholders/${esc(m.id)}">${t('sh.prepare')}</a><a class="btn btn-main" href="#/meet/${esc(m.id)}">${t('sh.join')}</a>`}</div></li>`;
}
async function list(el) {
  el.innerHTML = `<div class="wide"><div class="head"><h1>${t('nav.holders')}</h1><a class="btn btn-main" href="#/shareholders/new">${icon('plus', 18)}${t('sh.new')}</a></div><div data-list><div class="ghost"></div><div class="ghost"></div></div></div>`;
  const { meetings } = await api('GET', '/shareholders'), up = meetings.filter((m) => m.status !== 'closed').sort((a, b) => a.start - b.start), past = meetings.filter((m) => m.status === 'closed').sort((a, b) => b.start - a.start);
  const group = (h, all, none) => `<section class="group"><h2>${h}</h2>${all.length ? `<ul class="meets">${all.map(row).join('')}</ul>` : `<p class="quiet">${none}</p>`}</section>`;
  el.querySelector('[data-list]').innerHTML = group(t('sh.up'), up, t('sh.none')) + (past.length ? group(t('sh.past'), past, '') : '') + (past.some((m) => m.id === EXAMPLES[0]) ? `<p class="quiet again">${t('sh.tryAgain')} <button type="button" class="link">${t('foot.reset')}</button></p>` : '');
  const again = el.querySelector('.again button'); if (again) again.onclick = startOver;
}

// ---- a new one
function create(el) {
  const pick = (name, label, all) => `<fieldset class="field"><legend>${label}</legend><div class="picks">${all.map(([v, l], i) => `<label><input type="radio" name="${name}" value="${v}"${i ? '' : ' checked'}><span>${l}</span></label>`).join('')}</div></fieldset>`;
  el.innerHTML = `<div class="narrow"><a class="back" href="#/shareholders">${icon('back', 18)}${t('sh.back')}</a><h1>${t('new.h')}</h1><form class="form" novalidate>
    <label class="field"><span>${t('new.company')}</span><input name="company" maxlength="200" autocomplete="off" aria-describedby="new-err" required></label>
    ${pick('type', t('new.type'), [['private', t('sh.type.private')], ['public', t('sh.type.public')]])}${pick('kind', t('new.kind'), [['ordinary', t('sh.kind.ordinary')], ['extraordinary', t('sh.kind.extraordinary')]])}
    <div class="two"><label class="field"><span>${t('new.date')}</span><input name="date" type="date" aria-describedby="new-err" required></label><label class="field"><span>${t('new.time')}</span><input name="time" type="time" required></label></div>
    <p class="wrong" id="new-err" role="alert"></p><p class="quiet">${t('new.note')}</p>
    <div class="row"><button type="submit" class="btn btn-main btn-big">${t('new.go')}</button><a class="btn btn-big" href="#/shareholders">${t('cancel')}</a></div></form></div>`;
  const f = el.querySelector('form'), { company, date, time: hour } = f.elements, err = el.querySelector('#new-err');
  date.min = today(); date.value = today(9); hour.value = '10:00';
  // The message stands under the field it is about: on a small screen the end of the form is out of sight.
  const say = (x, text) => { err.textContent = text; (x ? x.closest('.two') || x.closest('.field') : f.querySelector('.two')).after(err); [company, date, hour].forEach((i) => (i === x ? i.setAttribute('aria-invalid', 'true') : i.removeAttribute('aria-invalid'))); x?.focus(); };
  f.oninput = () => say(null, '');
  f.onsubmit = async (e) => {
    e.preventDefault();
    if (!company.value.trim()) return say(company, t('new.noco'));
    if (!date.value || !hour.value) return say(date.value ? hour : date, t('new.nodate'));
    if (date.value < today()) return say(date, t('new.past'));
    const b = f.querySelector('[type=submit]'); b.disabled = true;
    try { const { id } = await api('POST', '/shareholders', { company: company.value, type: f.elements.type.value, kind: f.elements.kind.value, scheduled: `${date.value}T${hour.value}:00+07:00` }); go('shareholders/' + id); } catch (x) { console.error(x); b.disabled = false; say(null, t(x.code === 'bad-date' ? 'new.nodate' : 'failed')); }
  };
  company.focus();
}

// ---- one meeting
/** Were the visitor's own words written down in this meeting? */
const spokenHere = async (id) => { try { return !!(await (await site.local.fetch(`/ai/meetings/${id}`, { headers: { Authorization: 'Bearer ' + await pass(id)() } })).json()).lines; } catch { return false; } };
/** Questions and answers for the minutes. From the sample conversation: the ones written earlier. From the visitor's own words: only a summary service can write them. */
const drafter = (id, link, told) => async (items, { chair, people }) => {
  const s = roomSample(), out = new Map(); told('');
  if (summaryOn() && await spokenHere(id)) {
    if (site.notice && !memory.get('sent-' + id)) { if (!await ask({ title: t('sa.send'), text: site.notice[getLang()], buttons: [{ v: 'yes', label: t('sa.sendGo'), cls: 'btn-main' }] })) { told('sa.notSent'); return []; } memory.set('sent-' + id, '1'); }
    const r = await site.local.fetch(`/ai/meetings/${id}/discussion`, { method: 'POST', headers: { Authorization: 'Bearer ' + await pass(id)(), 'Content-Type': 'application/json' }, body: JSON.stringify({ items, chair, people }) });
    if (r.ok) for (const x of (await r.json()).items) out.set(x.id, x); else if (r.status !== 404) { const p = site.summary.problem; if (p && site.why) told(() => site.why(p, getLang())); throw new Error('no draft: ' + r.status); }
  }
  let sample = false;
  if (s?.discussion && memory.get('sample-' + id)) for (const d of s.discussion) { const i = link.state().items.find((x) => x.key === d.item && x.closed_at); if (i && !out.has(i.id)) { out.set(i.id, { id: i.id, th: d.th, en: d.en }); sample = true; } }
  const word = sample ? 'sa.draft' : out.size || summaryOn() || !await spokenHere(id) ? '' : 'sa.noDraft';
  if (out.size) memory.set('draft-' + id, word);
  told(word);
  return [...out.values()];
};
/** The part writes one line under the draft button. Where our draft comes from is said there instead. */
function truth(el, first) {
  let word = first;
  const put = () => { const n = el.querySelector('[data-note]'), text = typeof word === 'function' ? word() : word && t(word); if (n && text && !n.hidden && n.textContent !== text) n.textContent = text; };
  const eye = new MutationObserver(put); eye.observe(el, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'], characterData: true });
  return { say(w) { word = w; put(); }, stop: () => eye.disconnect() };
}
async function one(el, id, query) {
  try { const { meetings } = await api('GET', '/shareholders'); if (!meetings.some((m) => m.id === id)) throw Object.assign(new Error('gone'), { status: 404 }); }
  catch (e) { if (e.status !== 404) throw e; el.innerHTML = `<div class="narrow gone"><h1>${t('sh.gone')}</h1><p><a class="btn" href="#/shareholders">${t('sh.back')}</a></p></div>`; return; }
  const note = truth(el, memory.get('draft-' + id)), link = await lineTo(id);
  await mount('sh', 'meetingPage', el, { link, face: faceIn(id), personalLink: personalLink(id), tab: query.get('tab') || '', onTab: (k) => history.replaceState(null, '', `#/shareholders/${id}?tab=${k}`),
    onJoin: () => go('meet/' + id), onBack: () => go('shareholders'), onGone: () => api('DELETE', '/shareholders/' + id), draft: drafter(id, link, note.say), logo: false });
  return Object.assign(() => note.stop(), { relang() {} });
}
export const holdersPage = (el, id, query) => (id === 'new' ? create(el) : id ? one(el, id, query) : list(el));
