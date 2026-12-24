import {
  computePreviewKey,
  enumerateValidNormalizedGrids,
  generateChallengePlan,
  getItemMeta,
  RECIPES_BY_OUTPUT,
  type ChallengeRequest,
  type ChallengeResponse,
  type Difficulty,
  type GeneratedChallengePlan,
  type HintMode,
  type ItemId,
  type PreviewOutput,
} from '@craftcha/core';
import type { ResourcePackProvider } from '@craftcha/assets-default';
import { buildSpriteAtlas } from '../resource/atlas.js';
import { platformCrypto, secureRandomSource } from '../cache/platform-crypto.js';
import type { StoredChallenge } from '../cache/store.js';

export interface GeneratedChallengeBundle {
  readonly response: ChallengeResponse;
  readonly record: StoredChallenge;
  readonly tokenToItem: ReadonlyMap<string, ItemId>;
}

function randomHex(bytesLen: number, rng: () => number): string {
  let out = '';
  for (let i = 0; i < bytesLen; i++) out += Math.floor(rng() * 256).toString(16).padStart(2, '0');
  return out;
}

export interface GeneratorOptions {
  readonly ttlMs: number;
  readonly tileSize: number;
  readonly rng?: () => number;
}

export class ChallengeGenerator {
  constructor(private readonly options: GeneratorOptions) {}

  public async generate(
    req: ChallengeRequest,
    pack: ResourcePackProvider,
    escalationLevel = 0
  ): Promise<GeneratedChallengeBundle> {
    const crypto = await platformCrypto();
    const rng = this.options.rng ?? secureRandomSource(crypto);
    const difficulty: Difficulty = req.difficulty ?? 'medium';
    const hintMode: HintMode = req.hintMode ?? 'name';
    const locale = req.locale ?? 'zh';
    const forcedTarget = req.targetItem && RECIPES_BY_OUTPUT.has(req.targetItem) ? req.targetItem : undefined;

    const plan: GeneratedChallengePlan = generateChallengePlan(difficulty, rng, forcedTarget);
    const now = Date.now();
    const expiresAt = now + this.options.ttlMs;
    const challengeId = `chg_${Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('')}`;
    const previewSalt = `s_${randomHex(6, rng)}`;

    const itemToToken = new Map<ItemId, string>();
    const tokenToItem = new Map<string, ItemId>();
    const usedTokens = new Set<string>();

    for (const itemId of plan.involvedItems) {
      let tok = `t_${randomHex(2, rng)}`;
      while (usedTokens.has(tok)) tok = `t_${randomHex(2, rng)}`;
      usedTokens.add(tok);
      itemToToken.set(itemId, tok);
      tokenToItem.set(tok, itemId);
    }

    const atlas = buildSpriteAtlas(
      Array.from(itemToToken.entries()).map(([itemId, token]) => ({ itemId, token })),
      pack,
      { tileSize: this.options.tileSize, rng }
    );

    const validGrids = enumerateValidNormalizedGrids(new Set<ItemId>(plan.involvedItems), itemToToken);
    const previewMap: Record<string, PreviewOutput> = {};
    for (const [normalizedGrid, output] of validGrids) {
      const key = await computePreviewKey(normalizedGridToNine(normalizedGrid), previewSalt);
      if (key) previewMap[key] = { token: output.token, count: output.count };
    }

    const targetMeta = getItemMeta(plan.targetItem);
    const targetLabel =
      hintMode === 'icon_only'
        ? undefined
        : locale === 'en' ? (targetMeta?.name ?? plan.targetItem) : (targetMeta?.zhName ?? plan.targetItem);

    const recipeStepsHint =
      hintMode === 'recipe_hint'
        ? plan.steps.map((s) => {
            const m = getItemMeta(s.outputItem);
            return locale === 'en' ? (m?.name ?? s.outputItem) : (m?.zhName ?? s.outputItem);
          })
        : undefined;

    const itemLabels: Record<string, string> = {};
    for (const [itemId, tok] of itemToToken.entries()) {
      const m = getItemMeta(itemId);
      itemLabels[tok] = locale === 'en' ? (m?.name ?? itemId) : (m?.zhName ?? itemId);
    }

    const response: ChallengeResponse = {
      challengeId,
      expiresAt,
      difficulty,
      hintMode,
      atlas,
      target: {
        token: itemToToken.get(plan.targetItem)!,
        count: plan.targetCount,
        ...(targetLabel ? { hintLabel: targetLabel } : {}),
        ...(recipeStepsHint ? { recipeStepsHint } : {}),
      },
      inventory: plan.initialInventory.map((slot) => ({
        slot: slot.slot,
        token: itemToToken.get(slot.item)!,
        count: slot.count,
      })),
      previewSalt,
      previewMap,
      itemLabels,
    };

    const record: StoredChallenge = { challengeId, plan, difficulty, expiresAt, createdAt: now, escalationLevel };
    return { response, record, tokenToItem };
  }
}

function normalizedGridToNine(normalized: string): (string | null)[] {
  const grid = new Array<string | null>(9).fill(null);
  const rows = normalized.split('|');
  for (let r = 0; r < rows.length && r < 3; r++) {
    const cols = rows[r]!.split(',');
    for (let c = 0; c < cols.length && c < 3; c++) {
      const val = cols[c]!;
      grid[r * 3 + c] = val === '_' ? null : val;
    }
  }
  return grid;
}
