// Small tools for every page: icons, messages, questions, menus.
import { t } from './words.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Our own icons, one line, on a grid of 24.
const ICONS = {
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>', cam: '<rect x="3" y="6.5" width="12.5" height="11" rx="2.5"/><path d="m15.5 10.8 5.5-3v8.4l-5.5-3"/>',
  file: '<path d="M13.5 3.5H7A1.5 1.5 0 0 0 5.5 5v14A1.5 1.5 0 0 0 7 20.5h10a1.5 1.5 0 0 0 1.5-1.5V8.5zM13.5 3.5v5h5"/><path d="M9 14.8v1.4M12 12.6v5.8M15 14.2v2.6"/>',
  ear: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11"/>', page: '<path d="M7 3.5h10A1.5 1.5 0 0 1 18.5 5v14a1.5 1.5 0 0 1-1.5 1.5H7A1.5 1.5 0 0 1 5.5 19V5A1.5 1.5 0 0 1 7 3.5z"/><path d="M9 8.5h6M9 12h6M9 15.5h3.5"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>', back: '<path d="M19 12H5M11 6l-6 6 6 6"/>', plus: '<path d="M12 5v14M5 12h14"/>', x: '<path d="m6 6 12 12M18 6 6 18"/>', check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>', down: '<path d="m6.5 9.5 5.5 5.5 5.5-5.5"/>',
  window: '<path d="M13.5 4.5h6v6M19.5 4.5 11 13M10 5.5H6A1.5 1.5 0 0 0 4.5 7v11A1.5 1.5 0 0 0 6 19.5h11a1.5 1.5 0 0 0 1.5-1.5v-4"/>', send: '<path d="m4.5 11.8 15-7.3-4.7 15.5-3.3-6.7z"/>', stop: '<rect x="6.5" y="6.5" width="11" height="11" rx="1.5" fill="currentColor"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11.2v5M12 7.8v.1"/>', alert: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v5.2M12 16.1v.1"/>', get: '<path d="M12 4v11M7.5 10.8 12 15.3l4.5-4.5M5 19.5h14"/>', trash: '<path d="M5 7h14M9.5 7V4.5h5V7M7 7l.8 12.5h8.4L17 7M10.3 10.5v5.5M13.7 10.5v5.5"/>', chat: '<path d="M5 5h14v10.5h-7.5L7.5 19v-3.5H5z"/>', talk: '<path d="M4.5 8v8M8.3 5v14M12 9v6M15.7 6.5v11M19.5 10v4"/>'
};
export const icon = (k, size = 20) => `<svg class="ic" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[k]}</svg>`;
export const mark = (size = 30) => `<svg class="mark" viewBox="0 0 32 32" width="${size}" height="${size}" aria-hidden="true"><rect x="2.5" y="11" width="27" height="10" rx="4"/><circle cx="8" cy="5.2" r="2.4"/><circle cx="16" cy="5.2" r="2.4"/><circle cx="24" cy="5.2" r="2.4"/><circle cx="8" cy="26.8" r="2.4"/><circle cx="16" cy="26.8" r="2.4"/><circle cx="24" cy="26.8" r="2.4"/></svg>`;

/** The same two letters for a person everywhere: a Thai name begins with its first consonant. */
export const initials = (name) => String(name || '').trim().split(/\s+/).slice(0, 2).map((w) => [...w].find((c) => /[\p{L}\p{N}]/u.test(c) && !/[เแโใไ]/.test(c)) || '').join('').toUpperCase();

let shelf = null;
export function toast(text) {
  if (!shelf?.isConnected) { shelf = document.createElement('div'); shelf.className = 'toasts'; shelf.setAttribute('role', 'status'); document.body.append(shelf); }
  const el = document.createElement('p'); el.textContent = text; shelf.replaceChildren(el);
  setTimeout(() => el.remove(), 6000);
}

/** A question. Gives the `data-v` of the button that was pressed, or null. */
export function ask({ title, text, buttons }) {
  return new Promise((done) => {
    const d = document.createElement('dialog'), from = document.activeElement;
    d.className = 'ask'; d.setAttribute('aria-labelledby', 'ask-h');
    d.innerHTML = `<h2 id="ask-h">${esc(title)}</h2><p>${esc(text)}</p><div class="row end"><button type="button" class="btn" data-v="">${t('cancel')}</button>${buttons.map((b) => `<button type="button" class="btn ${b.cls || ''}" data-v="${b.v}">${esc(b.label)}</button>`).join('')}</div>`;
    const end = (v) => { d.close(); d.remove(); if (from?.isConnected) from.focus({ preventScroll: true }); done(v || null); };
    d.addEventListener('click', (e) => { if (e.target === d) end(''); const b = e.target.closest('button'); if (b) end(b.dataset.v); });
    d.addEventListener('cancel', (e) => { e.preventDefault(); end(''); });
    document.body.append(d); d.showModal(); d.querySelector('button').focus();
  });
}
export const closeAsk = () => document.querySelectorAll('dialog.ask').forEach((d) => { d.close(); d.remove(); });

let shut = () => {};
export const closeMenu = () => shut();
/** A small menu under a button. */
export function menu(anchor, items) {
  const again = anchor.getAttribute('aria-expanded') === 'true'; shut(); if (again) return;
  const m = document.createElement('div'), r = anchor.getBoundingClientRect();
  m.className = 'menu'; m.setAttribute('role', 'menu');
  m.innerHTML = items.map((x, i) => `<button type="button" role="menuitem" data-i="${i}">${esc(x.label)}</button>`).join('');
  document.body.append(m);
  m.style.left = Math.max(8, Math.min(innerWidth - m.offsetWidth - 8, r.right - m.offsetWidth)) + 'px'; m.style.top = r.bottom + 4 + 'px';
  anchor.setAttribute('aria-expanded', 'true');
  const all = [...m.children], away = (e) => { if (!m.contains(e.target) && !anchor.contains(e.target)) shut(); };
  shut = () => { m.remove(); anchor.setAttribute('aria-expanded', 'false'); document.removeEventListener('pointerdown', away, true); removeEventListener('resize', shut); shut = () => {}; };
  m.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { shut(); anchor.focus({ preventScroll: true }); items[+b.dataset.i].go(); } });
  m.addEventListener('keydown', (e) => { const at = all.indexOf(document.activeElement), step = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (step) { e.preventDefault(); all[(at + step + all.length) % all.length].focus(); } if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); shut(); anchor.focus(); } });
  document.addEventListener('pointerdown', away, true); addEventListener('resize', shut); all[0].focus({ preventScroll: true });
}
export const copy = async (text) => { try { await navigator.clipboard.writeText(text); return true; } catch { return false; } };
