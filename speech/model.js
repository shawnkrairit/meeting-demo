// The model file: fetched once with progress, kept by this browser for the next visit, and checked against its published fingerprint every time.
// It is kept in parts, so a download that broke off goes on where it stopped, also after a reload.
export const SIZE = 56904080, SHA256 = '7eab7579fcf01491119c088eccef7d009095bb6ff877d77f99d11ffaafef001a';
const PART = 1 << 23, PARTS = Math.ceil(SIZE / PART), KEEP = 'speech-model-' + SHA256.slice(0, 12), STALL = 30000;
const key = (name) => new URL(`/${KEEP}/${name}`, self.location.origin).href, lengthOf = (n) => Math.min(PART, SIZE - n * PART);

/** What can go wrong, in words for the visitor. `code` is one of these names. */
export const REASONS = {
  offline: { en: 'The connection was lost. Try again: it goes on where it stopped.', th: 'การเชื่อมต่อขาดหาย ลองอีกครั้งได้ ระบบจะโหลดต่อจากเดิม' },
  missing: { en: 'The speech model is not on this website right now.', th: 'ขณะนี้ไม่พบไฟล์แบบจำลองเสียงพูดบนเว็บไซต์นี้' },
  damaged: { en: 'The speech model arrived damaged and was not used. Try again.', th: 'ไฟล์แบบจำลองเสียงพูดไม่สมบูรณ์ ระบบจึงไม่ได้ใช้งาน กรุณาลองอีกครั้ง' },
  memory: { en: 'This device does not have enough free memory. Close other tabs or apps, or use a computer.', th: 'หน่วยความจำของอุปกรณ์นี้ไม่พอ กรุณาปิดแท็บหรือแอปอื่น หรือใช้คอมพิวเตอร์' },
  old: { en: 'This browser is too old for the transcript. Update it, or use a current Chrome, Edge, Safari or Firefox.', th: 'เบราว์เซอร์นี้เก่าเกินไปสำหรับการถอดเสียง กรุณาอัปเดต หรือใช้ Chrome, Edge, Safari หรือ Firefox รุ่นปัจจุบัน' },
  insecure: { en: 'The transcript needs an https address.', th: 'การถอดเสียงต้องใช้ผ่านที่อยู่แบบ https' },
  failed: { en: 'The transcript could not be started. Reload the page and try again.', th: 'เริ่มการถอดเสียงไม่สำเร็จ กรุณาโหลดหน้านี้ใหม่แล้วลองอีกครั้ง' },
};
export const problem = (code, message) => Object.assign(new Error(message || REASONS[code]?.en || code), { code });

/** Gives memory back at once instead of when the browser gets round to it. An array over it stays as a name, empty. */
export const release = (buffer) => { if (buffer.transfer) buffer.transfer(0); else structuredClone(buffer, { transfer: [buffer] }); };
const open = async () => { try { return await caches.open(KEEP); } catch { return null; } };          // some private windows keep nothing

/** Is the whole file here already? Not when the last start was cut off: if it was this that closed the page, it must not happen again by itself. */
export async function kept() {
  try {
    if (!(await caches.has(KEEP))) return false;
    const box = await caches.open(KEEP), have = new Set((await box.keys()).map((r) => r.url));
    return !have.has(key('starting')) && Array.from({ length: PARTS }, (_, n) => key(n)).every((k) => have.has(k));
  } catch { return false; }
}
export async function forget() { try { await caches.delete(KEEP); } catch { /* nothing was kept */ } }
/** Written before the heavy part of a start, taken away after it. */
export async function starting(yes) { try { const box = await caches.open(KEEP); await (yes ? box.put(key('starting'), new Response('')) : box.delete(key('starting'))); } catch { /* nothing is kept here */ } }

/** One connection, from byte `got.at` on. Comes back when the file is whole; throws when the connection ends before that. */
async function pull(url, got, moved) {
  const stop = new AbortController();
  let timer;
  const alive = () => { clearTimeout(timer); timer = setTimeout(() => stop.abort(), STALL); };
  try {
    alive();
    const r = await fetch(url, { cache: 'no-store', signal: stop.signal, headers: got.at ? { Range: `bytes=${got.at}-` } : {} });
    if (r.status === 404 || r.status === 410) throw problem('missing', `${url} answered ${r.status}.`);
    if (r.status === 416) throw problem('damaged', 'The file on the website is shorter than the published one.');
    if (!r.ok) throw new Error(`${url} answered ${r.status}.`);
    const part = r.status === 206, size = part ? r.headers.get('content-range')?.match(/^bytes (\d+)-\d+\/(\d+)$/) : null;
    if (part && size && (Number(size[1]) !== got.at || Number(size[2]) !== SIZE)) throw problem('damaged', 'The file on the website is not the published one.');
    if (!part) got.at = 0;                                     // a server that cannot go on in the middle sends everything again
    for (const from = r.body.getReader(); ;) {
      const { done, value } = await from.read();
      if (done) break;
      alive();
      if (got.at + value.length > SIZE) throw problem('damaged', 'The file on the website is longer than the published one.');
      got.bytes.set(value, got.at); got.at += value.length;
      moved();
    }
    if (got.at < SIZE) throw new Error('The connection ended early.');
  } finally { clearTimeout(timer); stop.abort(); }
}

/** The file, whole and checked. `got` holds what is already here between two tries: { bytes, at, saved }. `onProgress(bytes so far)`. */
export async function getModel(url, got, onProgress, { pause = 1500, tries = 4 } = {}) {
  for (let again = false; ; again = true) {
    let box = await open(), early = got.at > 0;
    const writes = [];
    if (!got.bytes) { got.bytes = new Uint8Array(SIZE); got.at = got.saved = 0; }
    while (box && got.at < SIZE && got.at === got.saved * PART) {                                  // what an earlier visit left here
      const here = await box.match(key(got.saved)).catch(() => null), b = here && new Uint8Array(await here.arrayBuffer());
      if (b?.length !== lengthOf(got.saved)) break;
      got.bytes.set(b, got.at); got.at += b.length; got.saved++; early = true;
      release(b.buffer);
      onProgress(got.at);
    }
    const save = () => {
      for (; box && got.saved < PARTS && got.at >= got.saved * PART + lengthOf(got.saved); got.saved++) {
        const at = got.saved * PART;
        writes.push(box.put(key(got.saved), new Response(got.bytes.slice(at, at + lengthOf(got.saved)))).catch(async () => { box = null; await forget(); }));      // no room: work without
      }
    };
    for (let left = tries, best = got.at; got.at < SIZE;) {
      try { await pull(url, got, () => { onProgress(got.at); save(); }); } catch (e) {
        if (e.code === 'missing') throw e;
        if (e.code === 'damaged') { got.bytes = null; got.at = 0; await Promise.all(writes); await forget(); throw e; }
        left = got.at > best ? tries - 1 : left - 1; best = Math.max(best, got.at);
        if (left <= 0) { await Promise.all(writes); throw problem('offline', e.name === 'AbortError' ? 'No data came for a while.' : e.message); }
        await new Promise((ok) => setTimeout(ok, pause * (tries - left)));
      }
    }
    save();
    await Promise.all(writes);
    const sum = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', got.bytes)), (b) => b.toString(16).padStart(2, '0')).join('');
    if (sum === SHA256) { const { buffer } = got.bytes; got.bytes = null; got.at = 0; return buffer; }
    got.at = got.saved = 0;
    await forget();
    // What was kept, or put together from two connections, may be what is wrong: once more from the start.
    if (again || !early) throw problem('damaged');
  }
}
