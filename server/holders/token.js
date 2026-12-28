// The pass of each person in a meeting: base64url(JSON).base64url(HMAC-SHA256).
import { Buffer } from '../../local/node/buffer.js';
import { createHmac, timingSafeEqual } from '../../local/node/crypto.js';

const ROLES = ['host', 'guest', 'server'];
const sign = (secret, body) => createHmac('sha256', secret).update(body).digest('base64url');

export function makeToken(secret, { m, u = '', n = '', r = 'guest', exp = Math.floor(Date.now() / 1000) + 3600 }) {
  if (!/^[A-Za-z0-9_-]{1,80}$/.test(m ?? '')) throw new Error('A meeting id may have A-Z, a-z, 0-9, - and _, up to 80 characters.');
  if (!ROLES.includes(r)) throw new Error('The role (r) is host, guest or server.');
  const body = Buffer.from(JSON.stringify({ m: String(m), u: String(u), n: String(n), r, exp })).toString('base64url');
  return `${body}.${sign(secret, body)}`;
}

/** The claims, or a short reason why not: 'no-token', 'bad-token', 'expired'. */
export function readToken(secret, token) {
  if (!token) return 'no-token';
  const [body, sig, more] = String(token).split('.');
  if (!body || !sig || more !== undefined || token.length > 4096) return 'bad-token';
  const want = Buffer.from(sign(secret, body)), got = Buffer.from(sig);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return 'bad-token';
  let c;
  try { c = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')); } catch { return 'bad-token'; }
  if (Number.isSafeInteger(c?.m)) c.m = String(c.m);      // a database key
  if (!c || typeof c.m !== 'string' || !ROLES.includes(c.r) || !Number.isFinite(c.exp)) return 'bad-token';
  if (c.exp * 1000 <= Date.now()) return 'expired';
  return { m: c.m, u: String(c.u ?? '').slice(0, 200), n: String(c.n ?? '').replace(/\s+/g, ' ').trim().slice(0, 200), r: c.r, exp: c.exp };
}
