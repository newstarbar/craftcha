import { isIP } from 'node:net';

const devSecret='dev_secret_change_me_in_production';
const list=(s?:string)=>s?.split(',').map(v=>v.trim()).filter(Boolean) ?? [];
const normalize=(ip:string)=> ip.startsWith('::ffff:') ? ip.slice(7) : ip;
export function securityConfig(env: NodeJS.ProcessEnv) {
  const host=env.HOST ?? '127.0.0.1';
  const production=env.NODE_ENV==='production'||!['localhost','127.0.0.1','::1'].includes(host);
  const secret=env.CRAFTCHA_SECRET ?? devSecret;
  const debug=env.CRAFTCHA_DEBUG==='true';
  if(production && (secret.length<32 || secret===devSecret || debug)) throw new Error('A private 32+ character site secret and disabled debug are required.');
  const mode=env.CRAFTCHA_MODE ?? 'stateful';
  if(mode!=='stateful' && mode!=='stateless') throw new Error('Invalid challenge mode.');
  const challengeKey=env.CRAFTCHA_CHALLENGE_KEY;
  if(production && mode==='stateless' && (!challengeKey || challengeKey===secret)) throw new Error('A separate random challenge key is required.');
  const corsOrigin=list(env.CRAFTCHA_CORS_ORIGIN ?? (production?'':'http://localhost:5173,http://127.0.0.1:5173'));
  for (const origin of corsOrigin) {
    if (!production && origin==='*') continue;
    const u=new URL(origin);
    if(!['http:','https:'].includes(u.protocol) || u.origin!==origin || u.hostname.includes('*')) throw new Error('Expected exact CORS origins.');
  }
  const proxies=list(env.CRAFTCHA_TRUSTED_PROXIES).map(normalize);
  if(!proxies.every(ip=>isIP(ip))) throw new Error('Expected literal trusted proxy IP addresses.');
  const maxRequests=Number(env.CRAFTCHA_RATE_LIMIT_MAX ?? 60);
  if(!Number.isSafeInteger(maxRequests)||maxRequests<1||maxRequests>100000) throw new Error('Invalid request limit.');
  const peer=(socket?:string,forwarded?:string)=>{
    if(!socket || !isIP(socket)) return 'unknown';
    const remote=normalize(socket);
    // Only a single overwritten address from a specifically trusted reverse proxy is accepted.
    const value=forwarded?.trim();
    return proxies.includes(remote) && value && isIP(value) ? normalize(value) : remote;
  };
  return {host,production,secret,mode:mode as 'stateful'|'stateless',challengeKey,debug,corsOrigin,maxRequests,peer};
}
