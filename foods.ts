import type { Food } from '../types'

// All values are rough per-serving estimates for a demo, not lab-verified data.
function food(
  id: string, name: string, serving: string,
  [kcal, protein, carbs, fat, sugar, sodium, fiber, iron]: number[],
  aliases: string[], flags: { veg?: boolean; dairy?: boolean } = {},
): Food {
  return { id, name, serving, kcal, protein, carbs, fat, sugar, sodium, fiber, iron,
    aliases, vegetarian: !!flags.veg, dairy: !!flags.dairy }
}

export const FOODS: Food[] = [
  food('nasi-lemak', 'Nasi Lemak', '1 plate with egg, sambal, anchovies', [640, 20, 78, 28, 9, 980, 4, 3], ['nasi lemak']),
  food('ayam-gepuk', 'Ayam Gepuk', '1 set with rice', [780, 38, 82, 33, 4, 1250, 4, 3], ['ayam gepuk', 'ayam penyet', 'smashed chicken']),
  food('chicken-rice', 'Steamed Chicken Rice', '1 plate', [510, 34, 62, 13, 3, 860, 2, 2], ['chicken rice', 'nasi ayam', 'steamed chicken rice']),
  food('roti-canai', 'Roti Canai', '1 piece with dhal', [330, 8, 44, 13, 3, 420, 2, 1.5], ['roti canai', 'roti prata'], { veg: true, dairy: true }),
  food('mee-goreng', 'Mee Goreng Mamak', '1 plate', [660, 22, 86, 25, 10, 1500, 5, 3], ['mee goreng', 'mie goreng', 'fried noodles', 'fried noodle']),
  food('teh-tarik', 'Teh Tarik', '1 glass', [180, 4, 30, 5, 26, 70, 0, 0.1], ['teh tarik', 'milk tea'], { veg: true, dairy: true }),
  food('kopi-o', 'Kopi O Kosong', '1 cup, no sugar', [10, 0.5, 1, 0, 0, 5, 0, 0.1], ['kopi o kosong', 'kopi kosong', 'black coffee', 'kopi hitam'], { veg: true }),
  food('teh-o', 'Teh O Kosong', '1 glass, no sugar', [5, 0, 1, 0, 0, 5, 0, 0], ['teh o kosong', 'teh kosong', 'teh tawar', 'plain tea'], { veg: true }),
  food('milo-ais', 'Milo Ais', '1 glass', [230, 6, 38, 6, 27, 130, 1, 3], ['milo ais', 'milo', 'es milo'], { veg: true, dairy: true }),
  food('plain-water', 'Plain Water', '1 glass', [0, 0, 0, 0, 0, 0, 0, 0], ['plain water', 'water', 'air putih', 'air kosong'], { veg: true }),
  food('egg', 'Boiled Egg', '1 egg', [75, 6.5, 0.5, 5, 0.3, 65, 0, 0.9], ['boiled egg', 'boiled eggs', 'telur rebus', 'eggs', 'egg', 'telur'], { veg: true }),
  food('tempeh-rice', 'Tofu and Tempeh Rice', '1 plate with vegetables', [540, 26, 70, 18, 5, 640, 9, 5], ['tempeh rice', 'tofu rice', 'nasi tempe', 'tahu tempe', 'tempe', 'tempeh', 'tahu'], { veg: true }),
  food('fish-rice', 'Grilled Fish with Rice', '1 plate with ulam', [520, 36, 60, 13, 3, 700, 5, 2.5], ['grilled fish', 'ikan bakar', 'fish rice', 'nasi ikan']),
  food('chicken-salad', 'Grilled Chicken Salad', '1 bowl', [340, 35, 14, 16, 6, 520, 5, 2], ['chicken salad', 'salad ayam']),
  food('dhal-chapati', 'Chapati with Dhal', '2 pieces', [390, 15, 58, 11, 4, 560, 10, 4], ['chapati', 'capati', 'dhal'], { veg: true }),
  food('soy-milk', 'Unsweetened Soy Milk', '1 box, 250 ml', [90, 8, 5, 4.5, 2, 95, 2, 1.2], ['soy milk', 'susu soya', 'susu kedelai'], { veg: true }),
  food('yogurt', 'Plain Greek Yogurt', '1 cup, 150 g', [140, 14, 7, 6, 6, 55, 0, 0.1], ['yogurt', 'yoghurt'], { veg: true, dairy: true }),
  food('banana', 'Banana', '1 medium', [105, 1.3, 27, 0.4, 14, 1, 3, 0.3], ['banana', 'pisang'], { veg: true }),
]

export const foodById = (id: string) => FOODS.find((f) => f.id === id)!

/** Presets named in the spec. */
export const PRESET_IDS = ['nasi-lemak', 'ayam-gepuk', 'teh-tarik', 'roti-canai', 'mee-goreng', 'kopi-o', 'chicken-rice']

/** Fictional packaged products and cafeteria codes for the scanner demo. */
export const SCAN_ITEMS: { code: string; type: 'Barcode' | 'Campus QR'; food: Food; swap: string }[] = [
  { code: '0000000000017', type: 'Barcode', swap: 'soy-milk',
    food: food('scan-coffee', 'Demo Brand Canned Milk Coffee', '1 can, 240 ml', [150, 3, 27, 3.5, 22, 90, 0, 0], [], { veg: true, dairy: true }) },
  { code: '0000000000024', type: 'Barcode', swap: 'yogurt',
    food: food('scan-biscuit', 'Demo Brand Chocolate Biscuits', '1 pack, 60 g', [300, 4, 40, 14, 19, 180, 1, 1.5], [], { veg: true, dairy: true }) },
  { code: 'CAMPUS-CAFE-01', type: 'Campus QR', swap: 'kopi-o',
    food: food('scan-bento', 'Campus Cafe Chicken Bento', '1 box', [560, 32, 68, 17, 7, 920, 4, 2.5], []) },
]

/** Building blocks for AI Smart Add. */
export const BUILDER: Record<string, Food[]> = {
  Base: [
    food('b-rice', 'White rice', '1 cup', [205, 4, 45, 0.4, 0, 2, 0.6, 0.3], [], { veg: true }),
    food('b-noodle', 'Noodles', '1 bowl', [220, 7, 43, 2, 1, 300, 2, 1.5], [], { veg: true }),
    food('b-bread', 'Wholemeal bread', '2 slices', [160, 8, 28, 2, 4, 280, 4, 1.8], [], { veg: true }),
  ],
  Protein: [
    food('p-chicken', 'Chicken', '100 g', [190, 29, 0, 8, 0, 80, 0, 1], []),
    food('p-fish', 'Fish', '100 g', [160, 26, 0, 6, 0, 90, 0, 1], []),
    food('p-egg', 'Two eggs', '2 eggs', [150, 13, 1, 10, 0.6, 130, 0, 1.8], [], { veg: true }),
    food('p-tempeh', 'Tempeh', '100 g', [195, 20, 8, 11, 0, 10, 6, 2.7], [], { veg: true }),
  ],
  Sides: [
    food('s-veg', 'Stir-fried vegetables', '1 portion', [90, 3, 8, 6, 3, 300, 4, 1.5], [], { veg: true }),
    food('s-sambal', 'Sambal', '1 spoon', [60, 1, 5, 4, 3, 250, 1, 0.5], []),
    food('s-fried', 'Fried / oily preparation', 'extra oil', [120, 0, 0, 13, 0, 0, 0, 0], [], { veg: true }),
  ],
}
