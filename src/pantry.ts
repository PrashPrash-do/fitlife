import type { Diet } from './macros';

export type Idea = {
  title: string;
  minutes: number;
  protein: number;
  calories: number;
  carbs: number;
  fats: number;
  uses: string[];
  missing: string[];
  steps: string[];
  why?: string;
};

// Words people use for the same ingredient.
const SYN: Record<string, string[]> = {
  egg: ['egg', 'eggs', 'anda'],
  paneer: ['paneer', 'cottage cheese'],
  chicken: ['chicken'],
  fish: ['fish', 'tuna', 'rohu', 'salmon', 'sardine'],
  soya: ['soya', 'soy', 'nutrela', 'meal maker'],
  dal: ['dal', 'daal', 'lentil', 'toor', 'moong', 'masoor', 'urad'],
  chana: ['chana', 'chickpea', 'chole', 'kabuli'],
  rajma: ['rajma', 'kidney bean'],
  tofu: ['tofu'],
  curd: ['curd', 'dahi', 'yogurt', 'yoghurt', 'greek'],
  milk: ['milk'],
  oats: ['oats', 'oat'],
  rice: ['rice', 'chawal'],
  roti: ['roti', 'atta', 'chapati', 'wheat', 'bread'],
  besan: ['besan', 'gram flour'],
  peanut: ['peanut', 'groundnut'],
  banana: ['banana'],
  whey: ['whey', 'protein powder', 'protein scoop'],
  onion: ['onion'],
  tomato: ['tomato'],
  veg: ['spinach', 'palak', 'capsicum', 'carrot', 'cucumber', 'cabbage', 'beans', 'broccoli', 'peas', 'vegetable', 'veggies']
};

export const QUICK_ITEMS = ['Eggs', 'Paneer', 'Chicken', 'Soya chunks', 'Dal', 'Curd', 'Rice', 'Oats', 'Chana', 'Rajma', 'Tofu', 'Milk', 'Peanuts', 'Banana', 'Onion', 'Tomato', 'Atta', 'Besan', 'Whey'];

const has = (items: string[], key: string) => items.some((i) => SYN[key].some((w) => i.toLowerCase().includes(w)));

type Tpl = Omit<Idea, 'uses' | 'missing'> & { core: string[]; extra: string[]; tags: ('egg' | 'meat' | 'fish' | 'dairy')[] };

const T: Tpl[] = [
  { title: 'Egg bhurji with roti', minutes: 15, protein: 24, calories: 430, carbs: 32, fats: 20, core: ['egg'], extra: ['onion', 'tomato', 'roti'], tags: ['egg'], steps: ['Saute chopped onion and tomato with a little oil, salt and haldi.', 'Add 3 beaten eggs and stir until soft and set.', 'Serve with 1-2 rotis.'] },
  { title: 'Paneer bhurji', minutes: 15, protein: 24, calories: 380, carbs: 8, fats: 28, core: ['paneer'], extra: ['onion', 'tomato', 'roti'], tags: ['dairy'], steps: ['Saute onion and tomato with spices.', 'Crumble 120 g paneer in and cook 3 minutes.', 'Eat with roti or on its own.'] },
  { title: 'Pan-roasted paneer tikka', minutes: 20, protein: 26, calories: 400, carbs: 10, fats: 29, core: ['paneer', 'curd'], extra: ['veg', 'onion'], tags: ['dairy'], steps: ['Mix curd with salt, chilli, garam masala and lemon.', 'Coat paneer cubes and rest 10 minutes.', 'Pan-roast on medium heat until browned on all sides.'] },
  { title: 'Chicken stir-fry', minutes: 20, protein: 40, calories: 380, carbs: 10, fats: 14, core: ['chicken'], extra: ['onion', 'veg', 'rice'], tags: ['meat'], steps: ['Cut 150 g chicken breast into small pieces and season.', 'Sear in a hot pan with a little oil until cooked through.', 'Add onion and vegetables, cook 3 minutes, serve with rice if you like.'] },
  { title: 'Simple chicken curry', minutes: 35, protein: 38, calories: 430, carbs: 14, fats: 22, core: ['chicken', 'onion', 'tomato'], extra: ['curd', 'rice'], tags: ['meat'], steps: ['Brown onion, add ginger-garlic and spices.', 'Add tomato, then chicken, and cook covered 20 minutes.', 'Finish with a spoon of curd if you have it.'] },
  { title: 'Fish curry with rice', minutes: 30, protein: 32, calories: 470, carbs: 42, fats: 14, core: ['fish'], extra: ['onion', 'tomato', 'rice'], tags: ['fish'], steps: ['Make a masala of onion, tomato and spices.', 'Add fish pieces and simmer 8-10 minutes.', 'Serve with rice.'] },
  { title: 'Soya chunks curry', minutes: 25, protein: 36, calories: 390, carbs: 30, fats: 12, core: ['soya'], extra: ['onion', 'tomato', 'roti', 'rice'], tags: [], steps: ['Soak 50 g soya chunks in hot water 10 minutes, squeeze dry.', 'Cook onion-tomato masala, add soya and a little water.', 'Simmer 8 minutes. Eat with roti or rice.'] },
  { title: 'Dal and rice', minutes: 30, protein: 18, calories: 450, carbs: 70, fats: 8, core: ['dal', 'rice'], extra: ['curd', 'onion', 'tomato'], tags: [], steps: ['Pressure-cook dal with turmeric and salt.', 'Temper with cumin, garlic and chilli.', 'Serve over rice with curd on the side for extra protein.'] },
  { title: 'Moong dal chilla', minutes: 20, protein: 20, calories: 320, carbs: 40, fats: 8, core: ['dal'], extra: ['onion', 'tomato', 'curd'], tags: [], steps: ['Soak moong dal 3 hours and blend to a batter.', 'Add chopped onion, chilli and salt.', 'Cook thin pancakes on a non-stick pan.'] },
  { title: 'Besan chilla with curd', minutes: 15, protein: 18, calories: 320, carbs: 34, fats: 10, core: ['besan'], extra: ['onion', 'tomato', 'curd'], tags: [], steps: ['Whisk besan with water, salt, ajwain and chopped onion.', 'Cook thin pancakes on both sides.', 'Serve with curd.'] },
  { title: 'Chana protein salad', minutes: 10, protein: 20, calories: 340, carbs: 44, fats: 8, core: ['chana'], extra: ['onion', 'tomato', 'veg', 'curd'], tags: [], steps: ['Mix boiled chana with chopped onion, tomato and cucumber.', 'Add lemon, salt and chaat masala.', 'Top with curd for more protein.'] },
  { title: 'Rajma rice bowl', minutes: 35, protein: 20, calories: 480, carbs: 78, fats: 8, core: ['rajma', 'rice'], extra: ['onion', 'tomato'], tags: [], steps: ['Pressure-cook soaked rajma until soft.', 'Cook onion-tomato masala and add rajma with some water.', 'Simmer 10 minutes. Serve over rice.'] },
  { title: 'Tofu scramble', minutes: 12, protein: 22, calories: 290, carbs: 10, fats: 18, core: ['tofu'], extra: ['onion', 'tomato', 'veg'], tags: [], steps: ['Crumble 150 g firm tofu.', 'Saute with onion, turmeric, salt and pepper for 5 minutes.', 'Add vegetables and serve warm.'] },
  { title: 'Egg fried rice', minutes: 15, protein: 22, calories: 480, carbs: 62, fats: 16, core: ['egg', 'rice'], extra: ['veg', 'onion'], tags: ['egg'], steps: ['Scramble 2-3 eggs and set aside.', 'Stir-fry vegetables, then cooked rice.', 'Mix the egg back in with soy sauce or salt and pepper.'] },
  { title: 'Peanut butter banana protein shake', minutes: 5, protein: 28, calories: 420, carbs: 48, fats: 14, core: ['banana', 'milk'], extra: ['peanut', 'whey', 'oats'], tags: ['dairy'], steps: ['Blend 1 banana, 300 ml milk and 1 tbsp peanut butter or a scoop of whey.', 'Add ice or oats if you like it thicker.'] },
  { title: 'Protein oats bowl', minutes: 10, protein: 22, calories: 380, carbs: 46, fats: 10, core: ['oats'], extra: ['milk', 'curd', 'whey', 'banana', 'peanut'], tags: [], steps: ['Cook 50 g oats in milk or water.', 'Stir in curd or a scoop of whey after cooking.', 'Top with banana or peanuts.'] },
  { title: 'Boiled egg and veggie plate', minutes: 12, protein: 20, calories: 260, carbs: 10, fats: 16, core: ['egg'], extra: ['veg', 'tomato', 'onion'], tags: ['egg'], steps: ['Boil 3 eggs for 9 minutes and peel.', 'Slice with cucumber, tomato and onion.', 'Add salt, pepper and lemon.'] }
];

const BLOCKED: Record<Diet, string[]> = { nonveg: [], egg: ['meat', 'fish'], veg: ['egg', 'meat', 'fish'], vegan: ['egg', 'meat', 'fish', 'dairy'] };

// Works with no internet and no AI: matches what you have against built-in high-protein ideas.
export function offlineIdeas(items: string[], diet: Diet): Idea[] {
  const out: (Idea & { score: number })[] = [];
  for (const t of T) {
    if (t.tags.some((g) => BLOCKED[diet].includes(g))) continue;
    if (!t.core.every((k) => has(items, k))) continue;
    const uses = [...t.core, ...t.extra.filter((k) => has(items, k))];
    const missing = t.extra.filter((k) => !has(items, k)).slice(0, 2);
    const { core, extra, tags, ...idea } = t;
    out.push({ ...idea, uses: uses.map(label), missing: missing.map(label), score: uses.length * 10 + t.protein / 5 });
  }
  return out.sort((a, b) => b.score - a.score).slice(0, 6).map(({ score, ...i }) => i);
}

const label = (k: string) => ({ soya: 'Soya chunks', veg: 'vegetables', roti: 'roti / atta', dal: 'dal', chana: 'chana', peanut: 'peanuts / peanut butter' } as Record<string, string>)[k] || k;
