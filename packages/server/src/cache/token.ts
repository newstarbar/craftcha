// The challenge carries private solution data; the envelope is never signed plaintext.
import { platformCrypto } from './platform-crypto.js';
import { uint8ToBase64, base64ToUint8 } from '@craftcha/assets-default';

const codec = new TextEncoder();
const tag = 'chg_v2';
export function encode(bytes: Uint8Array): string {
  return uint8ToBase64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function decode(s: string): Uint8Array<ArrayBuffer> {
  if (!/^[A-Za-z0-9_-]+$/.test(s)) throw new Error('encoding');
  const out = Uint8Array.from(base64ToUint8(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - s.length % 4) % 4)));
  if (encode(out) !== s) throw new Error('encoding');
  return out;
}

export class ChallengeEnvelope {
  private readonly key: Promise<CryptoKey>;
  constructor(encodedKey?: string) {
    const raw = encodedKey === undefined ? undefined : decode(encodedKey);
    if (raw && raw.length !== 32) throw new Error('Challenge key must be a base64url-encoded random 32-byte key.');
    this.key = platformCrypto().then(c=>c.subtle.importKey('raw', raw ?? c.getRandomValues(new Uint8Array(32)), 'AES-GCM', false, ['encrypt','decrypt']));
  }
  async seal(record: object): Promise<string> {
    const crypto = await platformCrypto();
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const bytes = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: codec.encode(tag) }, await this.key, codec.encode(JSON.stringify(record)));
    return [tag, encode(iv), encode(new Uint8Array(bytes))].join('.');
  }
  async open<T>(token: string): Promise<T | null> {
    if (token.length > 65536) return null;
    try {
      const [v, nonce, body, ...rest] = token.split('.');
      if (v !== tag || !nonce || !body || rest.length) return null;
      const iv = decode(nonce);
      if (iv.length !== 12) return null;
      const crypto = await platformCrypto();
      const bytes = await crypto.subtle.decrypt({ name: 'AES-GCM', iv, additionalData: codec.encode(tag) }, await this.key, decode(body));
      return JSON.parse(new TextDecoder().decode(bytes)) as T;
    } catch { return null; }
  }
}
export async function newPassToken(): Promise<string> {
  const crypto=await platformCrypto();
  return 'mcc_v2.' + encode(crypto.getRandomValues(new Uint8Array(32)));
}
