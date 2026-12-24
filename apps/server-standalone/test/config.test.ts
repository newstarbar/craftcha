import { describe,it,expect } from 'vitest';
import { securityConfig } from '../src/security-config.js';
describe('standalone security configuration',()=>{
 const prod={NODE_ENV:'production', CRAFTCHA_SECRET:'x'.repeat(40)};
 it('uses loopback and explicit local CORS defaults',()=>{const c=securityConfig({});expect(c.host).toBe('127.0.0.1');expect(c.corsOrigin).not.toContain('*');});
 it.each([ {NODE_ENV:'production'}, {HOST:'0.0.0.0'}, {...prod,CRAFTCHA_DEBUG:'true'}, {...prod,CRAFTCHA_CORS_ORIGIN:'*'}, {...prod,CRAFTCHA_MODE:'stateless'}, {...prod,CRAFTCHA_MODE:'stateless',CRAFTCHA_CHALLENGE_KEY:prod.CRAFTCHA_SECRET}, {...prod,CRAFTCHA_RATE_LIMIT_MAX:'NaN'},{...prod,CRAFTCHA_CORS_ORIGIN:'https://example.com/p'},{...prod,CRAFTCHA_TRUSTED_PROXIES:'*'} ])('refuses unsafe production setup %#',env=>{expect(()=>securityConfig(env)).toThrow();});
 it('keeps same-origin by default in production',()=>{expect(securityConfig(prod).corsOrigin).toEqual([]);});
 it('only trusts a single overwritten address from an explicitly trusted peer',()=>{
   const c=securityConfig({...prod,CRAFTCHA_TRUSTED_PROXIES:'127.0.0.1'});
   expect(c.peer('192.0.2.1','10.0.0.1')).toBe('192.0.2.1');
   expect(c.peer('::ffff:127.0.0.1','192.0.2.15')).toBe('192.0.2.15');
   expect(c.peer('127.0.0.1','x, 192.0.2.15')).toBe('127.0.0.1');
 });
});
