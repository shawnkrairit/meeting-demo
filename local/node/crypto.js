// The part of node:crypto that the server code uses, for a browser: SHA-256 at once (the browser's own is only there to wait for), HMAC, chance.
import { Buffer } from './buffer.js';

/** The constants of SHA-256: the first bits of the roots of the first primes. */
const primes = []; for (let n = 2; primes.length < 64; n++) if (primes.every((p) => n % p)) primes.push(n);
const bits = (x) => Math.floor((x - Math.floor(x)) * 2 ** 32) | 0, K = Int32Array.from(primes, (p) => bits(Math.cbrt(p))), H = Int32Array.from(primes.slice(0, 8), (p) => bits(Math.sqrt(p)));

export function sha256(data) {
  const b = typeof data === 'string' ? Buffer.from(data) : data, whole = new Uint8Array(((b.length + 8) >> 6) * 64 + 64), v = new DataView(whole.buffer), h = Int32Array.from(H), w = new Int32Array(64);
  whole.set(b); whole[b.length] = 0x80;
  v.setUint32(whole.length - 8, Math.floor(b.length / 2 ** 29)); v.setUint32(whole.length - 4, (b.length * 8) >>> 0);
  for (let at = 0; at < whole.length; at += 64) {
    for (let i = 0; i < 16; i++) w[i] = v.getInt32(at + i * 4);
    for (let i = 16; i < 64; i++) {
      const x = w[i - 15], y = w[i - 2];
      w[i] = (w[i - 16] + w[i - 7] + (((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3)) + (((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10))) | 0;
    }
    let [a, c, d, e, f, g, i2, j] = h;      // the eight words of the state
    for (let i = 0; i < 64; i++) {
      const t1 = (j + (((f >>> 6) | (f << 26)) ^ ((f >>> 11) | (f << 21)) ^ ((f >>> 25) | (f << 7))) + ((f & g) ^ (~f & i2)) + K[i] + w[i]) | 0;
      const t2 = ((((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10))) + ((a & c) ^ (a & d) ^ (c & d))) | 0;
      j = i2; i2 = g; g = f; f = (e + t1) | 0; e = d; d = c; c = a; a = (t1 + t2) | 0;
    }
    [a, c, d, e, f, g, i2, j].forEach((x, i) => { h[i] = (h[i] + x) | 0; });
  }
  const out = Buffer.alloc(32); h.forEach((x, i) => out.view.setInt32(i * 4, x)); return out;
}
/** Collects what it is given and works it out at the end. */
const later = (work) => { const parts = []; return { update(x) { parts.push(typeof x === 'string' ? Buffer.from(x) : x); return this; }, digest(kind) { const d = work(Buffer.concat(parts)); return kind ? d.toString(kind) : d; } }; };
export const createHash = (name) => { if (name !== 'sha256') throw new Error(`No ${name} here.`); return later(sha256); };
export function createHmac(name, secret) {
  if (name !== 'sha256') throw new Error(`No ${name} here.`);
  let key = typeof secret === 'string' ? Buffer.from(secret) : secret; if (key.length > 64) key = sha256(key);
  const pad = (x) => Buffer.from(Uint8Array.from({ length: 64 }, (_, i) => (key[i] || 0) ^ x));
  return later((data) => sha256(Buffer.concat([pad(0x5c), sha256(Buffer.concat([pad(0x36), data]))])));
}
export function timingSafeEqual(a, b) { if (a.length !== b.length) throw new RangeError('Not the same length.'); let d = 0; for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i]; return d === 0; }
export const randomBytes = (n) => { const b = Buffer.alloc(n); crypto.getRandomValues(b); return b; };
export const randomUUID = () => { const b = randomBytes(16); b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128; const h = b.toString('hex'); return [h.slice(0, 8), h.slice(8, 12), h.slice(12, 16), h.slice(16, 20), h.slice(20)].join('-'); };
