// node:url: here an address stays an address.
export const fileURLToPath = (u) => String(u);
export const pathToFileURL = (p) => new URL(p, 'file:///');
