// A request without a network: fetch(path, init) on one side, handle(req, res) as on a Node server on the other. Answers may stream, and may be stopped.
class Events {
  constructor() { this.heard = new Map(); }
  on(what, fn) { const l = this.heard.get(what) || []; l.push(fn); this.heard.set(what, l); return this; }
  once(what, fn) { const f = (...a) => { this.off(what, f); fn(...a); }; return this.on(what, f); }
  off(what, fn) { this.heard.set(what, (this.heard.get(what) || []).filter((x) => x !== fn)); return this; }
  emit(what, ...a) { for (const fn of [...(this.heard.get(what) || [])]) fn(...a); }
}
const utf8 = new TextEncoder(), bytesOf = (c) => (typeof c === 'string' ? utf8.encode(c) : c);

/** What was sent, as pieces of bytes. */
async function* piecesOf(body) {
  if (typeof body === 'string') yield utf8.encode(body);
  else if (body instanceof Blob) { const r = body.stream().getReader(); try { for (;;) { const { done, value } = await r.read(); if (done) return; yield value; } } finally { r.cancel().catch(() => {}); } }
  else for (let b = ArrayBuffer.isView(body) ? new Uint8Array(body.buffer, body.byteOffset, body.byteLength) : new Uint8Array(body), at = 0; at < b.length; at += 262144) yield b.subarray(at, at + 262144);
}
const isEmpty = (b) => b == null || b === '' || b.byteLength === 0 || b.size === 0;

class Req extends Events {
  constructor(method, url, headers, body) { super(); Object.assign(this, { method, url, headers, body: isEmpty(body) ? null : body, complete: isEmpty(body), destroyed: false }); }
  async *iterator() {
    if (this.body) for await (const c of piecesOf(this.body)) { if (this.destroyed) throw new Error('The request was stopped.'); yield c; }
    this.finish();
  }
  [Symbol.asyncIterator]() { return this.iterator(); }
  finish() { if (this.complete && this.ended) return; this.complete = this.ended = true; Promise.resolve().then(() => this.emit('end')); }
  resume() { this.finish(); return this; }
  destroy() { if (this.destroyed) return this; this.destroyed = true; this.emit('close'); this.cut?.(); return this; }
}

class Res extends Events {
  constructor(answer, fail) { super(); Object.assign(this, { answer, fail, headers: {}, statusCode: 200, headersSent: false, writableEnded: false, destroyed: false, said: false, queue: [], writableLength: 0, asked: null, control: null, closed: false }); }
  setHeader(k, v) { this.headers[k.toLowerCase()] = String(v); return this; }
  writeHead(status, headers = {}) { this.statusCode = status; for (const [k, v] of Object.entries(headers)) this.setHeader(k, v); this.headersSent = true; return this; }
  respond(body) { this.headersSent = this.said = true; this.answer(new Response([204, 304].includes(this.statusCode) ? null : body, { status: this.statusCode, headers: this.headers })); }
  write(c) {
    if (this.writableEnded || this.destroyed) return false;
    const b = bytesOf(c); this.queue.push(b); this.writableLength += b.length;
    if (!this.said) this.respond(new ReadableStream({ start: (control) => { this.control = control; }, pull: () => new Promise((ok) => { this.asked = ok; this.pump(); }), cancel: () => this.gone() }, { highWaterMark: 0 }));
    this.pump(); return true;
  }
  /** Hands over one piece for each time the reader asks. What nobody has read yet is counted in writableLength. */
  pump() {
    if (!this.asked) return;
    if (this.queue.length) { const b = this.queue.shift(); this.writableLength -= b.length; this.control.enqueue(b); } else if (this.writableEnded) this.control.close(); else return;
    const ok = this.asked; this.asked = null; ok();
  }
  end(c) {
    if (this.writableEnded || this.destroyed) return this;
    if (!this.said) { this.writableEnded = true; this.respond(c === undefined ? null : bytesOf(c)); } else { if (c !== undefined) this.write(c); this.writableEnded = true; this.pump(); }
    Promise.resolve().then(() => this.shut()); return this;
  }
  /** The line is cut: whoever is reading gets an error, as from a network. */
  destroy(why = new TypeError('The connection was lost.')) {
    if (this.destroyed) return this;
    if (!this.said) this.fail(why); else if (this.control && (!this.writableEnded || this.queue.length)) { try { this.control.error(why); } catch { /* it had ended */ } }
    this.gone(); return this;
  }
  /** Nobody is reading any more. */
  gone() { this.destroyed = true; this.queue = []; this.writableLength = 0; this.asked?.(); this.asked = null; this.shut(); }
  shut() { if (!this.closed) { this.closed = true; this.emit('close'); } }
}

/** `handle(req, res)` comes back with true when the request was for it. */
export function door(...handles) {
  return (path, { method = 'GET', headers, body = null, signal } = {}) => new Promise((ok, no) => {
    signal?.throwIfAborted();
    if (!(body == null || typeof body === 'string' || body instanceof Blob || body instanceof ArrayBuffer || ArrayBuffer.isView(body))) throw new TypeError('This kind of body cannot be sent here.');
    const h = Object.fromEntries(new Headers(headers)), size = body == null ? 0 : typeof body === 'string' ? utf8.encode(body).length : body.size ?? body.byteLength;
    delete h.origin; h.host = 'localhost'; if (size) h['content-length'] = String(size);
    const req = new Req(String(method).toUpperCase(), String(path), h, body), stop = () => { res.destroy(signal.reason); req.destroy(); };
    const res = new Res(ok, no);
    req.cut = () => res.destroy(); res.on('close', () => signal?.removeEventListener('abort', stop));
    signal?.addEventListener('abort', stop, { once: true });
    (async () => {
      for (const handle of handles) if (await handle(req, res)) return;
      res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify({ error: 'not-found', message: 'Not found.' }));
    })().catch((e) => { console.error(e); res.destroy(); });
  });
}
