import type { InputMode, PointerDelta, SlotHit, SlotRef, TelemetryPayload } from '@craftcha/core';

export interface DecodedPoint {
  readonly t: number;
  readonly x: number;
  readonly y: number;
  readonly evt: number;
}

export class TelemetryCollector {
  private renderedAt = Date.now();
  private firstInteractMs: number | null = null;
  private totalEvents = 0;
  private trustedEvents = 0;
  private inputMode: InputMode = 'mouse';
  private slotHits: SlotHit[] = [];
  private pointerTrack: PointerDelta[] = [];

  private lastTrackT = 0;
  private lastTrackX = 0;
  private lastTrackY = 0;
  private lastMoveRecordMs = 0;

  private readonly maxTrackPoints = 4096;
  private readonly moveThrottleMs = 16;

  public reset(now = Date.now()): void {
    this.inputMode = 'mouse';
    this.renderedAt = now;
    this.firstInteractMs = null;
    this.totalEvents = 0;
    this.trustedEvents = 0;
    this.slotHits = [];
    this.pointerTrack = [];
    this.lastTrackT = 0;
    this.lastTrackX = 0;
    this.lastTrackY = 0;
    this.lastMoveRecordMs = 0;
  }

  public getInputMode(): InputMode { return this.inputMode; }
  public getElapsedMs(now = Date.now()): number { return Math.max(0, Math.round(now - this.renderedAt)); }

  public recordPointer(evtType: 0 | 1 | 2, x: number, y: number, isTrusted: boolean, pointerType?: string, now = Date.now()): void {
    if (evtType === 0 && pointerType === 'touch') this.inputMode = 'touch';
    else if (evtType === 0 && (pointerType === 'mouse' || pointerType === 'pen')) this.inputMode = 'mouse';

    const elapsed = this.getElapsedMs(now);
    if (evtType === 0 || evtType === 2) {
      this.totalEvents++;
      if (isTrusted) this.trustedEvents++;
      if (this.firstInteractMs === null) this.firstInteractMs = elapsed;
    }

    if (evtType === 1) {
      if (now - this.lastMoveRecordMs < this.moveThrottleMs) return;
      this.lastMoveRecordMs = now;
    }
    if (this.pointerTrack.length >= this.maxTrackPoints - 1) {
      // Thin move samples in batches without dropping button events or changing later absolute positions.
      const compact: PointerDelta[] = [];
      let dt=0, dx=0, dy=0, skip=false;
      for (let i=0;i<this.pointerTrack.length;i++) {
        const [d,u,v,k]=this.pointerTrack[i]!;
        dt+=d; dx+=u; dy+=v;
        if (k===1 && i>0 && i<this.pointerTrack.length-1 && (skip=!skip)) continue;
        compact.push([dt,dx,dy,k]); dt=dx=dy=0;
      }
      this.pointerTrack=compact;
      if (compact.length >= this.maxTrackPoints) return;
    }

    const rx = Math.round(x), ry = Math.round(y);
    if (this.pointerTrack.length === 0) {
      this.pointerTrack.push([elapsed, rx, ry, evtType]);
    } else {
      this.pointerTrack.push([Math.max(0, elapsed - this.lastTrackT), rx - this.lastTrackX, ry - this.lastTrackY, evtType]);
    }
    this.lastTrackT = elapsed; this.lastTrackX = rx; this.lastTrackY = ry;
  }

  public recordSlotHit(slot: string, rx: number, ry: number, isTrusted: boolean, now = Date.now(), source: 'keyboard' | 'pointer' = 'pointer', visited?: readonly SlotRef[]): void {
    if (source === 'keyboard') this.inputMode = 'keyboard';
    const elapsed = this.getElapsedMs(now);
    if (this.firstInteractMs === null) this.firstInteractMs = elapsed;
    this.totalEvents++;
    if (isTrusted) this.trustedEvents++;
    this.slotHits.push({
      slot, source, ...(visited ? {visited:[...visited]} : {}),
      rx: Math.max(0, Math.min(1, Number(rx.toFixed(3)))),
      ry: Math.max(0, Math.min(1, Number(ry.toFixed(3)))),
      t: elapsed,
    });
  }

  public snapshot(): TelemetryPayload {
    const trustedRatio = this.totalEvents === 0 ? 1.0 : Number((this.trustedEvents / this.totalEvents).toFixed(3));
    return {
      renderedAt: this.renderedAt,
      firstInteractMs: this.firstInteractMs ?? 0,
      trustedRatio,
      slotHits: [...this.slotHits],
      pointerTrack: [...this.pointerTrack],
    };
  }
}

export function decodePointerTrackForViz(track: readonly PointerDelta[]): DecodedPoint[] {
  if (track.length === 0) return [];
  const pts: DecodedPoint[] = [];
  const first = track[0]!;
  let t = first[0], x = first[1], y = first[2];
  pts.push({ t, x, y, evt: first[3] });
  for (let i = 1; i < track.length; i++) {
    const [dt, dx, dy, evt] = track[i]!;
    t += dt; x += dx; y += dy;
    pts.push({ t, x, y, evt });
  }
  return pts;
}
