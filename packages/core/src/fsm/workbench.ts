import { RECIPES } from '../data/recipes.js';
import { matchRecipe } from '../recipe/matcher.js';
import type {
  CraftAction,
  GridSlotRef,
  InventorySlotRef,
  ItemId,
  ItemStack,
  Recipe,
  ReplayResult,
  SlotRef,
} from '../types/index.js';

export const MAX_STACK_SIZE = 64;
export const INVENTORY_SIZE = 9;
export const GRID_SIZE = 9;

export interface WorkbenchState {
  inventory: (ItemStack | null)[];
  grid: (ItemStack | null)[];
}

export function createWorkbenchState(
  initialInventory: readonly { readonly slot: number; readonly item: ItemId; readonly count: number }[]
): WorkbenchState {
  const inventory = new Array<ItemStack | null>(INVENTORY_SIZE).fill(null);
  const grid = new Array<ItemStack | null>(GRID_SIZE).fill(null);
  for (const entry of initialInventory) {
    if (entry.slot < 0 || entry.slot >= INVENTORY_SIZE) throw new Error(`Invalid inventory slot ${entry.slot}`);
    if (entry.count <= 0 || entry.count > MAX_STACK_SIZE) throw new Error(`Invalid stack count ${entry.count}`);
    inventory[entry.slot] = { item: entry.item, count: entry.count };
  }
  return { inventory, grid };
}

function parseSlotRef(ref: SlotRef): { area: 'inv' | 'grid'; index: number } | null {
  const parts = ref.split(':');
  if (parts.length !== 2) return null;
  const area = parts[0];
  const index = Number(parts[1]);
  if ((area !== 'inv' && area !== 'grid') || !Number.isInteger(index) || index < 0 || index >= 9) return null;
  return { area, index };
}

function getSlot(state: WorkbenchState, ref: SlotRef): ItemStack | null {
  const parsed = parseSlotRef(ref);
  if (!parsed) throw new Error(`Invalid slot ref: ${ref}`);
  return parsed.area === 'inv' ? (state.inventory[parsed.index] ?? null) : (state.grid[parsed.index] ?? null);
}

function setSlot(state: WorkbenchState, ref: SlotRef, stack: ItemStack | null): void {
  const parsed = parseSlotRef(ref);
  if (!parsed) throw new Error(`Invalid slot ref: ${ref}`);
  if (parsed.area === 'inv') state.inventory[parsed.index] = stack;
  else state.grid[parsed.index] = stack;
}

export function getGridItemIds(state: WorkbenchState): (ItemId | null)[] {
  return state.grid.map((s) => (s && s.count > 0 ? s.item : null));
}

export function previewCraftResult(
  state: WorkbenchState,
  recipes: readonly Recipe[] = RECIPES
): { recipe: Recipe; maxCrafts: number } | null {
  const matched = matchRecipe(getGridItemIds(state), recipes);
  if (!matched) return null;
  let minStack = Infinity;
  for (const cell of state.grid) {
    if (cell) {
      if (cell.count < minStack) minStack = cell.count;
    }
  }
  if (!Number.isFinite(minStack) || minStack <= 0) return null;
  return { recipe: matched, maxCrafts: minStack };
}

function addStackToInventory(state: WorkbenchState, item: ItemId, count: number): boolean {
  let remaining = count;
  for (let i = 0; i < INVENTORY_SIZE && remaining > 0; i++) {
    const slot = state.inventory[i];
    if (slot && slot.item === item && slot.count < MAX_STACK_SIZE) {
      const add = Math.min(remaining, MAX_STACK_SIZE - slot.count);
      slot.count += add;
      remaining -= add;
    }
  }
  for (let i = 0; i < INVENTORY_SIZE && remaining > 0; i++) {
    if (state.inventory[i] === null) {
      const add = Math.min(remaining, MAX_STACK_SIZE);
      state.inventory[i] = { item, count: add };
      remaining -= add;
    }
  }
  return remaining === 0;
}

export function applyAction(
  state: WorkbenchState,
  action: CraftAction,
  recipes: readonly Recipe[] = RECIPES
): { ok: true } | { ok: false; error: string } {
  switch (action.op) {
    case 'MOVE': {
      if (!parseSlotRef(action.from) || !parseSlotRef(action.to)) return { ok: false, error: 'Invalid slot reference in MOVE' };
      if (action.from === action.to) return { ok: false, error: 'MOVE source and destination cannot be identical' };
      if (!Number.isInteger(action.qty) || action.qty <= 0) return { ok: false, error: `Invalid MOVE qty: ${action.qty}` };
      const src = getSlot(state, action.from);
      if (!src || src.count < action.qty) return { ok: false, error: `Insufficient items in ${action.from} for MOVE` };
      const dst = getSlot(state, action.to);
      if (dst !== null) {
        if (dst.item !== src.item) return { ok: false, error: `Cannot MOVE ${src.item} onto different item ${dst.item}` };
        if (dst.count + action.qty > MAX_STACK_SIZE) return { ok: false, error: 'Destination stack exceeds max stack size' };
        dst.count += action.qty;
      } else {
        setSlot(state, action.to, { item: src.item, count: action.qty });
      }
      src.count -= action.qty;
      if (src.count === 0) setSlot(state, action.from, null);
      return { ok: true };
    }
    case 'SWAP': {
      if (!parseSlotRef(action.from) || !parseSlotRef(action.to)) return { ok: false, error: 'Invalid slot reference in SWAP' };
      if (action.from === action.to) return { ok: false, error: 'SWAP source and destination cannot be identical' };
      const src = getSlot(state, action.from);
      const dst = getSlot(state, action.to);
      if (!src && !dst) return { ok: false, error: 'Cannot SWAP two empty slots' };
      setSlot(state, action.from, dst ? { ...dst } : null);
      setSlot(state, action.to, src ? { ...src } : null);
      return { ok: true };
    }
    case 'SPLIT_DRAG': {
      if (!parseSlotRef(action.from)) return { ok: false, error: 'Invalid source slot in SPLIT_DRAG' };
      if (!Array.isArray(action.targets) || action.targets.length === 0) return { ok: false, error: 'SPLIT_DRAG requires at least one target slot' };
      if (!Number.isInteger(action.qtyEach) || action.qtyEach <= 0) return { ok: false, error: `Invalid qtyEach in SPLIT_DRAG: ${action.qtyEach}` };
      const uniqueTargets = new Set(action.targets);
      if (uniqueTargets.size !== action.targets.length) return { ok: false, error: 'Duplicate targets in SPLIT_DRAG' };
      if (uniqueTargets.has(action.from)) return { ok: false, error: 'SPLIT_DRAG target cannot include source slot' };
      const src = getSlot(state, action.from);
      const totalNeeded = action.targets.length * action.qtyEach;
      if (!src || src.count < totalNeeded) return { ok: false, error: `Insufficient items in ${action.from} for SPLIT_DRAG` };
      for (const targetRef of action.targets) {
        if (!parseSlotRef(targetRef)) return { ok: false, error: `Invalid target slot ${targetRef} in SPLIT_DRAG` };
        const dst = getSlot(state, targetRef);
        if (dst !== null) {
          if (dst.item !== src.item) return { ok: false, error: `Target ${targetRef} contains incompatible item ${dst.item}` };
          if (dst.count + action.qtyEach > MAX_STACK_SIZE) return { ok: false, error: `Target ${targetRef} exceeds max stack size` };
        }
      }
      for (const targetRef of action.targets) {
        const dst = getSlot(state, targetRef);
        if (dst) dst.count += action.qtyEach;
        else setSlot(state, targetRef, { item: src.item, count: action.qtyEach });
      }
      src.count -= totalNeeded;
      if (src.count === 0) setSlot(state, action.from, null);
      return { ok: true };
    }
    case 'CRAFT_TAKE': {
      const parsedTo = parseSlotRef(action.to);
      if (!parsedTo || parsedTo.area !== 'inv') return { ok: false, error: `CRAFT_TAKE target must be an inventory slot, got ${action.to}` };
      if (!Number.isInteger(action.times) || action.times <= 0) return { ok: false, error: `Invalid CRAFT_TAKE times: ${action.times}` };
      const preview = previewCraftResult(state, recipes);
      if (!preview) return { ok: false, error: 'Crafting grid does not match any valid recipe' };
      if (action.times > preview.maxCrafts) return { ok: false, error: `Requested ${action.times} crafts, but only ${preview.maxCrafts} available` };
      const producedCount = preview.recipe.result.count * action.times;
      const producedItem = preview.recipe.result.item;
      const dst = state.inventory[parsedTo.index] ?? null;
      if (dst !== null) {
        if (dst.item !== producedItem) return { ok: false, error: `Cannot place ${producedItem} into slot occupied by ${dst.item}` };
        if (dst.count + producedCount > MAX_STACK_SIZE) return { ok: false, error: 'CRAFT_TAKE output exceeds max stack size' };
        dst.count += producedCount;
      } else {
        if (producedCount > MAX_STACK_SIZE) return { ok: false, error: 'CRAFT_TAKE output exceeds max stack size' };
        state.inventory[parsedTo.index] = { item: producedItem, count: producedCount };
      }
      for (let i = 0; i < GRID_SIZE; i++) {
        const cell = state.grid[i];
        if (cell) {
          cell.count -= action.times;
          if (cell.count === 0) state.grid[i] = null;
        }
      }
      return { ok: true };
    }
    case 'RETURN': {
      if (action.from) {
        const parsedFrom = parseSlotRef(action.from);
        if (!parsedFrom || parsedFrom.area !== 'grid') return { ok: false, error: `RETURN source must be a grid slot, got ${action.from}` };
        const src = state.grid[parsedFrom.index] ?? null;
        if (!src) return { ok: false, error: `RETURN source ${action.from} is empty` };
        if (action.to) {
          const parsedTo = parseSlotRef(action.to);
          if (!parsedTo || parsedTo.area !== 'inv') return { ok: false, error: `RETURN target must be an inventory slot, got ${action.to}` };
          const dst = state.inventory[parsedTo.index] ?? null;
          if (dst !== null) {
            if (dst.item !== src.item || dst.count + src.count > MAX_STACK_SIZE) return { ok: false, error: `Cannot RETURN ${src.item} into ${action.to}` };
            dst.count += src.count;
          } else {
            state.inventory[parsedTo.index] = { ...src };
          }
          state.grid[parsedFrom.index] = null;
          return { ok: true };
        }
        const ok = addStackToInventory(state, src.item, src.count);
        if (!ok) return { ok: false, error: 'No inventory space to RETURN grid item' };
        state.grid[parsedFrom.index] = null;
        return { ok: true };
      }
      for (let i = 0; i < GRID_SIZE; i++) {
        const cell = state.grid[i];
        if (cell) {
          const ok = addStackToInventory(state, cell.item, cell.count);
          if (!ok) return { ok: false, error: 'Inventory full while returning all grid items' };
          state.grid[i] = null;
        }
      }
      return { ok: true };
    }
  }
}

export function replayActions(
  initialInventory: readonly { readonly slot: number; readonly item: ItemId; readonly count: number }[],
  actions: readonly CraftAction[],
  targetItem: ItemId,
  targetCount = 1,
  recipes: readonly Recipe[] = RECIPES
): ReplayResult {
  const state = createWorkbenchState(initialInventory);
  let prevT = -1;
  for (let i = 0; i < actions.length; i++) {
    const action = actions[i]!;
    if (typeof action.t !== 'number' || !Number.isFinite(action.t) || action.t < 0 || action.t < prevT) {
      return { valid: false, targetCrafted: false, error: `Non-monotonic or invalid action timestamp at index ${i}`, failedActionIndex: i, finalInventory: state.inventory, finalGrid: state.grid, craftedCount: 0 };
    }
    prevT = action.t;
    const res = applyAction(state, action, recipes);
    if (!res.ok) {
      return { valid: false, targetCrafted: false, error: res.error, failedActionIndex: i, finalInventory: state.inventory, finalGrid: state.grid, craftedCount: 0 };
    }
  }
  let craftedCount = 0;
  for (const slot of state.inventory) {
    if (slot && slot.item === targetItem) craftedCount += slot.count;
  }
  return { valid: true, targetCrafted: craftedCount >= targetCount, finalInventory: state.inventory, finalGrid: state.grid, craftedCount };
}

export function asInvSlot(index: number): InventorySlotRef { return `inv:${index}` as InventorySlotRef; }
export function asGridSlot(index: number): GridSlotRef { return `grid:${index}` as GridSlotRef; }
