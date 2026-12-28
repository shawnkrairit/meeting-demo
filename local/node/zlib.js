// node:zlib for the Word files: a zip whose parts are stored, not pressed together. A few kilobytes more, and no wait.
import { Buffer } from './buffer.js';

const table = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
export function crc32(b) { let c = 0xFFFFFFFF; for (const x of b) c = table[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
/** "Deflate" allows blocks that are kept as they are, of up to 65,535 bytes. */
export function deflateRawSync(b) {
  const out = [];
  for (let at = 0; at === 0 || at < b.length; at += 65535) { const n = Math.min(65535, b.length - at), h = Buffer.alloc(5); h[0] = at + n >= b.length ? 1 : 0; h.writeUInt16LE(n, 1); h.writeUInt16LE(~n & 65535, 3); out.push(h, b.subarray(at, at + n)); }
  return Buffer.concat(out);
}
