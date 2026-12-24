import { unzipSync } from 'fflate';
import { getItemMeta, type ItemId } from '@craftcha/core';
import { decodePng, type RgbaImage } from './png-codec.js';
import { generateItemIcon } from './pixel-art.js';

export interface ResourcePackProvider {
  readonly name: string;
  readonly license: string;
  getIconRgba(itemId: ItemId): RgbaImage;
  hasCustomTexture?(itemId: ItemId): boolean;
}

export class DefaultPackProvider implements ResourcePackProvider {
  public readonly name = 'Craftcha Default Procedural Pack';
  public readonly license = 'CC0-1.0';
  private readonly cache = new Map<ItemId, RgbaImage>();

  public getIconRgba(itemId: ItemId): RgbaImage {
    const cached = this.cache.get(itemId);
    if (cached) return cached;
    const img = generateItemIcon(itemId);
    this.cache.set(itemId, img);
    return img;
  }
}

export interface ZipPackLoadResult {
  readonly provider: ResourcePackProvider;
  readonly loadedTextures: number;
  readonly matchedItems: readonly ItemId[];
}

interface BlockRenderSpec {
  readonly top: string;
  readonly left: string;
  readonly right: string;
  readonly shape?: 'cube' | 'slab' | 'stairs' | 'plate' | 'button' | 'enchanting' | 'fence' | 'fence_gate';
}

/**
 * Block items that render as flat 2D sprites in Minecraft's inventory rather than 3D cubes.
 */
const FLAT_BLOCK_ITEMS = new Set<string>([
  'torch',
  'redstone_torch',
  'lever',
  'ladder',
  'rail',
  'powered_rail',
  'iron_bars',
  'glass_pane',
  'tripwire_hook',
]);

/**
 * Multi-face & shaped Minecraft block specifications for authentic 3D isometric inventory icons.
 */
const BLOCK_FACE_SPECS: Readonly<Record<string, BlockRenderSpec>> = {
  oak_log: { top: 'oak_log_top', left: 'oak_log', right: 'oak_log' },
  birch_log: { top: 'birch_log_top', left: 'birch_log', right: 'birch_log' },
  spruce_log: { top: 'spruce_log_top', left: 'spruce_log', right: 'spruce_log' },
  blackstone: { top: 'blackstone_top', left: 'blackstone', right: 'blackstone' },
  crafting_table: { top: 'crafting_table_top', left: 'crafting_table_front', right: 'crafting_table_side' },
  furnace: { top: 'furnace_top', left: 'furnace_front', right: 'furnace_side' },
  bookshelf: { top: 'oak_planks', left: 'bookshelf', right: 'bookshelf' },
  tnt: { top: 'tnt_top', left: 'tnt_side', right: 'tnt_side' },
  hay_block: { top: 'hay_block_top', left: 'hay_block_side', right: 'hay_block_side' },
  piston: { top: 'piston_top', left: 'piston_side', right: 'piston_side' },
  sticky_piston: { top: 'piston_top_sticky', left: 'piston_side', right: 'piston_side' },
  dispenser: { top: 'furnace_top', left: 'dispenser_front', right: 'furnace_side' },
  jukebox: { top: 'jukebox_top', left: 'jukebox_side', right: 'jukebox_side' },
  enchanting_table: {
    top: 'enchanting_table_top',
    left: 'enchanting_table_side',
    right: 'enchanting_table_side',
    shape: 'enchanting',
  },
  oak_slab: { top: 'oak_planks', left: 'oak_planks', right: 'oak_planks', shape: 'slab' },
  oak_stairs: { top: 'oak_planks', left: 'oak_planks', right: 'oak_planks', shape: 'stairs' },
  oak_pressure_plate: { top: 'oak_planks', left: 'oak_planks', right: 'oak_planks', shape: 'plate' },
  oak_trapdoor: { top: 'oak_trapdoor', left: 'oak_trapdoor', right: 'oak_trapdoor', shape: 'plate' },
  white_carpet: { top: 'white_wool', left: 'white_wool', right: 'white_wool', shape: 'plate' },
  oak_button: { top: 'oak_planks', left: 'oak_planks', right: 'oak_planks', shape: 'button' },
  oak_fence: { top: 'oak_planks', left: 'oak_planks', right: 'oak_planks', shape: 'fence' },
  oak_fence_gate: { top: 'oak_planks', left: 'oak_planks', right: 'oak_planks', shape: 'fence_gate' },
};

function samplePixel(tex: RgbaImage, u: number, v: number): readonly [number, number, number, number] {
  const square = Math.min(tex.width, tex.height);
  const sx = Math.max(0, Math.min(square - 1, Math.floor(u * square)));
  const sy = Math.max(0, Math.min(square - 1, Math.floor(v * square)));
  const idx = (sy * tex.width + sx) * 4;
  return [tex.data[idx]!, tex.data[idx + 1]!, tex.data[idx + 2]!, tex.data[idx + 3]!];
}

function blendPixel(
  out: Uint8Array,
  size: number,
  px: number,
  py: number,
  r: number,
  g: number,
  b: number,
  a: number,
  shade: number
): void {
  if (a === 0 || px < 0 || py < 0 || px >= size || py >= size) return;
  const idx = (py * size + px) * 4;
  const sr = Math.round(r * shade);
  const sg = Math.round(g * shade);
  const sb = Math.round(b * shade);
  if (a === 255 || out[idx + 3] === 0) {
    out[idx] = sr;
    out[idx + 1] = sg;
    out[idx + 2] = sb;
    out[idx + 3] = a;
    return;
  }
  const alpha = a / 255;
  const inv = 1 - alpha;
  out[idx] = Math.round(sr * alpha + out[idx]! * inv);
  out[idx + 1] = Math.round(sg * alpha + out[idx + 1]! * inv);
  out[idx + 2] = Math.round(sb * alpha + out[idx + 2]! * inv);
  out[idx + 3] = Math.min(255, Math.round(a + out[idx + 3]! * inv));
}

function drawIsoBox(
  out: Uint8Array,
  size: number,
  topTex: RgbaImage,
  leftTex: RgbaImage,
  rightTex: RgbaImage,
  opts: {
    cx: number;
    cy: number;
    hw: number;
    hh: number;
    vh: number;
    vTopMin?: number;
    vTopMax?: number;
    uLeftMin?: number;
    uLeftMax?: number;
    vSideMin?: number;
    vSideMax?: number;
  }
): void {
  const { cx, cy, hw, hh, vh } = opts;
  const vSideMin = opts.vSideMin ?? 0;
  const vSideMax = opts.vSideMax ?? 1;
  const topY = cy - vh / 2 - hh;
  const midY = cy - vh / 2 + hh;

  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const fx = px + 0.5;
      const fy = py + 0.5;

      // Top face (brightness 1.0)
      const dxTop = (fx - cx) / hw;
      const dyTop = (fy - (topY + hh)) / hh;
      const uTop = (dxTop + dyTop + 1) / 2;
      const vTop = (dyTop - dxTop + 1) / 2;
      if (uTop >= 0 && uTop < 1 && vTop >= 0 && vTop < 1) {
        const [r, g, b, a] = samplePixel(topTex, uTop, vTop);
        blendPixel(out, size, px, py, r, g, b, a, 1.0);
        continue;
      }

      // Left face (brightness 0.80)
      const uLeft = (fx - (cx - hw)) / hw;
      if (uLeft >= 0 && uLeft < 1) {
        const yEdge = topY + hh + uLeft * hh;
        const vLeft = (fy - yEdge) / vh;
        if (vLeft >= 0 && vLeft < 1) {
          const texV = vSideMin + vLeft * (vSideMax - vSideMin);
          const [r, g, b, a] = samplePixel(leftTex, uLeft, texV);
          blendPixel(out, size, px, py, r, g, b, a, 0.8);
          continue;
        }
      }

      // Right face (brightness 0.62)
      const uRight = (fx - cx) / hw;
      if (uRight >= 0 && uRight < 1) {
        const yEdge = midY - uRight * hh;
        const vRight = (fy - yEdge) / vh;
        if (vRight >= 0 && vRight < 1) {
          const texV = vSideMin + vRight * (vSideMax - vSideMin);
          const [r, g, b, a] = samplePixel(rightTex, uRight, texV);
          blendPixel(out, size, px, py, r, g, b, a, 0.62);
        }
      }
    }
  }
}

export function renderIsometricBlock(
  topTex: RgbaImage,
  leftTex: RgbaImage,
  rightTex: RgbaImage,
  shape: BlockRenderSpec['shape'] = 'cube',
  size = 32
): RgbaImage {
  const out = new Uint8Array(size * size * 4);
  const cx = size / 2;
  const hw = size * 0.4;
  const hh = size * 0.2;
  const vh = size * 0.44;
  const baseY = size / 2 + vh / 2 - hh;

  const drawCuboid = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => {
    for (let py = 0; py < size; py++) {
      for (let px = 0; px < size; px++) {
        const fx = px + 0.5;
        const fy = py + 0.5;

        // Top face (y = y1)
        const dxTop = (fx - cx) / hw;
        const dyTop = (fy - (baseY - y1 * vh)) / hh;
        const xTop = (dxTop + dyTop) / 2;
        const zTop = (dyTop - dxTop) / 2;
        if (xTop >= x0 && xTop < x1 && zTop >= z0 && zTop < z1) {
          const [r, g, b, a] = samplePixel(topTex, xTop, zTop);
          blendPixel(out, size, px, py, r, g, b, a, 1.0);
          continue;
        }

        // Front-left face (z = z1)
        const xLeft = (fx - cx) / hw + z1;
        if (xLeft >= x0 && xLeft < x1) {
          const yLeft = (baseY + (xLeft + z1) * hh - fy) / vh;
          if (yLeft >= y0 && yLeft < y1) {
            const [r, g, b, a] = samplePixel(leftTex, xLeft, 1 - yLeft);
            blendPixel(out, size, px, py, r, g, b, a, 0.8);
            continue;
          }
        }

        // Front-right face (x = x1)
        const zRight = x1 - (fx - cx) / hw;
        if (zRight >= z0 && zRight < z1) {
          const yRight = (baseY + (x1 + zRight) * hh - fy) / vh;
          if (yRight >= y0 && yRight < y1) {
            const [r, g, b, a] = samplePixel(rightTex, 1 - zRight, 1 - yRight);
            blendPixel(out, size, px, py, r, g, b, a, 0.62);
          }
        }
      }
    }
  };

  if (shape === 'fence') {
    // Authentic 3D isometric Minecraft wooden fence: back-left post -> lower & upper rails -> front-right post
    drawCuboid(0, 0.25, 0, 1, 0.375, 0.625);
    drawCuboid(0.25, 0.75, 0.375, 0.5625, 0.4375, 0.5625);
    drawCuboid(0.25, 0.75, 0.75, 0.9375, 0.4375, 0.5625);
    drawCuboid(0.75, 1, 0, 1, 0.375, 0.625);
    return { width: size, height: size, data: out };
  }

  if (shape === 'fence_gate') {
    // Authentic 3D isometric Minecraft wooden fence gate
    drawCuboid(0, 0.125, 0.3125, 1, 0.4375, 0.5625);
    drawCuboid(0.125, 0.875, 0.375, 0.5625, 0.4375, 0.5625);
    drawCuboid(0.375, 0.625, 0.5625, 0.75, 0.4375, 0.5625);
    drawCuboid(0.125, 0.875, 0.75, 0.9375, 0.4375, 0.5625);
    drawCuboid(0.875, 1, 0.3125, 1, 0.4375, 0.5625);
    return { width: size, height: size, data: out };
  }

  if (shape === 'slab') {
    drawIsoBox(out, size, topTex, leftTex, rightTex, {
      cx: size / 2,
      cy: size * 0.61,
      hw: size * 0.4,
      hh: size * 0.2,
      vh: size * 0.22,
      vSideMin: 0.5,
      vSideMax: 1,
    });
    return { width: size, height: size, data: out };
  }

  if (shape === 'plate') {
    drawIsoBox(out, size, topTex, leftTex, rightTex, {
      cx: size / 2,
      cy: size * 0.68,
      hw: size * 0.4,
      hh: size * 0.2,
      vh: size * 0.1,
      vSideMin: 0.85,
      vSideMax: 1,
    });
    return { width: size, height: size, data: out };
  }

  if (shape === 'button') {
    drawIsoBox(out, size, topTex, leftTex, rightTex, {
      cx: size / 2,
      cy: size * 0.56,
      hw: size * 0.24,
      hh: size * 0.12,
      vh: size * 0.14,
      vSideMin: 0.35,
      vSideMax: 0.7,
    });
    return { width: size, height: size, data: out };
  }

  if (shape === 'enchanting') {
    drawIsoBox(out, size, topTex, leftTex, rightTex, {
      cx: size / 2,
      cy: size * 0.56,
      hw: size * 0.4,
      hh: size * 0.2,
      vh: size * 0.33,
      vSideMin: 0.25,
      vSideMax: 1,
    });
    return { width: size, height: size, data: out };
  }

  if (shape === 'stairs') {
    // 1:1 Minecraft L-shaped stair: full bottom slab + back-right upper step
    drawCuboid(0, 1, 0, 0.5, 0, 1);
    drawCuboid(0, 1, 0.5, 1, 0, 0.5);
    return { width: size, height: size, data: out };
  }

  // Standard full Minecraft 3D isometric cube
  drawIsoBox(out, size, topTex, leftTex, rightTex, {
    cx: size / 2,
    cy: size / 2,
    hw: size * 0.4,
    hh: size * 0.2,
    vh: size * 0.44,
  });
  return { width: size, height: size, data: out };
}

function cropRegion(src: RgbaImage, x: number, y: number, w: number, h: number): RgbaImage {
  const data = new Uint8Array(w * h * 4);
  for (let dy = 0; dy < h; dy++) {
    const sy = Math.max(0, Math.min(src.height - 1, y + dy));
    for (let dx = 0; dx < w; dx++) {
      const sx = Math.max(0, Math.min(src.width - 1, x + dx));
      const si = (sy * src.width + sx) * 4;
      const di = (dy * w + dx) * 4;
      data[di] = src.data[si]!;
      data[di + 1] = src.data[si + 1]!;
      data[di + 2] = src.data[si + 2]!;
      data[di + 3] = src.data[si + 3]!;
    }
  }
  return { width: w, height: h, data };
}

function avgLuma(img: RgbaImage): number {
  let sum = 0;
  const n = img.width * img.height;
  for (let i = 0; i < n; i++) {
    const idx = i * 4;
    sum += img.data[idx]! * 0.299 + img.data[idx + 1]! * 0.587 + img.data[idx + 2]! * 0.114;
  }
  return n > 0 ? sum / n : 0;
}

function composeChestSide(lid: RgbaImage, base: RgbaImage): RgbaImage {
  // Compose exact 14x14 square side texture from 14x5 lid + 14x9 base (keeping bottom rim)
  const w = lid.width;
  const h = 14;
  const data = new Uint8Array(w * h * 4);
  for (let y = 0; y < 5; y++) {
    const srcRow = Math.min(lid.height - 1, y);
    data.set(lid.data.subarray(srcRow * w * 4, (srcRow + 1) * w * 4), y * w * 4);
  }
  for (let y = 0; y < 9; y++) {
    const srcRow = y === 8 ? base.height - 1 : Math.min(base.height - 1, y);
    data.set(base.data.subarray(srcRow * w * 4, (srcRow + 1) * w * 4), (y + 5) * w * 4);
  }
  return { width: w, height: h, data };
}

function renderChestFromEntity(atlas: RgbaImage, size = 32): RgbaImage {
  // Supports both Java 1.15+ (outer lid top at 28,0) and legacy 1.14 (outer lid top at 14,0)
  const scale = Math.max(1, Math.floor(atlas.width / 64));
  const s = (n: number) => n * scale;
  const topA = cropRegion(atlas, s(28), s(0), s(14), s(14));
  const topB = cropRegion(atlas, s(14), s(0), s(14), s(14));
  const topTex = avgLuma(topA) >= avgLuma(topB) ? topA : topB;

  const lidFront = cropRegion(atlas, s(14), s(14), s(14), s(5));
  const baseFront = cropRegion(atlas, s(14), s(33), s(14), s(10));
  const lidSide = cropRegion(atlas, s(28), s(14), s(14), s(5));
  const baseSide = cropRegion(atlas, s(28), s(33), s(14), s(10));

  const frontTex = scale === 1 ? composeChestSide(lidFront, baseFront) : lidFront;
  const sideTex = scale === 1 ? composeChestSide(lidSide, baseSide) : lidSide;
  const img = renderIsometricBlock(topTex, frontTex, sideTex, 'cube', size);

  // Overlay 3D metal latch on the front-left face
  const latch = cropRegion(atlas, s(1), s(1), s(2), s(4));
  const latchW = Math.max(2, Math.round(size * 0.08));
  const latchH = Math.max(4, Math.round(size * 0.15));
  const startX = Math.round(size * 0.28);
  const startY = Math.round(size * 0.43);
  for (let dy = 0; dy < latchH; dy++) {
    const sy = Math.min(latch.height - 1, Math.floor((dy / latchH) * latch.height));
    for (let dx = 0; dx < latchW; dx++) {
      const sx = Math.min(latch.width - 1, Math.floor((dx / latchW) * latch.width));
      const si = (sy * latch.width + sx) * 4;
      blendPixel(
        img.data,
        size,
        startX + dx,
        startY + dy,
        latch.data[si]!,
        latch.data[si + 1]!,
        latch.data[si + 2]!,
        latch.data[si + 3]!,
        0.95
      );
    }
  }
  return img;
}

function renderShieldFromEntity(atlas: RgbaImage, size = 32): RgbaImage {
  // entity/shield_base_nopattern.png (64x64): front wooden/iron face is 12x22 at (1, 1)
  const scale = Math.max(1, Math.floor(atlas.width / 64));
  const face = cropRegion(atlas, 1 * scale, 1 * scale, 12 * scale, 22 * scale);
  const out = new Uint8Array(size * size * 4);
  const drawW = Math.round(size * 0.5); // 16px on 32x32
  const drawH = Math.round(size * 0.875); // 28px on 32x32
  const offX = Math.floor((size - drawW) / 2);
  const offY = Math.floor((size - drawH) / 2);

  // Draw subtle 1px darker right bevel edge for Minecraft shield depth
  for (let py = 0; py < drawH; py++) {
    const sy = Math.min(face.height - 1, Math.floor((py / drawH) * face.height));
    const si = (sy * face.width + (face.width - 1)) * 4;
    blendPixel(
      out,
      size,
      offX + drawW,
      offY + py,
      face.data[si]!,
      face.data[si + 1]!,
      face.data[si + 2]!,
      face.data[si + 3]!,
      0.62
    );
  }

  for (let py = 0; py < drawH; py++) {
    const sy = Math.min(face.height - 1, Math.floor((py / drawH) * face.height));
    for (let px = 0; px < drawW; px++) {
      const sx = Math.min(face.width - 1, Math.floor((px / drawW) * face.width));
      const si = (sy * face.width + sx) * 4;
      blendPixel(
        out,
        size,
        offX + px,
        offY + py,
        face.data[si]!,
        face.data[si + 1]!,
        face.data[si + 2]!,
        face.data[si + 3]!,
        1.0
      );
    }
  }
  return { width: size, height: size, data: out };
}

export function loadMinecraftZipResourcePack(
  zipBytes: Uint8Array,
  packName = 'Custom Resource Pack',
  fallback: ResourcePackProvider = new DefaultPackProvider()
): ZipPackLoadResult {
  const files = unzipSync(zipBytes, {
    filter: (file) =>
      /(?:^|\/)assets\/minecraft\/textures\/(?:(?:item|block)\/[^/]+|entity\/(?:shield_base_nopattern|chest\/(?:normal|trapped)))\.png$/i.test(
        file.name.replace(/\\/g, '/')
      ),
  });
  const textureIndex = new Map<string, Uint8Array>();

  for (const [rawPath, bytes] of Object.entries(files)) {
    const normalized = rawPath.replace(/\\/g, '/').toLowerCase();
    const match = normalized.match(/(?:^|\/)assets\/minecraft\/textures\/(item|block|entity)\/(.+)\.png$/);
    if (match) {
      const category = match[1]!, key = match[2]!;
      textureIndex.set(`${category}/${key}`, bytes);
      if (category !== 'entity' && !textureIndex.has(key)) textureIndex.set(key, bytes);
    }
  }

  const rawDecodedCache = new Map<string, RgbaImage | null>();
  const decodedCache = new Map<ItemId, RgbaImage>();
  const matchedItems = new Set<ItemId>();

  const decodeByKey = (category: 'item' | 'block', key: string): RgbaImage | null => {
    const cacheKey = `${category}/${key}`;
    if (rawDecodedCache.has(cacheKey)) return rawDecodedCache.get(cacheKey)!;
    const bytes = textureIndex.get(cacheKey) ?? textureIndex.get(key);
    if (!bytes) {
      rawDecodedCache.set(cacheKey, null);
      return null;
    }
    try {
      const img = decodePng(bytes);
      rawDecodedCache.set(cacheKey, img);
      return img;
    } catch {
      rawDecodedCache.set(cacheKey, null);
      return null;
    }
  };

  const resolveIcon = (itemId: ItemId): RgbaImage | null => {
    if (itemId === 'chest' || itemId === 'trapped_chest') {
      const entityKey = itemId === 'trapped_chest' ? 'entity/chest/trapped' : 'entity/chest/normal';
      const rawBytes = textureIndex.get(entityKey);
      if (rawBytes) {
        try {
          matchedItems.add(itemId);
          return renderChestFromEntity(decodePng(rawBytes), 32);
        } catch {
          // Fall through to default icon
        }
      }
    }

    if (itemId === 'shield') {
      const rawBytes = textureIndex.get('entity/shield_base_nopattern');
      if (rawBytes) {
        try {
          matchedItems.add(itemId);
          return renderShieldFromEntity(decodePng(rawBytes), 32);
        } catch {
          // Fall through to default icon
        }
      }
    }

    const meta = getItemMeta(itemId);
    const isBlock = meta?.textureType === 'block' && !FLAT_BLOCK_ITEMS.has(itemId);

    if (isBlock) {
      const spec = BLOCK_FACE_SPECS[itemId];
      if (spec) {
        const left = decodeByKey('block', spec.left);
        const top = decodeByKey('block', spec.top) ?? left;
        const right = decodeByKey('block', spec.right) ?? left;
        if (top && left && right) {
          matchedItems.add(itemId);
          return renderIsometricBlock(top, left, right, spec.shape ?? 'cube', 32);
        }
      }
      const key = meta?.textureKey ?? itemId;
      const side = decodeByKey('block', key) ?? decodeByKey('block', itemId);
      if (side) {
        const top = decodeByKey('block', `${key}_top`) ?? side;
        const right = decodeByKey('block', `${key}_side`) ?? side;
        matchedItems.add(itemId);
        return renderIsometricBlock(top, side, right, 'cube', 32);
      }
    }

    if (meta) {
      const direct =
        decodeByKey(meta.textureType, meta.textureKey) ??
        decodeByKey(meta.textureType, itemId);
      if (direct) {
        matchedItems.add(itemId);
        return direct;
      }
    } else {
      const direct = decodeByKey('item', itemId) ?? decodeByKey('block', itemId);
      if (direct) {
        matchedItems.add(itemId);
        return direct;
      }
    }
    return null;
  };

  const provider: ResourcePackProvider = {
    name: packName,
    license: 'User-Supplied Resource Pack',
    hasCustomTexture(itemId: ItemId): boolean {
      if (itemId === 'chest') return textureIndex.has('entity/chest/normal');
      if (itemId === 'trapped_chest') return textureIndex.has('entity/chest/trapped');
      if (itemId === 'shield') return textureIndex.has('entity/shield_base_nopattern');
      const meta = getItemMeta(itemId);
      const spec = BLOCK_FACE_SPECS[itemId];
      if (spec) {
        return (
          textureIndex.has(`block/${spec.left}`) ||
          textureIndex.has(`block/${spec.top}`) ||
          textureIndex.has(spec.left)
        );
      }
      if (meta) {
        return (
          textureIndex.has(`${meta.textureType}/${meta.textureKey}`) ||
          textureIndex.has(`${meta.textureType}/${itemId}`) ||
          textureIndex.has(meta.textureKey)
        );
      }
      return textureIndex.has(`item/${itemId}`) || textureIndex.has(`block/${itemId}`) || textureIndex.has(itemId);
    },
    getIconRgba(itemId: ItemId): RgbaImage {
      const cached = decodedCache.get(itemId);
      if (cached) return cached;
      const resolved = resolveIcon(itemId);
      if (resolved) {
        decodedCache.set(itemId, resolved);
        return resolved;
      }
      return fallback.getIconRgba(itemId);
    },
  };

  return { provider, loadedTextures: textureIndex.size, matchedItems: Array.from(matchedItems) };
}
