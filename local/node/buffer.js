// The small part of Node's Buffer that the server code uses, for a browser. The build puts it in place of the real one.
const utf8 = new TextEncoder(), text = new TextDecoder('utf-8', { ignoreBOM: true });
const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789', HEX = '0123456789abcdef';
const to64 = (b, extra, pad) => {
  const c = A + extra; let out = '';
  for (let i = 0; i < b.length; i += 3) { const n = (b[i] << 16) | ((b[i + 1] || 0) << 8) | (b[i + 2] || 0), left = b.length - i; out += c[n >> 18] + c[(n >> 12) & 63] + (left > 1 ? c[(n >> 6) & 63] : pad) + (left > 2 ? c[n & 63] : pad); }
  return out;
};
const from64 = (s) => {
  const out = []; let n = 0, bits = 0;
  for (const ch of s) {
    if (ch === '=') break;
    const v = ch === '-' || ch === '+' ? 62 : ch === '_' || ch === '/' ? 63 : A.indexOf(ch);
    if (v < 0) continue;
    n = (n << 6) | v; bits += 6;
    if (bits >= 8) { bits -= 8; out.push((n >> bits) & 255); n &= (1 << bits) - 1; }
  }
  return out;
};

export class Buffer extends Uint8Array {
  static from(x, kind) {
    if (typeof x === 'string') {
      const b = kind === 'base64' || kind === 'base64url' ? from64(x) : kind === 'hex' ? (x.match(/[0-9a-f]{2}/gi) || []).map((h) => parseInt(h, 16)) : kind === 'latin1' ? [...x].map((c) => c.charCodeAt(0) & 255) : utf8.encode(x);
      const out = new Buffer(b.length); out.set(b); return out;
    }
    if (x instanceof ArrayBuffer) return new Buffer(x);
    const out = new Buffer(x.length); out.set(x); return out;
  }
  static alloc(n) { return new Buffer(n); }
  static isBuffer(x) { return x instanceof Buffer; }
  static byteLength(x) { return typeof x === 'string' ? utf8.encode(x).length : x.byteLength; }
  static concat(list) { const out = new Buffer(list.reduce((n, x) => n + x.length, 0)); let at = 0; for (const x of list) { out.set(x, at); at += x.length; } return out; }
  get view() { return new DataView(this.buffer, this.byteOffset, this.byteLength); }
  toString(kind = 'utf8', from = 0, to = this.length) {
    const b = from || to !== this.length ? this.subarray(from, to) : this;
    if (kind === 'base64') return to64(b, '+/', '=');
    if (kind === 'base64url') return to64(b, '-_', '');
    if (kind === 'hex') { let s = ''; for (const x of b) s += HEX[x >> 4] + HEX[x & 15]; return s; }
    if (kind === 'latin1') { let s = ''; for (const x of b) s += String.fromCharCode(x); return s; }
    return text.decode(b);
  }
  write(s, at = 0) { const b = utf8.encode(s); this.set(b, at); return b.length; }
  copy(to, at = 0, from = 0, end = this.length) { to.set(this.subarray(from, end), at); return end - from; }
  equals(x) { return this.length === x.length && this.every((v, i) => v === x[i]); }
  readUInt16LE(at = 0) { return this.view.getUint16(at, true); }
  readUInt32LE(at = 0) { return this.view.getUint32(at, true); }
  readUInt32BE(at = 0) { return this.view.getUint32(at); }
  readInt16LE(at = 0) { return this.view.getInt16(at, true); }
  writeUInt16LE(v, at = 0) { this.view.setUint16(at, v, true); return at + 2; }
  writeUInt32LE(v, at = 0) { this.view.setUint32(at, v, true); return at + 4; }
  writeInt16LE(v, at = 0) { this.view.setInt16(at, v, true); return at + 2; }
}
