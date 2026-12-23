import { resolveTag } from '../data/items.js';
import { RECIPES } from '../data/recipes.js';
import type { Ingredient, ItemId, Recipe, ShapedRecipe, ShapelessRecipe } from '../types/index.js';

export interface CroppedGrid {
  readonly height: number;
  readonly width: number;
  readonly cells: readonly (ItemId | null)[];
}

export function matchesIngredient(itemId: ItemId | null, ingredient: Ingredient | null): boolean {
  if (ingredient === null) return itemId === null;
  if (itemId === null) return false;
  if ('item' in ingredient) return itemId === ingredient.item;
  return resolveTag(ingredient.tag).includes(itemId);
}

export function cropGrid(grid: readonly (ItemId | null)[]): CroppedGrid {
  if (grid.length !== 9) throw new Error(`Expected 9-slot crafting grid, got ${grid.length}`);
  let minR = 3, maxR = -1, minC = 3, maxC = -1;
  for (let i = 0; i < 9; i++) {
    if (grid[i] !== null) {
      const r = Math.floor(i / 3), c = i % 3;
      if (r < minR) minR = r;
      if (r > maxR) maxR = r;
      if (c < minC) minC = c;
      if (c > maxC) maxC = c;
    }
  }
  if (maxR === -1) return { height: 0, width: 0, cells: [] };
  const height = maxR - minR + 1, width = maxC - minC + 1;
  const cells: (ItemId | null)[] = [];
  for (let r = minR; r <= maxR; r++) {
    for (let c = minC; c <= maxC; c++) {
      cells.push(grid[r * 3 + c] ?? null);
    }
  }
  return { height, width, cells };
}

function matchShapedPattern(cropped: CroppedGrid, recipe: ShapedRecipe, mirrored: boolean): boolean {
  const patH = recipe.pattern.length;
  const patW = recipe.pattern[0]?.length ?? 0;
  if (cropped.height !== patH || cropped.width !== patW) return false;
  for (let r = 0; r < patH; r++) {
    const rowStr = recipe.pattern[r]!;
    for (let c = 0; c < patW; c++) {
      const ch = mirrored ? rowStr[patW - 1 - c]! : rowStr[c]!;
      const expected: Ingredient | null = ch === ' ' ? null : (recipe.key[ch] ?? null);
      if (!matchesIngredient(cropped.cells[r * patW + c] ?? null, expected)) return false;
    }
  }
  return true;
}

export function matchShapedRecipe(cropped: CroppedGrid, recipe: ShapedRecipe): boolean {
  if (cropped.height === 0) return false;
  if (matchShapedPattern(cropped, recipe, false)) return true;
  if (recipe.mirror !== false && matchShapedPattern(cropped, recipe, true)) return true;
  return false;
}

export function matchShapelessRecipe(grid: readonly (ItemId | null)[], recipe: ShapelessRecipe): boolean {
  const present: ItemId[] = [];
  for (const cell of grid) if (cell !== null) present.push(cell);
  if (present.length !== recipe.ingredients.length) return false;
  const used = new Array<boolean>(present.length).fill(false);
  function backtrack(ingIdx: number): boolean {
    if (ingIdx === recipe.ingredients.length) return true;
    const ing = recipe.ingredients[ingIdx]!;
    for (let i = 0; i < present.length; i++) {
      if (!used[i] && matchesIngredient(present[i]!, ing)) {
        used[i] = true;
        if (backtrack(ingIdx + 1)) return true;
        used[i] = false;
      }
    }
    return false;
  }
  return backtrack(0);
}

export function matchRecipe(grid: readonly (ItemId | null)[], recipes: readonly Recipe[] = RECIPES): Recipe | null {
  const cropped = cropGrid(grid);
  if (cropped.height === 0) return null;
  for (const recipe of recipes) {
    if (recipe.type === 'shaped') {
      if (matchShapedRecipe(cropped, recipe)) return recipe;
    } else if (matchShapelessRecipe(grid, recipe)) {
      return recipe;
    }
  }
  return null;
}

export function expandIngredientForPool(ingredient: Ingredient, allowedItems: ReadonlySet<ItemId>): ItemId[] {
  if ('item' in ingredient) return allowedItems.has(ingredient.item) ? [ingredient.item] : [];
  return resolveTag(ingredient.tag).filter((id) => allowedItems.has(id));
}

export function enumerateValidNormalizedGrids(
  allowedItems: ReadonlySet<ItemId>,
  itemToToken: ReadonlyMap<ItemId, string>,
  recipes: readonly Recipe[] = RECIPES
): Map<string, { item: ItemId; token: string; count: number }> {
  const result = new Map<string, { item: ItemId; token: string; count: number }>();

  for (const recipe of recipes) {
    const outToken = itemToToken.get(recipe.result.item);
    if (!outToken) continue;

    if (recipe.type === 'shaped') {
      const patH = recipe.pattern.length;
      const patW = recipe.pattern[0]?.length ?? 0;
      const orientations = recipe.mirror === false ? [false] : [false, true];
      for (const mirrored of orientations) {
        const cellOptions: (string | null)[][] = [];
        let possible = true;
        for (let r = 0; r < patH; r++) {
          const rowStr = recipe.pattern[r]!;
          for (let c = 0; c < patW; c++) {
            const ch = mirrored ? rowStr[patW - 1 - c]! : rowStr[c]!;
            if (ch === ' ') {
              cellOptions.push([null]);
            } else {
              const ing = recipe.key[ch];
              if (!ing) { possible = false; break; }
              const matched = expandIngredientForPool(ing, allowedItems);
              if (matched.length === 0) { possible = false; break; }
              cellOptions.push(matched.map((id) => itemToToken.get(id)!));
            }
          }
          if (!possible) break;
        }
        if (!possible) continue;

        const combos: (string | null)[][] = [[]];
        for (const opts of cellOptions) {
          const next: (string | null)[][] = [];
          for (const prefix of combos) for (const opt of opts) next.push([...prefix, opt]);
          combos.splice(0, combos.length, ...next);
          if (combos.length > 512) break;
        }

        for (const cells of combos) {
          const rows: string[] = [];
          for (let r = 0; r < patH; r++) {
            const cols: string[] = [];
            for (let c = 0; c < patW; c++) cols.push(cells[r * patW + c] ?? '_');
            rows.push(cols.join(','));
          }
          result.set(rows.join('|'), { item: recipe.result.item, token: outToken, count: recipe.result.count });
        }
      }
    } else {
      const ingOpts: string[][] = [];
      let possible = true;
      for (const ing of recipe.ingredients) {
        const matched = expandIngredientForPool(ing, allowedItems);
        if (matched.length === 0) { possible = false; break; }
        ingOpts.push(matched.map((id) => itemToToken.get(id)!));
      }
      if (!possible) continue;

      const tokenSets: string[][] = [[]];
      for (const opts of ingOpts) {
        const next: string[][] = [];
        for (const prefix of tokenSets) for (const opt of opts) next.push([...prefix, opt]);
        tokenSets.splice(0, tokenSets.length, ...next);
        if (tokenSets.length > 64) break;
      }

      const seenMultisets = new Set<string>();
      for (const tokens of tokenSets) {
        const key = [...tokens].sort().join(',');
        if (seenMultisets.has(key)) continue;
        seenMultisets.add(key);

        const k = tokens.length;
        const grid = new Array<string | null>(9).fill(null);
        const place = (idx: number) => {
          if (idx === k) {
            let minR = 3, maxR = -1, minC = 3, maxC = -1;
            for (let i = 0; i < 9; i++) {
              if (grid[i] !== null) {
                const r = Math.floor(i / 3), c = i % 3;
                if (r < minR) minR = r;
                if (r > maxR) maxR = r;
                if (c < minC) minC = c;
                if (c > maxC) maxC = c;
              }
            }
            const rows: string[] = [];
            for (let r = minR; r <= maxR; r++) {
              const cols: string[] = [];
              for (let c = minC; c <= maxC; c++) cols.push(grid[r * 3 + c] ?? '_');
              rows.push(cols.join(','));
            }
            result.set(rows.join('|'), { item: recipe.result.item, token: outToken, count: recipe.result.count });
            return;
          }
          const tok = tokens[idx]!;
          for (let pos = 0; pos < 9; pos++) {
            if (grid[pos] === null) {
              grid[pos] = tok;
              place(idx + 1);
              grid[pos] = null;
            }
          }
        };
        if (k <= 4) place(0);
      }
    }
  }
  return result;
}
