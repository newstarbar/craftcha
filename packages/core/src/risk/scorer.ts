import type {
  CraftAction,
  InputMode,
  PointerDelta,
  RiskDecision,
  RiskReport,
  RiskSignal,
  SlotHit,
  TelemetryPayload,
} from '../types/index.js';

export interface RiskEvaluationInput {
  readonly inputMode: InputMode;
  readonly actions: readonly CraftAction[];
  readonly telemetry: TelemetryPayload;
}

function mean(values: readonly number[]): number {
  if (values.length === 0) return 0;
  let sum = 0;
  for (const v of values) sum += v;
  return sum / values.length;
}

function stddev(values: readonly number[]): number {
  if (values.length < 2) return 0;
  const m = mean(values);
  let sumSq = 0;
  for (const v of values) {
    const d = v - m;
    sumSq += d * d;
  }
  return Math.sqrt(sumSq / values.length);
}

interface AbsolutePoint { t: number; x: number; y: number; evt: number; }

function decodePointerTrack(track: readonly PointerDelta[]): AbsolutePoint[] {
  if (track.length === 0) return [];
  const pts: AbsolutePoint[] = [];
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

function evaluateSlotHitEntropy(slotHits: readonly SlotHit[]): RiskSignal | null {
  if (slotHits.length < 3) return null;
  const stdX = stddev(slotHits.map((h) => h.rx));
  const stdY = stddev(slotHits.map((h) => h.ry));
  const combinedStd = Math.hypot(stdX, stdY);

  let centerHits = 0;
  for (const h of slotHits) {
    if (Math.abs(h.rx - 0.5) <= 0.03 && Math.abs(h.ry - 0.5) <= 0.03) centerHits++;
  }
  const centerRatio = centerHits / slotHits.length;

  if (centerRatio >= 0.8 && combinedStd < 0.025) {
    return { code: 'SLOT_HIT_DEAD_CENTER', score: 36, detail: `Slot clicks clustered at exact center (centerRatio=${centerRatio.toFixed(2)}, std=${combinedStd.toFixed(4)})` };
  }
  if (combinedStd < 0.04) {
    return { code: 'SLOT_HIT_LOW_ENTROPY', score: 24, detail: `Unusually uniform slot click distribution (std=${combinedStd.toFixed(4)})` };
  }
  return null;
}

function evaluateMouseTrajectory(track: readonly PointerDelta[]): RiskSignal[] {
  const signals: RiskSignal[] = [];
  const pts = decodePointerTrack(track);
  if (pts.length < 4) {
    signals.push({ code: 'MOUSE_TRACK_TOO_SPARSE', score: 26, detail: `Mouse interaction recorded only ${pts.length} pointer points (possible teleportation)` });
    return signals;
  }

  const segments: AbsolutePoint[][] = [];
  let current: AbsolutePoint[] = [pts[0]!];
  for (let i = 1; i < pts.length; i++) {
    const prev = pts[i - 1]!, cur = pts[i]!;
    if (cur.t - prev.t > 300 || cur.evt === 0) {
      if (current.length >= 4) segments.push(current);
      current = [cur];
    } else current.push(cur);
  }
  if (current.length >= 4) segments.push(current);
  if (segments.length === 0) return signals;

  let straightSegments = 0, constantSpeedSegments = 0, evaluatedSegments = 0;
  for (const seg of segments) {
    const start = seg[0]!, end = seg[seg.length - 1]!;
    const directDist = Math.hypot(end.x - start.x, end.y - start.y);
    if (directDist < 40) continue;
    evaluatedSegments++;
    let pathLen = 0;
    const speeds: number[] = [];
    for (let i = 1; i < seg.length; i++) {
      const a = seg[i - 1]!, b = seg[i]!;
      const d = Math.hypot(b.x - a.x, b.y - a.y);
      pathLen += d;
      speeds.push(d / Math.max(1, b.t - a.t));
    }
    if (pathLen / directDist < 1.003) straightSegments++;
    const speedMean = mean(speeds);
    const speedCv = speedMean > 0 ? stddev(speeds) / speedMean : 0;
    if (speeds.length >= 5 && speedCv < 0.09) constantSpeedSegments++;
  }

  if (evaluatedSegments > 0) {
    if (straightSegments / evaluatedSegments >= 0.75) {
      signals.push({ code: 'MOUSE_STRAIGHT_LINE', score: 28, detail: `Mouse paths lack natural curvature (${straightSegments}/${evaluatedSegments} straight segments)` });
    }
    if (constantSpeedSegments / evaluatedSegments >= 0.7) {
      signals.push({ code: 'MOUSE_CONSTANT_VELOCITY', score: 18, detail: `Velocity profile violates Fitts's law (${constantSpeedSegments}/${evaluatedSegments} uniform-speed segments)` });
    }
  }
  return signals;
}

function evaluateTimingCadence(firstInteractMs: number, actions: readonly CraftAction[]): RiskSignal[] {
  const signals: RiskSignal[] = [];
  if (firstInteractMs < 150) {
    signals.push({ code: 'FIRST_INTERACT_TOO_FAST', score: 26, detail: `First interaction occurred in ${firstInteractMs}ms (< 150ms cognitive threshold)` });
  }
  if (actions.length >= 4) {
    const intervals: number[] = [];
    for (let i = 1; i < actions.length; i++) intervals.push(Math.max(1, actions[i]!.t - actions[i - 1]!.t));
    const avg = mean(intervals);
    const cv = avg > 0 ? stddev(intervals) / avg : 0;
    if (cv < 0.08) {
      signals.push({ code: 'MECHANICAL_ACTION_CADENCE', score: 24, detail: `Action timing intervals are mechanically uniform (CV=${cv.toFixed(4)})` });
    }
  }
  return signals;
}

export function evaluateRisk(input: RiskEvaluationInput): RiskReport {
  const { inputMode, actions, telemetry } = input;
  const signals: RiskSignal[] = [];

  if (telemetry.trustedRatio < 1.0) {
    const untrustedPenalty =
      telemetry.trustedRatio <= 0.5 ? 65 : Math.round((1 - telemetry.trustedRatio) * 80 + 25);
    signals.push({ code: 'UNTRUSTED_EVENTS', score: Math.min(75, untrustedPenalty), detail: `Synthetic DOM events detected (trustedRatio=${telemetry.trustedRatio.toFixed(2)})` });
  }

  if (inputMode === 'mouse' || inputMode === 'touch') {
    const slotSignal = evaluateSlotHitEntropy(telemetry.slotHits);
    if (slotSignal) signals.push(slotSignal);
  }
  if (inputMode === 'mouse') signals.push(...evaluateMouseTrajectory(telemetry.pointerTrack));
  signals.push(...evaluateTimingCadence(telemetry.firstInteractMs, actions));

  const riskScore = Math.max(0, Math.min(100, Math.round(signals.reduce((acc, s) => acc + s.score, 0))));
  const decision: RiskDecision = riskScore <= 35 ? 'pass' : riskScore <= 69 ? 'escalate' : 'reject';

  return { riskScore, decision, signals, inputMode };
}
