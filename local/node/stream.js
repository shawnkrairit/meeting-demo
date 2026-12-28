// pipeline() of node:stream/promises, for one source, one step and a file.
export async function pipeline(from, step, out) {
  try { for await (const c of step(from)) out.write(c); await out.finish(); } catch (e) { out.destroy(); throw e; }
}
