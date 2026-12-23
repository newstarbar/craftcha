import { ITEMS, resolveTag } from '../data/items.js';
import { RECIPES, RECIPES_BY_OUTPUT } from '../data/recipes.js';
import {
  applyAction,
  asGridSlot,
  asInvSlot,
  createWorkbenchState,
  INVENTORY_SIZE,
  MAX_STACK_SIZE,
} from '../fsm/workbench.js';
import type {
  CraftAction,
  CraftingStepPlan,
  Difficulty,
  GeneratedChallengePlan,
  Ingredient,
  ItemId,
  Recipe,
} from '../types/index.js';

export type RngFn = () => number;

export function computeItemDepths(recipes: readonly Recipe[] = RECIPES): Map<ItemId, number> {
  const memo = new Map<ItemId, number>();
  const visiting = new Set<ItemId>();

  function getDepth(itemId: ItemId): number {
    const cached = memo.get(itemId);
    if (cached !== undefined) return cached;
    if (visiting.has(itemId)) return 0;
    const producers = RECIPES_BY_OUTPUT.get(itemId);
    if (!producers || producers.length === 0) {
      memo.set(itemId, 0);
      return 0;
    }
    visiting.add(itemId);
    let minRecipeDepth = Infinity;
    for (const recipe of producers) {
      const ings = getRecipeIngredients(recipe);
      let maxIngDepth = 0;
      for (const ing of ings) {
        const candidates = 'item' in ing ? [ing.item] : resolveTag(ing.tag);
        let bestCand = Infinity;
        for (const c of candidates) {
          const d = getDepth(c);
          if (d < bestCand) bestCand = d;
        }
        if (bestCand > maxIngDepth) maxIngDepth = bestCand;
      }
      const recipeDepth = maxIngDepth + 1;
      if (recipeDepth < minRecipeDepth) minRecipeDepth = recipeDepth;
    }
    visiting.delete(itemId);
    const finalDepth = Number.isFinite(minRecipeDepth) ? minRecipeDepth : 0;
    memo.set(itemId, finalDepth);
    return finalDepth;
  }

  for (const r of recipes) getDepth(r.result.item);
  return memo;
}

function getRecipeIngredients(recipe: Recipe): Ingredient[] {
  if (recipe.type === 'shapeless') return [...recipe.ingredients];
  const list: Ingredient[] = [];
  for (const row of recipe.pattern) {
    for (const ch of row) {
      if (ch !== ' ') {
        const ing = recipe.key[ch];
        if (ing) list.push(ing);
      }
    }
  }
  return list;
}

function resolveIngredientItem(
  ing: Ingredient,
  woodVariant: 'oak' | 'birch' | 'spruce',
  stoneVariant: 'cobblestone' | 'blackstone',
  woolVariant: 'white_wool' | 'red_wool'
): ItemId {
  if ('item' in ing) return ing.item;
  if (ing.tag === '#minecraft:logs') return `${woodVariant}_log`;
  if (ing.tag === '#minecraft:planks') return `${woodVariant}_planks`;
  if (ing.tag === '#minecraft:stone_tool_materials') return stoneVariant;
  if (ing.tag === '#minecraft:wool') return woolVariant;
  return resolveTag(ing.tag)[0] ?? 'oak_planks';
}

interface InternalPlanBuild {
  steps: CraftingStepPlan[];
  rawMaterials: Map<ItemId, number>;
  involvedItems: Set<ItemId>;
}

function expandTargetRequirements(
  targetItem: ItemId,
  targetCount: number,
  woodVariant: 'oak' | 'birch' | 'spruce',
  stoneVariant: 'cobblestone' | 'blackstone',
  woolVariant: 'white_wool' | 'red_wool'
): InternalPlanBuild {
  const surplus = new Map<ItemId, number>();
  const rawMaterials = new Map<ItemId, number>();
  const stepCounts = new Map<string, { recipe: Recipe; times: number }>();
  const stepOrder: string[] = [];
  const involvedItems = new Set<ItemId>([targetItem]);

  function acquire(itemId: ItemId, qtyNeeded: number): void {
    involvedItems.add(itemId);
    const avail = surplus.get(itemId) ?? 0;
    if (avail >= qtyNeeded) {
      surplus.set(itemId, avail - qtyNeeded);
      return;
    }
    const deficit = qtyNeeded - avail;
    surplus.set(itemId, 0);

    const producers = RECIPES_BY_OUTPUT.get(itemId);
    if (!producers || producers.length === 0) {
      rawMaterials.set(itemId, (rawMaterials.get(itemId) ?? 0) + deficit);
      return;
    }

    const recipe = producers[0]!;
    const craftTimes = Math.ceil(deficit / recipe.result.count);
    const totalProduced = craftTimes * recipe.result.count;
    const leftover = totalProduced - deficit;
    if (leftover > 0) surplus.set(itemId, (surplus.get(itemId) ?? 0) + leftover);

    const ings = getRecipeIngredients(recipe);
    const perCraftCounts = new Map<ItemId, number>();
    for (const ing of ings) {
      const concrete = resolveIngredientItem(ing, woodVariant, stoneVariant, woolVariant);
      perCraftCounts.set(concrete, (perCraftCounts.get(concrete) ?? 0) + 1);
    }

    for (const [depItem, perCraft] of perCraftCounts) {
      acquire(depItem, perCraft * craftTimes);
    }

    const existing = stepCounts.get(recipe.id);
    if (existing) existing.times += craftTimes;
    else {
      stepCounts.set(recipe.id, { recipe, times: craftTimes });
      stepOrder.push(recipe.id);
    }
  }

  acquire(targetItem, targetCount);

  const steps: CraftingStepPlan[] = stepOrder.map((id) => {
    const entry = stepCounts.get(id)!;
    return {
      recipeId: entry.recipe.id,
      outputItem: entry.recipe.result.item,
      craftTimes: entry.times,
      totalOutput: entry.times * entry.recipe.result.count,
    };
  });

  return { steps, rawMaterials, involvedItems };
}

const DISTRACTOR_POOL: readonly ItemId[] = [
  'cobblestone', 'iron_ingot', 'gold_ingot', 'coal', 'redstone',
  'flint', 'feather', 'string', 'leather', 'wheat',
  'glass', 'sand', 'gunpowder', 'apple', 'clay_ball', 'brick',
  'slime_ball', 'glowstone_dust', 'white_wool', 'sugar_cane',
];

const DIFFICULTY_CONFIG: Readonly<
  Record<Difficulty, { minSteps: number; maxSteps: number; minDistractors: number; maxDistractors: number }>
> = {
  easy: { minSteps: 1, maxSteps: 2, minDistractors: 0, maxDistractors: 0 },
  medium: { minSteps: 2, maxSteps: 3, minDistractors: 1, maxDistractors: 1 },
  hard: { minSteps: 3, maxSteps: 5, minDistractors: 2, maxDistractors: 3 },
};

function shuffle<T>(arr: T[], rng: RngFn): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = tmp;
  }
  return copy;
}

export function generateChallengePlan(
  difficulty: Difficulty,
  rng: RngFn = Math.random,
  forcedTarget?: ItemId
): GeneratedChallengePlan {
  const cfg = DIFFICULTY_CONFIG[difficulty];
  const woodVariants: readonly ('oak' | 'birch' | 'spruce')[] = ['oak', 'birch', 'spruce'];
  const stoneVariants: readonly ('cobblestone' | 'blackstone')[] = ['cobblestone', 'blackstone'];
  const woolVariants: readonly ('white_wool' | 'red_wool')[] = ['white_wool', 'red_wool'];

  const candidates = forcedTarget
    ? [forcedTarget]
    : shuffle(
        Array.from(RECIPES_BY_OUTPUT.keys()).filter(
          (id) => id !== 'oak_planks' && id !== 'birch_planks' && id !== 'spruce_planks'
        ),
        rng
      );

  for (const targetItem of candidates) {
    const wood = woodVariants[Math.floor(rng() * woodVariants.length)]!;
    const stone = stoneVariants[Math.floor(rng() * stoneVariants.length)]!;
    const wool = woolVariants[Math.floor(rng() * woolVariants.length)]!;

    const built = expandTargetRequirements(targetItem, 1, wood, stone, wool);
    const stepCount = built.steps.length;
    if (!forcedTarget && (stepCount < cfg.minSteps || stepCount > cfg.maxSteps)) continue;

    let stacksValid = true;
    for (const qty of built.rawMaterials.values()) {
      if (qty > MAX_STACK_SIZE) { stacksValid = false; break; }
    }
    if (!stacksValid) continue;

    const rawCount = built.rawMaterials.size;
    const maxAllowedDistractors = Math.max(0, Math.min(cfg.maxDistractors, INVENTORY_SIZE - 1 - rawCount));
    const desiredDistractors =
      cfg.minDistractors === cfg.maxDistractors
        ? Math.min(cfg.minDistractors, maxAllowedDistractors)
        : Math.min(
            cfg.minDistractors + Math.floor(rng() * (cfg.maxDistractors - cfg.minDistractors + 1)),
            maxAllowedDistractors
          );

    const distractors = shuffle(
      DISTRACTOR_POOL.filter((id) => !built.involvedItems.has(id) && ITEMS[id] !== undefined),
      rng
    ).slice(0, desiredDistractors);

    const entries: { item: ItemId; count: number }[] = [];
    for (const [item, count] of built.rawMaterials) entries.push({ item, count });
    for (const d of distractors) {
      entries.push({ item: d, count: 1 + Math.floor(rng() * 3) });
      built.involvedItems.add(d);
    }
    if (entries.length > INVENTORY_SIZE) continue;

    const initialInventory = shuffle(entries, rng).map((e, idx) => ({
      slot: idx,
      item: e.item,
      count: e.count,
    }));

    const plan: GeneratedChallengePlan = {
      difficulty,
      targetItem,
      targetCount: 1,
      stepDepth: stepCount,
      steps: built.steps,
      initialInventory,
      distractors,
      involvedItems: Array.from(built.involvedItems),
    };

    if (solveChallenge(plan).solvable) return plan;
  }
  throw new Error(`Unable to generate solvable challenge for difficulty=${difficulty}`);
}

export interface SolveResult {
  readonly solvable: boolean;
  readonly actions: readonly CraftAction[];
  readonly error?: string;
}

export function solveChallenge(plan: GeneratedChallengePlan, recipes: readonly Recipe[] = RECIPES): SolveResult {
  const recipeMap = new Map(recipes.map((r) => [r.id, r]));
  const state = createWorkbenchState(plan.initialInventory);
  const actions: CraftAction[] = [];
  let t = 420;

  const findInvSlotWithItem = (ing: Ingredient): number => {
    for (let i = 0; i < INVENTORY_SIZE; i++) {
      const s = state.inventory[i];
      if (!s || s.count <= 0) continue;
      if ('item' in ing) { if (s.item === ing.item) return i; }
      else if (resolveTag(ing.tag).includes(s.item)) return i;
    }
    return -1;
  };

  const findOutputSlot = (outItem: ItemId, outCount: number): number => {
    for (let i = 0; i < INVENTORY_SIZE; i++) {
      const s = state.inventory[i];
      if (s && s.item === outItem && s.count + outCount <= MAX_STACK_SIZE) return i;
    }
    for (let i = 0; i < INVENTORY_SIZE; i++) {
      if (state.inventory[i] === null) return i;
    }
    return -1;
  };

  for (const step of plan.steps) {
    const recipe = recipeMap.get(step.recipeId);
    if (!recipe) return { solvable: false, actions, error: `Unknown recipe ${step.recipeId}` };
    const placements: { gridIdx: number; ing: Ingredient }[] = [];
    if (recipe.type === 'shaped') {
      for (let r = 0; r < recipe.pattern.length; r++) {
        const row = recipe.pattern[r]!;
        for (let c = 0; c < row.length; c++) {
          const ch = row[c]!;
          if (ch !== ' ') placements.push({ gridIdx: r * 3 + c, ing: recipe.key[ch]! });
        }
      }
    } else {
      for (let i = 0; i < recipe.ingredients.length; i++) placements.push({ gridIdx: i, ing: recipe.ingredients[i]! });
    }

    for (const p of placements) {
      let remaining = step.craftTimes;
      while (remaining > 0) {
        const invIdx = findInvSlotWithItem(p.ing);
        if (invIdx === -1) return { solvable: false, actions, error: `Missing ingredient for ${recipe.id}` };
        const qty = Math.min(remaining, state.inventory[invIdx]!.count);
        t += 180;
        const moveAction: CraftAction = { t, op: 'MOVE', from: asInvSlot(invIdx), to: asGridSlot(p.gridIdx), qty };
        const res = applyAction(state, moveAction, recipes);
        if (!res.ok) return { solvable: false, actions, error: res.error };
        actions.push(moveAction);
        remaining -= qty;
      }
    }

    const outSlot = findOutputSlot(recipe.result.item, recipe.result.count * step.craftTimes);
    if (outSlot === -1) return { solvable: false, actions, error: `No inventory slot available for output ${recipe.result.item}` };
    t += 260;
    const craftAction: CraftAction = { t, op: 'CRAFT_TAKE', to: asInvSlot(outSlot), times: step.craftTimes };
    const res = applyAction(state, craftAction, recipes);
    if (!res.ok) return { solvable: false, actions, error: res.error };
    actions.push(craftAction);
  }
  return { solvable: true, actions };
}
