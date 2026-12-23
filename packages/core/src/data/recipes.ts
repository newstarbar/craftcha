import type { Recipe, Ingredient } from '../types/index.js';

const item = (id: string): Ingredient => ({ item: id });
const tag = (id: `#${string}`): Ingredient => ({ tag: id });

const PLANKS = tag('#minecraft:planks');
const LOGS = tag('#minecraft:logs');
const STONE = tag('#minecraft:stone_tool_materials');
const WOOL = tag('#minecraft:wool');

export const RECIPES: readonly Recipe[] = [
  { id: 'oak_planks', type: 'shapeless', ingredients: [item('oak_log')], result: { item: 'oak_planks', count: 4 } },
  { id: 'birch_planks', type: 'shapeless', ingredients: [item('birch_log')], result: { item: 'birch_planks', count: 4 } },
  { id: 'spruce_planks', type: 'shapeless', ingredients: [item('spruce_log')], result: { item: 'spruce_planks', count: 4 } },
  { id: 'stick', type: 'shaped', pattern: ['P', 'P'], key: { P: PLANKS }, result: { item: 'stick', count: 4 } },
  { id: 'crafting_table', type: 'shaped', pattern: ['PP', 'PP'], key: { P: PLANKS }, result: { item: 'crafting_table', count: 1 } },
  { id: 'chest', type: 'shaped', pattern: ['PPP', 'P P', 'PPP'], key: { P: PLANKS }, result: { item: 'chest', count: 1 } },
  { id: 'furnace', type: 'shaped', pattern: ['CCC', 'C C', 'CCC'], key: { C: item('cobblestone') }, result: { item: 'furnace', count: 1 } },
  { id: 'oak_door', type: 'shaped', pattern: ['PP', 'PP', 'PP'], key: { P: PLANKS }, result: { item: 'oak_door', count: 3 } },
  { id: 'oak_trapdoor', type: 'shaped', pattern: ['PPP', 'PPP'], key: { P: PLANKS }, result: { item: 'oak_trapdoor', count: 2 } },
  { id: 'oak_slab', type: 'shaped', pattern: ['PPP'], key: { P: PLANKS }, result: { item: 'oak_slab', count: 6 } },
  { id: 'oak_stairs', type: 'shaped', pattern: ['P  ', 'PP ', 'PPP'], key: { P: PLANKS }, result: { item: 'oak_stairs', count: 4 } },
  { id: 'oak_boat', type: 'shaped', pattern: ['P P', 'PPP'], key: { P: PLANKS }, result: { item: 'oak_boat', count: 1 } },
  { id: 'bowl', type: 'shaped', pattern: ['P P', ' P '], key: { P: PLANKS }, result: { item: 'bowl', count: 4 } },
  { id: 'oak_button', type: 'shapeless', ingredients: [PLANKS], result: { item: 'oak_button', count: 1 } },
  { id: 'oak_pressure_plate', type: 'shaped', pattern: ['PP'], key: { P: PLANKS }, result: { item: 'oak_pressure_plate', count: 1 } },
  { id: 'oak_fence', type: 'shaped', pattern: ['PSP', 'PSP'], key: { P: PLANKS, S: item('stick') }, result: { item: 'oak_fence', count: 3 } },
  { id: 'oak_fence_gate', type: 'shaped', pattern: ['SPS', 'SPS'], key: { P: PLANKS, S: item('stick') }, result: { item: 'oak_fence_gate', count: 1 } },
  { id: 'oak_sign', type: 'shaped', pattern: ['PPP', 'PPP', ' S '], key: { P: PLANKS, S: item('stick') }, result: { item: 'oak_sign', count: 3 } },
  { id: 'ladder', type: 'shaped', pattern: ['S S', 'SSS', 'S S'], key: { S: item('stick') }, result: { item: 'ladder', count: 3 } },
  { id: 'torch', type: 'shaped', pattern: ['C', 'S'], key: { C: item('coal'), S: item('stick') }, result: { item: 'torch', count: 4 } },
  { id: 'redstone_torch', type: 'shaped', pattern: ['R', 'S'], key: { R: item('redstone'), S: item('stick') }, result: { item: 'redstone_torch', count: 1 } },
  { id: 'lever', type: 'shaped', pattern: ['S', 'C'], key: { S: item('stick'), C: item('cobblestone') }, result: { item: 'lever', count: 1 } },
  { id: 'campfire', type: 'shaped', pattern: [' S ', 'SCS', 'LLL'], key: { S: item('stick'), C: item('coal'), L: LOGS }, result: { item: 'campfire', count: 1 } },
  { id: 'bucket', type: 'shaped', pattern: ['I I', ' I '], key: { I: item('iron_ingot') }, result: { item: 'bucket', count: 1 } },
  { id: 'shears', type: 'shaped', pattern: [' I', 'I '], key: { I: item('iron_ingot') }, result: { item: 'shears', count: 1 } },
  { id: 'flint_and_steel', type: 'shapeless', ingredients: [item('iron_ingot'), item('flint')], result: { item: 'flint_and_steel', count: 1 } },
  { id: 'compass', type: 'shaped', pattern: [' I ', 'IRI', ' I '], key: { I: item('iron_ingot'), R: item('redstone') }, result: { item: 'compass', count: 1 } },
  { id: 'clock', type: 'shaped', pattern: [' G ', 'GRG', ' G '], key: { G: item('gold_ingot'), R: item('redstone') }, result: { item: 'clock', count: 1 } },
  { id: 'iron_bars', type: 'shaped', pattern: ['III', 'III'], key: { I: item('iron_ingot') }, result: { item: 'iron_bars', count: 16 } },
  { id: 'glass_bottle', type: 'shaped', pattern: ['G G', ' G '], key: { G: item('glass') }, result: { item: 'glass_bottle', count: 3 } },
  { id: 'glass_pane', type: 'shaped', pattern: ['GGG', 'GGG'], key: { G: item('glass') }, result: { item: 'glass_pane', count: 16 } },
  { id: 'white_bed', type: 'shaped', pattern: ['WWW', 'PPP'], key: { W: WOOL, P: PLANKS }, result: { item: 'white_bed', count: 1 } },
  { id: 'white_carpet', type: 'shaped', pattern: ['WW'], key: { W: WOOL }, result: { item: 'white_carpet', count: 3 } },
  { id: 'painting', type: 'shaped', pattern: ['SSS', 'SWS', 'SSS'], key: { S: item('stick'), W: WOOL }, result: { item: 'painting', count: 1 } },
  { id: 'item_frame', type: 'shaped', pattern: ['SSS', 'SLS', 'SSS'], key: { S: item('stick'), L: item('leather') }, result: { item: 'item_frame', count: 1 } },
  { id: 'bread', type: 'shaped', pattern: ['WWW'], key: { W: item('wheat') }, result: { item: 'bread', count: 1 } },
  { id: 'golden_apple', type: 'shaped', pattern: ['GGG', 'GAG', 'GGG'], key: { G: item('gold_ingot'), A: item('apple') }, result: { item: 'golden_apple', count: 1 } },
  { id: 'paper', type: 'shaped', pattern: ['SSS'], key: { S: item('sugar_cane') }, result: { item: 'paper', count: 3 } },
  { id: 'book', type: 'shapeless', ingredients: [item('paper'), item('paper'), item('paper'), item('leather')], result: { item: 'book', count: 1 } },
  { id: 'bookshelf', type: 'shaped', pattern: ['PPP', 'BBB', 'PPP'], key: { P: PLANKS, B: item('book') }, result: { item: 'bookshelf', count: 1 } },
  { id: 'enchanting_table', type: 'shaped', pattern: [' B ', 'DOD', 'OOO'], key: { B: item('book'), D: item('diamond'), O: item('obsidian') }, result: { item: 'enchanting_table', count: 1 } },
  { id: 'iron_block', type: 'shaped', pattern: ['III', 'III', 'III'], key: { I: item('iron_ingot') }, result: { item: 'iron_block', count: 1 } },
  { id: 'gold_block', type: 'shaped', pattern: ['GGG', 'GGG', 'GGG'], key: { G: item('gold_ingot') }, result: { item: 'gold_block', count: 1 } },
  { id: 'diamond_block', type: 'shaped', pattern: ['DDD', 'DDD', 'DDD'], key: { D: item('diamond') }, result: { item: 'diamond_block', count: 1 } },
  { id: 'redstone_block', type: 'shaped', pattern: ['RRR', 'RRR', 'RRR'], key: { R: item('redstone') }, result: { item: 'redstone_block', count: 1 } },
  { id: 'coal_block', type: 'shaped', pattern: ['CCC', 'CCC', 'CCC'], key: { C: item('coal') }, result: { item: 'coal_block', count: 1 } },
  { id: 'hay_block', type: 'shaped', pattern: ['WWW', 'WWW', 'WWW'], key: { W: item('wheat') }, result: { item: 'hay_block', count: 1 } },
  { id: 'glowstone', type: 'shaped', pattern: ['GG', 'GG'], key: { G: item('glowstone_dust') }, result: { item: 'glowstone', count: 1 } },
  { id: 'clay', type: 'shaped', pattern: ['CC', 'CC'], key: { C: item('clay_ball') }, result: { item: 'clay', count: 1 } },
  { id: 'bricks', type: 'shaped', pattern: ['BB', 'BB'], key: { B: item('brick') }, result: { item: 'bricks', count: 1 } },
  { id: 'wooden_pickaxe', type: 'shaped', pattern: ['PPP', ' S ', ' S '], key: { P: PLANKS, S: item('stick') }, result: { item: 'wooden_pickaxe', count: 1 } },
  { id: 'wooden_sword', type: 'shaped', pattern: ['P', 'P', 'S'], key: { P: PLANKS, S: item('stick') }, result: { item: 'wooden_sword', count: 1 } },
  { id: 'stone_pickaxe', type: 'shaped', pattern: ['CCC', ' S ', ' S '], key: { C: STONE, S: item('stick') }, result: { item: 'stone_pickaxe', count: 1 } },
  { id: 'stone_axe', type: 'shaped', pattern: ['CC', 'CS', ' S'], key: { C: STONE, S: item('stick') }, result: { item: 'stone_axe', count: 1 } },
  { id: 'stone_shovel', type: 'shaped', pattern: ['C', 'S', 'S'], key: { C: STONE, S: item('stick') }, result: { item: 'stone_shovel', count: 1 } },
  { id: 'stone_sword', type: 'shaped', pattern: ['C', 'C', 'S'], key: { C: STONE, S: item('stick') }, result: { item: 'stone_sword', count: 1 } },
  { id: 'stone_hoe', type: 'shaped', pattern: ['CC', ' S', ' S'], key: { C: STONE, S: item('stick') }, result: { item: 'stone_hoe', count: 1 } },
  { id: 'iron_pickaxe', type: 'shaped', pattern: ['III', ' S ', ' S '], key: { I: item('iron_ingot'), S: item('stick') }, result: { item: 'iron_pickaxe', count: 1 } },
  { id: 'iron_axe', type: 'shaped', pattern: ['II', 'IS', ' S'], key: { I: item('iron_ingot'), S: item('stick') }, result: { item: 'iron_axe', count: 1 } },
  { id: 'iron_sword', type: 'shaped', pattern: ['I', 'I', 'S'], key: { I: item('iron_ingot'), S: item('stick') }, result: { item: 'iron_sword', count: 1 } },
  { id: 'diamond_pickaxe', type: 'shaped', pattern: ['DDD', ' S ', ' S '], key: { D: item('diamond'), S: item('stick') }, result: { item: 'diamond_pickaxe', count: 1 } },
  { id: 'diamond_sword', type: 'shaped', pattern: ['D', 'D', 'S'], key: { D: item('diamond'), S: item('stick') }, result: { item: 'diamond_sword', count: 1 } },
  { id: 'bow', type: 'shaped', pattern: [' ST', 'S T', ' ST'], key: { S: item('stick'), T: item('string') }, result: { item: 'bow', count: 1 } },
  { id: 'arrow', type: 'shaped', pattern: ['F', 'S', 'E'], key: { F: item('flint'), S: item('stick'), E: item('feather') }, result: { item: 'arrow', count: 4 } },
  { id: 'fishing_rod', type: 'shaped', pattern: ['  S', ' ST', 'S T'], key: { S: item('stick'), T: item('string') }, result: { item: 'fishing_rod', count: 1 } },
  { id: 'shield', type: 'shaped', pattern: ['PIP', 'PPP', ' P '], key: { P: PLANKS, I: item('iron_ingot') }, result: { item: 'shield', count: 1 } },
  { id: 'iron_helmet', type: 'shaped', pattern: ['III', 'I I'], key: { I: item('iron_ingot') }, result: { item: 'iron_helmet', count: 1 } },
  { id: 'iron_chestplate', type: 'shaped', pattern: ['I I', 'III', 'III'], key: { I: item('iron_ingot') }, result: { item: 'iron_chestplate', count: 1 } },
  { id: 'iron_leggings', type: 'shaped', pattern: ['III', 'I I', 'I I'], key: { I: item('iron_ingot') }, result: { item: 'iron_leggings', count: 1 } },
  { id: 'iron_boots', type: 'shaped', pattern: ['I I', 'I I'], key: { I: item('iron_ingot') }, result: { item: 'iron_boots', count: 1 } },
  { id: 'tnt', type: 'shaped', pattern: ['GSG', 'SGS', 'GSG'], key: { G: item('gunpowder'), S: item('sand') }, result: { item: 'tnt', count: 1 } },
  { id: 'piston', type: 'shaped', pattern: ['PPP', 'CIC', 'CRC'], key: { P: PLANKS, C: item('cobblestone'), I: item('iron_ingot'), R: item('redstone') }, result: { item: 'piston', count: 1 } },
  { id: 'sticky_piston', type: 'shaped', pattern: ['S', 'P'], key: { S: item('slime_ball'), P: item('piston') }, result: { item: 'sticky_piston', count: 1 } },
  { id: 'rail', type: 'shaped', pattern: ['I I', 'ISI', 'I I'], key: { I: item('iron_ingot'), S: item('stick') }, result: { item: 'rail', count: 16 } },
  { id: 'powered_rail', type: 'shaped', pattern: ['G G', 'GSG', 'GRG'], key: { G: item('gold_ingot'), S: item('stick'), R: item('redstone') }, result: { item: 'powered_rail', count: 6 } },
  { id: 'hopper', type: 'shaped', pattern: ['I I', 'ICI', ' I '], key: { I: item('iron_ingot'), C: item('chest') }, result: { item: 'hopper', count: 1 } },
  { id: 'dispenser', type: 'shaped', pattern: ['CCC', 'CBC', 'CRC'], key: { C: item('cobblestone'), B: item('bow'), R: item('redstone') }, result: { item: 'dispenser', count: 1 } },
  { id: 'note_block', type: 'shaped', pattern: ['PPP', 'PRP', 'PPP'], key: { P: PLANKS, R: item('redstone') }, result: { item: 'note_block', count: 1 } },
  { id: 'jukebox', type: 'shaped', pattern: ['PPP', 'PDP', 'PPP'], key: { P: PLANKS, D: item('diamond') }, result: { item: 'jukebox', count: 1 } },
  { id: 'minecart', type: 'shaped', pattern: ['I I', 'III'], key: { I: item('iron_ingot') }, result: { item: 'minecart', count: 1 } },
  { id: 'chest_minecart', type: 'shapeless', ingredients: [item('chest'), item('minecart')], result: { item: 'chest_minecart', count: 1 } },
  { id: 'hopper_minecart', type: 'shapeless', ingredients: [item('hopper'), item('minecart')], result: { item: 'hopper_minecart', count: 1 } },
  { id: 'tnt_minecart', type: 'shapeless', ingredients: [item('tnt'), item('minecart')], result: { item: 'tnt_minecart', count: 1 } },
  { id: 'tripwire_hook', type: 'shaped', pattern: ['I', 'S', 'P'], key: { I: item('iron_ingot'), S: item('stick'), P: PLANKS }, result: { item: 'tripwire_hook', count: 2 } },
  { id: 'trapped_chest', type: 'shapeless', ingredients: [item('chest'), item('tripwire_hook')], result: { item: 'trapped_chest', count: 1 } },
];

export const RECIPE_BY_ID: ReadonlyMap<string, Recipe> = new Map(
  RECIPES.map((r) => [r.id, r])
);

export const RECIPES_BY_OUTPUT: ReadonlyMap<string, readonly Recipe[]> = (() => {
  const map = new Map<string, Recipe[]>();
  for (const r of RECIPES) {
    const existing = map.get(r.result.item);
    if (existing) existing.push(r);
    else map.set(r.result.item, [r]);
  }
  return map;
})();
