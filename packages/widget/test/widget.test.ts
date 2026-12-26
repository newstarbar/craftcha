import { describe, it, expect, vi } from 'vitest';
import { computePreviewKey, replayActions, type ChallengeResponse } from '@craftcha/core';
import {
  HttpCraftchaTransport,
  TelemetryCollector,
  WIDGET_STYLES,
  WorkbenchInteractionController,
  decodePointerTrackForViz,
} from '../src/index.js';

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

  it('supports 1:1 vanilla MC PC output-to-cursor pickup, double-click gather, and hotbar 1-9 swap', async () => {
    const ctrl = new WorkbenchInteractionController(await makeMockCraftingTableChallenge());
    // Hotbar key 1 while hovering grid:4 moves inv:0 (oak_log) into grid:4
    await ctrl.handleHotbarSwap('grid:4', 0, 250);
    expect(ctrl.snapshot().grid[4]).toEqual({ token: 't_aaaa', count: 1 });
    expect(ctrl.snapshot().preview).toEqual({ token: 't_bbbb', count: 4 });

    // Vanilla MC PC click output: crafts 4 planks directly onto cursor!
    expect(await ctrl.handleCraftTake(500, false, true)).toBe(true);
    expect(ctrl.getHeld()).toEqual({ from: 'inv:0', token: 't_bbbb', qty: 4 });
    // Source slot is visually empty while held on cursor
    expect(ctrl.getVisibleSlot('inv:0')).toBeNull();

    // Drag-split directly from cursor across 2x2 grid
    await ctrl.handleSplitDrag(['grid:0', 'grid:1', 'grid:3', 'grid:4'], 'even', 900);
    expect(ctrl.getHeld()).toBeNull();

    // Double-click gather pulls all 4 planks back onto cursor, then re-split to craft table
    await ctrl.handleDoubleClickGather('grid:0', 1100);
    expect(ctrl.getHeld()?.qty).toBe(4);
    await ctrl.handleSplitDrag(['grid:0', 'grid:1', 'grid:3', 'grid:4'], 'even', 1400);
    expect(await ctrl.handleCraftTake(1700, true, false)).toBe(true);
    expect(ctrl.snapshot().targetCrafted).toBe(true);

    const replay = replayActions([{ slot: 0, item: 'oak_log', count: 1 }], ctrl.snapshot().actions, 'crafting_table', 1);
    expect(replay.valid).toBe(true);
    expect(replay.targetCrafted).toBe(true);
  });

  it('supports custom headers, credentials, and timeout errors in HttpCraftchaTransport', async () => {
    const mockFetch = vi.fn<typeof fetch>(async (url, init) => {
      expect(url).toBe('https://captcha.example.com/v1/captcha/challenge');
      expect((init?.headers as Record<string, string>)['X-Custom-Header']).toBe('craftcha-test');
      expect(init?.credentials).toBe('include');
      return new Response(JSON.stringify(await makeMockCraftingTableChallenge()), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });

    const transport = new HttpCraftchaTransport('https://captcha.example.com/', {
      headers: { 'X-Custom-Header': 'craftcha-test' },
      credentials: 'include',
      fetch: mockFetch,
    });
    const res = await transport.createChallenge({ difficulty: 'easy', locale: 'en' });
    expect(res.challengeId).toBe('chg_widget_test');
    expect(mockFetch).toHaveBeenCalledTimes(1);

    const abortFetch = vi.fn<typeof fetch>((_url, init) => {
      return new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          const err = new Error('aborted');
          err.name = 'AbortError';
          reject(err);
        });
      });
    });
    const slowTransport = new HttpCraftchaTransport('https://captcha.example.com', {
      timeoutMs: 10,
      fetch: abortFetch,
    });
    await expect(slowTransport.createChallenge({})).rejects.toThrow(/timed out/);
  });

  it('includes prefers-color-scheme auto theme and prefers-reduced-motion rules in styles', () => {
    expect(WIDGET_STYLES).toContain(':host([theme="auto"])');
    expect(WIDGET_STYLES).toContain('prefers-color-scheme: dark');
    expect(WIDGET_STYLES).toContain('prefers-reduced-motion: reduce');
  });
});
