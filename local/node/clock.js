// The worker behind timers.js: [number, milliseconds] sets a timer, [number] takes it back.
const set = new Map();
onmessage = ({ data: [n, ms] }) => { if (ms === undefined) { clearTimeout(set.get(n)); set.delete(n); } else set.set(n, setTimeout(() => { set.delete(n); postMessage(n); }, ms)); };
