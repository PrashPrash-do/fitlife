// Macro targets from standard guidelines. Estimates only, not medical advice.
export type Diet = 'veg' | 'egg' | 'nonveg' | 'vegan';
export type MacroPrefs = {
  sex: 'male' | 'female';
  age: number;
  heightCm: number;
  activity: number;
  goal: 'lose' | 'maintain' | 'gain';
  diet: Diet;
};

export const DEFAULT_MACRO_PREFS: MacroPrefs = { sex: 'male', age: 25, heightCm: 170, activity: 1.55, goal: 'maintain', diet: 'nonveg' };

export const ACTIVITY = [
  { v: 1.2, label: 'Sedentary (desk job, little exercise)' },
  { v: 1.375, label: 'Light (exercise 1-3 days a week)' },
  { v: 1.55, label: 'Moderate (exercise 3-5 days a week)' },
  { v: 1.725, label: 'Very active (hard exercise 6-7 days)' }
];

export type MacroPlan = {
  bmr: number;
  maintenance: number;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  fiber: number;
  waterL: number;
  addedSugarMax: number;
  min: { protein: number; carbs: number; fats: number };
  pct: { protein: number; carbs: number; fats: number };
  note: string;
};

const r = (n: number) => Math.round(n);

export function buildMacroPlan(p: MacroPrefs, weightKg: number): MacroPlan {
  const w = Math.max(30, weightKg || 70);
  // Mifflin-St Jeor equation for resting energy.
  const bmr = 10 * w + 6.25 * p.heightCm - 5 * p.age + (p.sex === 'male' ? 5 : -161);
  const maintenance = bmr * p.activity;
  const floor = p.sex === 'male' ? 1500 : 1200;
  const calories = Math.max(floor, p.goal === 'lose' ? maintenance - 500 : p.goal === 'gain' ? maintenance + 300 : maintenance);

  // Protein inside the 1.4-2.0 g/kg range from the ISSN position stand; more during a calorie deficit.
  const perKg = p.goal === 'lose' ? 1.8 : p.goal === 'gain' ? 1.6 : 1.4;
  const protein = r(w * perKg);

  // Fat: about 25% of calories (adult range 20-35%), never below 20%.
  let fats = Math.max(r((calories * 0.25) / 9), r((calories * 0.2) / 9));
  let carbs = (calories - protein * 4 - fats * 9) / 4;
  // Keep carbohydrates at or above the 130 g RDA by trimming fat toward its 20% floor.
  if (carbs < 130) {
    fats = Math.max(r((calories * 0.2) / 9), fats - r((130 - carbs) * 4 / 9));
    carbs = Math.max(130, (calories - protein * 4 - fats * 9) / 4);
  }
  carbs = r(carbs);

  const pct = {
    protein: r(((protein * 4) / calories) * 100),
    carbs: r(((carbs * 4) / calories) * 100),
    fats: r(((fats * 9) / calories) * 100)
  };

  return {
    bmr: r(bmr),
    maintenance: r(maintenance),
    calories: r(calories),
    protein,
    carbs,
    fats,
    fiber: r((14 * calories) / 1000),
    waterL: Math.round((w * 0.035) * 10) / 10,
    addedSugarMax: r((calories * 0.05) / 4),
    min: {
      protein: r(w * 0.8), // RDA for a healthy adult
      carbs: 130, // RDA
      fats: r((calories * 0.2) / 9) // low end of the adult range
    },
    pct,
    note: calories === floor && maintenance - 500 < floor ? 'Calories were raised to a safe minimum. Do not eat below this without a doctor.' : ''
  };
}
