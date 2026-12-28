// node:path, as far as the server code needs it.
export const sep = '/', delimiter = ':';
export const join = (...parts) => parts.filter(Boolean).join('/').replace(/([^:/])\/{2,}/g, '$1/').replace(/^\/{2,}/, '/');
export const resolve = (...parts) => { const p = join(...parts); return /^(\/|[a-z]+:)/.test(p) ? p : '/' + p; };
export const extname = (p) => /[^/](\.[^./]*)$/.exec(p)?.[1] || '';
export const basename = (p) => p.replace(/\/+$/, '').split('/').pop();
