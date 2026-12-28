// The papers of a shareholders' meeting: notice, proxy form, minutes and vote results, on letterhead, in Thai or English, as PDF.
// Any sentence can be changed before printing. Counts, quorum and results come from the record and cannot: the browser sends only words.
import { AGM } from '../../parts/holders/words.js';

export const KINDS = ['notice', 'proxy', 'minutes', 'results'];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const t = (key, vars, L) => (AGM[L][key] ?? AGM.en[key] ?? key).replace(/\{(\w+)\}/g, (_, k) => vars?.[k] ?? '');
const num = (n) => Number(n || 0).toLocaleString('en-US');
/** A percentage cut, not rounded, so 74.999 % never reads as 75 %. */
const pct = (n, base, d = 2) => { if (!base) return (0).toFixed(d); const k = 10 ** d; return (Math.floor((n * 100 * k) / base) / k).toFixed(d); };
const loc = (L) => (L === 'th' ? 'th-TH' : 'en-GB');
const dates = (timeZone) => {
  const fmt = (at, o, L) => new Intl.DateTimeFormat(loc(L), { timeZone, ...o }).format(new Date(at));
  return { longDate: (at, L) => fmt(at, { day: 'numeric', month: 'long', year: 'numeric' }, L), clock: (at, L) => fmt(at, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }, L) };
};

const letterhead = (s, { meta = '' } = {}) => `<header class="r-lh">${s.logo ? '<img alt="" data-logo>' : ''}<div class="r-org"><b>${esc(s.org || ' ')}</b>${String(s.address || '').split('\n').filter((l) => l.trim()).map((l) => `<span>${esc(l)}</span>`).join('')}</div>${meta ? `<div class="r-docmeta">${meta}</div>` : ''}</header>`;
const signature = (label, name, role) => `<div class="r-sig"><span class="r-sig-l">${esc(label)}</span><span class="r-line"></span><b>${esc(name || ' ')}</b>${role ? `<span class="r-role">${esc(role)}</span>` : ''}</div>`;

/** { title, file, foot, html } of one paper. */
export function paper(kind, state, s, live) {
  const w = words(state, s), title = t('agm.d.' + kind, {}, s.lang), clean = `${title} ${w.no.replace('/', '-')} ${w.company}`.normalize('NFC').replace(/[\\/:*?"<>|\p{Cc}\p{Cf}]+/gu, ' ').replace(/\s+/g, ' ').replace(/^[. ]+|[. ]+$/g, '');
  const d = defaults(kind, state, s);
  return { title, file: `${[...clean].slice(0, 120).join('')}.pdf`, foot: t('agd.foot', w, s.lang), signer: d.signer, signRole: d.role, html: docBody(kind, state, s, live) };
}

// ---------------------------------------------------------------- printing: a Chrome or Edge on this computer, which shapes Thai correctly
export const FONTS = [['Figtree', 'figtree-latin-ext.woff2', 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF'],
  ['Figtree', 'figtree-latin.woff2', 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD'],
  ['Noto Sans Thai', 'noto-sans-thai-thai.woff2', 'U+02D7,U+0303,U+0331,U+0E01-0E5B,U+200C-200D,U+25CC']];
const styles = () => '';
// Text for a CSS string. "<" is written as a code, so a name can never end the style block and start something else.
const css = (x) => '"' + String(x).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/</g, '\\3c ').replace(/[\n\r]+/g, ' ') + '"';

export const paperPage = (p, lang, logo, style = styles()) => `<!DOCTYPE html><html lang="${lang}"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; font-src data:; img-src data:"><title>${esc(p.title)}</title><style>
${style}
@page { size: A4; margin: 16mm 18mm 18mm; font: 400 7.5pt/1.4 "Figtree", "Noto Sans Thai", sans-serif; color: #6B7280;
  @bottom-left { content: ${css(p.foot)}; vertical-align: top; padding-top: 5mm; } @bottom-right { content: counter(page) " / " counter(pages); vertical-align: top; padding-top: 5mm; } }
body { margin: 0; background: #fff; }
body .dmsh-paper { width: auto; min-height: 0; padding: 0; }
</style></head><body><article class="dmsh-paper" lang="${lang}">${p.html.replace('<img alt="" data-logo>', () => (logo ? `<img alt="" src="data:image/png;base64,${logo.toString('base64')}">` : ''))}</article></body></html>`;

export const print = async () => { throw Object.assign(new Error('Printed by the page.'), { code: 'no-browser' }); };

// ---------------------------------------------------------------- what is on the paper
const pickL = (o, k, L) => (L === 'th' ? o[k + '_th'] || o[k + '_en'] : o[k + '_en'] || o[k + '_th']) || '';

/** The names, number, dates and place every paper repeats. */
function words(st, s) {
  const { longDate, clock } = dates(s.timeZone);
  const a = st.agm, L = s.lang, y = Number(a.date.slice(0, 4)) + (L === 'th' ? 543 : 0), address = pickL(a, 'address', L);
  return { company: pickL(a, 'company', L), kind: t('agd.kind.' + a.kind, {}, L), no: t('agd.no', { n: a.number, y }, L), date: longDate(st.meeting.start, L), time: clock(st.meeting.start, L),
    place: [address ? t('agd.atOffice', { place: address }, L) : '', a.online ? t('agd.online', {}, L) : ''].filter(Boolean).join(' ') };
}
function defaults(kind, st, s) {
  const chair = pickL(st.agm, 'chair', s.lang);
  return kind === 'notice' ? { signer: chair, role: t('agd.signDirector', {}, s.lang) } : { signer: chair, role: t('agd.signChair', {}, s.lang) };
}

/** One paper's content. `live` makes its sentences editable on screen. */
function docBody(kind, st, s, live) {
  const { longDate, clock } = dates(s.timeZone), { edits } = s;
  const L = s.lang, a = st.agm, w = words(st, s);
  // "… Co., Ltd." at the end of a sentence already has its full stop. Dotted lines to write on stay as they are.
  const T = (k, v) => t(k, { ...w, ...v }, L).replace(/([^.])\.\.(?!\.)/g, '$1.');
  // The secretary's name in the language of the paper, when the list of directors and officers has it.
  const sec = st.board?.find((x) => x.role === 'secretary'), secretary = (sec && pickL(sec, 'name', L)) || a.secretary;
  // An editable sentence: the reader's own words if they changed it, otherwise the standard wording.
  // With no text it prints nothing; on screen a hint shows where to write.
  const E = (key, text, tag = 'p', cls = '', hint = '') => { const v = edits[key] ?? text; return !live && !v ? '' : `<${tag} class="${cls}${live ? ' e' : ''}"${live ? ` contenteditable="plaintext-only" data-e="${key}" spellcheck="false"${hint ? ` data-hint="${esc(hint)}"` : ''}` : ''}>${esc(v)}</${tag}>`; };
  const name = (h) => pickL(h, 'name', L), holder = (id) => st.holders.find((h) => h.id === id);
  const d = defaults(kind, st, s), signer = s.signer || d.signer, role = s.signRole || d.role;
  const head = letterhead({ logo: s.logo, org: w.company, address: [pickL(a, 'address', L), a.reg_no ? `${T('agm.co.reg')} ${a.reg_no}` : ''].filter(Boolean).join('\n') },
    { meta: (kind === 'minutes' || kind === 'results') && a.status !== 'closed' ? `<div><b>${esc(T('agd.draft'))}</b></div>` : kind === 'proxy' ? `<div class="r-stamp">${esc(T('agd.stamp'))}</div>` : '' });
  const heading = (i) => `<h2><span class="r-no">${esc(T('agd.item', { n: i.seq }))}</span>${live ? E(`h${i.id}`, pickL(i, 'title', L), 'span') : esc(edits[`h${i.id}`] ?? pickL(i, 'title', L))}</h2>`;
  const pub = a.type === 'public';
  const rule = (i) => (pub && i.election && !a.elect_simple ? T('agd.res.electPublic') : i.threshold === 'majority' && pub ? T('agd.resMajPublic') : T('agd.res.' + i.threshold));

  const table = (i) => {
    const r = i.result;
    const rows = ['for', 'against', 'abstain', 'void', 'none'].filter((c) => c !== 'none' || r.votes.none).map((c) => {
      const counted = r.threshold !== 'majority' || c === 'for' || c === 'against';
      return `<tr><td>${esc(T('agm.v.' + c))}</td><td class="num">${num(r.votes[c])}</td><td class="num">${counted ? pct(r.votes[c], r.base, 4) : '–'}</td></tr>`;
    }).join('');
    return `<table class="r-table"><thead><tr><th>${esc(T('agd.vote'))}</th><th class="num">${esc(T('agd.votes'))}</th><th class="num">${esc(T('agd.pct'))}</th></tr></thead><tbody>${rows}</tbody>
      <tfoot><tr><td>${esc(T('agd.base'))}</td><td class="num">${num(r.base)}</td><td></td></tr><tr class="sub"><td>${esc(T('agd.need'))}</td><td class="num">${num(r.need)}</td><td></td></tr></tfoot></table>`;
  };
  // How votes counted in general; an item decided by a poll that shareholders asked for says so itself.
  const general = pub ? 'poll' : a.method;
  const outcome = (i) => {
    const r = i.result;
    if (!r) return i.threshold === 'ack' ? (i.status === 'closed' ? E(`o${i.id}`, i.key === 'other' ? T('agd.noOther') : T('agd.noted')) : '') : `<p>${esc(T(closed ? 'agd.noVote' : 'agd.notYet'))}</p>`;
    return `<p class="r-result"><b>${esc(T('agd.resolved'))}</b> ${esc(r.unanimous ? T('agd.unanimous') : T(r.passed ? 'agd.pass' : 'agd.fail', { rule: T('agd.rule.' + r.threshold) }))}</p>
      ${r.method !== general && i.threshold !== 'removal' ? `<p>${esc(T('agd.itemPoll'))}</p>` : ''}
      ${r.casting ? `<p>${esc(T(r.casting === 'for' ? 'agd.castingFor' : 'agd.castingAgainst'))}</p>` : ''}${table(i)}
      ${r.shares ? `<p>${esc('for' in r.shares ? T('agd.removalShares', { for: num(r.shares.for), base: num(r.shares.base), need: num(r.shares.need) }) : T('agd.removalSharesSecret', { need: num(r.shares.need), base: num(r.shares.base) }))}</p>` : ''}
      <p class="r-small">${esc(T('agd.note.' + r.threshold))}${r.threshold === 'special' && r.barred.some((b) => b.reason === 'interest') ? ` ${esc(T('agd.note.interest'))}` : ''}</p>
      ${r.barred.map((b) => `<p class="r-small">${esc(T('agd.barred.' + b.reason, { name: holder(b.id) ? name(holder(b.id)) : '', votes: num(b.votes) }))}</p>`).join('')}`;
  };

  // Who was there when the meeting opened. Later arrivals and departures are in the annex.
  const q = a.opening || st.quorum, opened = a.opened_at || st.meeting.start, closed = a.closed_at;
  const facts = () => `<table class="r-facts"><tr><th>${esc(T('agd.held'))}</th><td>${esc(longDate(opened, L))} · ${clock(opened, L)}${closed ? `–${clock(closed, L)}` : ''}</td></tr>
      <tr><th>${esc(T('agd.place'))}</th><td>${E('place', w.place, 'span')}</td></tr><tr><th>${esc(T('agd.chair'))}</th><td>${E('chair', pickL(a, 'chair', L), 'span')}</td></tr><tr><th>${esc(T('agd.secretary'))}</th><td>${E('sec', secretary || s.counter, 'span')}</td></tr></table>`;
  // Somebody who had gone again before the meeting opened was not at it.
  const came = st.holders.filter((h) => h.mode || (h.last_mode && !(a.opened_at && h.left_at && h.left_at < a.opened_at))), valid = (h) => how(h) !== 'proxy' || h.proxy_deposited, how = (h) => h.mode || h.last_mode;
  // An electronic meeting's minutes state how people were identified and whether it was recorded, gaps included.
  const electronic = () => {
    if (!a.online || !came.length) return '';
    const missing = came.filter((h) => !h.id_check), checks = [...new Set(came.filter((h) => h.id_check).map((h) => T('agm.id.' + h.id_check)))].join(', ');
    return E('recorded', [T('agd.em.held'), missing.length ? T('agd.em.idGap', { names: missing.map(name).join(', ') }) : T('agd.em.id', { checks }),
      T(a.secret ? 'agd.em.secret' : a.recorded ? 'agd.em.recorded' : 'agd.em.notRecorded'), T('agd.em.log')].join(' '));
  };
  const attendance = () => (!a.opening ? `<h2 class="plain">${esc(T('agd.attendance'))}</h2><p>${esc(T('agd.notOpened'))}</p>${electronic()}` : `<h2 class="plain">${esc(T('agd.attendance'))}</h2>
      <p>${esc(T('agd.attText', { holders: num(q.holders), self: num(q.self), proxy: num(q.proxy), shares: num(q.shares), total: num(q.total), pct: pct(q.shares, q.total, 4) }))} ${esc(T(q.recalled ? 'agd.quorumRecalled' : q.met ? 'agd.quorumText' : 'agd.quorumNone', { time: clock(opened, L) }))}</p>
      <p>${esc(T(a.method === 'hands' ? 'agd.count.hands' : a.type === 'private' && a.poll_basis === 'articles' ? 'agd.count.poll.articles' : a.type === 'private' && a.poll_basis === 'request' ? 'agd.count.poll.request' : 'agd.count.poll', { by: a.poll_by }))}</p>
      ${electronic()}`);
  const annex = () => `<section class="r-annex"><h2 class="plain">${esc(T('agd.annex'))}</h2><table class="r-table"><thead><tr><th>${esc(T('agm.h.name'))}</th><th>${esc(T('agd.how'))}</th><th class="num">${esc(T('agd.sharesCount'))}</th></tr></thead>
      <tbody>${came.map((h) => `<tr><td>${esc(name(h))}</td><td>${esc([how(h) === 'proxy' ? T('agm.h.proxyOf', { name: h.proxy_name }) : T('agm.h.self'), how(h) === 'proxy' && !h.proxy_deposited ? T('agm.h.noform') : '',
        a.opened_at && h.came_at > a.opened_at ? T('agd.cameAt', { time: clock(h.came_at, L) }) : '', h.left_at && !h.mode ? T('agd.leftAt', { time: clock(h.left_at, L) }) : ''].filter(Boolean).join(' · '))}</td><td class="num">${num(h.shares)}</td></tr>`).join('')}</tbody>
      <tfoot><tr><td>${esc(T('agd.total'))}</td><td></td><td class="num">${num(came.filter(valid).reduce((n, h) => n + h.shares, 0))}</td></tr></tfoot></table></section>`;

  // Open votes are recorded by name; a secret vote shows only its totals.
  const byName = () => {
    const list = st.items.filter((i) => i.ballots);
    if (!list.length) return '';
    // Blank: the shareholder was not in the meeting for that vote.
    const mark = (i, h) => (i.result.barred.some((x) => x.id === h.id) ? '–' : i.result.voters?.includes(h.id) ? T('agd.v.' + (i.ballots[h.id] || 'none')) : '');
    return `<section class="r-annex"><h2 class="plain">${esc(T('agd.byName'))}</h2><table class="r-table r-names"><thead><tr><th>${esc(T('agm.h.name'))}</th><th class="num">${esc(T('agd.votes'))}</th>${list.map((i) => `<th>${esc(T('agd.item', { n: i.seq }))}</th>`).join('')}</tr></thead>
      <tbody>${came.map((h) => `<tr><td>${esc(name(h))}</td><td class="num">${num(general === 'hands' ? 1 : h.shares)}</td>${list.map((i) => `<td>${esc(mark(i, h))}</td>`).join('')}</tr>`).join('')}</tbody></table><p class="r-small">${esc(T('agd.byNameKey'))}</p></section>`;
  };

  if (kind === 'notice') {
    const enc = [...(a.kind === 'ordinary' ? [T('agd.encAccounts'), ...(pub ? [T('agd.encReport')] : [])] : []), T(pub ? 'agd.encProxyPub' : 'agd.encProxy')];
    // A public company's notice marks each matter and gives the board's opinion on it (PLCA 101).
    const board = (i) => (pub && i.key !== 'other' ? `<p class="r-small">${esc(T('agd.for.' + (i.threshold === 'ack' ? 'ack' : 'approve')))}</p>${E(`b${i.id}`, T(i.threshold === 'ack' ? 'agd.boardAck' : 'agd.boardApprove'))}` : '');
    return `${head}<h1>${esc(T('agd.notice'))}</h1>
      <p class="r-right">${esc(T('agd.date'))} ${E('date', a.notice_on ? longDate(a.notice_on + 'T12:00:00+07:00', L) : '....................', 'span')}</p>
      <table class="r-letter"><tr><th>${esc(T('agd.subject'))}</th><td>${E('subject', T('agd.subjectText'), 'span')}</td></tr><tr><th>${esc(T('agd.to'))}</th><td>${E('to', T('agd.toText'), 'span')}</td></tr>
        <tr><th>${esc(T('agd.enc'))}</th><td><ol>${enc.map((x, n) => `<li>${E('enc' + n, x, 'span')}</li>`).join('')}</ol></td></tr></table>
      ${E('body', T('agd.noticeBody'), 'p', 'r-indent')}
      ${a.online ? E('how', T('agd.noticeOnline', { link: s.link || '....................', backup: a.backup || '....................' }), 'p', 'r-indent') : ''}
      ${st.items.map((i) => `<section class="r-item">${heading(i)}${pickL(i, 'detail', L) || edits[`d${i.id}`] ? E(`d${i.id}`, pickL(i, 'detail', L)) : ''}${i.key === 'other' ? '' : `${board(i)}<p class="r-small">${esc(rule(i))}</p>`}</section>`).join('')}
      ${E('end', T(pub ? 'agd.noticeEndPub' : 'agd.noticeEnd'), 'p', 'r-indent')}
      <div class="r-sign one"><div>${E('faithfully', T('agd.faithfully'), 'p', 'r-center')}${signature('', signer ? `(${signer})` : '', role, 'signer')}</div></div>${pub ? `<p class="r-small">${esc(T('agd.copyTo'))}</p>` : ''}`;
  }
  if (kind === 'proxy') {
    const h = holder(Number(s.holder)), dots = '........................................................';
    const vote = st.items.filter((i) => i.threshold !== 'ack');
    return `${head}<h1 class="center">${esc(T('agd.proxy'))}</h1><p class="r-center">${esc(T('agd.proxyFor'))}</p>
      <p class="r-right">${esc(T('agd.madeAt'))} ${E('at', '....................................', 'span')}<br>${esc(T('agd.date'))} ${E('on', '....................................', 'span')}</p>
      ${E('pa' + (h ? `${h.id}s${h.shares}` : ''), T('agd.proxy1', { name: h ? name(h) : dots, shares: h ? num(h.shares) : '....................' }), 'p', 'r-indent')}
      ${E('pb' + (h ? h.id : ''), T('agd.proxy2', { name: h?.mode === 'proxy' && h.proxy_name ? h.proxy_name : dots }), 'p', 'r-indent')}
      <p class="r-indent">${esc(T('agd.proxy3'))}</p>
      <table class="r-table r-box"><thead><tr><th>${esc(T('agd.item2'))}</th><th>${esc(T('agm.v.for'))}</th><th>${esc(T('agm.v.against'))}</th><th>${esc(T('agm.v.abstain'))}</th></tr></thead>
        <tbody>${vote.map((i) => `<tr><td><b>${esc(T('agd.item', { n: i.seq }))}</b> ${esc(edits[`h${i.id}`] ?? pickL(i, 'title', L))}</td><td><i></i></td><td><i></i></td><td><i></i></td></tr>`).join('')}</tbody></table>
      ${E('p4', T('agd.proxy4'), 'p', 'r-indent')}
      <div class="r-sign">${['agd.grantor', 'agd.holderProxy'].map((k, n) => signature(T(k), `(${n === 0 && h ? name(h) : n === 1 && h?.mode === 'proxy' ? h.proxy_name : '........................................'})`, '', 'signer')).join('')}</div>
      <p class="r-small r-note">${esc(T('agd.proxyNote'))}</p>`;
  }
  if (kind === 'minutes') {
    return `${head}<h1 class="center">${esc(T('agd.minutes'))}</h1>${facts()}${attendance()}
      ${st.items.map((i) => `<section class="r-item">${heading(i)}${pickL(i, 'detail', L) || edits[`d${i.id}`] ? E(`d${i.id}`, pickL(i, 'detail', L)) : ''}${i.key === 'other' ? '' : E(`q${i.id}`, pickL(i, 'talk', L), 'p', '', T('agd.discussHint'))}${outcome(i)}</section>`).join('')}
      ${closed ? E('closed', T('agd.closed', { time: clock(closed, L) }), 'p', 'r-indent') : ''}
      <div class="r-sign">${signature('', signer ? `(${signer})` : '', role, 'signer')}${signature('', `(${edits.sec ?? (secretary || s.counter)})`, T('agd.signSec'), 'sec')}</div>${annex()}`;
  }
  // Vote results: the counts first, then what happened and when.
  const logLine = (l) => { const v = { ...l.vars, by: L === 'th' ? l.vars.by : l.vars.by_en || l.vars.by, name: L === 'th' ? l.vars.th || l.vars.en : l.vars.en || l.vars.th, check: T('agm.id.' + (l.vars.check || 'none')) }; for (const k of ['shares', 'total']) if (k in v) v[k] = num(v[k]); return t('agm.log.' + l.kind, v, L); };
  return `${head}<h1 class="center">${esc(T('agd.results'))}</h1>${facts()}${attendance()}
    <table class="r-table r-sum"><thead><tr><th>${esc(T('agd.item2'))}</th><th class="num">${esc(T('agm.v.for'))}</th><th class="num">${esc(T('agm.v.against'))}</th><th class="num">${esc(T('agm.v.abstain'))}</th><th>${esc(T('agd.result'))}</th></tr></thead>
      <tbody>${st.items.map((i) => `<tr><td><b>${i.seq}.</b> ${esc(pickL(i, 'title', L))}</td>${i.result ? ['for', 'against', 'abstain'].map((c) => `<td class="num">${num(i.result.votes[c])}</td>`).join('') : '<td class="num">–</td><td class="num">–</td><td class="num">–</td>'}<td>${esc(i.result ? T(i.result.passed ? 'agm.v.passed' : 'agm.v.failed') : i.status === 'closed' ? T('agm.v.notedDone') : '–')}</td></tr>`).join('')}</tbody></table>
    ${st.items.filter((i) => i.result).map((i) => `<section class="r-item">${heading(i)}${outcome(i)}</section>`).join('')}
    <div class="r-sign">${signature('', signer ? `(${signer})` : '', T('agd.signChair'), 'signer')}${signature('', `(${s.counter})`, T('agd.signCounter'), 'counter')}</div>
    ${byName()}
    <section class="r-annex"><h2 class="plain">${esc(T('agd.recordHead'))}</h2><table class="r-table r-log"><tbody>${st.log.map((l) => `<tr><td class="num">${clock(l.at, L)}</td><td>${esc(logLine(l))}</td></tr>`).join('')}</tbody></table>
      ${a.seal ? `<p class="r-small">${esc(T('agd.seal'))} <span class="r-seal">${esc(a.seal)}</span></p>` : ''}</section>`;
}
