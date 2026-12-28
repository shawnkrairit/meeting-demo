// Sound in the browser: any recording to 16 kHz mono, then cut into spoken pieces. The same names and behaviour as the add-on's server/media.js.
// A long recording is opened a minute or two at a time and kept as a 16-bit Blob, which the browser may put on disk: hours of sound never sit
// in memory as 32-bit samples. openRecording needs a window (decodeAudioData is not there in workers); the rest works anywhere.
export const RATE = 16000;
const MAX_HOURS = 12, SPAN = 120, WHOLE = 1.2e9;         // seconds opened at a time; the most bytes of sound for a file that can only be opened whole
const bad = (msg) => Object.assign(new Error(msg), { code: 'bad-file' });
/** Little memory: a phone or a tablet. (An iPad says that it is a Mac, but a Mac has no touch screen.) */
export const phone = () => /Android|iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

// As in the add-on's server/media.js, word for word (test/speech.test.js compares them).
/** Cuts a stream of 16 kHz samples into spoken pieces: the same rules as the browser part, plus where each piece begins.
    Somebody who never pauses is cut at the quietest moment of the last three seconds, not in the middle of a word. */
export class Utterances {
  constructor({ rate = RATE, frame = 320, quietMs = 700, minMs = 180, maxMs = 15000, padMs = 240 } = {}) {
    Object.assign(this, { rate, frame, quiet: Math.round(quietMs / 20), min: Math.round(minMs / 20), max: Math.round(maxMs / 20), pad: Math.round(padMs / 20) });
    this.rest = new Float32Array(0); this.floor = 0.004; this.before = []; this.now = null; this.silent = 0; this.count = 0;
  }
  /** Give it samples; get back the pieces that just ended: [{ at: seconds, samples }]. */
  push(samples) {
    const all = new Float32Array(this.rest.length + samples.length), done = [];
    all.set(this.rest); all.set(samples, this.rest.length);
    let i = 0;
    for (; i + this.frame <= all.length; i += this.frame) {
      const x = all.slice(i, i + this.frame);
      let e = 0;
      for (const v of x) e += v * v;
      const level = Math.sqrt(e / x.length), speech = level > Math.max(0.008, this.floor * 3), f = { x, level, speech, n: this.count++ };
      if (!speech) this.floor = this.floor * 0.95 + level * 0.05;          // follow the room's own noise
      if (!this.now) {
        this.before.push(f);
        if (this.before.length > this.pad) this.before.shift();
        if (speech) { this.now = this.before; this.before = []; this.silent = 0; }
        continue;
      }
      this.now.push(f);
      this.silent = speech ? 0 : this.silent + 1;
      if (this.silent >= this.quiet) done.push(...this.flush());
      else if (this.now.length >= this.max) done.push(...this.cut());
    }
    this.rest = all.slice(i);
    return done;
  }
  piece(frames) {
    if (frames.reduce((n, f) => n + (f.speech ? 1 : 0), 0) < this.min) return [];
    const samples = new Float32Array(frames.length * this.frame);
    frames.forEach((f, n) => samples.set(f.x, n * this.frame));
    return [{ at: frames[0].n * this.frame / this.rate, samples }];
  }
  cut() {
    const f = this.now;
    let best = f.length, low = Infinity;
    for (let i = Math.max(1, f.length - 150); i + 5 <= f.length; i++) { let s = 0; for (let k = i; k < i + 5; k++) s += f[k].level; if (s <= low) { low = s; best = i + 2; } }
    this.now = f.slice(best);
    if (!this.now.length) this.now = null;
    return this.piece(f.slice(0, best));
  }
  /** End whatever is being said now. */
  flush() { const f = this.now; this.now = null; this.silent = 0; return f ? this.piece(f) : []; }
}

/** 16-bit mono WAV. */
export function wav(samples, gain = 1) {
  const b = new Uint8Array(44 + samples.length * 2), v = head(b, samples.length * 2);
  for (let i = 0; i < samples.length; i++) v.setInt16(44 + i * 2, Math.round(Math.max(-1, Math.min(1, samples[i] * gain)) * 32767), true);
  return b;
}
function head(b, length, { kind = 1, channels = 1, rate = RATE, bits = 16 } = {}) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), frame = channels * bits / 8;
  for (const [at, s] of [[0, 'RIFF'], [8, 'WAVEfmt '], [36, 'data']]) for (let i = 0; i < s.length; i++) b[at + i] = s.charCodeAt(i);
  v.setUint32(4, 36 + length, true); v.setUint32(16, 16, true); v.setUint16(20, kind, true); v.setUint16(22, channels, true); v.setUint32(24, rate, true);
  v.setUint32(28, rate * frame, true); v.setUint16(32, frame, true); v.setUint16(34, bits, true); v.setUint32(40, length, true);
  return v;
}

const text = (b, a, z) => (z - a < 64 ? String.fromCharCode(...b.subarray(a, z)) : new TextDecoder('latin1').decode(b.subarray(a, z))), view = (b) => new DataView(b.buffer, b.byteOffset, b.byteLength);
const asBytes = (x) => (ArrayBuffer.isView(x) ? new Uint8Array(x.buffer, x.byteOffset, x.byteLength) : new Uint8Array(x));
/** Always `n` bytes: what lies past the end is zero. */
const full = (b, n) => { if (b.length === n) return b; const x = new Uint8Array(n); x.set(b); return x; };

/** What a WAV says about itself. `read(at, length)` gives bytes. */
async function header(read, size) {
  const first = await read(0, 12);
  if (text(first, 0, 4) !== 'RIFF' || text(first, 8, 12) !== 'WAVE') return null;
  let at = 12, fmt = null;
  for (let n = 0; n < 100 && at + 8 <= size; n++) {
    const h = await read(at, 8), id = text(h, 0, 4), len = view(h).getUint32(4, true), start = at + 8;
    if (id === 'data') return fmt && { ...fmt, start, length: !len || start + len > size ? size - start : len };      // some programs do not know the length when they start writing
    if (id === 'fmt ' && len >= 16) {
      const f = view(await read(start, 26));
      fmt = { kind: f.getUint16(0, true), channels: f.getUint16(2, true), rate: f.getUint32(4, true), bits: f.getUint16(14, true) };
      if (fmt.kind === 0xFFFE && len >= 26) fmt.kind = f.getUint16(24, true);                                          // the long form of the same thing
    }
    at = start + len + (len % 2);
  }
  return null;
}
const ready = (h) => !!h && h.bits === 16 && h.rate === RATE && h.channels >= 1 && h.channels <= 8 && h.kind === 1;

/** Is this a WAV as the browser part sends it? Gives its length in seconds, or 0. */
export async function utteranceSeconds(b) {
  b = asBytes(b);
  const h = await header(async (at, n) => full(b.subarray(at, at + n), n), b.length);
  return ready(h) && h.channels === 1 ? h.length / 2 / RATE : 0;
}

/** Only kinds of sound and video that we know, by their first bytes. */
export function kindOf(b) {
  b = asBytes(b);
  const s = (a, z) => text(b, a, z);
  if (b.length < 12) return null;
  if (s(0, 4) === 'RIFF' && s(8, 12) === 'WAVE') return 'wav';
  if (['ftyp', 'moov', 'mdat', 'wide'].includes(s(4, 8))) return /^M4[AB]/.test(s(8, 11)) ? 'm4a' : /^qt/.test(s(8, 10)) || s(4, 8) !== 'ftyp' ? 'mov' : 'mp4';
  if (s(0, 3) === 'ID3') return 'mp3';
  if (b[0] === 0xFF && (b[1] & 0xE0) === 0xE0) return (b[1] & 0xF6) === 0xF0 ? 'aac' : 'mp3';
  if (s(0, 4) === 'FORM' && /^AIF[FC]$/.test(s(8, 12))) return 'aiff';
  if (s(0, 4) === 'caff') return 'caf';
  if (s(0, 4) === 'fLaC') return 'flac';
  if (s(0, 4) === 'OggS') return 'ogg';
  if (view(b).getUint32(0) === 0x1A45DFA3) return 'webm';
  return null;
}

// ---------------------------------------------------------------- opening a file part by part
// decodeAudioData only opens whole files, and gives 32-bit samples of all channels: 1.4 GB for an hour of stereo. So a long file is made into
// small ones first, each a minute or two and complete in itself: { file, pre, from, to, post } in seconds. `pre` and `post` are sound of the
// neighbours, which the decoder needs to get going; they are cut off again.

/** A window on a file: up to `n` bytes from `pos`, read a piece at a time. */
function reader(blob, size) {
  let from = 0, b = new Uint8Array(0);
  return async (pos, n) => { if (pos < from || pos + n > from + b.length) { from = pos; b = new Uint8Array(await blob.slice(pos, pos + Math.max(n, size)).arrayBuffer()); } return b.subarray(pos - from, pos - from + n); };
}
/** The bytes from many places of a file, in one go. Places that touch are read as one. */
function gather(blob, places) {
  const runs = [];
  for (const [a, z] of places) { const last = runs.at(-1); if (last?.[1] === a) last[1] = z; else runs.push([a, z]); }
  return new Blob(runs.map(([a, z]) => blob.slice(a, z))).arrayBuffer().then((x) => new Uint8Array(x));
}
/** `count` frames of `each` seconds, `span` seconds at a time. */
function* cuts(span, count, each, pre, post) {
  const step = Math.ceil(span / each);
  for (let a = 0; a < count; a += step) {
    const z = Math.min(count, a + step), first = Math.max(0, a - pre), last = Math.min(count, z + post);
    yield { first, last, pre: (a - first) * each, from: a * each, to: z * each, post: (last - z) * each };
  }
}

function wavSpans(blob, h) {
  if (![1, 3].includes(h.kind) || ![8, 16, 24, 32].includes(h.bits) || !h.rate || !h.channels) return null;
  const frame = h.channels * h.bits / 8, total = Math.floor(h.length / frame);
  return function* (span) {
    for (const c of cuts(span, Math.ceil(total / h.rate), 1, 1, 1)) {
      const a = c.first * h.rate, z = Math.min(total, c.last * h.rate), top = new Uint8Array(44);
      head(top, (z - a) * frame, h);
      yield { ...c, to: Math.min(c.to, total / h.rate), post: Math.max(0, z / h.rate - c.to), file: new Blob([top, blob.slice(h.start + a * frame, h.start + z * frame)]) };
    }
  };
}

const RATES = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000, 7350];
const KBPS = { 1: [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], 2: [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160] };
/** The frame that begins at b[i]: { size, each: seconds }, or null. */
const FRAME = {
  mp3(b, i) {
    if (b[i] !== 0xFF || (b[i + 1] & 0xE6) !== 0xE2) return null;             // layer III
    const v = b[i + 1] >> 3 & 3, kbps = KBPS[v === 3 ? 1 : 2][b[i + 2] >> 4], r = b[i + 2] >> 2 & 3;
    if (v === 1 || !kbps || r === 3) return null;
    const rate = [44100, 48000, 32000][r] / (v === 3 ? 1 : v === 2 ? 2 : 4), samples = v === 3 ? 1152 : 576;
    return { size: Math.floor(samples / 8 * kbps * 1000 / rate) + (b[i + 2] >> 1 & 1), each: samples / rate };
  },
  aac(b, i) {
    if (b[i] !== 0xFF || (b[i + 1] & 0xF6) !== 0xF0) return null;
    const rate = RATES[b[i + 2] >> 2 & 15], size = (b[i + 3] & 3) << 11 | b[i + 4] << 3 | b[i + 5] >> 5;
    return rate && size > 7 && !(b[i + 6] & 3) ? { size, each: 1024 / rate } : null;
  },
};
/** MP3 and bare AAC: frame after frame, each with its own head. */
async function framedSpans(blob, start, kind, signal) {
  const at = [], read = reader(blob, 1 << 22), look = FRAME[kind];
  let pos = start, first = null, lost = 0, inStep = false;
  while (pos + 8 <= blob.size) {
    signal?.throwIfAborted();
    const want = Math.min(1 << 22, blob.size - pos), b = await read(pos, want);
    let i = 0;
    for (; i + 8 <= b.length;) {
      const f = look(b, i), sure = f && (inStep || i + f.size + 8 > b.length || look(b, i + f.size));       // the first one after something else needs another behind it
      if (sure && (!first || f.each === first.each)) { first ??= f; at.push(pos + i); i += f.size; inStep = true; } else { i++; inStep = false; if (++lost > 1 << 16 && at.length < 10) return null; }
    }
    pos += i;
  }
  if (!first) return null;
  const end = Math.min(blob.size, pos);
  return function* (span) { for (const c of cuts(span, at.length, first.each, 12, 4)) yield { ...c, file: blob.slice(at[c.first], at[c.last] ?? end) }; };
}

/** The boxes of an MP4 between two places. */
function* boxes(b, from, to) {
  const v = view(b);
  while (from + 8 <= to) {
    let size = v.getUint32(from), inner = 8;
    if (size === 1) { size = v.getUint32(from + 8) * 2 ** 32 + v.getUint32(from + 12); inner = 16; } else if (size === 0) size = to - from;
    if (size < inner) return;
    yield { type: text(b, from + 4, from + 8), a: from + inner, z: Math.min(to, from + size) };
    from += size;
  }
}
/** AAC as it is described in an MP4: { freq, channels, profile }, or null when it is some other sound. */
function aacIn(b, a, z) {
  let p = a;
  while (p < z && text(b, p, p + 4) !== 'esds') p++;
  p += 8;
  const tag = () => { const t = b[p++]; for (let k = 0; k < 4 && b[p++] & 128; k++); return t; };
  if (p >= z || tag() !== 3) return null;
  const f = b[p + 2]; p += 3 + (f & 128 ? 2 : 0) + (f & 64 ? 1 + b[p + 3] : 0) + (f & 32 ? 2 : 0);
  if (tag() !== 4 || b[p] !== 0x40) return null;
  p += 13;
  if (tag() !== 5) return null;
  const type = b[p] >> 3, freq = (b[p] & 7) << 1 | b[p + 1] >> 7, channels = b[p + 1] >> 3 & 15;
  if (![2, 5, 29].includes(type) || !RATES[freq] || !channels || channels > 7 || (type === 2 && b[p + 1] & 4)) return null;
  return { freq, channels, profile: 1 };
}
/** The sound of an MP4, M4A or MOV: where each frame lies. Made into bare AAC, which every browser opens. */
async function mp4Spans(blob, signal) {
  const small = reader(blob, 4096), at = [], size = [];
  let track = null, skip = 0;
  const run = (from, sizes) => { for (const n of sizes) { if (from + n <= blob.size) { at.push(from); size.push(n); } from += n; } return from; };      // half a file has frames that are not there
  for (let pos = 0; pos + 8 <= blob.size;) {
    const h = await small(pos, 16), v = view(h), type = text(h, 4, 8);
    let len = v.getUint32(0);
    if (len === 1 && h.length === 16) len = v.getUint32(8) * 2 ** 32 + v.getUint32(12); else if (len === 0) len = blob.size - pos;
    if (len < 8) break;
    if ((type === 'moov' && !track) || (type === 'moof' && track)) {
      signal?.throwIfAborted();
      if (len > 1 << 27) return null;
      const b = new Uint8Array(await blob.slice(pos, pos + len).arrayBuffer()), d = view(b), top = [...boxes(b, 0, b.length)][0], find = (box, name) => [...boxes(b, box.a, box.z)].find((x) => x.type === name);
      if (type === 'moov') {
        for (const t of boxes(b, top.a, top.z)) {
          if (t.type !== 'trak' || track) continue;
          const id = find(t, 'tkhd'), mdia = find(t, 'mdia'), kind = mdia && find(mdia, 'hdlr');
          if (!kind || !id || text(b, kind.a + 8, kind.a + 12) !== 'soun') continue;
          const stbl = find(find(mdia, 'minf'), 'stbl'), by = Object.fromEntries([...boxes(b, stbl.a, stbl.z)].map((x) => [x.type, x.a])), time = find(mdia, 'mdhd'), aac = aacIn(b, by.stsd, d.getUint32(by.stsd + 8) + by.stsd + 8);
          if (!aac) return null;
          track = { ...aac, id: d.getUint32(id.a + (b[id.a] ? 20 : 12)), usual: 0 };
          // The first frames can be silence that the encoder put there; the file says how much.
          const edit = find(t, 'edts'), list = edit && find(edit, 'elst');
          if (list) for (let n = d.getUint32(list.a + 4), p = list.a + 8, k = 0; k < n && !skip; k++, p += b[list.a] ? 20 : 12) { const from = b[list.a] ? d.getInt32(p + 8) * 2 ** 32 + d.getUint32(p + 12) : d.getInt32(p + 4); if (from > 0) skip = from / d.getUint32(time.a + (b[time.a] ? 20 : 12)); }
          const notes = find(top, 'udta');
          if (!skip && notes) skip = parseInt(text(b, notes.a, notes.z).match(/iTunSMPB[^]{0,60}? [0-9A-F]{8} ([0-9A-F]{8})/)?.[1] || '0', 16) / RATES[track.freq];      // iTunes and Apple's tools say it here
          const same = d.getUint32(by.stsz + 4), count = d.getUint32(by.stsz + 8), wide = by.co64, places = wide ?? by.stco, chunks = d.getUint32(places + 4), rows = d.getUint32(by.stsc + 4);
          for (let c = 1, r = 0, s = 0; c <= chunks && s < count; c++) {
            while (r + 1 < rows && d.getUint32(by.stsc + 8 + (r + 1) * 12) <= c) r++;
            const n = Math.min(count - s, d.getUint32(by.stsc + 12 + r * 12));
            run(wide ? d.getUint32(places + c * 8) * 2 ** 32 + d.getUint32(places + 4 + c * 8) : d.getUint32(places + 4 + c * 4), Array.from({ length: n }, (_, k) => same || d.getUint32(by.stsz + 12 + (s + k) * 4)));
            s += n;
          }
        }
        if (!track) throw bad('There is no sound in this file.');
        const more = find(top, 'mvex');
        if (more) for (const x of boxes(b, more.a, more.z)) if (x.type === 'trex' && d.getUint32(x.a + 4) === track.id) track.usual = d.getUint32(x.a + 16);
      } else for (const t of boxes(b, top.a, top.z)) {                          // a recording that was written while it was made: a list with every few seconds
        if (t.type !== 'traf') continue;
        const f = find(t, 'tfhd'), flags = d.getUint32(f.a) & 0xFFFFFF;
        if (d.getUint32(f.a + 4) !== track.id) continue;
        let p = f.a + 8, base = pos, usual = track.usual;
        if (flags & 1) { base = d.getUint32(p) * 2 ** 32 + d.getUint32(p + 4); p += 8; }
        p += (flags & 2 ? 4 : 0) + (flags & 8 ? 4 : 0);
        if (flags & 16) usual = d.getUint32(p);
        for (const x of boxes(b, t.a, t.z)) {
          if (x.type !== 'trun') continue;
          const g = d.getUint32(x.a) & 0xFFFFFF, n = d.getUint32(x.a + 4), sizes = [];
          let q = x.a + 8, from = base;
          if (g & 1) { from = pos + d.getInt32(q) + (base - pos); q += 4; }
          if (g & 4) q += 4;
          for (let k = 0; k < n; k++) { if (g & 0x100) q += 4; if (g & 0x200) { sizes.push(d.getUint32(q)); q += 4; } else sizes.push(usual); if (g & 0x400) q += 4; if (g & 0x800) q += 4; }
          base = run(from, sizes);
        }
      }
    }
    pos += len;
  }
  if (!track) return null;
  if (!at.length) throw bad('There is no sound in this file.');
  if (size.some((n) => n + 7 > 8191)) return null;
  return async function* (span) {
    for (const c of cuts(span, at.length, 1024 / RATES[track.freq], 8, 2)) {
      const places = [];
      for (let i = c.first; i < c.last; i++) places.push([at[i], at[i] + size[i]]);
      const all = await gather(blob, places), out = new Uint8Array(all.length + places.length * 7);
      let r = 0, w = 0;
      for (let i = c.first; i < c.last; i++) {
        const n = size[i] + 7;
        out.set([0xFF, 0xF1, track.profile << 6 | track.freq << 2 | track.channels >> 2, (track.channels & 3) << 6 | n >> 11, n >> 3 & 255, (n & 7) << 5 | 0x1F, 0xFC], w);
        out.set(all.subarray(r, r + size[i]), w + 7);
        r += size[i]; w += n;
      }
      yield { ...c, skip: c.first ? 0 : skip, file: out.buffer };
    }
  };
}

/** WebM, as browsers record it: the blocks with sound, put into small files of their own. */
async function webmSpans(blob, signal) {
  const read = reader(blob, 1 << 20), start = [], end = [], mark = [], time = [], long = [], MASTER = [0x18538067, 0x1F43B675, 0x1654AE6B];
  /** A number of 1 to 8 bytes; `value` is null when the file says that it does not know. */
  const num = (b, p, whole) => { const n = Math.clz32(b[p]) - 23; if (n > 8) return null; let v = whole ? b[p] : b[p] & (255 >> n), ones = whole || v === (255 >> n); for (let k = 1; k < n; k++) { v = v * 256 + b[p + k]; ones &&= b[p + k] === 255; } return { n, value: !whole && ones ? null : v }; };
  const uint = (b) => b.reduce((v, x) => v * 256 + x, 0);
  /** Seconds in an Opus packet, from its first bytes. */
  const opusLength = (a, b) => { const c = a >> 3, ms = c < 12 ? [10, 20, 40, 60][c & 3] : c < 16 ? [10, 20][c & 1] : [2.5, 5, 10, 20][c & 3]; return ms / 1000 * ((a & 3) === 0 ? 1 : (a & 3) < 3 ? 2 : b & 63); };
  let first = null, info = null, entry = null, opus = false, number = 0, unit = 0.001, now = 0;
  for (let pos = 0; pos + 2 <= blob.size;) {
    const h = await read(pos, 24), id = num(h, 0, true), len = id && num(h, id.n);
    if (!len) break;
    const a = pos + id.n + len.n, z = len.value === null ? blob.size : Math.min(blob.size, a + len.value);
    if (MASTER.includes(id.value)) { pos = a; continue; }                       // go in
    if (len.value === null) return null;
    if (id.value === 0x1A45DFA3) first = await blob.slice(pos, z).arrayBuffer();
    else if (id.value === 0x1549A966) {
      const b = info = new Uint8Array(await blob.slice(pos, z).arrayBuffer());
      for (let p = a - pos; p < b.length;) { const i = num(b, p, true), l = num(b, p + i.n), q = p + i.n + l.n; if (i.value === 0x2AD7B1) unit = uint(b.subarray(q, q + l.value)) / 1e9; p = q + l.value; }
    } else if (id.value === 0xAE && !entry) {
      const b = new Uint8Array(await blob.slice(pos, z).arrayBuffer());
      let type = 0, n = 0;
      for (let p = a - pos; p < b.length;) { const i = num(b, p, true), l = num(b, p + i.n), q = p + i.n + l.n; if (i.value === 0x83) type = b[q]; if (i.value === 0xD7) n = uint(b.subarray(q, q + l.value)); p = q + l.value; }
      if (type === 2) { entry = b; number = n; opus = text(b, 0, b.length).includes('A_OPUS'); }
    } else if (id.value === 0xE7) now = uint(await read(a, len.value));
    else if (id.value === 0xA3 || id.value === 0xA0) {
      let p = a;
      if (id.value === 0xA0) { const g = await read(a, 12), i = num(g, 0, true), l = num(g, i.n); p = i.value === 0xA1 ? a + i.n + l.n : 0; }
      if (p) { const g = await read(p, 13), t = num(g, 0); if (t?.value === number) { long.push(opus ? opusLength(g[t.n + 3], g[t.n + 4]) : 0); start.push(pos); end.push(z); mark.push(p + t.n - pos); time.push(now + view(g).getInt16(t.n)); } }
    }
    pos = z;
    if (!(start.length % 5000)) signal?.throwIfAborted();
  }
  if (!first || !info) return null;
  if (!entry || !start.length) throw bad('There is no sound in this file.');
  const wrap = (id, ...parts) => { const n = parts.reduce((s, p) => s + p.length, 0), out = new Uint8Array(id.length + 8 + n), v = view(out); out.set(id); v.setUint32(id.length, 0x01000000 + Math.floor(n / 2 ** 32)); v.setUint32(id.length + 4, n % 2 ** 32); let w = id.length + 8; for (const p of parts) { out.set(p, w); w += p.length; } return out; };
  const top = [new Uint8Array(first), Uint8Array.of(0x18, 0x53, 0x80, 0x67, 1, 255, 255, 255, 255, 255, 255, 255), info, wrap([0x16, 0x54, 0xAE, 0x6B], entry)];
  // `sound`: how much sound lies before each block. The clock in the file shakes, and jumps when a busy computer lost some; a decoder just goes on.
  const count = start.length, steps = time.slice(1, 400).map((t, i) => t - time[i]).sort((a, b) => a - b), usual = steps[steps.length >> 1] || 0, jump = Math.max(usual * 1.5, 0.05 / unit), sound = [0];
  for (let i = 0; i < count; i++) { const d = i + 1 < count ? time[i + 1] - time[i] : usual; sound.push(sound[i] + (long[i] || (d > jump ? usual : d) * unit)); }
  return async function* (span) {
    for (let a = 0; a < count;) {
      let z = a, f = a, l;
      while (z < count && sound[z] - sound[a] < span) z++;
      while (f > 0 && sound[a] - sound[f] < 0.3) f--;
      for (l = z; l < count && l < z + 4;) l++;
      const all = await gather(blob, Array.from({ length: l - f }, (_, k) => [start[f + k], end[f + k]])), groups = [];
      let r = 0;
      for (let i = f; i < l;) {
        const base = time[i] - time[f], from = r, v = view(all);
        for (; i < l && time[i] - time[f] - base < 20 / unit && time[i] - time[f] - base < 32000; i++) { v.setInt16(r + mark[i], time[i] - time[f] - base); r += end[i] - start[i]; }
        const t = new Uint8Array(10); t.set([0xE7, 0x88]); view(t).setUint32(6, base);
        groups.push(wrap([0x1F, 0x43, 0xB6, 0x75], t, all.subarray(from, r)));
      }
      yield { pre: sound[a] - sound[f], from: sound[a], to: z < l ? sound[z] : null, post: sound[l] - sound[z], file: new Blob([...top, ...groups]) };
      a = z;
    }
  };
}

/** An ID3 tag says nothing about what comes after it: that has to be sound. */
async function afterTag(blob) {
  const at = async (pos, n) => full(new Uint8Array(await blob.slice(pos, pos + n).arrayBuffer()), n);
  let pos = 0, b = await at(0, 10);
  for (let i = 0; i < 4 && text(b, 0, 3) === 'ID3'; i++) { pos += 10 + ((b[6] & 127) << 21 | (b[7] & 127) << 14 | (b[8] & 127) << 7 | (b[9] & 127)) + (b[5] & 16 ? 10 : 0); b = await at(pos, 10); }
  // Some programs leave empty space after the tag.
  const more = await at(pos, 4096), skip = more.findIndex((x) => x !== 0), kind = skip < 0 ? null : kindOf(full(more.subarray(skip, skip + 16), 16));
  return ['mp3', 'aac'].includes(kind) ? { kind, start: pos + skip } : { kind: null };
}

/** How long the browser says it is, or 0. */
const lengthSaid = (blob) => new Promise((ok) => {
  const a = new Audio(), url = URL.createObjectURL(blob), end = (s) => { clearTimeout(late); a.onloadedmetadata = a.onerror = null; a.removeAttribute('src'); URL.revokeObjectURL(url); ok(s); }, late = setTimeout(end, 3000, 0);
  a.preload = 'metadata'; a.onloadedmetadata = () => end(Number.isFinite(a.duration) ? a.duration : 0); a.onerror = () => end(0); a.src = url; a.load();
});
/** A file that can only be opened as one. Too long a one would take the page down with it. */
async function* wholeSpan(blob) {
  const most = phone() ? WHOLE / 4 : WHOLE, seconds = await lengthSaid(blob);
  if (blob.size > most || seconds * 48000 * 2 * 4 > most || (!seconds && blob.size > most / 10)) throw bad(`This kind of file can be at most ${Math.floor(most / 48000 / 8 / 60)} minutes long here. Save it as M4A, MP3 or WAV, then it can be longer.`);
  yield { pre: 0, from: 0, to: null, post: 0, file: blob };
}

/** 16 kHz samples of one small file, all its channels made into one, as 16-bit numbers. */
async function decode(file) {
  const sound = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(file instanceof Blob ? await file.arrayBuffer() : file), n = sound.numberOfChannels, x = Array.from({ length: n }, (_, c) => sound.getChannelData(c)), out = new Int16Array(sound.length);
  for (let i = 0; i < out.length; i++) { let v = 0; for (let c = 0; c < n; c++) v += x[c][i]; out[i] = Math.max(-32768, Math.min(32767, Math.round(v / n * 32768))); }
  return out;
}

/** Sound out of `blob` as a 16 kHz mono WAV Blob. `lost`: seconds in the middle that could not be read, and are silence now. */
async function convert(blob, kind, h, start, { signal, onProgress, span }) {
  if (!globalThis.OfflineAudioContext) throw bad('Recordings can only be opened in a browser window.');
  // A file that is not built as it should be ends up in an ordinary error somewhere. Then the browser may try it whole.
  const odd = (e) => { if (e.code === 'bad-file' || signal?.aborted) throw e; return null; };
  const small = await (async () => (kind === 'wav' ? h && wavSpans(blob, h) : kind === 'webm' ? webmSpans(blob, signal) : FRAME[kind] ? framedSpans(blob, start, kind, signal) : ['m4a', 'mp4', 'mov'].includes(kind) ? mp4Spans(blob, signal) : null))().catch(odd);
  for (const spans of [small, () => wholeSpan(blob)]) {
    if (!spans) continue;
    const parts = [];
    let length = 0, lost = 0;
    for await (const s of spans(span)) {
      signal?.throwIfAborted();
      const want = s.to === null ? null : Math.round(s.to * RATE) - Math.round(s.from * RATE);
      let x;
      try { x = await decode(s.file); } catch (e) {
        if (e.code === 'bad-file') throw e;
        if (!parts.length) break;                              // not this way: try the file as it is
        x = new Int16Array(want ?? 0); s.pre = s.post = 0; lost += x.length / RATE;
      }
      // Counted from the end: decoders differ in how much they leave out at the beginning.
      const z = x.length - Math.round(s.post * RATE), a = want === null ? Math.round(s.pre * RATE) : Math.max(0, z - want);
      x = x.slice(a + Math.round((s.skip || 0) * RATE), Math.max(a, z));
      parts.push(new Blob([x])); length += x.length;
      if (length > MAX_HOURS * 3600 * RATE) throw bad(`The recording is longer than ${MAX_HOURS} hours.`);
      onProgress?.(length / RATE);
    }
    if (parts.length) { const top = new Uint8Array(44); head(top, length * 2); return { file: new Blob([top, ...parts]), lost }; }
  }
  throw bad(`This browser could not open the file as ${kind}.`);
}

/** A recording (Blob), ready to read: { seconds, gain, lost, samples(): async iterator of Float32Array, done() }. */
export async function openRecording(blob, { signal, onProgress, span = phone() ? SPAN / 4 : SPAN } = {}) {
  signal?.throwIfAborted();
  const look = (file) => { const read = reader(file, 4096); return header(async (at, n) => full(await read(at, n), n), file.size); };
  const first = blob.size > 12 ? kindOf(full(new Uint8Array(await blob.slice(0, 16).arrayBuffer()), 16)) : null, tagged = first === 'mp3' && await blob.slice(0, 3).text() === 'ID3' ? await afterTag(blob) : { kind: first, start: 0 }, { kind } = tagged;
  if (!kind) throw bad('This is not a sound or video file that can be opened.');
  let file = blob, h = await look(blob), lost = 0;
  if (!ready(h)) { ({ file, lost } = await convert(blob, kind, h, tagged.start, { signal, onProgress, span }).catch((e) => { throw signal?.aborted || e.code === 'bad-file' ? e : bad(e.message); })); h = await look(file); }
  if (!ready(h) || !h.length) throw bad('There is no sound in this file.');
  const frame = h.channels * 2, seconds = h.length / frame / RATE, STEP = 1 << 18;
  async function* samples() {
    let rest = new Uint8Array(0);
    for (let at = h.start; at < h.start + h.length; at += STEP) {
      signal?.throwIfAborted();
      if (!file) throw bad('The recording was closed.');
      const c = new Uint8Array(await file.slice(at, Math.min(at + STEP, h.start + h.length)).arrayBuffer());
      let b = c;
      if (rest.length) { b = new Uint8Array(rest.length + c.length); b.set(rest); b.set(c, rest.length); }
      const n = Math.floor(b.length / frame), out = new Float32Array(n), v = view(b);
      for (let i = 0; i < n; i++) { let x = 0; for (let ch = 0; ch < h.channels; ch++) x += v.getInt16(i * frame + ch * 2, true); out[i] = x / h.channels / 32768; }
      rest = b.slice(n * frame);
      yield out;
    }
  }
  // A recording made far from the microphone is made louder first: otherwise the quiet speech would count as silence.
  const levels = new Uint32Array(1000);
  let frames = 0;
  if (seconds > 0) for await (const s of samples()) for (let i = 0; i + 320 <= s.length; i += 320) { let e = 0; for (let k = i; k < i + 320; k++) e += s[k] * s[k]; levels[Math.min(999, Math.floor(Math.sqrt(e / 320) * 1000))]++; frames++; }
  let left = frames * 0.05, loud = 999;
  while (loud > 0 && (left -= levels[loud]) > 0) loud--;
  const gain = loud >= 30 ? 1 : Math.min(10, 50 / Math.max(1, loud));
  return { seconds, gain, lost, samples, done: async () => { file = blob = null; } };
}

/** The spoken pieces of a recording, in order: { at, samples }. */
export async function* pieces(rec) {
  const cut = new Utterances();
  for await (const s of rec.samples()) { if (rec.gain !== 1) for (let i = 0; i < s.length; i++) s[i] *= rec.gain; yield* cut.push(s); }
  yield* cut.flush();
}
