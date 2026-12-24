import type { VerifyRequest } from '@craftcha/core';
import type { StoredChallenge } from '../cache/store.js';

// These are consistency checks, not evidence that browser-reported data is trustworthy.
export function consistentEvidence(r: StoredChallenge, req: VerifyRequest, now: number): boolean {
  const { actions, telemetry: t } = req;
  const age = now - r.createdAt;
  const lastAllowed = Math.min(r.expiresAt-r.createdAt, age+1000);
  const { slotHits: hits } = t;
  if (age < 0 || t.renderedAt < r.createdAt-120000 || t.renderedAt > now+120000) return false;
  let prev = -1;
  for (const a of actions) {
    if (a.t <= prev || a.t < t.firstInteractMs || a.t > lastAllowed) return false;
    prev = a.t;
  }
  let pt = 0, x = 0, y = 0;
  const presses: number[] = [], releases: number[] = [];
  const pressedAt: string[] = [], releasedAt: string[] = [];
  for (const [dt,dx,dy,type] of t.pointerTrack) {
    pt += dt; x += dx; y += dy;
    if (pt > lastAllowed || Math.abs(x) > Math.min(32768,2*req.viewport.w+1024) || Math.abs(y) > Math.min(32768,2*req.viewport.h+1024)) return false;
    if (type === 0) {presses.push(pt);pressedAt.push(x+','+y);}
    if (type === 2) {releases.push(pt);releasedAt.push(x+','+y);}
  }
  let pi=0, ri=0, keyCount=0, pointerCount=0;
  const distinctSlots=new Set<string>(), distinctPoints=new Set<string>();
  prev=-1;
  for (const hit of hits) {
    if (hit.t < prev || hit.t < t.firstInteractMs || hit.t > lastAllowed) return false;
    prev=hit.t;
    if (hit.source === 'keyboard') { keyCount++; continue; }
    pointerCount++;
    // A slot can be activated on down, or on release following a long drag.
    while (pi < presses.length && presses[pi]! < hit.t-100) pi++;
    while (ri < releases.length && releases[ri]! < hit.t-100) ri++;
    distinctSlots.add(hit.slot);
    if (hit.visited) {
      if(ri>=releases.length || releases[ri]!>hit.t+25 || !presses.length || presses[0]!>releases[ri]!) return false;
      distinctPoints.add(releasedAt[ri++]!);
    } else if (pi < presses.length && presses[pi]! <= hit.t+25) distinctPoints.add(pressedAt[pi++]!);
    else if (ri < releases.length && releases[ri]! <= hit.t+25) distinctPoints.add(releasedAt[ri++]!);
    else return false;
  }
  if (distinctSlots.size>=3 && distinctPoints.size===1) return false;
  if (req.inputMode === 'keyboard' ? keyCount === 0 : pointerCount === 0) return false;
  if (t.renderedAt+Math.max(actions.at(-1)!.t,pt,hits.at(-1)!.t)>now+120000) return false;
  const earliest = Math.min(presses[0] ?? Infinity, releases[0] ?? Infinity, hits[0]!.t);
  if (Math.abs(t.firstInteractMs-earliest) > 100) return false;
  let start=0;
  const used = new Map<number,{to:string,t:number,from:Set<string>}>();
  const consumed=new Set<number>();
  for (const a of actions) {
    // A quick-move or hotbar swap can be activated at either endpoint; a gather
    // can cause several moves from the same activation. Output takes are one per gesture.
    while (start < hits.length && hits[start]!.t < a.t-750) start++;
    let found=false;
    for (let i=start;i<hits.length && hits[i]!.t<=a.t+25;i++) {
      const h=hits[i]!;
      if (consumed.has(i)) continue;
      const compatible=a.op==='CRAFT_TAKE' ? h.slot==='output' : a.op==='RETURN' ? h.slot==='reset'||h.slot===a.from :
        a.op==='SPLIT_DRAG' ? !!h.visited && a.targets.every(v=>h.visited!.includes(v)) : h.slot===a.from||h.slot===a.to;
      if (!compatible) continue;
      const prior=used.get(i);
      if (prior) {
        // A single double-click gather can produce consecutive moves to one anchor, from distinct slots.
        if(a.op!=='MOVE'||a.to!==prior.to||h.slot!==a.to||a.t-prior.t>1||prior.from.has(a.from)) continue;
        prior.t=a.t; prior.from.add(a.from);
      } else if (a.op==='MOVE') used.set(i,{to:a.to,t:a.t,from:new Set([a.from])});
      else consumed.add(i);
      found=true;break;
    }
    if (!found) return false;
  }
  return true;
}
