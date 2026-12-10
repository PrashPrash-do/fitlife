import { callAI } from './cloud';

// Food lookup for the manual entry form.
// 1) Built-in table of common Indian and everyday foods (works offline).
// 2) Online: USDA FoodData Central (US government, free) and Open Food Facts (free, packaged foods).
// Built-in values are typical figures per serving based on Indian food composition tables (NIN/IFCT) and USDA data. They are estimates.

export type Per100 = { kcal: number; p: number; c: number; f: number; fib: number };
export type FoodHit = {
  name: string;
  source: 'Built-in' | 'USDA' | 'Open Food Facts' | 'AI estimate';
  per100: Per100;
  servingG: number;       // default serving in grams
  servingLabel: string;   // e.g. "1 roti"
  detail?: string;
};

// name | other names | serving label | grams | kcal | protein | carbs | fat   (values are for one serving)
const RAW: [string, string, string, number, number, number, number, number][] = [
  ['Roti / Chapati', 'phulka fulka', '1 roti', 40, 120, 3.1, 20, 3],
  ['Paratha (plain)', '', '1 paratha', 80, 260, 5.5, 36, 10],
  ['Aloo paratha', 'potato paratha', '1 paratha', 110, 300, 6, 42, 12],
  ['Thepla', 'methi thepla', '1 thepla', 40, 120, 3, 15, 5],
  ['Plain rice (cooked)', 'white rice steamed rice chawal', '1 cup', 150, 195, 4, 43, 0.4],
  ['Jeera rice', 'cumin rice', '1 cup', 160, 230, 4, 40, 5],
  ['Lemon rice', 'chitranna', '1 cup', 170, 270, 5, 45, 7],
  ['Curd rice', 'thayir sadam', '1 cup', 200, 230, 6, 36, 6],
  ['Khichdi', 'dal khichdi', '1 cup', 200, 250, 9, 40, 6],
  ['Chicken biryani', 'biriyani', '1 plate', 300, 480, 24, 58, 16],
  ['Veg biryani', 'vegetable biryani pulao', '1 plate', 300, 420, 9, 66, 13],
  ['Veg fried rice', 'fried rice', '1 cup', 200, 310, 7, 50, 9],
  ['Dal (plain)', 'toor dal moong dal', '1 katori', 150, 130, 8, 19, 2],
  ['Dal tadka', 'dal fry', '1 katori', 150, 160, 8, 19, 5],
  ['Rajma curry', 'rajma masala', '1 katori', 150, 170, 8, 23, 5],
  ['Chole', 'chana masala chickpea curry', '1 katori', 150, 190, 8, 25, 7],
  ['Sambar', '', '1 katori', 150, 90, 4, 13, 2.5],
  ['Paneer (raw)', 'cottage cheese', '100 g', 100, 265, 18, 1.2, 21],
  ['Paneer butter masala', 'paneer makhani', '1 katori', 150, 330, 13, 10, 27],
  ['Palak paneer', '', '1 katori', 150, 250, 12, 9, 18],
  ['Paneer bhurji', '', '1 katori', 120, 250, 15, 5, 19],
  ['Chicken curry', '', '1 katori', 150, 230, 21, 6, 14],
  ['Butter chicken', 'murgh makhani', '1 katori', 150, 300, 20, 10, 20],
  ['Tandoori chicken', '', '2 pieces', 150, 260, 30, 4, 13],
  ['Grilled chicken breast', 'chicken breast', '100 g', 100, 165, 31, 0, 3.6],
  ['Mutton curry', 'lamb curry goat curry', '1 katori', 150, 300, 22, 5, 22],
  ['Fish curry', '', '1 katori', 150, 200, 22, 5, 10],
  ['Grilled fish', 'fish fry', '100 g', 100, 130, 22, 0, 4],
  ['Egg (boiled)', 'anda boiled egg', '1 egg', 50, 78, 6.3, 0.6, 5.3],
  ['Omelette', 'omelet', '2 eggs', 110, 190, 13, 1, 15],
  ['Egg bhurji', 'egg scramble scrambled eggs', '2 eggs', 120, 230, 14, 4, 17],
  ['Egg roll', 'anda roll', '1 roll', 180, 430, 15, 45, 21],
  ['Chicken roll', 'kathi roll chicken wrap', '1 roll', 200, 500, 24, 48, 23],
  ['Idli', '', '1 idli', 40, 58, 2, 12, 0.4],
  ['Plain dosa', 'dosai', '1 dosa', 90, 130, 3, 22, 3.5],
  ['Masala dosa', '', '1 dosa', 180, 300, 6, 45, 10],
  ['Uttapam', 'uthappam', '1 uttapam', 120, 200, 6, 30, 6],
  ['Medu vada', 'vada', '1 vada', 50, 140, 4, 15, 7],
  ['Upma', '', '1 cup', 200, 230, 5, 35, 8],
  ['Poha', 'pohe', '1 plate', 150, 250, 5, 40, 8],
  ['Besan chilla', 'besan cheela', '1 chilla', 60, 130, 6, 15, 5],
  ['Moong dal chilla', 'moong chilla', '1 chilla', 60, 110, 7, 14, 3],
  ['Samosa', '', '1 samosa', 80, 260, 4, 28, 15],
  ['Vada pav', 'wada pav', '1 vada pav', 120, 300, 6, 40, 12],
  ['Pav bhaji', '', '1 plate', 300, 480, 11, 64, 20],
  ['Oats (dry)', 'oatmeal rolled oats', '40 g', 40, 150, 5, 26, 3],
  ['Oats porridge with milk', 'oats milk', '1 bowl', 250, 190, 8, 30, 5],
  ['Milk (toned)', 'doodh', '1 glass', 250, 150, 8, 12, 8],
  ['Curd / Dahi', 'yogurt yoghurt', '1 katori', 100, 60, 3.1, 4.4, 3],
  ['Buttermilk', 'chaas chach', '1 glass', 200, 40, 2, 3, 1.5],
  ['Whey protein', 'protein shake protein powder scoop', '1 scoop', 30, 120, 24, 3, 1.5],
  ['Banana', 'kela', '1 medium', 120, 105, 1.3, 27, 0.4],
  ['Apple', 'seb', '1 medium', 180, 95, 0.5, 25, 0.3],
  ['Mango', 'aam', '1 cup', 165, 100, 1, 25, 0.6],
  ['Peanuts', 'groundnut moongfali', '30 g', 30, 170, 7.7, 4.8, 14],
  ['Almonds', 'badam', '10 almonds', 12, 70, 2.5, 2.6, 6],
  ['Peanut butter', '', '1 tbsp', 16, 95, 4, 3, 8],
  ['Sprouts (moong)', 'sprouted moong', '1 cup', 100, 105, 7, 19, 0.6],
  ['Soya chunks (dry)', 'soy chunks nutrela meal maker', '30 g', 30, 104, 15.6, 9.9, 0.2],
  ['Tofu', '', '100 g', 100, 76, 8, 1.9, 4.8],
  ['Sweet potato (boiled)', 'shakarkandi', '100 g', 100, 86, 1.6, 20, 0.1],
  ['Bread slice (white)', 'bread', '1 slice', 28, 75, 2.5, 14, 1],
  ['Bread slice (brown)', 'whole wheat bread', '1 slice', 28, 70, 3, 12, 1],
  ['Veg sandwich', 'sandwich', '1 sandwich', 150, 280, 8, 38, 10],
  ['Chicken sandwich', '', '1 sandwich', 170, 350, 22, 35, 13],
  ['Instant noodles', 'maggi', '1 pack', 70, 310, 7, 42, 13],
  ['Pizza slice', '', '1 slice', 107, 285, 12, 36, 10],
  ['Veg burger', 'burger', '1 burger', 150, 350, 10, 45, 15],
  ['Chicken burger', '', '1 burger', 180, 400, 20, 38, 18],
  ['French fries', 'fries', '1 medium', 117, 365, 4, 48, 17],
  ['Gulab jamun', '', '1 piece', 40, 150, 2, 22, 6],
  ['Rasgulla', '', '1 piece', 40, 106, 2, 23, 0.7],
  ['Jalebi', '', '50 g', 50, 190, 1.5, 32, 6.5],
  ['Ice cream', '', '1 scoop', 70, 140, 2.4, 16, 7.5],
  ['Tea with milk and sugar', 'chai', '1 cup', 150, 70, 2, 10, 2.5],
  ['Coffee with milk', '', '1 cup', 150, 60, 2, 7, 2.5],
  ['Ghee', '', '1 tsp', 5, 45, 0, 0, 5],
  ['Butter', '', '1 tsp', 5, 36, 0, 0, 4],
  ['Sugar', 'cheeni', '1 tsp', 4, 16, 0, 4, 0],
];

const FIBER: Record<string, number> = {
  'Roti / Chapati': 2,
  'Paratha (plain)': 2.5,
  'Aloo paratha': 3,
  'Thepla': 2,
  'Plain rice (cooked)': 0.6,
  'Jeera rice': 0.8,
  'Lemon rice': 1,
  'Curd rice': 0.5,
  'Khichdi': 4,
  'Chicken biryani': 2,
  'Veg biryani': 4,
  'Veg fried rice': 2,
  'Dal (plain)': 4,
  'Dal tadka': 4,
  'Rajma curry': 6,
  'Chole': 7,
  'Sambar': 3.5,
  'Paneer (raw)': 0,
  'Paneer butter masala': 2,
  'Palak paneer': 3,
  'Paneer bhurji': 1,
  'Chicken curry': 2,
  'Butter chicken': 2,
  'Tandoori chicken': 0.5,
  'Grilled chicken breast': 0,
  'Mutton curry': 2,
  'Fish curry': 1.5,
  'Grilled fish': 0,
  'Egg (boiled)': 0,
  'Omelette': 0.3,
  'Egg bhurji': 1,
  'Egg roll': 2,
  'Chicken roll': 2.5,
  'Idli': 0.8,
  'Plain dosa': 1,
  'Masala dosa': 3.5,
  'Uttapam': 2,
  'Medu vada': 2,
  'Upma': 3,
  'Poha': 2.5,
  'Besan chilla': 2.5,
  'Moong dal chilla': 3,
  'Samosa': 2.5,
  'Vada pav': 3,
  'Pav bhaji': 6,
  'Oats (dry)': 4,
  'Oats porridge with milk': 4,
  'Milk (toned)': 0,
  'Curd / Dahi': 0,
  'Buttermilk': 0,
  'Whey protein': 0.5,
  'Banana': 3,
  'Apple': 4.4,
  'Mango': 2.6,
  'Peanuts': 2.4,
  'Almonds': 1.5,
  'Peanut butter': 1,
  'Sprouts (moong)': 3,
  'Soya chunks (dry)': 4,
  'Tofu': 0.3,
  'Sweet potato (boiled)': 3,
  'Bread slice (white)': 0.8,
  'Bread slice (brown)': 1.8,
  'Veg sandwich': 4,
  'Chicken sandwich': 3,
  'Instant noodles': 2,
  'Pizza slice': 2,
  'Veg burger': 3,
  'Chicken burger': 2.5,
  'French fries': 3.8,
  'Gulab jamun': 0.2,
  'Rasgulla': 0,
  'Jalebi': 0.2,
  'Ice cream': 0.3,
  'Tea with milk and sugar': 0,
  'Coffee with milk': 0,
  'Ghee': 0,
  'Butter': 0,
  'Sugar': 0,
};

const per100 = (g: number, k: number, p: number, c: number, f: number, fb: number): Per100 => ({
  kcal: (k / g) * 100, p: (p / g) * 100, c: (c / g) * 100, f: (f / g) * 100, fib: (fb / g) * 100,
});

export const BUILT_IN: (FoodHit & { keys: string })[] = RAW.map(([name, alt, label, g, k, p, c, f]) => ({
  name, source: 'Built-in' as const, per100: per100(g, k, p, c, f, FIBER[name] ?? 0), servingG: g, servingLabel: label,
  detail: `${label} ≈ ${g} g`, keys: `${name} ${alt}`.toLowerCase(),
}));

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();

export function searchBuiltIn(q: string, limit = 6): FoodHit[] {
  const words = norm(q).split(' ').filter((w) => w.length > 0);
  if (!words.length) return [];
  const scored: [number, FoodHit][] = [];
  for (const f of BUILT_IN) {
    const keys = norm(f.keys);
    const kw = keys.split(' ');
    if (!words.every((w) => kw.some((k) => k.startsWith(w)) || (w.length > 3 && keys.includes(w)))) continue;
    const nameN = norm(f.name);
    let s = 0;
    if (nameN === words.join(' ')) s += 10;
    if (nameN.startsWith(words.join(' '))) s += 5;
    s -= nameN.length / 100;
    scored.push([s, f]);
  }
  return scored.sort((a, b) => b[0] - a[0]).slice(0, limit).map((x) => x[1]);
}

const num = (v: unknown) => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
const round = (n: number) => Math.round(n * 10) / 10;

// USDA FoodData Central. DEMO_KEY works but is rate limited; a free personal key from https://fdc.nal.usda.gov/api-key-signup.html lifts the limit.
export const USDA_KEY = 'DEMO_KEY';

async function searchUSDA(q: string, signal?: AbortSignal): Promise<FoodHit[]> {
  const url = `https://api.nal.usda.gov/fdc/v1/foods/search?query=${encodeURIComponent(q)}&dataType=Foundation,SR%20Legacy&pageSize=5&api_key=${USDA_KEY}`;
  const r = await fetch(url, { signal });
  if (!r.ok) return [];
  const j = await r.json();
  const out: FoodHit[] = [];
  for (const food of j.foods || []) {
    const get = (...ids: string[]) => {
      const n = (food.foodNutrients || []).find((x: any) => ids.includes(String(x.nutrientNumber)) || ids.includes(String(x.nutrientId)));
      return n ? num(n.value) : 0;
    };
    const p = get('203', '1003'), c = get('205', '1005'), f = get('204', '1004'), fib = get('291', '1079');
    let kcal = get('208', '1008');
    if (!kcal) kcal = p * 4 + c * 4 + f * 9;
    if (!kcal && !p && !c && !f) continue;
    out.push({
      name: String(food.description || '').replace(/\b([A-Z]{2,})\b/g, (m) => m[0] + m.slice(1).toLowerCase()),
      source: 'USDA', per100: { kcal, p, c, f, fib }, servingG: 100, servingLabel: '100 g', detail: 'per 100 g · USDA FoodData Central',
    });
  }
  return out;
}

async function searchOFF(q: string, signal?: AbortSignal): Promise<FoodHit[]> {
  const url = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=5&fields=product_name,brands,nutriments`;
  const r = await fetch(url, { signal });
  if (!r.ok) return [];
  const j = await r.json();
  const out: FoodHit[] = [];
  for (const pr of j.products || []) {
    const n = pr.nutriments || {};
    const kcal = num(n['energy-kcal_100g']) || num(n['energy_100g']) / 4.184;
    const p = num(n['proteins_100g']), c = num(n['carbohydrates_100g']), f = num(n['fat_100g']), fib = num(n['fiber_100g']);
    if (!pr.product_name || (!kcal && !p && !c && !f)) continue;
    out.push({
      name: `${pr.product_name}${pr.brands ? ` (${String(pr.brands).split(',')[0]})` : ''}`,
      source: 'Open Food Facts', per100: { kcal, p, c, f, fib }, servingG: 100, servingLabel: '100 g', detail: 'per 100 g · Open Food Facts',
    });
  }
  return out;
}

export async function searchOnline(q: string, signal?: AbortSignal): Promise<FoodHit[]> {
  const res = await Promise.allSettled([searchUSDA(q, signal), searchOFF(q, signal)]);
  return res.flatMap((x) => (x.status === 'fulfilled' ? x.value : []));
}

export function macrosFor(h: FoodHit, grams: number) {
  const k = grams / 100;
  return {
    calories: Math.round(h.per100.kcal * k),
    protein: round(h.per100.p * k),
    carbs: round(h.per100.c * k),
    fats: round(h.per100.f * k),
    fiber: round(h.per100.fib * k),
  };
}

export type Looked = { name: string; calories: number; protein: number; carbs: number; fats: number; fiber: number; source: FoodHit['source']; note: string };

// When someone types only a food name: built-in table first, then USDA (exact word match, per 100 g), then an AI estimate.
export async function autoFill(raw: string, useAI = true): Promise<Looked | null> {
  const text = raw.trim();
  if (text.length < 2) return null;
  const m = text.match(/^(\d+(?:\.\d+)?)\s*(?:x|×)?\s*(.+)$/i);
  const qty = m ? Math.min(20, Math.max(0.25, Number(m[1]))) : 1;
  const q = m ? m[2] : text;

  const b = searchBuiltIn(q, 1)[0];
  if (b) {
    const x = macrosFor(b, b.servingG * qty);
    return { name: text, ...x, source: 'Built-in', note: `${qty === 1 ? '' : qty + ' × '}${b.servingLabel} (typical value)` };
  }
  if (!m) {
    try {
      const words = norm(q).split(' ').filter((w) => w.length > 2);
      const hits = await Promise.race([searchUSDA(q), new Promise<FoodHit[]>((r) => setTimeout(() => r([]), 6000))]);
      const h = hits.find((x) => words.length && words.every((w) => norm(x.name).includes(w)));
      if (h) {
        const x = macrosFor(h, 100);
        return { name: text, ...x, source: 'USDA', note: 'per 100 g, USDA FoodData Central' };
      }
    } catch { /* fall through to the AI estimate */ }
  }
  if (!useAI) return null;
  try {
    const r = (await callAI({ kind: 'food', text }))?.result;
    if (!r || r.isFood === false || !(Number(r.calories) > 0)) return null;
    const n = (v: unknown) => Math.max(0, Math.round(Number(v) * 10) / 10) || 0;
    return { name: text, calories: Math.round(Number(r.calories)), protein: n(r.protein), carbs: n(r.carbs), fats: n(r.fats), fiber: n(r.fiber), source: 'AI estimate', note: `about ${Math.round(Number(r.grams) || 0)} g, estimate` };
  } catch { return null; }
}
