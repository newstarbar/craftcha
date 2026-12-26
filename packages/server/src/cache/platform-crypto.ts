// Node 18 may not expose Web Crypto globally. Browsers use their built-in
// implementation; no weak fallback, and no Node code is loaded in a browser.
export async function platformCrypto(): Promise<Crypto> {
  if (globalThis.crypto) return globalThis.crypto;
  if (typeof process !== 'undefined' && process.versions?.node) {
    const specifier = 'node:crypto';
    const { webcrypto } = (await import(/* @vite-ignore */ specifier)) as { webcrypto: Crypto };
    return webcrypto;
  }
  throw new Error('A Web Crypto implementation is required.');
}
export function secureRandomSource(c: Crypto): () => number {
  const buf = new Uint32Array(128);
  let i = buf.length;
  return () => {
    if (i === buf.length) {
      c.getRandomValues(buf);
      i = 0;
    }
    return buf[i++]! / 0x100000000;
  };
}
