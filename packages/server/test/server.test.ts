import { describe,it,expect,vi,afterEach } from 'vitest';
import type { ChallengeResponse, InputMode, SiteVerifyResponse, VerifyResponse } from '@craftcha/core';
import { CraftchaService, MemoryRateLimitInterceptor, createCraftchaRoutes, MemoryCacheAdapter, RedisCacheAdapter } from '../src/index.js';
import { ChallengeEnvelope } from '../src/cache/token.js';
import { unitTrace } from './contract-fixture.js';

const endpoint='/v1/captcha/';
const json=(body:unknown)=>({method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
const time=Date.UTC(2026,1,1);
const key='Z'.repeat(42)+'A'; // test only, not a production secret
function fixture(mode:'stateful'|'stateless'='stateful',cache=new MemoryCacheAdapter()){
  let n=27;
  vi.useFakeTimers({toFake:['Date']}); vi.setSystemTime(time);
  const service=new CraftchaService({secret:'private-test-only',mode,challengeKey:key,cache,debug:true,
    rng:()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)});
  const app=createCraftchaRoutes(service);
  return {service,app,async issue(input:InputMode='touch'){
    const res=await app.request(endpoint+'challenge',json({difficulty:'easy',targetItem:'oak_planks'}));
    expect(res.status).toBe(200);
    const ch=await res.json() as ChallengeResponse;
    expect(ch.atlas.image.startsWith('data:image/png;base64,')).toBe(true);
    expect(Object.keys(ch.atlas.rects).every(t=>/^t_[0-9a-f]{4}$/.test(t))).toBe(true);
    vi.setSystemTime(time+3000);
    return {...unitTrace(ch.challengeId,time,input),challengeToken:ch.challengeToken};
  }};
}
afterEach(()=>vi.useRealTimers());
describe('valid product workflows',()=>{
  for (const mode of ['stateful','stateless'] as const) for(const input of ['mouse','touch','keyboard'] as const) {
    it(mode+' / '+input+' end to end: exactly one verification and one redemption',async()=>{
      const {app,issue}=fixture(mode);
      const req=await issue(input);
      const attempts=await Promise.all(Array.from({length:10},async()=>await (await app.request(endpoint+'verify',json(req))).json() as VerifyResponse));
      const accepted=attempts.filter(r=>r.status==='passed');
      expect(accepted).toHaveLength(1);
      const token=accepted[0]!.passToken;
      expect((await (await app.request(endpoint+'siteverify',json({secret:'wrong',token}))).json() as SiteVerifyResponse).success).toBe(false);
      const uses=await Promise.all(Array.from({length:10},async()=>await (await app.request(endpoint+'siteverify',json({secret:'private-test-only',token}))).json() as SiteVerifyResponse));
      expect(uses.filter(r=>r.success)).toHaveLength(1);
    });
  }
  it('requests another challenge after a coherent elevated-risk submission',async()=>{
    const {service,issue}=fixture();
    const req=await issue();
    const res=await service.verify({...req,telemetry:{...req.telemetry,slotHits:req.telemetry.slotHits.map(h=>({...h,rx:.5,ry:.5}))}});
    expect(res.status).toBe('escalate');
    if(res.status==='escalate')expect(res.nextChallenge.difficulty).toBe('medium');
  });
  it('rejects incorrect workbench replay even when input records are internally consistent',async()=>{
    const {service,issue}=fixture();
    const req=await issue();
    expect((await service.verify({...req,actions:[{...req.actions[0]!,op:'MOVE',from:'inv:0',to:'grid:4',qty:32},req.actions[1]!]})).status).toBe('failed');
  });
  it('keeps server-owned difficulty, hint settings and target policy',async()=>{
    const s=new CraftchaService({secret:'test',difficulty:'hard'});
    const ch=await s.createChallenge({difficulty:'easy',hintMode:'recipe_hint',targetItem:'oak_planks'});
    expect(ch.difficulty).toBe('hard'); expect(ch.hintMode).toBe('name');
    expect(ch.target.recipeStepsHint).toBeUndefined(); expect(s.getDebugPlan(ch.challengeId)).toBeUndefined();
  });
  it('rejects expired challenge and pass',async()=>{
    let f=fixture('stateless'); const req=await f.issue(); vi.setSystemTime(time+181000);
    expect((await f.service.verify(req)).status).toBe('failed');
    f=fixture(); const pass=await f.service.verify(await f.issue());
    expect(pass.status).toBe('passed');
    if(pass.status==='passed'){vi.setSystemTime(time+128000);expect((await f.service.siteverify({secret:'private-test-only',token:pass.passToken})).success).toBe(false);}
  });
});
// One fresh two-action product fixture per mutation and mode; no solver or live target.
const invalidInputs = [
  ['unknown input', (p:any)=>{p.inputMode='invalid';}],['missing input',(p:any)=>{delete p.inputMode;}],
  ['missing telemetry',(p:any)=>{delete p.telemetry;}],['missing trusted ratio',(p:any)=>{delete p.telemetry.trustedRatio;}],
  ['invalid trusted ratio',(p:any)=>{p.telemetry.trustedRatio=2;}],['missing first interaction',(p:any)=>{delete p.telemetry.firstInteractMs;}],
  ['negative first interaction',(p:any)=>{p.telemetry.firstInteractMs=-1;}],['missing viewport',(p:any)=>{delete p.viewport;}],
  ['invalid viewport',(p:any)=>{p.viewport.h=0;}],['empty mouse evidence',(p:any)=>{p.inputMode='mouse';p.telemetry.pointerTrack=[];p.telemetry.slotHits=[];}],
  ['empty touch evidence',(p:any)=>{p.inputMode='touch';p.telemetry.pointerTrack=[];p.telemetry.slotHits=[];}],['empty slot evidence',(p:any)=>{p.telemetry.slotHits=[];}],
  ['unknown slot',(p:any)=>{p.telemetry.slotHits[1].slot='unknown';}],['stale render timestamp',(p:any)=>{p.telemetry.renderedAt-=86400000;}],
  ['future render timestamp',(p:any)=>{p.telemetry.renderedAt+=86400000;}],['contradictory hit times',(p:any)=>{p.telemetry.slotHits[1].t=1;}],
  ['missing actions',(p:any)=>{p.actions=[];}],['incomplete actions',(p:any)=>{p.actions.pop();}],['unknown action',(p:any)=>{p.actions[0].op='UNKNOWN';}],
  ['nonmonotonic actions',(p:any)=>{p.actions[1].t=1;}],['invalid challenge ID',(p:any)=>{p.challengeId='wrong';}],['invalid quantity',(p:any)=>{p.actions[0].qty=-1;}],
] as const;
for(const mode of ['stateful','stateless'] as const) describe(mode+' HTTP negative contract matrix',()=>{
  it.each(invalidInputs)('%s cannot issue a pass credential',async(_label,edit)=>{
    const {app,issue}=fixture(mode); const req=await issue();
    edit(req);
    const result=await (await app.request(endpoint+'verify',json(req))).json() as VerifyResponse;
    expect(result.status).toBe('failed');expect(result).not.toHaveProperty('passToken');
  });
  it('escalates coherent but untrusted input instead of granting a pass',async()=>{
    const {service,issue}=fixture(mode);const req=await issue();
    const result=await service.verify({...req,telemetry:{...req.telemetry,trustedRatio:0}});
    expect(result.status).toBe('escalate');expect(result).not.toHaveProperty('passToken');
  });
});
describe('parsing, limits, and sanitized failures',()=>{
  for(const raw of ['null','[]','{"difficulty":"bogus"}','{"hintMode":3}','{','{"extra":true}']){
    it('rejects malformed challenge input: '+raw,async()=>{
      const {app}=fixture();const res=await app.request(endpoint+'challenge',{method:'POST',headers:{'content-type':'application/json'},body:raw});
      expect(res.status).toBe(400);expect(await res.json()).toEqual({error:'INVALID_REQUEST'});
    });
  }
  it('rejects oversized JSON and non-JSON posts',async()=>{
    const {app}=fixture();
    expect((await app.request(endpoint+'verify',json('x'.repeat(530000)))).status).toBe(413);
    expect((await app.request(endpoint+'siteverify',{method:'POST',body:'abc'})).status).toBe(400);
  });
  it('does not expose internal storage errors',async()=>{
    const cache=new MemoryCacheAdapter(); vi.spyOn(cache,'saveChallenge').mockRejectedValue(new Error('private stack marker'));
    const app=createCraftchaRoutes(new CraftchaService({secret:'test',cache}));
    const res=await app.request(endpoint+'challenge',json({}));expect(res.status).toBe(500);expect(await res.text()).not.toContain('private stack marker');
  });
  it('does not use client-chosen IP headers as rate-limit identities',async()=>{
    const app=createCraftchaRoutes(new CraftchaService({secret:'test',interceptors:[new MemoryRateLimitInterceptor({maxRequests:2})]}),{peerAddress:()=> '127.0.0.1'});
    for(let i=0;i<3;i++)expect((await app.request(endpoint+'challenge',{method:'POST',headers:{'x-forwarded-for':'192.0.2.'+(i+1)}})).status).toBe(i<2?200:429);
  });
});
describe('private envelopes and atomic adapters',()=>{
  it('round-trips with a shared key, generates different envelopes, never returns plaintext, and rejects stale format, damage or wrong key',async()=>{
    const a=new ChallengeEnvelope(key), b=new ChallengeEnvelope(key), other=new ChallengeEnvelope();
    const data={marker:'PRIVATE_UNIT_TEST_PLAN'};
    const one=await a.seal(data), two=await a.seal(data);
    expect(one).not.toBe(two);expect(one.startsWith('chg_v2.')).toBe(true);
    expect(one).not.toContain(data.marker);expect(await b.open(one)).toEqual(data);
    expect(await b.open(one+'.')).toBeNull();expect(await b.open(one.replace('chg_v2','chg_v1'))).toBeNull();expect(await other.open(one)).toBeNull();
    const damaged=one.slice(0,-5)+(one.at(-5)==='X'?'Y':'X')+one.slice(-4);expect(await b.open(damaged)).toBeNull();
  });
  it('requires a replay store in stateless mode',()=>{
    expect(()=>new CraftchaService({secret:'test',mode:'stateless',cache:{} as never})).toThrow(/atomic replay/);
  });
  it('refuses non-atomic Redis configurations without reading any key',()=>{
    const get=vi.fn(); expect(()=>new RedisCacheAdapter({set:vi.fn(),get,del:vi.fn()})).toThrow(/GETDEL/);expect(get).not.toHaveBeenCalled();
  });
  it('consumes challenge and pass with exactly one GETDEL each, never GET followed by DEL',async()=>{
    const db=new Map<string,string>();
    const getdel=vi.fn(async(k:string)=>{const v=db.get(k)??null;db.delete(k);return v;});
    const cache=new RedisCacheAdapter({set:async(k,v,o)=>{if(o?.nx&&db.has(k)) return null;db.set(k,v);return 'OK';},getdel});
    const ts=Date.now(), exp=ts+10000;
    await cache.savePassToken({token:'fixture',challengeId:'id',challengeTs:'now',riskScore:0,expiresAt:exp});
    await cache.saveChallenge({challengeId:'id',plan:{} as never,createdAt:ts,expiresAt:exp,difficulty:'easy',escalationLevel:0});
    const attempt=(fn:()=>Promise<unknown>)=>Promise.all(Array.from({length:20},fn));
    expect((await attempt(()=>cache.consumePassToken('fixture'))).filter(Boolean)).toHaveLength(1);
    expect((await attempt(()=>cache.consumeChallenge('id'))).filter(Boolean)).toHaveLength(1);
    expect((await attempt(()=>cache.markSpentId('id',exp))).filter(Boolean)).toHaveLength(1);
    expect(getdel).toHaveBeenCalledTimes(40);
  });
});
