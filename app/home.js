// The start: what this is in one sentence, and two doors.
import { t } from './words.js';
import { esc, icon } from './ui.js';
import { roomSample, samples, summaryOn } from './site.js';

const seat = (f) => `<i><img src="img/faces/${f}.svg" alt=""></i>`;
/** A few real words of the sample, so the picture shows what the page does. */
const said = () => (samples()[0] || roomSample())?.lines.slice(0, 3).map((l) => l.text) || [];

export function homePage(el) {
  const door = (to, cls, art, h, p, go) => `<a class="door ${cls}" href="#/${to}"><div class="art" aria-hidden="true">${art}</div><div class="door-say"><h2>${t(h)}</h2><p>${t(p)}</p><span class="door-go">${t(go)}${icon('arrow', 18)}</span></div></a>`;
  const table = `<div class="mini-table"><p>${seat('kamonwan')}${seat('wichai')}${seat('nattaya')}</p><div><section><small>${t('art.item')}</small><b>${t('art.title')}</b><span>${t('art.for')}<u><s class="most"></s></u></span><span>${t('art.against')}<u><s class="least"></s></u></span></section></div><p>${seat('daniel')}${seat('suda')}${seat('mei')}</p></div>`;
  const lines = `<div class="mini-words"><div class="mini-meter">${icon('mic', 22)}${[5, 9, 14, 22, 12, 18, 26, 16, 9, 20, 13, 7, 15, 10, 5].map((h) => `<i class="h${h}"></i>`).join('')}</div>${said().map((x) => `<p lang="${/[\u0E00-\u0E7F]/.test(x) ? 'th' : 'en'}">${esc(x)}</p>`).join('')}</div>`;
  el.innerHTML = `<div class="wide home"><h1>${t('home.h')}</h1><p class="home-p">${t(summaryOn() ? 'home.pOn' : 'home.p')} <a href="#/about">${t('foot.about')}</a></p>
    <div class="doors">${door('shareholders', 'door-sh', table, 'nav.holders', 'home.sh', 'home.shGo')}${door('transcript', 'door-ai', lines, 'nav.speech', 'home.ai', 'home.aiGo')}</div></div>`;
}
