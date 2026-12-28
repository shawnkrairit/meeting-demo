// Small questions about the record that need no database: is a vote running, is it secret, who sits at the head of the table.
import { Buffer } from '../../local/node/buffer.js';
import { timingSafeEqual } from '../../local/node/crypto.js';
import { plainName } from './rules.js';

export const ROLES = ['chair', 'director', 'secretary', 'auditor', 'adviser'];
export const same = (a, b) => { const x = Buffer.from(String(a ?? '')), y = Buffer.from(String(b ?? '')); return x.length === y.length && x.length > 0 && timingSafeEqual(x, y); };
export const running = (i) => i.status === 'open' || i.status === 'tied';
export const voting = (i) => running(i) || !!i.result;
/** Who has a special interest in an item: the numbers of those shareholders. An item that was added together with them used to be written with the list in quotes
    ("[12]" as a text): read as a text, shareholders 1 and 2 were barred as well. */
export const interested = (text) => { const l = JSON.parse(text || '[]'); return typeof l === 'string' ? JSON.parse(l) : l; };
/** Votes nobody may see by name: a secret vote, or a poll that shareholders of a private company asked for (CCC 1190). */
export const isSecretVote = (a, i = null) => !!a.secret_vote || i?.method === 'poll' || (a.type === 'private' && a.method === 'poll' && a.poll_basis === 'request');

/** The people at the head of the table. The chair and the secretary are also named in the minutes, so those names come first. */
export function boardOf(a, holders = []) {
  let list = JSON.parse(a.board || '[]');
  const is = (x, ...names) => names.map(plainName).filter(Boolean).some((n) => [x.name_th, x.name_en].map(plainName).includes(n));
  if (a.chair_th || a.chair_en) list = [{ role: 'chair', name_th: a.chair_th, name_en: a.chair_en }, ...list.filter((x) => x.role !== 'chair')];
  return list.map((x) => ({ ...x, holder_id: holders.find((h) => is(x, h.name_th, h.name_en))?.id ?? null }));
}
