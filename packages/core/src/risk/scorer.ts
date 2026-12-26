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

export interface RiskThresholds {
  /** Maximum score (inclusive) to pass directly. Defaults to 35. */
  readonly passMax?: number;
  /** Maximum score (inclusive) to escalate before rejecting. Defaults to 69. */
  readonly escalateMax?: number;
}

export interface RiskEvaluationInput {
  readonly inputMode: InputMode;
  readonly actions: readonly CraftAction[];
  readonly telemetry: TelemetryPayload;
  readonly thresholds?: RiskThresholds;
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

  // 1. Detect teleport-style bot clicks (very few pointermove samples per click)
  let moveCount = 0;
  let downCount = 0;
  let teleportJumps = 0;
  const clickDwells: number[] = [];
  let lastDown: AbsolutePoint | null = null;

  for (let i = 0; i < pts.length; i++) {
    const cur = pts[i]!;
    if (cur.evt === 1) moveCount++;
    else if (cur.evt === 0) {
      downCount++;
      lastDown = cur;
    } else if (cur.evt === 2 && lastDown) {
      const dwell = cur.t - lastDown.t;
      const dist = Math.hypot(cur.x - lastDown.x, cur.y - lastDown.y);
      if (dist < 10 && dwell >= 0 && dwell < 1000) clickDwells.push(dwell);
      lastDown = null;
    }
    if (i > 0) {
      const prev = pts[i - 1]!;
      const stepDist = Math.hypot(cur.x - prev.x, cur.y - prev.y);
      if (stepDist > 45 && cur.t - prev.t < 200) teleportJumps++;
    }
  }

  if (downCount >= 4) {
    const movesPerClick = moveCount / downCount;
    if (movesPerClick < 3.0) {
      signals.push({
        code: 'MOUSE_TELEPORT_JUMPS',
        score: 34,
        detail: `Cursor teleported between clicks with minimal movement (${movesPerClick.toFixed(2)} moves/click, ${teleportJumps} large jumps)`,
      });
    }
  }

  if (clickDwells.length >= 4) {
    const sorted = [...clickDwells].sort((a, b) => a - b);
    const medianDwell = sorted[Math.floor(sorted.length / 2)]!;
    const ultraShortRatio = clickDwells.filter((d) => d < 25).length / clickDwells.length;
    if (medianDwell < 24 && ultraShortRatio >= 0.7) {
      signals.push({
        code: 'CLICK_DURATION_ROBOTIC',
        score: 22,
        detail: `Click press-release dwell time is inhumanly short (median=${medianDwell}ms, <25ms ratio=${ultraShortRatio.toFixed(2)})`,
      });
    }
  }

  // 2. Segment continuous mouse strokes for curvature & Fitts's law velocity checks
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

function evaluateTimingCadence(
  firstInteractMs: number,
  actions: readonly CraftAction[],
  slotHits: readonly SlotHit[]
): RiskSignal[] {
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

  // Detect burst mechanical click cadence inside LLM tool-call batches (e.g. 99ms, 101ms, 101ms, 99ms)
  if (slotHits.length >= 5) {
    const burstIntervals: number[] = [];
    for (let i = 1; i < slotHits.length; i++) {
      const dt = slotHits[i]!.t - slotHits[i - 1]!.t;
      if (dt > 0 && dt < 500) burstIntervals.push(dt);
    }
    if (burstIntervals.length >= 4) {
      const avg = mean(burstIntervals);
      const cv = avg > 0 ? stddev(burstIntervals) / avg : 0;
      if (cv < 0.085) {
        signals.push({
          code: 'BURST_MECHANICAL_CADENCE',
          score: 22,
          detail: `Rapid click burst has mechanical fixed interval (n=${burstIntervals.length}, mean=${avg.toFixed(1)}ms, CV=${cv.toFixed(4)})`,
        });
      }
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
  signals.push(...evaluateTimingCadence(telemetry.firstInteractMs, actions, telemetry.slotHits));

  const riskScore = Math.max(0, Math.min(100, Math.round(signals.reduce((acc, s) => acc + s.score, 0))));
  const passMax =
    typeof input.thresholds?.passMax === 'number' && Number.isFinite(input.thresholds.passMax)
      ? Math.max(0, Math.min(100, input.thresholds.passMax))
      : 35;
  const escalateMax =
    typeof input.thresholds?.escalateMax === 'number' && Number.isFinite(input.thresholds.escalateMax)
      ? Math.max(passMax, Math.min(100, input.thresholds.escalateMax))
      : Math.max(passMax, 69);
  const decision: RiskDecision = riskScore <= passMax ? 'pass' : riskScore <= escalateMax ? 'escalate' : 'reject';

  return { riskScore, decision, signals, inputMode };
}
