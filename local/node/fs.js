// Files, for the one thing that the AI part keeps outside its store: a recording that still has to be written down. They are Blobs in this browser.
import { Buffer } from './buffer.js';

let cabinet = { get: () => null, names: () => [], put: async () => {}, remove: async () => {} };
/** Where the files are: { get(path) -> Blob, names() -> [path], put(path, Blob), remove(path) }. */
export const useFiles = (c) => { cabinet = c; };
export const blobAt = (path) => cabinet.get(path);

export const existsSync = (p) => !!cabinet.get(p);
export const readdirSync = (dir) => { const d = dir.replace(/\/*$/, '/'); return cabinet.names().filter((n) => n.startsWith(d)).map((n) => n.slice(d.length)); };
export function createWriteStream(path) {
  let parts = [], size = 0;
  // Every eight megabytes become one Blob, which the browser may move out of the memory.
  return { path, closed: false, write(c) { parts.push(new Uint8Array(c)); if ((size += c.length) > 8e6) { parts = [new Blob(parts)]; size = 0; } return true; }, async finish() { await cabinet.put(path, new Blob(parts)); parts = []; this.closed = true; }, destroy() { parts = []; this.closed = true; }, once() { return this; } };
}
export const mkdir = async () => {};
export const rm = async (path) => { await cabinet.remove(path); };
export async function readFile(path) { const b = cabinet.get(path); if (!b) throw Object.assign(new Error('There is no file ' + path), { code: 'ENOENT' }); return Buffer.from(await b.arrayBuffer()); }
