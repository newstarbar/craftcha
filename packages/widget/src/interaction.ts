import {
  computePreviewKey,
  type ChallengeResponse,
  type CraftAction,
  type InventorySlotRef,
  type PreviewOutput,
  type SlotRef,
} from '@craftcha/core';

export interface ClientStack { token: string; count: number; }
export interface HeldSelection { readonly from: SlotRef; readonly token: string; readonly qty: number; }
export interface InteractionSnapshot {
  readonly inventory: readonly (ClientStack | null)[];
  readonly grid: readonly (ClientStack | null)[];
  readonly held: HeldSelection | null;
  readonly preview: PreviewOutput | null;
  readonly actions: readonly CraftAction[];
  readonly touchPlaceMode: 'one' | 'all';
  readonly targetCrafted: boolean;
}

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

  public setTouchPlaceMode(mode: 'one' | 'all'): void { this.touchPlaceMode = mode; }
  public getTouchPlaceMode(): 'one' | 'all' { return this.touchPlaceMode; }
  public getHeld(): HeldSelection | null { return this.held; }
  public clearHeld(): void { this.held = null; }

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

  public async refreshPreview(): Promise<PreviewOutput | null> {
    const key = await computePreviewKey(this.grid.map((c) => (c && c.count > 0 ? c.token : null)), this.challenge.previewSalt);
    this.preview = key ? (this.challenge.previewMap[key] ?? null) : null;
    return this.preview;
  }

  public isTargetCrafted(): boolean {
    let total = 0;
    for (const s of this.inventory) if (s && s.token === this.challenge.target.token) total += s.count;
    return total >= this.challenge.target.count;
  }

  public async handleLeftClick(slot: SlotRef, elapsedMs: number, shiftKey = false): Promise<void> {
    if (shiftKey && !this.held) { await this.handleShiftQuickMove(slot, elapsedMs); return; }
    const targetStack = this.getSlot(slot);
    if (!this.held) {
      if (!targetStack) return;
      this.held = { from: slot, token: targetStack.token, qty: targetStack.count };
      return;
    }
    if (this.held.from === slot) { this.held = null; return; }
    const srcStack = this.getSlot(this.held.from);
    if (!srcStack || srcStack.count < this.held.qty) { this.held = null; return; }

    if (!targetStack || targetStack.token === this.held.token) {
      const moveQty = this.held.qty;
      this.applyMoveLocal(this.held.from, slot, moveQty);
      this.actions.push({ t: this.nextTime(elapsedMs), op: 'MOVE', from: this.held.from, to: slot, qty: moveQty });
      this.held = null;
    } else if (this.held.qty === srcStack.count) {
      this.setSlot(this.held.from, { ...targetStack });
      this.setSlot(slot, { ...srcStack });
      this.actions.push({ t: this.nextTime(elapsedMs), op: 'SWAP', from: this.held.from, to: slot });
      this.held = null;
    } else {
      this.held = null;
    }
    await this.refreshPreview();
  }

  public async handleRightClick(slot: SlotRef, elapsedMs: number): Promise<void> {
    const targetStack = this.getSlot(slot);
    if (!this.held) {
      if (!targetStack) return;
      this.held = { from: slot, token: targetStack.token, qty: Math.ceil(targetStack.count / 2) };
      return;
    }
    if (this.held.from === slot) { this.held = null; return; }
    const srcStack = this.getSlot(this.held.from);
    if (!srcStack || srcStack.count < 1) { this.held = null; return; }

    if (!targetStack || targetStack.token === this.held.token) {
      this.applyMoveLocal(this.held.from, slot, 1);
      this.actions.push({ t: this.nextTime(elapsedMs), op: 'MOVE', from: this.held.from, to: slot, qty: 1 });
      const nextQty = this.held.qty - 1;
      const updatedSrc = this.getSlot(this.held.from);
      this.held = (nextQty <= 0 || !updatedSrc || updatedSrc.count <= 0)
        ? null
        : { from: this.held.from, token: this.held.token, qty: Math.min(nextQty, updatedSrc.count) };
      await this.refreshPreview();
    }
  }

  public async handleSplitDrag(targets: readonly SlotRef[], mode: 'even' | 'single', elapsedMs: number): Promise<void> {
    if (!this.held || targets.length === 0) return;
    const srcStack = this.getSlot(this.held.from);
    if (!srcStack) { this.held = null; return; }

    const validTargets: SlotRef[] = [];
    const seen = new Set<SlotRef>();
    for (const ref of targets) {
      if (ref === this.held.from || seen.has(ref)) continue;
      const dst = this.getSlot(ref);
      if (dst && dst.token !== this.held.token) continue;
      seen.add(ref);
      validTargets.push(ref);
    }
    if (validTargets.length === 0) return;

    const maxAvailable = Math.min(this.held.qty, srcStack.count);
    const qtyEach = mode === 'single' ? 1 : Math.floor(maxAvailable / validTargets.length);
    if (qtyEach <= 0) return;

    const usableTargets = validTargets.slice(0, Math.floor(maxAvailable / qtyEach));
    if (usableTargets.length === 0) return;

    for (const ref of usableTargets) {
      const dst = this.getSlot(ref);
      if (dst) dst.count += qtyEach;
      else this.setSlot(ref, { token: this.held.token, count: qtyEach });
    }
    srcStack.count -= usableTargets.length * qtyEach;
    if (srcStack.count <= 0) this.setSlot(this.held.from, null);

    this.actions.push({ t: this.nextTime(elapsedMs), op: 'SPLIT_DRAG', from: this.held.from, targets: usableTargets, qtyEach });
    const remaining = this.held.qty - usableTargets.length * qtyEach;
    this.held = (remaining <= 0 || srcStack.count <= 0) ? null : { ...this.held, qty: Math.min(remaining, srcStack.count) };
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
    if (this.held.from === slot) { this.held = null; return; }
    if (!isGrid && stack && stack.token !== this.held.token) {
      this.held = { from: slot, token: stack.token, qty: stack.count };
      return;
    }
    if (this.touchPlaceMode === 'one') await this.handleRightClick(slot, elapsedMs);
    else await this.handleLeftClick(slot, elapsedMs, false);
  }

  public async handleCraftTake(elapsedMs: number, shiftKey = false): Promise<boolean> {
    await this.refreshPreview();
    if (!this.preview) return false;
    let maxCrafts = Infinity;
    for (const cell of this.grid) if (cell && cell.count > 0 && cell.count < maxCrafts) maxCrafts = cell.count;
    if (!Number.isFinite(maxCrafts) || maxCrafts <= 0) return false;

    const times = shiftKey ? maxCrafts : 1;
    const totalOut = this.preview.count * times;
    const outToken = this.preview.token;

    let targetInvIdx = this.inventory.findIndex((s) => s !== null && s.token === outToken && s.count + totalOut <= 64);
    if (targetInvIdx === -1) targetInvIdx = this.inventory.findIndex((s) => s === null);
    if (targetInvIdx === -1) return false;

    const toRef = `inv:${targetInvIdx}` as InventorySlotRef;
    const dst = this.inventory[targetInvIdx];
    if (dst) dst.count += totalOut;
    else this.inventory[targetInvIdx] = { token: outToken, count: totalOut };

    for (let i = 0; i < 9; i++) {
      const cell = this.grid[i];
      if (cell) { cell.count -= times; if (cell.count <= 0) this.grid[i] = null; }
    }
    this.held = null;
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
        if (inv && inv.token === cell.token && inv.count < 64) {
          const add = Math.min(rem, 64 - inv.count);
          inv.count += add; rem -= add;
        }
      }
      for (let j = 0; j < 9 && rem > 0; j++) {
        if (this.inventory[j] === null) {
          const add = Math.min(rem, 64);
          this.inventory[j] = { token: cell.token, count: add }; rem -= add;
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
    let invIdx = this.inventory.findIndex((s) => s !== null && s.token === cell.token && s.count + cell.count <= 64);
    if (invIdx === -1) invIdx = this.inventory.findIndex((s) => s === null);
    if (invIdx === -1) return;
    const toRef = `inv:${invIdx}` as InventorySlotRef;
    this.applyMoveLocal(slot, toRef, cell.count);
    this.actions.push({ t: this.nextTime(elapsedMs), op: 'MOVE', from: slot, to: toRef, qty: cell.count });
    await this.refreshPreview();
  }

  private async handleShiftQuickMove(slot: SlotRef, elapsedMs: number): Promise<void> {
    const stack = this.getSlot(slot);
    if (!stack) return;
    if (slot.startsWith('grid:')) { await this.returnGridSlot(slot, elapsedMs); return; }
    const emptyGrid = this.grid.findIndex((g) => g === null);
    if (emptyGrid === -1) return;
    const toRef = `grid:${emptyGrid}` as SlotRef;
    this.applyMoveLocal(slot, toRef, stack.count);
    this.actions.push({ t: this.nextTime(elapsedMs), op: 'MOVE', from: slot, to: toRef, qty: stack.count });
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
