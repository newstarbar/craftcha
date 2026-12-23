import type { ItemId } from '@craftcha/core';
import type { RgbaImage } from './png-codec.js';

type Color = readonly [number, number, number, number];

function hex(h: string, a = 255): Color {
  const v = parseInt(h.replace('#', ''), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255, a];
}

function createCanvas16() {
  const data = new Uint8Array(16 * 16 * 4);
  const set = (x: number, y: number, c: Color) => {
    if (x < 0 || x >= 16 || y < 0 || y >= 16) return;
    const i = (y * 16 + x) * 4;
    data[i] = c[0]; data[i + 1] = c[1]; data[i + 2] = c[2]; data[i + 3] = c[3];
  };
  const rect = (x: number, y: number, w: number, h: number, c: Color) => {
    for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) set(x + dx, y + dy, c);
  };
  const outline = (c: Color = hex('#1f1a17')) => {
    const copy = new Uint8Array(data);
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        if (copy[(y * 16 + x) * 4 + 3] !== 0) continue;
        for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
          const nx = x + dx!, ny = y + dy!;
          if (nx >= 0 && nx < 16 && ny >= 0 && ny < 16 && copy[(ny * 16 + nx) * 4 + 3]! > 0) {
            set(x, y, c); break;
          }
        }
      }
    }
  };
  return { img: { width: 16, height: 16, data } as RgbaImage, set, rect, outline };
}

function drawFromGrid(rows: readonly string[], palette: Record<string, Color>): RgbaImage {
  const { img, set } = createCanvas16();
  for (let y = 0; y < Math.min(16, rows.length); y++) {
    const row = rows[y]!;
    for (let x = 0; x < Math.min(16, row.length); x++) {
      const col = palette[row[x]!];
      if (col) set(x, y, col);
    }
  }
  return img;
}

function drawBlock(base: Color, light: Color, dark: Color, accent?: Color, style: 'planks' | 'log' | 'stone' | 'solid' | 'brick' | 'wool' | 'glass' = 'solid'): RgbaImage {
  const { img, set, rect } = createCanvas16();
  rect(1, 1, 14, 14, base);
  rect(1, 1, 14, 1, light); rect(1, 1, 1, 14, light);
  rect(1, 14, 14, 1, dark); rect(14, 1, 1, 14, dark);
  if (style === 'planks') {
    for (const y of [4, 8, 12]) rect(1, y, 14, 1, dark);
    set(5, 2, dark); set(10, 6, dark); set(4, 10, dark); set(11, 13, dark);
    rect(2, 2, 12, 1, light); rect(2, 5, 12, 1, light); rect(2, 9, 12, 1, light);
  } else if (style === 'log') {
    for (let x = 3; x < 14; x += 3) { rect(x, 2, 1, 12, dark); rect(x + 1, 2, 1, 12, light); }
    if (accent) rect(2, 2, 12, 2, accent);
  } else if (style === 'stone') {
    for (const [x, y] of [[3,3],[7,2],[11,4],[4,7],[9,6],[12,9],[3,11],[8,11],[11,12],[6,9]]) {
      rect(x!, y!, 2, 2, dark); set(x!, y!, light);
    }
    if (accent) { set(5, 5, accent); set(10, 8, accent); set(6, 12, accent); }
  } else if (style === 'brick') {
    for (const y of [4, 8, 12]) rect(1, y, 14, 1, accent ?? light);
    for (const [x, y] of [[5,1],[11,1],[3,5],[9,5],[6,9],[12,9],[4,13],[10,13]]) rect(x!, y!, 1, 3, accent ?? light);
  } else if (style === 'wool') {
    for (let y = 2; y < 14; y += 2) for (let x = 2 + (y % 4 === 0 ? 0 : 1); x < 14; x += 2) set(x, y, light);
  } else if (style === 'glass') {
    rect(2, 2, 12, 12, hex('#d7f3ff', 70));
    set(4, 4, light); set(5, 3, light); set(3, 5, light); set(10, 10, light); set(11, 9, light);
  } else {
    rect(3, 3, 10, 10, light); rect(4, 4, 8, 8, base);
    if (accent) rect(5, 5, 6, 6, accent);
  }
  return img;
}

function drawTool(kind: 'pickaxe' | 'axe' | 'shovel' | 'sword' | 'hoe', head: Color, headLight: Color): RgbaImage {
  const pal: Record<string, Color> = { H: head, L: headLight, W: hex('#8b5a2b'), D: hex('#5c3a1a') };
  const patterns: Record<typeof kind, string[]> = {
    pickaxe: ['................','.....LLLLL......','....LHHHHHL.....','...LH....LHL....','.........DWHL...','........DW.HL...','.......DW...H...','......DW........','.....DW.........','....DW..........','...DW...........','..DW............','.DW.............','.D..............','................','................'],
    axe: ['................','.......LLL......','......LHHHL.....','.....LHHHHL.....','.....LHHWD......','......LWD.......','......DW........','.....DW.........','....DW..........','...DW...........','..DW............','.DW.............','.D..............','................','................','................'],
    shovel: ['................','..........LLL...','.........LHHHL..','.........LHHHL..','.........LHHL...','........DW......','.......DW.......','......DW........','.....DW.........','....DW..........','...DW...........','..DW............','.DW.............','.D..............','................','................'],
    sword: ['................','............LL..','...........LHL..','..........LHL...','.........LHL....','........LHL.....','.......LHL......','....H.LHL.......','.....HHL........','....DWH.........','...DW..H........','..DW............','.WD.............','................','................','................'],
    hoe: ['................','.....LLLLLL.....','....LHHHHHHL....','....LH...DWL....','........DW......','.......DW.......','......DW........','.....DW.........','....DW..........','...DW...........','..DW............','.DW.............','.D..............','................','................','................'],
  };
  return drawFromGrid(patterns[kind], pal);
}

function drawIngot(main: Color, light: Color, dark: Color): RgbaImage {
  return drawFromGrid(['................','................','................','.......DDDD.....','.....DDLLLLDD...','....DLLLMMMMMD..','...DLMMMMMMMMD..','..DMMMMMMMMMDD..','..DMMMMMMMDDD...','..DMMMMMDDD.....','...DDDDDD.......','................','................','................','................','................'], { M: main, L: light, D: dark });
}

function drawDust(main: Color, light: Color, dark: Color): RgbaImage {
  return drawFromGrid(['................','................','................','......L.........','.....LML..L.....','....LMMMLMML....','...DMMMMMMMD....','..DMMMLMMMMMD...','..DMMMMMMMMMD...','...DMMMMMMMD....','....DDDDDDD.....','................','................','................','................','................'], { M: main, L: light, D: dark });
}

function hslToRgb(h: number, s: number, l: number): Color {
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) { r = c; g = x; } else if (h < 120) { r = x; g = c; } else if (h < 180) { g = c; b = x; }
  else if (h < 240) { g = x; b = c; } else if (h < 300) { r = x; b = c; } else { r = c; b = x; }
  return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255), 255];
}

export function generateItemIcon(itemId: ItemId): RgbaImage {
  switch (itemId) {
    case 'oak_log': return drawBlock(hex('#6e5232'), hex('#8a6840'), hex('#4b3620'), hex('#b98d56'), 'log');
    case 'birch_log': return drawBlock(hex('#d9d7ce'), hex('#f0efe8'), hex('#3d3a35'), hex('#c8c4b6'), 'log');
    case 'spruce_log': return drawBlock(hex('#3e2916'), hex('#563920'), hex('#26180c'), hex('#7a5430'), 'log');
    case 'oak_planks': return drawBlock(hex('#b58951'), hex('#d1a46a'), hex('#7d5a31'), undefined, 'planks');
    case 'birch_planks': return drawBlock(hex('#d6c58b'), hex('#ebe0b0'), hex('#9e8e5c'), undefined, 'planks');
    case 'spruce_planks': return drawBlock(hex('#75512c'), hex('#91683d'), hex('#4e341a'), undefined, 'planks');
    case 'cobblestone': return drawBlock(hex('#7e7e7e'), hex('#a8a8a8'), hex('#505050'), undefined, 'stone');
    case 'blackstone': return drawBlock(hex('#2d2932'), hex('#46404e'), hex('#19161c'), undefined, 'stone');
    case 'obsidian': return drawBlock(hex('#1e142d'), hex('#3c295c'), hex('#0f0918'), hex('#6b44a8'), 'stone');
    case 'sand': return drawBlock(hex('#e3d7a3'), hex('#f3ebc4'), hex('#bfb178'), undefined, 'wool');
    case 'clay': return drawBlock(hex('#9ea5b3'), hex('#bbc2cf'), hex('#737a87'), undefined, 'stone');
    case 'bricks': return drawBlock(hex('#9c4a3c'), hex('#b86050'), hex('#6e2f25'), hex('#d6cec2'), 'brick');
    case 'glass': return drawBlock(hex('#b7e6fa', 180), hex('#ffffff'), hex('#7cb4cf'), undefined, 'glass');
    case 'glass_pane': return drawBlock(hex('#bce9fc', 160), hex('#ffffff'), hex('#6fa6c2'), undefined, 'glass');
    case 'glowstone': return drawBlock(hex('#e6b84c'), hex('#fff099'), hex('#9c6e24'), hex('#ffe680'), 'stone');
    case 'white_wool': return drawBlock(hex('#ececec'), hex('#ffffff'), hex('#c4c4c4'), undefined, 'wool');
    case 'red_wool': return drawBlock(hex('#b52b2b'), hex('#d64545'), hex('#7a1b1b'), undefined, 'wool');
    case 'iron_block': return drawBlock(hex('#d8d8d8'), hex('#f5f5f5'), hex('#949494'), hex('#e6e6e6'), 'solid');
    case 'gold_block': return drawBlock(hex('#f5c93d'), hex('#fff08a'), hex('#b88714'), hex('#ffe066'), 'solid');
    case 'diamond_block': return drawBlock(hex('#4de0d8'), hex('#9dfaf5'), hex('#1d9691'), hex('#73f0ea'), 'solid');
    case 'redstone_block': return drawBlock(hex('#c91e1e'), hex('#f04848'), hex('#7a0c0c'), hex('#e02d2d'), 'solid');
    case 'coal_block': return drawBlock(hex('#262626'), hex('#424242'), hex('#121212'), hex('#303030'), 'solid');
    case 'hay_block': return drawBlock(hex('#cca638'), hex('#e8c758'), hex('#8c6d1b'), hex('#b82828'), 'brick');
    case 'iron_ingot': return drawIngot(hex('#d4d4d4'), hex('#ffffff'), hex('#7a7a7a'));
    case 'gold_ingot': return drawIngot(hex('#f2c230'), hex('#fff08c'), hex('#9e7210'));
    case 'brick': return drawIngot(hex('#a84b3a'), hex('#cc6a58'), hex('#6b2a1e'));
    case 'diamond': return drawFromGrid(['................','......LLLL......','....LLCCCCLL....','...LCCCCCCCCL...','..LCCCLLCCCCCL..','..LCCCLCCCCCCL..','..LCCCCCCCCCDL..','...DCCCCCCCCD...','....DCCCCCCDD...','.....DCCCCDD....','......DCCDD.....','.......DDD......','................','................','................','................'], { C: hex('#3cdbd3'), L: hex('#a8faf5'), D: hex('#1b8783') });
    case 'coal': return drawFromGrid(['................','.....DDDDD......','...DDMMMMMDD....','..DMMLLMMMMMD...','..DMLLMMMMMMD...','..DMMMMMMMMMD...','..DMMMMMMMDDD...','...DMMMMMDDD....','....DDDDDDD.....','................','................','................','................','................','................','................'], { M: hex('#2e2e2e'), L: hex('#525252'), D: hex('#141414') });
    case 'redstone': return drawDust(hex('#d61c1c'), hex('#ff6666'), hex('#7a0a0a'));
    case 'glowstone_dust': return drawDust(hex('#f0c846'), hex('#fff599'), hex('#a87c18'));
    case 'gunpowder': return drawDust(hex('#6e6e6e'), hex('#9e9e9e'), hex('#3b3b3b'));
    case 'stick': return drawFromGrid(['................','............LL..','...........LWD..','..........LWD...','.........LWD....','........LWD.....','.......LWD......','......LWD.......','.....LWD........','....LWD.........','...LWD..........','..LWD...........','..DD............','................','................','................'], { W: hex('#8c5d30'), L: hex('#b57c45'), D: hex('#593818') });
    case 'wooden_pickaxe': return drawTool('pickaxe', hex('#a67540'), hex('#cfa065'));
    case 'wooden_sword': return drawTool('sword', hex('#a67540'), hex('#cfa065'));
    case 'stone_pickaxe': return drawTool('pickaxe', hex('#8a8a8a'), hex('#bdbdbd'));
    case 'stone_axe': return drawTool('axe', hex('#8a8a8a'), hex('#bdbdbd'));
    case 'stone_shovel': return drawTool('shovel', hex('#8a8a8a'), hex('#bdbdbd'));
    case 'stone_sword': return drawTool('sword', hex('#8a8a8a'), hex('#bdbdbd'));
    case 'stone_hoe': return drawTool('hoe', hex('#8a8a8a'), hex('#bdbdbd'));
    case 'iron_pickaxe': return drawTool('pickaxe', hex('#d4d4d4'), hex('#ffffff'));
    case 'iron_axe': return drawTool('axe', hex('#d4d4d4'), hex('#ffffff'));
    case 'iron_sword': return drawTool('sword', hex('#d4d4d4'), hex('#ffffff'));
    case 'diamond_pickaxe': return drawTool('pickaxe', hex('#3cdbd3'), hex('#a8faf5'));
    case 'diamond_sword': return drawTool('sword', hex('#3cdbd3'), hex('#a8faf5'));
    case 'crafting_table': {
      const { img, rect } = createCanvas16();
      rect(1, 1, 14, 14, hex('#a87843')); rect(1, 1, 14, 4, hex('#c4935a')); rect(2, 2, 12, 2, hex('#7d5228'));
      for (const x of [4, 7, 10]) { rect(x, 6, 2, 2, hex('#5e3b1b')); rect(x, 9, 2, 2, hex('#5e3b1b')); }
      rect(1, 1, 14, 1, hex('#5e3b1b')); rect(1, 14, 14, 1, hex('#5e3b1b')); rect(1, 1, 1, 14, hex('#5e3b1b')); rect(14, 1, 1, 14, hex('#5e3b1b'));
      return img;
    }
    case 'chest':
    case 'trapped_chest': {
      const { img, rect } = createCanvas16();
      rect(2, 2, 12, 12, hex('#a87234')); rect(2, 2, 12, 1, hex('#543514')); rect(2, 13, 12, 1, hex('#543514'));
      rect(2, 2, 1, 12, hex('#543514')); rect(13, 2, 1, 12, hex('#543514')); rect(2, 6, 12, 1, hex('#543514'));
      rect(7, 5, 2, 3, itemId === 'trapped_chest' ? hex('#d93829') : hex('#e0d8c3'));
      return img;
    }
    case 'furnace': {
      const { img, rect } = createCanvas16();
      rect(1, 1, 14, 14, hex('#7a7a7a')); rect(1, 1, 14, 1, hex('#a3a3a3')); rect(1, 14, 14, 1, hex('#4a4a4a'));
      rect(4, 3, 8, 4, hex('#242424')); rect(4, 9, 8, 4, hex('#242424')); rect(5, 11, 6, 2, hex('#ff7b1c'));
      return img;
    }
    case 'tnt': {
      const { img, rect } = createCanvas16();
      rect(1, 1, 14, 14, hex('#c92a2a')); rect(1, 5, 14, 6, hex('#f0f0f0'));
      rect(3, 6, 3, 1, hex('#1a1a1a')); rect(4, 7, 1, 3, hex('#1a1a1a')); rect(7, 6, 2, 4, hex('#1a1a1a'));
      rect(10, 6, 3, 1, hex('#1a1a1a')); rect(11, 7, 1, 3, hex('#1a1a1a'));
      return img;
    }
    case 'bookshelf': {
      const { img, rect } = createCanvas16();
      rect(1, 1, 14, 14, hex('#a87c47')); rect(2, 3, 12, 4, hex('#2b1e14')); rect(2, 9, 12, 4, hex('#2b1e14'));
      const colors = [hex('#c4342d'), hex('#3278b8'), hex('#3da34d'), hex('#d4a72c'), hex('#8a42b8')];
      for (let i = 0; i < 5; i++) { rect(3 + i * 2, 3, 2, 4, colors[i]!); rect(3 + i * 2, 9, 2, 4, colors[(i + 2) % 5]!); }
      return img;
    }
    case 'piston':
    case 'sticky_piston': {
      const { img, rect } = createCanvas16();
      rect(1, 1, 14, 4, itemId === 'sticky_piston' ? hex('#72bf44') : hex('#ba8e54'));
      rect(1, 5, 14, 10, hex('#7c7c7c')); rect(3, 7, 10, 6, hex('#575757')); rect(6, 8, 4, 4, hex('#c42b2b'));
      return img;
    }
    case 'torch':
    case 'redstone_torch': {
      const { img, rect } = createCanvas16();
      rect(7, 6, 2, 8, hex('#8c5d30'));
      rect(6, 3, 4, 4, itemId === 'redstone_torch' ? hex('#e62222') : hex('#ffae19'));
      rect(7, 4, 2, 2, itemId === 'redstone_torch' ? hex('#ff9999') : hex('#fff6a8'));
      return img;
    }
    case 'apple':
    case 'golden_apple': {
      const main = itemId === 'golden_apple' ? hex('#f5c831') : hex('#d92626');
      const light = itemId === 'golden_apple' ? hex('#fff39e') : hex('#ff7070');
      const { img, rect, set } = createCanvas16();
      rect(4, 5, 8, 7, main); rect(5, 4, 6, 9, main); rect(5, 6, 2, 2, light); rect(7, 2, 2, 3, hex('#6e4420')); set(9, 3, hex('#3da34d'));
      return img;
    }
    case 'book': {
      const { img, rect } = createCanvas16();
      rect(3, 3, 10, 11, hex('#7d4627')); rect(4, 4, 8, 9, hex('#9e5a34')); rect(11, 4, 2, 9, hex('#f0ead8')); rect(5, 6, 5, 2, hex('#d9b64c'));
      return img;
    }
    case 'paper': {
      const { img, rect } = createCanvas16();
      rect(3, 2, 10, 12, hex('#f2f2eb')); rect(5, 5, 6, 1, hex('#b8b8ae')); rect(5, 8, 6, 1, hex('#b8b8ae')); rect(5, 11, 4, 1, hex('#b8b8ae'));
      return img;
    }
    case 'bucket': {
      const { img, rect } = createCanvas16();
      rect(4, 4, 8, 2, hex('#b0b0b0')); rect(5, 6, 6, 6, hex('#d6d6d6')); rect(6, 12, 4, 2, hex('#919191')); rect(6, 5, 4, 2, hex('#595959'));
      return img;
    }
    case 'compass':
    case 'clock': {
      const { img, rect } = createCanvas16();
      const rim = itemId === 'clock' ? hex('#e6b830') : hex('#a6a6a6');
      rect(4, 2, 8, 12, rim); rect(2, 4, 12, 8, rim);
      rect(4, 4, 8, 8, itemId === 'clock' ? hex('#3366cc') : hex('#e8e8e8'));
      rect(7, 4, 2, 4, itemId === 'clock' ? hex('#ffe066') : hex('#d92626')); rect(7, 8, 2, 3, hex('#333333'));
      return img;
    }
    case 'bow': {
      const { img, rect } = createCanvas16();
      rect(4, 2, 2, 3, hex('#8c5d30')); rect(3, 5, 2, 6, hex('#8c5d30')); rect(4, 11, 2, 3, hex('#8c5d30'));
      rect(6, 2, 5, 1, hex('#8c5d30')); rect(6, 13, 5, 1, hex('#8c5d30')); rect(11, 3, 1, 10, hex('#e6e6e6'));
      return img;
    }
    case 'shield': {
      const { img, rect } = createCanvas16();
      rect(3, 2, 10, 12, hex('#a87943')); rect(3, 2, 10, 1, hex('#b0b0b0')); rect(3, 13, 10, 1, hex('#b0b0b0'));
      rect(3, 2, 1, 12, hex('#b0b0b0')); rect(12, 2, 1, 12, hex('#b0b0b0')); rect(7, 4, 2, 8, hex('#8a8a8a'));
      return img;
    }
    case 'hopper': {
      const { img, rect } = createCanvas16();
      rect(2, 3, 12, 3, hex('#5e5e5e')); rect(4, 6, 8, 4, hex('#4a4a4a')); rect(6, 10, 4, 4, hex('#383838')); rect(4, 4, 8, 1, hex('#242424'));
      return img;
    }
    case 'dispenser': {
      const { img, rect } = createCanvas16();
      rect(1, 1, 14, 14, hex('#808080')); rect(5, 5, 6, 5, hex('#1f1f1f')); rect(6, 11, 4, 2, hex('#1f1f1f'));
      return img;
    }
    case 'enchanting_table': {
      const { img, rect } = createCanvas16();
      rect(1, 6, 14, 8, hex('#1e142d')); rect(1, 4, 14, 3, hex('#b82424'));
      rect(3, 4, 2, 2, hex('#42e3db')); rect(11, 4, 2, 2, hex('#42e3db')); rect(6, 2, 4, 3, hex('#f0e6c8'));
      return img;
    }
    case 'rail':
    case 'powered_rail': {
      const { img, rect } = createCanvas16();
      const railCol = itemId === 'powered_rail' ? hex('#f0c230') : hex('#b8b8b8');
      for (const y of [3, 6, 9, 12]) rect(3, y, 10, 2, hex('#8c5d30'));
      rect(3, 1, 2, 14, railCol); rect(11, 1, 2, 14, railCol);
      if (itemId === 'powered_rail') rect(7, 2, 2, 12, hex('#e62222'));
      return img;
    }
    case 'minecart':
    case 'chest_minecart':
    case 'hopper_minecart':
    case 'tnt_minecart': {
      const { img, rect } = createCanvas16();
      if (itemId === 'chest_minecart') rect(4, 3, 8, 5, hex('#a87234'));
      if (itemId === 'hopper_minecart') rect(4, 3, 8, 5, hex('#4f4f4f'));
      if (itemId === 'tnt_minecart') rect(4, 3, 8, 5, hex('#c92a2a'));
      rect(2, 7, 12, 6, hex('#8c8c8c')); rect(4, 8, 8, 3, hex('#525252')); rect(3, 13, 3, 2, hex('#333333')); rect(10, 13, 3, 2, hex('#333333'));
      return img;
    }
    default: {
      let hash = 2166136261;
      for (let i = 0; i < itemId.length; i++) { hash ^= itemId.charCodeAt(i); hash = Math.imul(hash, 16777619); }
      const hue = Math.abs(hash) % 360;
      const { img, rect, outline } = createCanvas16();
      if (itemId.includes('helmet') || itemId.includes('chestplate') || itemId.includes('leggings') || itemId.includes('boots')) {
        const armorMain = hex('#d0d0d0'), armorLight = hex('#f2f2f2');
        if (itemId.includes('helmet')) { rect(3, 3, 10, 8, armorMain); rect(5, 8, 6, 3, hex('#000000', 0)); rect(4, 4, 8, 2, armorLight); }
        else if (itemId.includes('chestplate')) { rect(2, 3, 12, 5, armorMain); rect(4, 5, 8, 8, armorMain); rect(6, 3, 4, 2, hex('#000000', 0)); }
        else if (itemId.includes('leggings')) { rect(3, 2, 10, 4, armorMain); rect(3, 6, 4, 8, armorMain); rect(9, 6, 4, 8, armorMain); }
        else { rect(2, 7, 5, 6, armorMain); rect(9, 7, 5, 6, armorMain); }
        outline(); return img;
      }
      if (itemId.includes('door') || itemId.includes('sign') || itemId.includes('ladder') || itemId.includes('fence')) {
        rect(4, 2, 8, 12, hex('#b0824a')); rect(5, 3, 6, 4, hex('#7d582e')); rect(5, 9, 6, 4, hex('#7d582e')); outline(); return img;
      }
      if (itemId.includes('bed')) {
        rect(2, 6, 12, 6, hex('#d42c2c')); rect(2, 6, 4, 5, hex('#f5f5f5')); rect(2, 11, 2, 3, hex('#8c5d30')); rect(12, 11, 2, 3, hex('#8c5d30')); outline(); return img;
      }
      if (itemId.includes('bread')) {
        rect(2, 6, 12, 5, hex('#c98e3a')); rect(3, 5, 10, 2, hex('#e8b85a')); outline(); return img;
      }
      rect(3, 3, 10, 10, hslToRgb(hue, 0.58, 0.52));
      rect(4, 4, 8, 4, hslToRgb(hue, 0.65, 0.72));
      rect(4, 10, 8, 2, hslToRgb(hue, 0.52, 0.3));
      outline();
      return img;
    }
  }
}
