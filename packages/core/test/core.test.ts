import { describe, it, expect } from 'vitest';
import {
  RECIPES,
  ITEMS,
  matchRecipe,
  cropGrid,
  generateChallengePlan,
  solveChallenge,
  replayActions,
  evaluateRisk,
  computePreviewKey,
  normalizeTokenGrid,
  type Difficulty,
  type CraftAction,
  type PointerDelta,
} from '../src/index.js';

function createSeededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

describe('@craftcha/core — Recipe Dataset & Matcher', () => {
  it('contains 70+ valid vanilla crafting-table recipes referencing known items', () => {
    expect(RECIPES.length).toBeGreaterThanOrEqual(70);
    for (const r of RECIPES) {
      expect(ITEMS[r.result.item]).toBeDefined();
      expect(r.result.count).toBeGreaterThan(0);
    }
  });

  it('matches shaped recipes with arbitrary translation and horizontal mirror symmetry', () => {
    const grid = [
      null, 'cobblestone', 'cobblestone',
      null, 'stick', 'cobblestone',
      null, 'stick', null,
    ];
    expect(matchRecipe(grid)?.id).toBe('stone_axe');

    const stickGrid = [
      null, null, null,
      null, null, 'birch_planks',
      null, null, 'spruce_planks',
    ];
    expect(matchRecipe(stickGrid)?.id).toBe('stick');
  });

  it('matches shapeless recipes regardless of cell placement', () => {
    const bookGrid = [
      'paper', null, 'leather',
      null, 'paper', null,
      null, null, 'paper',
    ];
    expect(matchRecipe(bookGrid)?.id).toBe('book');
  });

  it('matches tag-based ingredients (#planks, #stone_tool_materials, #wool)', () => {
    const pickaxeGrid = [
      'blackstone', 'blackstone', 'blackstone',
      null, 'stick', null,
      null, 'stick', null,
    ];
    expect(matchRecipe(pickaxeGrid)?.id).toBe('stone_pickaxe');
  });

  it('crops empty grids safely and computes deterministic salted preview keys', async () => {
    expect(cropGrid(new Array(9).fill(null))).toEqual({ height: 0, width: 0, cells: [] });
    const g1 = ['t_1', null, null, 't_2', null, null, null, null, null];
    const g2 = [null, null, 't_1', null, null, 't_2', null, null, null];
    expect(normalizeTokenGrid(g1)).toBe(normalizeTokenGrid(g2));
    const k1 = await computePreviewKey(g1, 'salt_abc');
    const k2 = await computePreviewKey(g2, 'salt_abc');
    expect(k1).toBe(k2);
    expect(k1).toHaveLength(16);
  });
});

describe('@craftcha/core — 500-Run Fuzz Test (DAG -> Solver -> FSM Replay)', () => {
  it('generates, solves, and deterministically replays 500 random challenges with 100% pass rate', () => {
    const rng = createSeededRng(20261223);
    const difficulties: Difficulty[] = ['easy', 'medium', 'hard'];
    let passed = 0;

    for (let i = 0; i < 500; i++) {
      const diff = difficulties[i % 3]!;
      const plan = generateChallengePlan(diff, rng);
      expect(plan.initialInventory.length).toBeLessThanOrEqual(9);
      expect(plan.steps.length).toBeGreaterThanOrEqual(1);

      const solved = solveChallenge(plan);
      expect(solved.solvable).toBe(true);
      expect(solved.actions.length).toBeGreaterThan(0);

      const replay = replayActions(plan.initialInventory, solved.actions, plan.targetItem, plan.targetCount);
      expect(replay.valid).toBe(true);
      expect(replay.targetCrafted).toBe(true);
      expect(replay.craftedCount).toBeGreaterThanOrEqual(plan.targetCount);
      passed++;
    }
    expect(passed).toBe(500);
  });
});

describe('@craftcha/core — FSM Anti-Cheat & Conservation Rules', () => {
  it('rejects item duplication / over-moving more items than exist', () => {
    const inv = [{ slot: 0, item: 'oak_log', count: 1 }];
    const actions: CraftAction[] = [{ t: 500, op: 'MOVE', from: 'inv:0', to: 'grid:0', qty: 2 }];
    const res = replayActions(inv, actions, 'oak_planks', 1);
    expect(res.valid).toBe(false);
    expect(res.failedActionIndex).toBe(0);
  });

  it('rejects crafting when grid does not match any valid recipe', () => {
    const inv = [{ slot: 0, item: 'cobblestone', count: 1 }];
    const actions: CraftAction[] = [
      { t: 500, op: 'MOVE', from: 'inv:0', to: 'grid:4', qty: 1 },
      { t: 900, op: 'CRAFT_TAKE', to: 'inv:1', times: 1 },
    ];
    const res = replayActions(inv, actions, 'furnace', 1);
    expect(res.valid).toBe(false);
    expect(res.failedActionIndex).toBe(1);
  });

  it('supports SPLIT_DRAG and RETURN actions with strict conservation', () => {
    const inv = [{ slot: 0, item: 'oak_planks', count: 4 }];
    const actions: CraftAction[] = [
      { t: 400, op: 'SPLIT_DRAG', from: 'inv:0', targets: ['grid:0', 'grid:1', 'grid:3', 'grid:4'], qtyEach: 1 },
      { t: 800, op: 'RETURN' },
      { t: 1200, op: 'SPLIT_DRAG', from: 'inv:0', targets: ['grid:0', 'grid:1', 'grid:3', 'grid:4'], qtyEach: 1 },
      { t: 1600, op: 'CRAFT_TAKE', to: 'inv:0', times: 1 },
    ];
    const res = replayActions(inv, actions, 'crafting_table', 1);
    expect(res.valid).toBe(true);
    expect(res.targetCrafted).toBe(true);
  });

  it('rejects non-monotonic timestamps in action sequences', () => {
    const inv = [{ slot: 0, item: 'oak_log', count: 1 }];
    const actions: CraftAction[] = [
      { t: 800, op: 'MOVE', from: 'inv:0', to: 'grid:4', qty: 1 },
      { t: 600, op: 'CRAFT_TAKE', to: 'inv:0', times: 1 },
    ];
    expect(replayActions(inv, actions, 'oak_planks', 1).valid).toBe(false);
  });
});

describe('@craftcha/core — Behavioral Risk Scoring', () => {
  it('passes a fast veteran Minecraft player with natural human mouse curvature & slot jitter', () => {
    const humanTrack: PointerDelta[] = [
      [320, 100, 300, 0], [16, 4, -2, 1], [16, 12, -8, 1], [16, 28, -19, 1],
      [16, 36, -24, 1], [16, 25, -14, 1], [16, 11, -5, 1], [16, 3, -1, 2],
    ];
    const report = evaluateRisk({
      inputMode: 'mouse',
      actions: [
        { t: 380, op: 'MOVE', from: 'inv:0', to: 'grid:4', qty: 1 },
        { t: 690, op: 'CRAFT_TAKE', to: 'inv:0', times: 1 },
        { t: 1050, op: 'MOVE', from: 'inv:0', to: 'grid:1', qty: 1 },
        { t: 1210, op: 'MOVE', from: 'inv:0', to: 'grid:4', qty: 1 },
        { t: 1640, op: 'CRAFT_TAKE', to: 'inv:1', times: 1 },
      ],
      telemetry: {
        renderedAt: Date.now() - 2000,
        firstInteractMs: 320,
        trustedRatio: 1.0,
        slotHits: [
          { slot: 'inv:0', rx: 0.34, ry: 0.62, t: 350 },
          { slot: 'grid:4', rx: 0.58, ry: 0.41, t: 410 },
          { slot: 'output', rx: 0.46, ry: 0.55, t: 690 },
          { slot: 'grid:1', rx: 0.61, ry: 0.38, t: 1050 },
        ],
        pointerTrack: humanTrack,
      },
    });
    expect(report.decision).toBe('pass');
    expect(report.riskScore).toBeLessThanOrEqual(35);
  });

  it('rejects a bot with straight-line constant-velocity cursor, dead-center clicks, and synthetic events', () => {
    const botTrack: PointerDelta[] = [
      [50, 100, 100, 0], [10, 20, 0, 1], [10, 20, 0, 1], [10, 20, 0, 1],
      [10, 20, 0, 1], [10, 20, 0, 1], [10, 20, 0, 2],
    ];
    const report = evaluateRisk({
      inputMode: 'mouse',
      actions: [
        { t: 80, op: 'MOVE', from: 'inv:0', to: 'grid:0', qty: 1 },
        { t: 180, op: 'MOVE', from: 'inv:0', to: 'grid:1', qty: 1 },
        { t: 280, op: 'MOVE', from: 'inv:0', to: 'grid:3', qty: 1 },
        { t: 380, op: 'MOVE', from: 'inv:0', to: 'grid:4', qty: 1 },
        { t: 480, op: 'CRAFT_TAKE', to: 'inv:0', times: 1 },
      ],
      telemetry: {
        renderedAt: Date.now() - 1000,
        firstInteractMs: 50,
        trustedRatio: 0.0,
        slotHits: [
          { slot: 'inv:0', rx: 0.5, ry: 0.5, t: 80 },
          { slot: 'grid:0', rx: 0.5, ry: 0.5, t: 180 },
          { slot: 'grid:1', rx: 0.5, ry: 0.5, t: 280 },
          { slot: 'grid:3', rx: 0.5, ry: 0.5, t: 380 },
        ],
        pointerTrack: botTrack,
      },
    });
    expect(report.decision).toBe('reject');
    expect(report.riskScore).toBeGreaterThanOrEqual(70);
    expect(report.signals.map((s) => s.code)).toContain('UNTRUSTED_EVENTS');
    expect(report.signals.map((s) => s.code)).toContain('SLOT_HIT_DEAD_CENTER');
    expect(report.signals.map((s) => s.code)).toContain('MOUSE_STRAIGHT_LINE');
  });

  it('does not penalize touch users for missing mouse cursor trajectory', () => {
    const report = evaluateRisk({
      inputMode: 'touch',
      actions: [
        { t: 520, op: 'MOVE', from: 'inv:0', to: 'grid:4', qty: 1 },
        { t: 1100, op: 'CRAFT_TAKE', to: 'inv:0', times: 1 },
      ],
      telemetry: {
        renderedAt: Date.now() - 2000,
        firstInteractMs: 480,
        trustedRatio: 1.0,
        slotHits: [
          { slot: 'inv:0', rx: 0.42, ry: 0.57, t: 500 },
          { slot: 'grid:4', rx: 0.61, ry: 0.44, t: 740 },
          { slot: 'output', rx: 0.38, ry: 0.49, t: 1100 },
        ],
        pointerTrack: [],
      },
    });
    expect(report.decision).toBe('pass');
    expect(report.riskScore).toBe(0);
  });
});
