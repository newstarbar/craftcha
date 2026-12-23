import { describe, it, expect } from 'vitest';
import { computePreviewKey, replayActions, type ChallengeResponse } from '@craftcha/core';
import { TelemetryCollector, WorkbenchInteractionController, decodePointerTrackForViz } from '../src/index.js';

async function makeMockCraftingTableChallenge(): Promise<ChallengeResponse> {
  const salt = 's_test123', tLog = 't_aaaa', tPlank = 't_bbbb', tTable = 't_cccc';
  const kLogToPlank = await computePreviewKey([tLog, null, null, null, null, null, null, null, null], salt);
  const kPlankToTable = await computePreviewKey([tPlank, tPlank, null, tPlank, tPlank, null, null, null, null], salt);
  return {
    challengeId: 'chg_widget_test', expiresAt: Date.now() + 60_000, difficulty: 'easy', hintMode: 'name',
    atlas: { image: 'data:image/png;base64,', tileSize: 32, rects: { [tLog]: [0, 0], [tPlank]: [32, 0], [tTable]: [64, 0] } },
    target: { token: tTable, count: 1, hintLabel: '工作台' },
    inventory: [{ slot: 0, token: tLog, count: 1 }],
    previewSalt: salt,
    previewMap: { [kLogToPlank]: { token: tPlank, count: 4 }, [kPlankToTable]: { token: tTable, count: 1 } },
  };
}

describe('@craftcha/widget — Interaction FSM & Telemetry', () => {
  it('completes multi-step crafting via PC clicks + SPLIT_DRAG and replays 100% on core FSM', async () => {
    const ctrl = new WorkbenchInteractionController(await makeMockCraftingTableChallenge());
    await ctrl.handleLeftClick('inv:0', 300);
    await ctrl.handleLeftClick('grid:4', 480);
    expect(ctrl.snapshot().preview).toEqual({ token: 't_bbbb', count: 4 });
    expect(await ctrl.handleCraftTake(700)).toBe(true);
    await ctrl.handleLeftClick('inv:0', 950);
    await ctrl.handleSplitDrag(['grid:0', 'grid:1', 'grid:3', 'grid:4'], 'even', 1300);
    expect(await ctrl.handleCraftTake(1650)).toBe(true);
    expect(ctrl.snapshot().targetCrafted).toBe(true);
    const replay = replayActions([{ slot: 0, item: 'oak_log', count: 1 }], ctrl.snapshot().actions, 'crafting_table', 1);
    expect(replay.valid).toBe(true);
    expect(replay.targetCrafted).toBe(true);
  });

  it('supports touch tap-to-place-1 mode and grid return', async () => {
    const ctrl = new WorkbenchInteractionController(await makeMockCraftingTableChallenge());
    await ctrl.handleTouchTap('inv:0', 300);
    await ctrl.handleTouchTap('grid:0', 500);
    expect(ctrl.snapshot().grid[0]).toEqual({ token: 't_aaaa', count: 1 });
    await ctrl.handleReturnAll(750);
    expect(ctrl.snapshot().grid[0]).toBeNull();
  });

  it('delta-encodes pointer tracks accurately and tracks trustedRatio & slotHits', () => {
    const tel = new TelemetryCollector();
    tel.reset(1000);
    tel.recordPointer(0, 100, 200, true, 'mouse', 1200);
    tel.recordPointer(1, 125, 190, true, 'mouse', 1230);
    tel.recordPointer(2, 140, 185, true, 'mouse', 1260);
    tel.recordSlotHit('inv:0', 0.4123, 0.5876, true, 1265);
    const snap = tel.snapshot();
    expect(snap.firstInteractMs).toBe(200);
    expect(snap.trustedRatio).toBe(1.0);
    expect(decodePointerTrackForViz(snap.pointerTrack)).toEqual([
      { t: 200, x: 100, y: 200, evt: 0 },
      { t: 230, x: 125, y: 190, evt: 1 },
      { t: 260, x: 140, y: 185, evt: 2 },
    ]);
  });
});
