// The two models as the other part/server/models.js gives them, for a browser: the speech model of this window, and the summary service when there is one.
import { hints } from '../server/ai/hints.js';

const off = (code, message) => Object.assign(new Error(message), { code });
/** The part that is replaced: nothing here calls another computer by itself. */
export const createModels = () => { throw new Error('The models are given to createAddon.'); };

export function browserModels({ speech, summary, retry = async () => {} }) {
  const none = () => { throw off('llm-off', 'Summaries are not switched on.'); };
  return {
    async health() {
      const llm = summary?.on ? await (summary.health ? summary.health().catch(() => ({ ok: false, model: '' })) : { ok: true, model: '' }) : { ok: false, model: '' }, there = speech?.state === 'ready';
      return { ok: there && !!llm.ok, speech: { ok: there, model: there ? speech.model || 'browser' : '' }, llm: { ok: !!llm.ok, model: String(llm.model || '') } };
    },
    /** One spoken piece (WAV) to text; '' when nothing was said. */
    async transcribe(wav, { names = [], title = '', signal } = {}) {
      if (speech?.state !== 'ready') await retry();
      if (speech?.state !== 'ready' && speech?.state !== 'loading') throw off('speech-off', 'The speech model is not loaded.');
      const text = await speech.transcribe(wav, { boost: hints({ names, title }), signal });
      return String(text || '').replace(/\s+/g, ' ').trim();
    },
    answer: (o) => (summary?.on ? summary.answer(o) : none()),
    room: () => (summary?.on ? summary.room() : none()),
    count: async (text) => (summary?.on ? summary.count(text) : none()),
  };
}
