import type { ChallengeRequest, SiteVerifyRequest, VerifyRequest } from '@craftcha/core';

type Obj = Record<string, unknown>;
const obj = (x: unknown): x is Obj => x !== null && typeof x === 'object' && !Array.isArray(x);
const keys = (o: Obj, allowed: string[]) => Object.keys(o).every(k => allowed.includes(k));
const num = (x: unknown, lo: number, hi: number): x is number => typeof x === 'number' && Number.isFinite(x) && x >= lo && x <= hi;
const int = (x: unknown, lo: number, hi: number): x is number => num(x, lo, hi) && Number.isSafeInteger(x);
const str = (x: unknown, limit: number): x is string => typeof x === 'string' && x.length > 0 && x.length <= limit;
const one = (x: unknown, vals: string[]) => typeof x === 'string' && vals.includes(x);
const slot = (x: unknown): x is string => typeof x === 'string' && /^(?:inv|grid):[0-8]$/.test(x);
const inv = (x: unknown) => slot(x) && x.startsWith('inv:');
const grid = (x: unknown) => slot(x) && x.startsWith('grid:');
const time = (x: unknown) => int(x, 0, 86_400_000);
const qty = (x: unknown) => int(x, 1, 64);
export function validChallenge(x: unknown): x is ChallengeRequest {
  return obj(x) && keys(x, ['locale','hintMode','targetItem','difficulty'])
    && (x.locale === undefined || one(x.locale, ['en','zh']))
    && (x.hintMode === undefined || one(x.hintMode, ['name','icon_only','recipe_hint']))
    && (x.difficulty === undefined || one(x.difficulty, ['easy','medium','hard']))
    && (x.targetItem === undefined || (str(x.targetItem, 96) && /^[a-z0-9_:-]+$/.test(x.targetItem)));
}
export function validSiteVerify(x: unknown): x is SiteVerifyRequest {
  return obj(x) && keys(x, ['secret','token','remoteIp']) && str(x.secret, 2048) && str(x.token, 256)
    && (x.remoteIp === undefined || str(x.remoteIp, 64));
}
function action(a: unknown): boolean {
  if (!obj(a) || !time(a.t)) return false;
  switch (a.op) {
    case 'MOVE': case 'SWAP': return keys(a, a.op === 'MOVE' ? ['op','t','from','to','qty'] : ['op','t','from','to'])
      && slot(a.from) && slot(a.to) && a.from !== a.to && (a.op === 'SWAP' || qty(a.qty));
    case 'CRAFT_TAKE': return keys(a,['op','t','to','times']) && inv(a.to) && qty(a.times);
    case 'SPLIT_DRAG': return keys(a,['op','t','from','targets','qtyEach']) && slot(a.from) && qty(a.qtyEach)
      && Array.isArray(a.targets) && a.targets.length >= 1 && a.targets.length <= 17
      && a.targets.every(t => slot(t) && t !== a.from) && new Set(a.targets).size === a.targets.length;
    case 'RETURN': return keys(a,['op','t','from','to']) && (a.from === undefined || grid(a.from))
      && (a.to === undefined || (a.from !== undefined && inv(a.to)));
    default: return false;
  }
}
export function validVerify(x: unknown): x is VerifyRequest {
  if (!(obj(x) && keys(x,['challengeId','challengeToken','inputMode','viewport','actions','telemetry'])
    && str(x.challengeId, 68) && /^chg_[0-9a-f]{32}$/.test(x.challengeId)
    && (x.challengeToken === undefined || str(x.challengeToken,65536)) && one(x.inputMode,['mouse','touch','keyboard'])
    && Array.isArray(x.actions) && x.actions.length >= 1 && x.actions.length <= 512 && x.actions.every(action))) return false;
  const v=x.viewport, t=x.telemetry;
  return obj(v) && keys(v,['w','h','dpr']) && int(v.w,1,32768) && int(v.h,1,32768) && num(v.dpr,0.05,32)
    && obj(t) && keys(t,['renderedAt','firstInteractMs','trustedRatio','slotHits','pointerTrack'])
    && int(t.renderedAt,1,Number.MAX_SAFE_INTEGER) && time(t.firstInteractMs) && num(t.trustedRatio,0,1)
    && Array.isArray(t.slotHits) && t.slotHits.length > 0 && t.slotHits.length <= 2048
    && t.slotHits.every(h => obj(h) && keys(h,['slot','rx','ry','t','source','visited'])
      && (slot(h.slot) || h.slot === 'output' || h.slot === 'reset') && time(h.t) && num(h.rx,0,1) && num(h.ry,0,1)
      && (h.source === undefined || one(h.source,['keyboard','pointer']))
      && (h.visited === undefined || (h.source!=='keyboard' && Array.isArray(h.visited) && h.visited.length>=2 && h.visited.length<=18
        && h.visited.every(slot) && new Set(h.visited).size===h.visited.length && h.visited.at(-1)===h.slot)))
    && Array.isArray(t.pointerTrack) && t.pointerTrack.length <= 4096
    && t.pointerTrack.every(p => Array.isArray(p) && p.length === 4 && time(p[0]) && int(p[1],-65536,65536)
      && int(p[2],-65536,65536) && int(p[3],0,2));
}
