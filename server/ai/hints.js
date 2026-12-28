// Which words the speech model is told to expect. Plain functions, for the server and for a browser.
// English words that people say in the middle of Thai: without help the speech model writes บาดเจ็บ (injured) for budget.
const OFFICE = 'บัดเจ็ต เดดไลน์ ไทม์ไลน์ ฟีดแบ็ก feedback มีตติ้ง meeting โปรเจกต์ คอนเฟิร์ม เซิร์ฟเวอร์ สต็อก ซัปพอร์ต'.split(' '), SMALL = new Set('and for the with from about our new ของ และ กับ เรื่อง ที่ ใน การ เพื่อ ใหม่'.split(' '));
/** Words the speech model should expect: the names, what the meeting is about, and the office words. A short list works better than a long one. */
export function hints({ names = [], title = '' }) {
  const about = [...new Intl.Segmenter('th', { granularity: 'word' }).segment(title)].filter((w) => w.isWordLike && w.segment.length > 2 && !/\d/.test(w.segment) && !SMALL.has(w.segment.toLowerCase())).map((w) => w.segment);
  return [...new Set([...names.slice(0, 24), ...about.slice(0, 6), ...OFFICE])].slice(0, 40);
}
