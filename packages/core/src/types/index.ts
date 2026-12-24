export type ItemId = string;
export type TagId = `#${string}`;

export type Ingredient =
  | { readonly item: ItemId }
  | { readonly tag: TagId };

export interface ShapedRecipe {
  readonly id: string;
  readonly type: 'shaped';
  /** 1 to 3 rows, 1 to 3 columns; space ' ' denotes an empty slot */
  readonly pattern: readonly string[];
  readonly key: Readonly<Record<string, Ingredient>>;
  readonly result: {
    readonly item: ItemId;
    readonly count: number;
  };
  /** Defaults to true: pattern may be horizontally mirrored */
  readonly mirror?: boolean;
}

export interface ShapelessRecipe {
  readonly id: string;
  readonly type: 'shapeless';
  readonly ingredients: readonly Ingredient[];
  readonly result: {
    readonly item: ItemId;
    readonly count: number;
  };
}

export type Recipe = ShapedRecipe | ShapelessRecipe;

export type TextureCategory = 'item' | 'block';

export interface ItemMeta {
  readonly id: ItemId;
  readonly name: string;
  readonly zhName: string;
  readonly textureType: TextureCategory;
  readonly textureKey: string;
  readonly category: 'wood' | 'stone' | 'ore' | 'tool' | 'combat' | 'redstone' | 'utility' | 'food' | 'misc';
}

export type Difficulty = 'easy' | 'medium' | 'hard';
export type HintMode = 'name' | 'icon_only' | 'recipe_hint';
export type InputMode = 'mouse' | 'touch' | 'keyboard';

export type InventorySlotRef =
  | 'inv:0' | 'inv:1' | 'inv:2' | 'inv:3' | 'inv:4'
  | 'inv:5' | 'inv:6' | 'inv:7' | 'inv:8';

export type GridSlotRef =
  | 'grid:0' | 'grid:1' | 'grid:2'
  | 'grid:3' | 'grid:4' | 'grid:5'
  | 'grid:6' | 'grid:7' | 'grid:8';

export type SlotRef = InventorySlotRef | GridSlotRef;

export interface ItemStack {
  item: ItemId;
  count: number;
}

export interface TokenStack {
  slot: number;
  token: string;
  count: number;
}

export type CraftAction =
  | {
      readonly t: number;
      readonly op: 'MOVE';
      readonly from: SlotRef;
      readonly to: SlotRef;
      readonly qty: number;
    }
  | {
      readonly t: number;
      readonly op: 'SWAP';
      readonly from: SlotRef;
      readonly to: SlotRef;
    }
  | {
      readonly t: number;
      readonly op: 'SPLIT_DRAG';
      readonly from: SlotRef;
      readonly targets: readonly SlotRef[];
      readonly qtyEach: number;
    }
  | {
      readonly t: number;
      readonly op: 'CRAFT_TAKE';
      readonly to: InventorySlotRef;
      readonly times: number;
    }
  | {
      readonly t: number;
      readonly op: 'RETURN';
      /** If omitted, returns all items on the 3x3 crafting grid to inventory */
      readonly from?: GridSlotRef;
      readonly to?: InventorySlotRef;
    };

export interface SlotHit {
  /** Keyboard or assistive activation has no pointer sample. */
  readonly source?: 'pointer' | 'keyboard';
  /** Slots actually traversed during this completed drag gesture, in encounter order. */
  readonly visited?: readonly SlotRef[];
  readonly slot: string;
  /** Normalized x within slot [0, 1] */
  readonly rx: number;
  /** Normalized y within slot [0, 1] */
  readonly ry: number;
  /** Milliseconds since challenge rendered */
  readonly t: number;
}

/**
 * Delta-encoded pointer event:
 * [dtMs, dxPx, dyPx, evtType]
 * evtType: 0 = down, 1 = move, 2 = up
 * First element stores absolute starting coordinates [0, x0, y0, evt].
 */
export type PointerDelta = readonly [number, number, number, number];

export interface TelemetryPayload {
  readonly renderedAt: number;
  readonly firstInteractMs: number;
  readonly trustedRatio: number;
  readonly slotHits: readonly SlotHit[];
  readonly pointerTrack: readonly PointerDelta[];
}

export interface ViewportInfo {
  readonly w: number;
  readonly h: number;
  readonly dpr: number;
}

export interface RiskSignal {
  readonly code: string;
  readonly score: number;
  readonly detail: string;
}

export type RiskDecision = 'pass' | 'escalate' | 'reject';

export interface RiskReport {
  readonly riskScore: number;
  readonly decision: RiskDecision;
  readonly signals: readonly RiskSignal[];
  readonly inputMode: InputMode;
}

export interface AtlasPayload {
  readonly image: string;
  readonly tileSize: number;
  readonly rects: Readonly<Record<string, readonly [number, number]>>;
}

export interface PreviewOutput {
  readonly token: string;
  readonly count: number;
}

export interface ChallengeRequest {
  readonly difficulty?: Difficulty;
  readonly hintMode?: HintMode;
  readonly locale?: 'en' | 'zh';
  /** Optional specific craftable item ID (useful for testing/demos) */
  readonly targetItem?: ItemId;
}

export interface ChallengeResponse {
  readonly challengeId: string;
  readonly challengeToken?: string;
  readonly expiresAt: number;
  readonly difficulty: Difficulty;
  readonly hintMode: HintMode;
  readonly atlas: AtlasPayload;
  readonly target: {
    readonly token: string;
    readonly count: number;
    readonly hintLabel?: string;
    readonly recipeStepsHint?: readonly string[];
  };
  readonly inventory: readonly TokenStack[];
  readonly previewSalt: string;
  readonly previewMap: Readonly<Record<string, PreviewOutput>>;
  /** Optional localized display names keyed by randomized session token (for hover tooltips) */
  readonly itemLabels?: Readonly<Record<string, string>>;
}

export interface VerifyRequest {
  readonly challengeId: string;
  readonly challengeToken?: string;
  readonly inputMode: InputMode;
  readonly viewport: ViewportInfo;
  readonly actions: readonly CraftAction[];
  readonly telemetry: TelemetryPayload;
}

export type VerifyErrorCode =
  | 'INVALID_SEQUENCE'
  | 'TARGET_NOT_CRAFTED'
  | 'RISK_REJECTED'
  | 'EXPIRED'
  | 'ALREADY_USED'
  | 'INVALID_TOKEN'
  | 'RATE_LIMITED';

export type VerifyResponse =
  | {
      readonly status: 'passed';
      readonly passToken: string;
      readonly expiresIn: number;
      readonly debug?: {
        readonly risk: RiskReport;
        readonly actionCount: number;
      };
    }
  | {
      readonly status: 'escalate';
      readonly reason: 'risk_elevated';
      readonly nextChallenge: ChallengeResponse;
      readonly debug?: {
        readonly risk: RiskReport;
      };
    }
  | {
      readonly status: 'failed';
      readonly errorCode: VerifyErrorCode;
      readonly message?: string;
      readonly debug?: {
        readonly risk?: RiskReport;
      };
    };

export interface SiteVerifyRequest {
  readonly secret: string;
  readonly token: string;
  readonly remoteIp?: string;
}

export interface SiteVerifyResponse {
  readonly success: boolean;
  readonly challengeTs?: string;
  readonly riskScore?: number;
  readonly errorCodes: readonly string[];
}

export interface CraftingStepPlan {
  readonly recipeId: string;
  readonly outputItem: ItemId;
  readonly craftTimes: number;
  readonly totalOutput: number;
}

export interface GeneratedChallengePlan {
  readonly difficulty: Difficulty;
  readonly targetItem: ItemId;
  readonly targetCount: number;
  readonly stepDepth: number;
  readonly steps: readonly CraftingStepPlan[];
  readonly initialInventory: readonly { readonly slot: number; readonly item: ItemId; readonly count: number }[];
  readonly distractors: readonly ItemId[];
  readonly involvedItems: readonly ItemId[];
}

export interface ReplayResult {
  readonly valid: boolean;
  readonly targetCrafted: boolean;
  readonly error?: string;
  readonly failedActionIndex?: number;
  readonly finalInventory: readonly (ItemStack | null)[];
  readonly finalGrid: readonly (ItemStack | null)[];
  readonly craftedCount: number;
}
