import { describe,expect,it } from 'vitest';
import { validVerify } from '../src/validator/schema.js';
import { consistentEvidence } from '../src/validator/evidence.js';
import { ChallengeValidator } from '../src/validator/challenge-validator.js';
import type { StoredChallenge } from '../src/cache/store.js';
import type { VerifyRequest } from '@craftcha/core';
import { unitTrace,unitId } from './contract-fixture.js';

const now=Date.now(), record: StoredChallenge={challengeId:unitId,createdAt:now-3500,expiresAt:now+10000,escalationLevel:0,difficulty:'easy',
  plan:{difficulty:'easy',targetItem:'oak_planks',targetCount:1,stepDepth:1,initialInventory:[{slot:0,item:'oak_log',count:1}],steps:[],distractors:[],involvedItems:[]}};
const changes:[string,unknown][]=[
 ['inputMode','unknown'],['viewport',null],['viewport.w',0],['viewport.h',Infinity],['viewport.dpr',-1],
 ['actions',[]],['actions',{}],['actions.0.op','UNKNOWN'],['actions.0.qty',1.5],['actions.0.qty',0],['actions.0.qty',65],
 ['actions.0.from','inv:+0'],['actions.0.to','grid:9'],['actions.0.to','inv:0'],['actions.0.unexpected',true],
 ['actions.0.t',-1],['actions.0.t',NaN],['actions.1.times',0],['actions.1.to','grid:1'],
 ['telemetry',null],['telemetry.trustedRatio',2],['telemetry.trustedRatio',-1],['telemetry.trustedRatio','1'],
 ['telemetry.firstInteractMs',-1],['telemetry.firstInteractMs',700],['telemetry.renderedAt',0],
 ['telemetry.renderedAt',now-86400000],['telemetry.renderedAt',now+86400000],['telemetry.slotHits',[]],
 ['telemetry.slotHits.0.rx',1.01],['telemetry.slotHits.1.ry',-0.01],['telemetry.slotHits.1.t',1],
 ['telemetry.slotHits.1.slot','bogus'],['telemetry.slotHits.1.source','unknown'],['telemetry.slotHits.2.slot','grid:4'],
 ['telemetry.pointerTrack',[]],['telemetry.pointerTrack.0',[0,0]],['telemetry.pointerTrack.0.3',3],
 ['telemetry.pointerTrack.1.0',-10],['telemetry.pointerTrack.1.1',NaN],['telemetry.pointerTrack.0.1',30000],
 ['telemetry.pointerTrack.2.0',10000],['telemetry.pointerTrack.4.3',1],
 ['actions.1.t',1021],['actions.1.t',70000],['actions.0.t',300],['actions.1.t',3000],
 ['challengeId','not-an-id'],['challengeToken',''],['telemetry.slotHits.1',null],['viewport.unknown',false]
];
function mutate(o:unknown,path:string,value:unknown){
  const parts=path.split('.');let v=o as Record<string,unknown>;
  for(const k of parts.slice(0,-1))v=v[k] as Record<string,unknown>;
  v[parts.at(-1)!]=value;
}
describe('bounded, consistent verification data',()=>{
  it.each(changes)('rejects invalid %s (%s)',(path,value)=>{
    const req=unitTrace(unitId,record.createdAt); mutate(req,path,value);
    expect(new ChallengeValidator().validate(record,req).kind).toBe('reject');
  });
  it.each(['viewport','actions','inputMode','telemetry','challengeId'])('rejects absent %s',key=>{
    const req={...unitTrace(unitId,record.createdAt)} as Record<string,unknown>;delete req[key];expect(validVerify(req)).toBe(false);
  });
  it.each(['mouse','touch','keyboard'] as const)('accepts internally coherent %s data',mode=>{
    const req=unitTrace(unitId,record.createdAt,mode);expect(validVerify(req)).toBe(true);expect(consistentEvidence(record,req,now)).toBe(true);
  });
  it('rejects inconsistent device-only declarations and immobile points reported at three different slots',()=>{
    const req=unitTrace(unitId,record.createdAt);expect(consistentEvidence(record,{...req,inputMode:'keyboard'},now)).toBe(false);
    expect(consistentEvidence(record,{...req,telemetry:{...req.telemetry,pointerTrack:req.telemetry.pointerTrack.map(([dt,_x,_y,k])=>[dt,0,0,k])}},now)).toBe(false);
  });
  it('does not require movement for touch taps; permits keyboard and pointer use in one attempt',()=>{
    const req=unitTrace(unitId,record.createdAt);
    const hits=req.telemetry.slotHits.map((v,i)=>i===2?{...v,source:'keyboard' as const}:v);
    const mixed={...req,inputMode:'keyboard' as const,telemetry:{...req.telemetry,slotHits:hits,pointerTrack:req.telemetry.pointerTrack.slice(0,-1)}};
    expect(consistentEvidence(record,mixed,now)).toBe(true);
  });
  it('does not accept bulk records beyond the service limits',()=>{
    const req=unitTrace(unitId,record.createdAt);
    expect(validVerify({...req,actions:Array(513).fill(req.actions[0])})).toBe(false);
    expect(validVerify({...req,telemetry:{...req.telemetry,pointerTrack:Array(4097).fill([0,0,0,1])}})).toBe(false);
  });
  it('matches a long drag to the slots actually traversed, even when the release slot itself is not a usable destination',()=>{
    const r=unitTrace(unitId,record.createdAt);
    const req:VerifyRequest={...r, actions:[{t:2991,op:'SPLIT_DRAG',from:'inv:0',targets:['grid:1','grid:2'],qtyEach:1}],
      telemetry:{...r.telemetry,pointerTrack:[[540,5,8,0],[400,4,6,1],[2050,13,15,2]],slotHits:[
        {t:540,slot:'grid:0',rx:.2,ry:.3},{t:2990,slot:'grid:3',rx:.8,ry:.6,visited:['grid:0','grid:1','grid:2','grid:3']}]}};
    expect(validVerify(req)).toBe(true);expect(consistentEvidence(record,req,now)).toBe(true);
    expect(consistentEvidence(record,{...req,actions:[{t:2991,op:'SPLIT_DRAG',from:'inv:0',targets:['grid:8'],qtyEach:1}]},now)).toBe(false);
  });
  it('rejects replayed evidence for multiple craft gestures',()=>{
    const r=unitTrace(unitId,record.createdAt);
    expect(consistentEvidence(record,{...r,actions:[...r.actions,{...r.actions[1]!,t:1985}]},now)).toBe(false);
  });
  it.each([['SPLIT_DRAG',{from:'inv:0',targets:['grid:0','grid:0'],qtyEach:1}],['RETURN',{to:'inv:0'}],['SWAP',{from:'inv:0',to:'inv:0'}]])('checks %s action fields',(op,fields)=>{
    const r=unitTrace(unitId,record.createdAt);
    expect(validVerify({...r,actions:[{op,t:400,...fields as object}]})).toBe(false);
  });
});
