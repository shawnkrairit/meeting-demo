// Sound: any recording to 16 kHz mono, then cut into spoken pieces. Read from disk bit by bit, so hours of sound never sit in memory.
import { Buffer } from '../../local/node/buffer.js';

export const RATE = 16000;
const MAX_HOURS = 12;
const bad = (msg) => Object.assign(new Error(msg), { code: 'bad-file' });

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
  const b = Buffer.alloc(44 + samples.length * 2);
  b.write('RIFF', 0, 'latin1'); b.writeUInt32LE(36 + samples.length * 2, 4); b.write('WAVEfmt ', 8, 'latin1'); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(RATE, 24); b.writeUInt32LE(RATE * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36, 'latin1'); b.writeUInt32LE(samples.length * 2, 40);
  for (let i = 0; i < samples.length; i++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, samples[i] * gain)) * 32767), 44 + i * 2);
  return b;
}

/** What a WAV says about itself. `read(at, length)` gives bytes. */
async function header(read, size) {
  const head = await read(0, 12);
  if (head.toString('latin1', 0, 4) !== 'RIFF' || head.toString('latin1', 8, 12) !== 'WAVE') return null;
  let at = 12, fmt = null;
  for (let n = 0; n < 100 && at + 8 <= size; n++) {
    const h = await read(at, 8), id = h.toString('latin1', 0, 4), len = h.readUInt32LE(4), start = at + 8;
    if (id === 'data') return fmt && { ...fmt, start, length: !len || start + len > size ? size - start : len };      // some programs do not know the length when they start writing
    if (id === 'fmt ' && len >= 16) { const f = await read(start, 16); fmt = { kind: f.readUInt16LE(0), channels: f.readUInt16LE(2), rate: f.readUInt32LE(4), bits: f.readUInt16LE(14) }; }
    at = start + len + (len % 2);
  }
  return null;
}
const ready = (h) => !!h && h.bits === 16 && h.rate === RATE && h.channels >= 1 && h.channels <= 8 && (h.kind === 1 || h.kind === 0xFFFE);

/** Is this a WAV as the browser part sends it? Gives its length in seconds, or 0. */
export async function utteranceSeconds(b) {
  const h = await header(async (at, n) => { const x = b.subarray(at, at + n); return x.length === n ? x : Buffer.alloc(n); }, b.length);
  return ready(h) && h.channels === 1 ? h.length / 2 / RATE : 0;
}

/** Only kinds of sound and video that we know, by their first bytes. A playlist, for example, could make the converter open other files. */
export function kindOf(b) {
  const s = (a, z) => b.toString('latin1', a, z);
  if (b.length < 12) return null;
  if (s(0, 4) === 'RIFF' && s(8, 12) === 'WAVE') return 'wav';
  if (['ftyp', 'moov', 'mdat', 'wide'].includes(s(4, 8))) return /^M4[AB]/.test(s(8, 11)) ? 'm4a' : /^qt/.test(s(8, 10)) || s(4, 8) !== 'ftyp' ? 'mov' : 'mp4';
  if (s(0, 3) === 'ID3') return 'mp3';
  if (b[0] === 0xFF && (b[1] & 0xE0) === 0xE0) return (b[1] & 0xF6) === 0xF0 ? 'aac' : 'mp3';
  if (s(0, 4) === 'FORM' && /^AIF[FC]$/.test(s(8, 12))) return 'aiff';
  if (s(0, 4) === 'caff') return 'caf';
  if (s(0, 4) === 'fLaC') return 'flac';
  if (s(0, 4) === 'OggS') return 'ogg';
  if (b.readUInt32BE(0) === 0x1A45DFA3) return 'webm';
  return null;
}

/** The page opens recordings, see speech/media.js. */
export const openRecording = async () => { throw bad('Nothing here opens recordings.'); };

/** The spoken pieces of a recording, in order: { at, samples }. */
export async function* pieces(rec) {
  const cut = new Utterances();
  for await (const s of rec.samples()) { if (rec.gain !== 1) for (let i = 0; i < s.length; i++) s[i] *= rec.gain; yield* cut.push(s); }
  yield* cut.flush();
}
