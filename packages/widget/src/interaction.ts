import {
  computePreviewKey,
  type ChallengeResponse,
  type CraftAction,
  type InventorySlotRef,
  type PreviewOutput,
  type SlotRef,
} from '@craftcha/core';

export interface ClientStack {
  token: string;
  count: number;
}

export interface HeldSelection {
  readonly from: SlotRef;
  readonly token: string;
  readonly qty: number;
}

export interface DragSplitPreview {
  readonly additions: ReadonlyMap<SlotRef, number>;
  readonly remainingHeldQty: number;
  readonly qtyEach: number;
  readonly usableTargets: readonly SlotRef[];
}

export interface InteractionSnapshot {
  readonly inventory: readonly (ClientStack | null)[];
  readonly grid: readonly (ClientStack | null)[];
  readonly held: HeldSelection | null;
  readonly preview: PreviewOutput | null;
  readonly actions: readonly CraftAction[];
  readonly touchPlaceMode: 'one' | 'all';
  readonly targetCrafted: boolean;
}

const MAX_STACK = 64;

export class WorkbenchInteractionController {
  private challenge: ChallengeResponse;
  private inventory: (ClientStack | null)[] = new Array(9).fill(null);
  private grid: (ClientStack | null)[] = new Array(9).fill(null);
  private held: HeldSelection | null = null;
  private preview: PreviewOutput | null = null;
  private actions: CraftAction[] = [];
  private touchPlaceMode: 'one' | 'all' = 'one';
  private lastTimestamp = 0;

  constructor(challenge: ChallengeResponse) {
    this.challenge = challenge;
    this.loadChallenge(challenge);
  }

  public loadChallenge(challenge: ChallengeResponse): void {
    this.challenge = challenge;
    this.inventory = new Array(9).fill(null);
    this.grid = new Array(9).fill(null);
    this.held = null;
    this.preview = null;
    this.actions = [];
    this.lastTimestamp = 0;
    for (const s of challenge.inventory) {
      if (s.slot >= 0 && s.slot < 9) this.inventory[s.slot] = { token: s.token, count: s.count };
    }
  }

  public setTouchPlaceMode(mode: 'one' | 'all'): void {
    this.touchPlaceMode = mode;
  }
  public getTouchPlaceMode(): 'one' | 'all' {
    return this.touchPlaceMode;
  }
  public getHeld(): HeldSelection | null {
    return this.held;
  }
  public clearHeld(): void {
    this.held = null;
  }

  private nextTime(elapsedMs: number): number {
    const t = Math.max(this.lastTimestamp + 1, Math.round(elapsedMs));
    this.lastTimestamp = t;
    return t;
  }

  private getSlot(ref: SlotRef): ClientStack | null {
    const [area, idxStr] = ref.split(':');
    const idx = Number(idxStr);
    return area === 'inv' ? (this.inventory[idx] ?? null) : (this.grid[idx] ?? null);
  }

  private setSlot(ref: SlotRef, stack: ClientStack | null): void {
    const [area, idxStr] = ref.split(':');
    const idx = Number(idxStr);
    if (area === 'inv') this.inventory[idx] = stack;
    else this.grid[idx] = stack;
  }

  /**
   * Visual stack in a slot when accounting for items currently lifted onto the PC cursor.
   */
  public getVisibleSlot(ref: SlotRef): ClientStack | null {
    const stack = this.getSlot(ref);
    if (!stack) return null;
    if (this.held && this.held.from === ref) {
      const rem = stack.count - this.held.qty;
      return rem > 0 ? { token: stack.token, count: rem } : null;
    }
    return { ...stack };
  }

  public async refreshPreview(): Promise<PreviewOutput | null> {
    const key = await computePreviewKey(
      this.grid.map((c) => (c && c.count > 0 ? c.token : null)),
      this.challenge.previewSalt
    );
    this.preview = key ? (this.challenge.previewMap[key] ?? null) : null;
    return this.preview;
  }

  public isTargetCrafted(): boolean {
    let total = 0;
    for (const s of this.inventory) {
      if (s && s.token === this.challenge.target.token) total += s.count;
    }
    return total >= this.challenge.target.count;
  }

  /**
   * 1:1 Vanilla Minecraft PC Left-Click:
   * - Shift+Left-Click (empty hand): quick-move stack between grid and inventory.
   * - Empty hand + non-empty slot: pick up entire stack onto cursor.
   * - Holding stack + clicking source slot: put entire held stack back.
   * - Holding stack + clicking empty or same-item slot: place as much as fits (up to 64).
   * - Holding full stack + clicking different-item slot: swap them, picking up the clicked item onto cursor!
   */
  public async handleLeftClick(slot: SlotRef, elapsedMs: number, shiftKey = false, keepSwappedOnCursor = false): Promise<void> {
    if (shiftKey && !this.held) {
      await this.handleShiftQuickMove(slot, elapsedMs);
      return;
    }
    const targetStack = this.getSlot(slot);
    if (!this.held) {
      if (!targetStack) return;
      this.held = { from: slot, token: targetStack.token, qty: targetStack.count };
      return;
    }
    if (this.held.from === slot) {
      this.held = null;
      return;
    }
    const srcStack = this.getSlot(this.held.from);
    if (!srcStack || srcStack.count < this.held.qty) {
      this.held = null;
      return;
    }

    if (!targetStack || targetStack.token === this.held.token) {
      const space = targetStack ? MAX_STACK - targetStack.count : MAX_STACK;
      const moveQty = Math.min(this.held.qty, space);
      if (moveQty > 0) {
        this.applyMoveLocal(this.held.from, slot, moveQty);
        this.actions.push({ t: this.nextTime(elapsedMs), op: 'MOVE', from: this.held.from, to: slot, qty: moveQty });
        const rem = this.held.qty - moveQty;
        this.held = rem > 0 ? { ...this.held, qty: rem } : null;
      }
    } else if (this.held.qty === srcStack.count) {
      const oldFrom = this.held.from;
      const swappedTarget: ClientStack = { ...targetStack };
      this.setSlot(oldFrom, swappedTarget);
      this.setSlot(slot, { ...srcStack });
      this.actions.push({ t: this.nextTime(elapsedMs), op: 'SWAP', from: oldFrom, to: slot });
      // In Vanilla MC PC, swapping puts the clicked slot's item onto the cursor
      this.held = keepSwappedOnCursor
        ? { from: oldFrom, token: swappedTarget.token, qty: swappedTarget.count }
        : null;
    }
    await this.refreshPreview();
  }

  /**
   * 1:1 Vanilla Minecraft PC Right-Click:
   * - Empty hand + non-empty slot: pick up half (rounded up, ceil(count/2)) onto cursor.
   * - Holding stack + clicking source slot: put 1 item back into source slot (decrement cursor by 1).
   * - Holding stack + clicking empty or same-item slot: place 1 item.
   * - Holding full stack + clicking different-item slot: swap (same as vanilla MC right-click on different item).
   */
  public async handleRightClick(slot: SlotRef, elapsedMs: number, keepSwappedOnCursor = false): Promise<void> {
    const targetStack = this.getSlot(slot);
    if (!this.held) {
      if (!targetStack) return;
      this.held = { from: slot, token: targetStack.token, qty: Math.ceil(targetStack.count / 2) };
      return;
    }
    if (this.held.from === slot) {
      const nextQty = this.held.qty - 1;
      this.held = nextQty <= 0 ? null : { ...this.held, qty: nextQty };
      return;
    }
    const srcStack = this.getSlot(this.held.from);
    if (!srcStack || srcStack.count < 1) {
      this.held = null;
      return;
    }

    if (!targetStack || (targetStack.token === this.held.token && targetStack.count < MAX_STACK)) {
      this.applyMoveLocal(this.held.from, slot, 1);
      this.actions.push({ t: this.nextTime(elapsedMs), op: 'MOVE', from: this.held.from, to: slot, qty: 1 });
      const nextQty = this.held.qty - 1;
      const updatedSrc = this.getSlot(this.held.from);
      this.held =
        nextQty <= 0 || !updatedSrc || updatedSrc.count <= 0
          ? null
          : { from: this.held.from, token: this.held.token, qty: Math.min(nextQty, updatedSrc.count) };
      await this.refreshPreview();
    } else if (targetStack.token !== this.held.token && this.held.qty === srcStack.count) {
      const oldFrom = this.held.from;
      const swappedTarget: ClientStack = { ...targetStack };
      this.setSlot(oldFrom, swappedTarget);
      this.setSlot(slot, { ...srcStack });
      this.actions.push({ t: this.nextTime(elapsedMs), op: 'SWAP', from: oldFrom, to: slot });
      this.held = keepSwappedOnCursor
        ? { from: oldFrom, token: swappedTarget.token, qty: swappedTarget.count }
        : null;
      await this.refreshPreview();
    }
  }

  /**
   * Computes a live vanilla-MC drag-split preview before mouseup.
   */
  public computeDragSplitPreview(targets: readonly SlotRef[], mode: 'even' | 'single'): DragSplitPreview | null {
    if (!this.held || targets.length === 0) return null;
    const srcStack = this.getSlot(this.held.from);
    if (!srcStack) return null;

    const validTargets: SlotRef[] = [];
    const seen = new Set<SlotRef>();
    for (const ref of targets) {
      if (seen.has(ref)) continue;
      if (ref === this.held.from) {
        const visibleSrc = this.getVisibleSlot(ref);
        if (visibleSrc && visibleSrc.count >= MAX_STACK) continue;
        seen.add(ref);
        validTargets.push(ref);
        continue;
      }
      const dst = this.getSlot(ref);
      if (dst && (dst.token !== this.held.token || dst.count >= MAX_STACK)) continue;
      seen.add(ref);
      validTargets.push(ref);
    }
    if (validTargets.length === 0) return null;

    const maxAvailable = Math.min(this.held.qty, srcStack.count);
    const qtyEach = mode === 'single' ? 1 : Math.floor(maxAvailable / validTargets.length);
    if (qtyEach <= 0) return null;

    const usableTargets = validTargets.slice(0, Math.floor(maxAvailable / qtyEach));
    if (usableTargets.length === 0) return null;

    const additions = new Map<SlotRef, number>();
    let usedTotal = 0;
    for (const ref of usableTargets) {
      const visible = this.getVisibleSlot(ref);
      const room = visible ? MAX_STACK - visible.count : MAX_STACK;
      const add = Math.min(qtyEach, room);
      if (add > 0) {
        additions.set(ref, add);
        usedTotal += add;
      }
    }

    return {
      additions,
      remainingHeldQty: Math.max(0, this.held.qty - usedTotal),
      qtyEach,
      usableTargets,
    };
  }

  public async handleSplitDrag(targets: readonly SlotRef[], mode: 'even' | 'single', elapsedMs: number): Promise<void> {
    const preview = this.computeDragSplitPreview(targets, mode);
    if (!this.held || !preview) return;
    const srcStack = this.getSlot(this.held.from);
    if (!srcStack) {
      this.held = null;
      return;
    }

    const nonSourceTargets = preview.usableTargets.filter((ref) => ref !== this.held!.from);
    const includesSource = preview.usableTargets.includes(this.held.from);
    const qtyEach = preview.qtyEach;

    if (nonSourceTargets.length > 0) {
      for (const ref of nonSourceTargets) {
        const dst = this.getSlot(ref);
        if (dst) dst.count += qtyEach;
        else this.setSlot(ref, { token: this.held.token, count: qtyEach });
      }
      srcStack.count -= nonSourceTargets.length * qtyEach;
      if (srcStack.count <= 0) this.setSlot(this.held.from, null);

      this.actions.push({
        t: this.nextTime(elapsedMs),
        op: 'SPLIT_DRAG',
        from: this.held.from,
        targets: nonSourceTargets,
        qtyEach,
      });
    }

    const totalConsumedFromCursor = (nonSourceTargets.length + (includesSource ? 1 : 0)) * qtyEach;
    const remaining = this.held.qty - totalConsumedFromCursor;
    const updatedSrc = this.getSlot(this.held.from);
    this.held =
      remaining <= 0 || !updatedSrc || updatedSrc.count <= 0
        ? null
        : { ...this.held, qty: Math.min(remaining, updatedSrc.count) };
    await this.refreshPreview();
  }

  /**
   * 1:1 Vanilla Minecraft PC Double-Click:
   * Gathers matching items from other slots onto the cursor stack (up to 64).
   */
  public async handleDoubleClickGather(slot: SlotRef, elapsedMs: number): Promise<void> {
    if (!this.held) {
      const targetStack = this.getSlot(slot);
      if (!targetStack) return;
      this.held = { from: slot, token: targetStack.token, qty: targetStack.count };
    }
    const anchor = this.held.from;
    const token = this.held.token;
    const anchorStack = this.getSlot(anchor);
    if (!anchorStack) {
      this.held = null;
      return;
    }

    const allRefs: SlotRef[] = [
      ...Array.from({ length: 9 }, (_, i) => `grid:${i}` as SlotRef),
      ...Array.from({ length: 9 }, (_, i) => `inv:${i}` as SlotRef),
    ];

    for (const ref of allRefs) {
      if (ref === anchor) continue;
      const curAnchor = this.getSlot(anchor);
      if (!curAnchor || curAnchor.count >= MAX_STACK) break;
      const other = this.getSlot(ref);
      if (!other || other.token !== token) continue;
      const moveQty = Math.min(other.count, MAX_STACK - curAnchor.count);
      if (moveQty <= 0) continue;
      this.applyMoveLocal(ref, anchor, moveQty);
      this.actions.push({ t: this.nextTime(elapsedMs), op: 'MOVE', from: ref, to: anchor, qty: moveQty });
      this.held = { from: anchor, token, qty: this.held.qty + moveQty };
    }
    await this.refreshPreview();
  }

  /**
   * 1:1 Vanilla Minecraft PC Hotbar Number Keys (1-9):
   * Swaps hovered slot with inventory slot 0-8 when hand is empty.
   */
  public async handleHotbarSwap(hoveredSlot: SlotRef, hotbarIndex: number, elapsedMs: number): Promise<void> {
    if (this.held || hotbarIndex < 0 || hotbarIndex >= 9) return;
    const invRef = `inv:${hotbarIndex}` as InventorySlotRef;
    if (hoveredSlot === invRef) return;
    const a = this.getSlot(hoveredSlot);
    const b = this.getSlot(invRef);
    if (!a && !b) return;

    if (a && !b) {
      const qty = a.count;
      this.applyMoveLocal(hoveredSlot, invRef, qty);
      this.actions.push({ t: this.nextTime(elapsedMs), op: 'MOVE', from: hoveredSlot, to: invRef, qty });
    } else if (!a && b) {
      const qty = b.count;
      this.applyMoveLocal(invRef, hoveredSlot, qty);
      this.actions.push({ t: this.nextTime(elapsedMs), op: 'MOVE', from: invRef, to: hoveredSlot, qty });
    } else if (a && b) {
      this.setSlot(hoveredSlot, { ...b });
      this.setSlot(invRef, { ...a });
      this.actions.push({ t: this.nextTime(elapsedMs), op: 'SWAP', from: hoveredSlot, to: invRef });
    }
    await this.refreshPreview();
  }

  public async handleTouchTap(slot: SlotRef, elapsedMs: number): Promise<void> {
    const isGrid = slot.startsWith('grid:');
    const stack = this.getSlot(slot);
    if (!this.held) {
      if (!stack) return;
      if (isGrid) await this.returnGridSlot(slot, elapsedMs);
      else this.held = { from: slot, token: stack.token, qty: stack.count };
      return;
    }
    if (this.held.from === slot) {
      this.held = null;
      return;
    }
    if (!isGrid && stack && stack.token !== this.held.token) {
      this.held = { from: slot, token: stack.token, qty: stack.count };
      return;
    }
    if (this.touchPlaceMode === 'one') await this.handleRightClick(slot, elapsedMs, false);
    else await this.handleLeftClick(slot, elapsedMs, false, false);
  }

  public async handleCraftTake(elapsedMs: number, shiftKey = false, pickUpToCursor = false): Promise<boolean> {
    await this.refreshPreview();
    if (!this.preview) return false;
    let maxCrafts = Infinity;
    for (const cell of this.grid) {
      if (cell && cell.count > 0 && cell.count < maxCrafts) maxCrafts = cell.count;
    }
    if (!Number.isFinite(maxCrafts) || maxCrafts <= 0) return false;

    const times = shiftKey ? maxCrafts : 1;
    const totalOut = this.preview.count * times;
    const outToken = this.preview.token;

    // In vanilla MC PC, clicking output while holding a DIFFERENT item does nothing
    if (pickUpToCursor && !shiftKey && this.held) {
      if (this.held.token !== outToken) return false;
      if (!this.held.from.startsWith('inv:')) return false;
      const heldInvIdx = Number(this.held.from.split(':')[1]);
      const heldSlot = this.inventory[heldInvIdx];
      if (!heldSlot || heldSlot.count + totalOut > MAX_STACK) return false;

      heldSlot.count += totalOut;
      for (let i = 0; i < 9; i++) {
        const cell = this.grid[i];
        if (cell) {
          cell.count -= times;
          if (cell.count <= 0) this.grid[i] = null;
        }
      }
      this.held = { from: this.held.from, token: outToken, qty: this.held.qty + totalOut };
      this.actions.push({ t: this.nextTime(elapsedMs), op: 'CRAFT_TAKE', to: this.held.from as InventorySlotRef, times });
      await this.refreshPreview();
      return true;
    }

    let targetInvIdx = this.inventory.findIndex((s) => s !== null && s.token === outToken && s.count + totalOut <= MAX_STACK);
    if (targetInvIdx === -1) targetInvIdx = this.inventory.findIndex((s) => s === null);
    if (targetInvIdx === -1) return false;

    const toRef = `inv:${targetInvIdx}` as InventorySlotRef;
    const dst = this.inventory[targetInvIdx];
    if (dst) dst.count += totalOut;
    else this.inventory[targetInvIdx] = { token: outToken, count: totalOut };

    for (let i = 0; i < 9; i++) {
      const cell = this.grid[i];
      if (cell) {
        cell.count -= times;
        if (cell.count <= 0) this.grid[i] = null;
      }
    }
    this.held = pickUpToCursor && !shiftKey ? { from: toRef, token: outToken, qty: totalOut } : null;
    this.actions.push({ t: this.nextTime(elapsedMs), op: 'CRAFT_TAKE', to: toRef, times });
    await this.refreshPreview();
    return true;
  }

  public async handleReturnAll(elapsedMs: number): Promise<void> {
    const hasAny = this.grid.some((c) => c !== null);
    this.held = null;
    if (!hasAny) return;
    for (let i = 0; i < 9; i++) {
      const cell = this.grid[i];
      if (!cell) continue;
      let rem = cell.count;
      for (let j = 0; j < 9 && rem > 0; j++) {
        const inv = this.inventory[j];
        if (inv && inv.token === cell.token && inv.count < MAX_STACK) {
          const add = Math.min(rem, MAX_STACK - inv.count);
          inv.count += add;
          rem -= add;
        }
      }
      for (let j = 0; j < 9 && rem > 0; j++) {
        if (this.inventory[j] === null) {
          const add = Math.min(rem, MAX_STACK);
          this.inventory[j] = { token: cell.token, count: add };
          rem -= add;
        }
      }
      this.grid[i] = rem > 0 ? { token: cell.token, count: rem } : null;
    }
    this.actions.push({ t: this.nextTime(elapsedMs), op: 'RETURN' });
    await this.refreshPreview();
  }

  private async returnGridSlot(slot: SlotRef, elapsedMs: number): Promise<void> {
    if (!slot.startsWith('grid:')) return;
    const cell = this.getSlot(slot);
    if (!cell) return;
    let invIdx = this.inventory.findIndex((s) => s !== null && s.token === cell.token && s.count + cell.count <= MAX_STACK);
    if (invIdx === -1) invIdx = this.inventory.findIndex((s) => s === null);
    if (invIdx === -1) return;
    const toRef = `inv:${invIdx}` as InventorySlotRef;
    const qty = cell.count;
    this.applyMoveLocal(slot, toRef, qty);
    this.actions.push({ t: this.nextTime(elapsedMs), op: 'MOVE', from: slot, to: toRef, qty });
    await this.refreshPreview();
  }

  private async handleShiftQuickMove(slot: SlotRef, elapsedMs: number): Promise<void> {
    const stack = this.getSlot(slot);
    if (!stack) return;
    if (slot.startsWith('grid:')) {
      await this.returnGridSlot(slot, elapsedMs);
      return;
    }
    // In vanilla MC, Shift-clicking from inventory stacks into existing matching grid slot first, else first empty grid slot
    let targetGridIdx = this.grid.findIndex(
      (g) => g !== null && g.token === stack.token && g.count + stack.count <= MAX_STACK
    );
    if (targetGridIdx === -1) targetGridIdx = this.grid.findIndex((g) => g === null);
    if (targetGridIdx === -1) return;
    const toRef = `grid:${targetGridIdx}` as SlotRef;
    const qty = stack.count;
    this.applyMoveLocal(slot, toRef, qty);
    this.actions.push({ t: this.nextTime(elapsedMs), op: 'MOVE', from: slot, to: toRef, qty });
    await this.refreshPreview();
  }

  private applyMoveLocal(from: SlotRef, to: SlotRef, qty: number): void {
    const src = this.getSlot(from);
    if (!src) return;
    const dst = this.getSlot(to);
    if (dst) dst.count += qty;
    else this.setSlot(to, { token: src.token, count: qty });
    src.count -= qty;
    if (src.count <= 0) this.setSlot(from, null);
  }

  public snapshot(): InteractionSnapshot {
    return {
      inventory: this.inventory.map((s) => (s ? { ...s } : null)),
      grid: this.grid.map((s) => (s ? { ...s } : null)),
      held: this.held ? { ...this.held } : null,
      preview: this.preview ? { ...this.preview } : null,
      actions: [...this.actions],
      touchPlaceMode: this.touchPlaceMode,
      targetCrafted: this.isTargetCrafted(),
    };
  }
}
