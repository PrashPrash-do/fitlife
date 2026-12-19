import React, { useState, useEffect, useRef } from 'react';
import {
  Activity,
  Camera,
  Check,
  CheckCircle2,
  ChevronRight,
  Dumbbell,
  Flame,
  Heart,
  Info,
  Layers,
  Loader2,
  Play,
  Plus,
  RefreshCw,
  Scale,
  Smartphone,
  Sparkles,
  Trash2,
  TrendingDown,
  TrendingUp,
  Upload,
  Utensils,
  Watch,
  X,
  Zap,
  Award,
  ChefHat,
  Filter,
  Footprints,
  Droplets,
  LayoutGrid,
  Settings as SettingsIcon
} from 'lucide-react';
import { isNativeAndroid, openHealthConnect, readToday } from './health';
import { Health } from '@capgo/capacitor-health';
import { Browser } from '@capacitor/browser';
import { phoneSteps, type PhoneSteps } from './steps';
import { checkForUpdate, installUpdate, type UpdateInfo } from './update';
import Training from './Training';
import { callAI, deleteAccount, eraseData, logOut, supabase } from './cloud';
import Coach from './Coach';
import Macros from './Macros';
import MealPlan from './MealPlan';
import Progress from './Progress';
import { analyticsAvailable, analyticsChoice, setAnalytics, track } from './analytics';
import Pantry from './Pantry';
import FoodPicker from './FoodPicker';
import { autoFill } from './foods';
import Reminders from './Reminders';
import { shrink } from './training';
import pkg from '../package.json';

// --- INITIAL SAMPLE DATA ---
const INITIAL_FOOD_LOG: any[] = [];

const todayKey = () => {
  const d = new Date();
  const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return z.toISOString().slice(0, 10);
};

const readLS = (key: string, fallback: any) => {
  try {
    const v = localStorage.getItem(key);
    return v ? JSON.parse(v) : fallback;
  } catch {
    return fallback;
  }
};

const INITIAL_WEARABLES = [
  { id: 'hc', name: 'Android Health Connect', status: 'Auto-syncs in the Android app', lastSync: 'Not linked', type: 'Central Hub', active: false },
  { id: 'gfit', name: 'Google Fit', status: 'Writes into Health Connect', lastSync: 'Not linked', type: 'App', active: false },
  { id: 'band', name: 'Noise / boAt / Mi Band', status: 'Writes into Health Connect', lastSync: 'Not linked', type: 'Smart Band', active: false },
  { id: 'samsung', name: 'Samsung Health / Galaxy Watch', status: 'Writes into Health Connect', lastSync: 'Not linked', type: 'Smartwatch', active: false },
  { id: 'garmin', name: 'Garmin Connect', status: 'Writes into Health Connect', lastSync: 'Not linked', type: 'Fitness Watch', active: false }
];

const SAMPLE_MEAL_PRESETS = [
  {
    id: 'paneer-bowl',
    title: 'Paneer Bhurji & 2 Whole Wheat Rotis',
    tag: 'Indian Gym Classic',
    calories: 565,
    protein: 34,
    carbs: 48,
    fats: 25,
    items: [
      { name: 'Low-Fat Paneer Bhurji (150g)', portion: '1 medium bowl', calories: 345, protein: 27, carbs: 8, fats: 22 },
      { name: 'Whole Wheat Phulka / Roti', portion: '2 pieces (70g)', calories: 220, protein: 7, carbs: 40, fats: 3 }
    ],
    svgColor: '#C8FF00'
  },
  {
    id: 'chicken-bowl',
    title: 'Peri-Peri Chicken Rice & Egg Bowl',
    tag: 'Lean Bulk Meal',
    calories: 620,
    protein: 54,
    carbs: 62,
    fats: 14,
    items: [
      { name: 'Air-Fried Peri-Peri Chicken Breast', portion: '180g cooked', calories: 295, protein: 46, carbs: 2, fats: 8 },
      { name: 'Steamed Basmati Rice', portion: '1 cup (160g)', calories: 210, protein: 4, carbs: 46, fats: 1 },
      { name: 'Boiled Egg & Sautéed Veggies', portion: '1 egg + 100g veggies', calories: 115, protein: 4, carbs: 14, fats: 5 }
    ],
    svgColor: '#2D9CDB'
  },
  {
    id: 'soya-oats',
    title: 'High-Protein Soya Chunks & Masala Oats',
    tag: 'Veg Fat-Loss Bowl',
    calories: 430,
    protein: 38,
    carbs: 52,
    fats: 6,
    items: [
      { name: 'Boiled & Spiced Soya Chunks', portion: '60g dry weight', calories: 205, protein: 31, carbs: 19, fats: 1 },
      { name: 'Rolled Oats Khichdi with Peas', portion: '50g oats', calories: 225, protein: 7, carbs: 33, fats: 5 }
    ],
    svgColor: '#FF7A1A'
  }
];

const GYM_RECIPES = [
  {
    id: 'r1',
    title: 'Air-Fryer Tandoori Chicken Breast (Zero Oil)',
    category: 'High Protein >30g',
    goal: 'Fat Loss',
    method: 'Air Fryer • 14 Mins',
    calories: 285,
    protein: 48,
    carbs: 6,
    fats: 7,
    playlist: 'Indian Gym Meal Prep',
    steps: [
      'Score 200g chicken breast deeply so marinade penetrates without oil.',
      'Mix 3 tbsp thick Greek yogurt/hung curd, ginger-garlic paste, Kashmiri chili, garam masala, kasuri methi, and lemon juice.',
      'Marinate for 20 mins. Air fry at 190°C for 12–14 mins, flipping halfway.',
      'Serve with mint chutney and pickled onions for a 48g protein meal under 300 kcal.'
    ]
  },
  {
    id: 'r2',
    title: 'Crispy Soya Chunks & Paneer Power Stir-Fry',
    category: 'High Protein >30g',
    goal: 'Lean Bulk',
    method: 'Pan-Seared • 12 Mins',
    calories: 440,
    protein: 42,
    carbs: 32,
    fats: 14,
    playlist: 'Vegetarian Gym Gains',
    steps: [
      'Boil 50g soya chunks in salted water for 5 mins, drain, and squeeze out excess water completely.',
      'Cube 80g low-fat paneer and toss with soya chunks in 1 tsp olive oil on high heat.',
      'Add bell peppers, onions, soy sauce, black pepper, and crushed garlic.',
      'Toss for 4 mins until charred edges form. Delivers 42g complete vegetarian protein.'
    ]
  },
  {
    id: 'r3',
    title: '5-Minute Greek Yogurt & Whey Protein Pudding',
    category: 'Quick Snacks >15g',
    goal: 'Fat Loss',
    method: 'No-Cook • 5 Mins',
    calories: 245,
    protein: 36,
    carbs: 18,
    fats: 3,
    playlist: '5-Min High Protein Snacks',
    steps: [
      'Whisk 150g plain Greek yogurt (or thick hung curd) with 1 scoop chocolate or vanilla whey protein until mousse-like.',
      'Top with 10g dark chocolate chips or sliced strawberries and 1 tsp chia seeds.',
      'Chill for 10 mins for a cheesecake-like post-workout dessert.'
    ]
  },
  {
    id: 'r4',
    title: 'Roasted Masala Chickpea & Egg White Chaat',
    category: 'Quick Snacks >15g',
    goal: 'Fat Loss',
    method: 'No-Cook / Pan • 8 Mins',
    calories: 260,
    protein: 24,
    carbs: 28,
    fats: 4,
    playlist: '5-Min High Protein Snacks',
    steps: [
      'Dice 5 boiled egg whites and combine with 80g boiled Kabuli chana (chickpeas).',
      'Add finely chopped onion, tomato, cucumber, green chili, coriander, and chaat masala.',
      'Squeeze half a lime. High-volume, crunchy evening snack that kills cravings.'
    ]
  },
  {
    id: 'r5',
    title: 'Overnight Chocolate Peanut Butter Protein Oats',
    category: 'High Protein >30g',
    goal: 'Lean Bulk',
    method: 'No-Cook Prep • 5 Mins',
    calories: 510,
    protein: 39,
    carbs: 54,
    fats: 14,
    playlist: 'Pre & Post Workout Meals',
    steps: [
      'Combine 60g rolled oats, 1 scoop whey protein, 1 tbsp unsweetened cocoa powder, and 200ml milk in a jar.',
      'Stir thoroughly so no protein clumps remain, then swirl in 1 tbsp natural peanut butter.',
      'Refrigerate overnight. Ready-to-eat pre-workout fuel in the morning.'
    ]
  },
  {
    id: 'r6',
    title: '6-Ingredient Egg White & Chicken Seekh Kebabs',
    category: 'High Protein >30g',
    goal: 'Fat Loss',
    method: 'Tawa / Air Fryer • 15 Mins',
    calories: 310,
    protein: 46,
    carbs: 8,
    fats: 9,
    playlist: 'Indian Gym Meal Prep',
    steps: [
      'Pulse 200g raw chicken breast in a food processor with 2 egg whites, mint, coriander, green chilies, and roasted besan (1 tbsp).',
      'Shape onto skewers or patties and cook on a non-stick tawa with minimal ghee spray for 6 mins per side.',
      'Batch-cook 12 kebabs on Sunday for instant grab-and-go protein.'
    ]
  }
];

// --- HELPER: Exponential Backoff Fetch for Gemini API ---
async function fetchWithBackoff(url: string, options: any, maxRetries = 2) {
  let delay = 1000;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(url, options);
      if (!response.ok) {
        let detail = '';
        try {
          const j = await response.json();
          detail = j?.error?.message || '';
        } catch {
          /* ignore */
        }
        const err: any = new Error(detail || `HTTP error ${response.status}`);
        // Bad key / bad request will not fix itself: do not retry (except rate limits)
        err.noRetry = response.status >= 400 && response.status < 500 && response.status !== 429;
        throw err;
      }
      return await response.json();
    } catch (err: any) {
      if (err?.noRetry || attempt === maxRetries) throw err;
      await new Promise((res) => setTimeout(res, delay));
      delay *= 2;
    }
  }
}

export default function App() {
  // Navigation Tab State
  const [activeTab, setActiveTab] = useState('dashboard');

  // User Profile, Weight & Targets State (persisted in localStorage)
  const DEFAULT_PROFILE = {
    startWeight: 70.0,
    currentWeight: 70.0,
    goalWeight: 65.0,
    calorieTarget: 2000,
    proteinTarget: 120,
    carbsTarget: 220,
    fatsTarget: 60,
    stepGoal: 10000,
    setupDone: false
  };
  const [profile, setProfile] = useState<any>(() => ({ ...DEFAULT_PROFILE, ...readLS('profit_profile', {}) }));
  const [weightLog, setWeightLog] = useState<any[]>(() => readLS('profit_weight_log', []));
  const today = todayKey();

  // Food Log State
  const [foodLog, setFoodLog] = useState(() => {
    try {
      const saved = localStorage.getItem('profit_food_log');
      return saved ? JSON.parse(saved) : INITIAL_FOOD_LOG;
    } catch {
      return INITIAL_FOOD_LOG;
    }
  });

  // Activity & Wearables State
  const EMPTY_ACTIVITY = { steps: 0, activeCalories: 0, workoutMinutes: 0, avgHeartRate: 0, workoutName: 'No workout logged' };
  const [activityByDay, setActivityByDay] = useState<any>(() => readLS('profit_activity', {}));
  const activity = { ...EMPTY_ACTIVITY, ...(activityByDay[today] || {}) };
  const [showActivityModal, setShowActivityModal] = useState(false);
  const [actForm, setActForm] = useState<any>({});
  const [wearables, setWearables] = useState(INITIAL_WEARABLES);
  const [isSyncing, setIsSyncing] = useState(false);

  // Weight Modal State
  const [showWeightModal, setShowWeightModal] = useState(() => !readLS('profit_profile', {}).setupDone);
  const [tempCurrentWeight, setTempCurrentWeight] = useState(profile.currentWeight);
  const [tempGoalWeight, setTempGoalWeight] = useState(profile.goalWeight);
  const [tempCalorieTarget, setTempCalorieTarget] = useState(profile.calorieTarget);
  const [tempProteinTarget, setTempProteinTarget] = useState(profile.proteinTarget);

  // AI settings (stored only on this device)
  const [aiKey, setAiKey] = useState(() => localStorage.getItem('profit_ai_key') || '');
  const [aiModel, setAiModel] = useState(() => localStorage.getItem('profit_ai_model') || 'gemini-3-flash-preview');
  const [showSettings, setShowSettings] = useState(false);
  const [showProgress, setShowProgress] = useState(false);
  const [shareUsage, setShareUsage] = useState<'on' | 'off' | null>(() => analyticsChoice());
  const [askUsage, setAskUsage] = useState(() => analyticsAvailable() && analyticsChoice() === null);
  const [feedback, setFeedback] = useState('');
  const [sendingFeedback, setSendingFeedback] = useState(false);
  const chooseUsage = (on: boolean) => { setAnalytics(on); setShareUsage(on ? 'on' : 'off'); setAskUsage(false); };
  const sendFeedback = async () => {
    const message = feedback.trim();
    if (message.length < 3) return showToast('Write a few words first.');
    setSendingFeedback(true);
    const { error } = await supabase.from('feedback').insert({ message: message.slice(0, 1000), app_version: pkg.version });
    setSendingFeedback(false);
    if (error) return showToast(/too many/i.test(error.message) ? 'You sent a lot today. Try again tomorrow.' : 'Could not send. Check your internet connection.');
    setFeedback('');
    showToast('Thanks! Your feedback was sent.');
  };

  // Install APK / PWA Guide Modal
  const [aiConsentOpen, setAiConsentOpen] = useState(false);
  const pendingAi = useRef<null | (() => void)>(null);

  // AI Food Scanner State
  const [uploadedImage, setUploadedImage] = useState(null);
  const [uploadedBase64, setUploadedBase64] = useState(null);
  const [uploadedMimeType, setUploadedMimeType] = useState('image/jpeg');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [scanResult, setScanResult] = useState(null);
  const [scanError, setScanError] = useState('');
  const [selectedMealType, setSelectedMealType] = useState('Lunch');
  const fileInputRef = useRef(null);

  // Manual Food Entry State
  const [foodSub, setFoodSub] = useState<'scanner' | 'kitchen'>('scanner');
  useEffect(() => { if (activeTab === 'scanner' || activeTab === 'kitchen') setFoodSub(activeTab); }, [activeTab]);
  const foodSwitch = (
    <div className="flex gap-1 bg-slate-900 border border-slate-800 rounded-xl p-1 w-fit mb-4">
      {([['scanner', 'Scan or log food'], ['kitchen', 'Cook with what I have']] as const).map(([id, label]) => (
        <button key={id} onClick={() => setActiveTab(id)} className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition ${activeTab === id ? 'bg-emerald-500 text-slate-950' : 'text-slate-300'}`}>{label}</button>
      ))}
    </div>
  );
  const [showMoreHome, setShowMoreHome] = useState(false);
  const [water, setWater] = useState<Record<string, number>>(() => readLS('profit_water', {}));
  useEffect(() => { try { localStorage.setItem('profit_water', JSON.stringify(water)); } catch { /* ignore */ } }, [water]);
  const [foodLooking, setFoodLooking] = useState(false);
  const [foodCheck, setFoodCheck] = useState<null | { base: { name: string; mealType: string }; mine: any; sug: any; reasons: string[]; source: string }>(null);
  const [manualFood, setManualFood] = useState({
    name: '',
    mealType: 'Lunch',
    calories: '',
    protein: '',
    carbs: '',
    fats: '',
    fiber: ''
  });

  // Kitchen / Playlist Filter State
  const [recipeCategory, setRecipeCategory] = useState('All');
  const [activePlaylist, setActivePlaylist] = useState('All');
  const [selectedRecipe, setSelectedRecipe] = useState(GYM_RECIPES[0]);
  const [showConnectModal, setShowConnectModal] = useState(false);
  const [showHcHelp, setShowHcHelp] = useState(false);
  const [hcMissing, setHcMissing] = useState(false);
  const [phoneOn, setPhoneOn] = useState<boolean>(() => readLS('profit_phone', { on: false, last: 0 }).on);
  const [phoneLast, setPhoneLast] = useState<number>(() => readLS('profit_phone', { on: false, last: 0 }).last);
  useEffect(() => { try { localStorage.setItem('profit_phone', JSON.stringify({ on: phoneOn, last: phoneLast })); } catch { /* ignore */ } }, [phoneOn, phoneLast]);
  const androidNew = /Android (1[4-9]|[2-9]\d)/.test(typeof navigator !== 'undefined' ? navigator.userAgent : '');
  const [hc, setHc] = useState<{ connected: boolean; last: number; sources: string[]; week?: { date: string; steps: number }[]; granted?: string[] }>(() => readLS('profit_hc', { connected: false, last: 0, sources: [] }));
  useEffect(() => { try { localStorage.setItem('profit_hc', JSON.stringify(hc)); } catch { /* ignore */ } }, [hc]);
  const [update, setUpdate] = useState<UpdateInfo | null>(null);
  const [updatePct, setUpdatePct] = useState<number | null>(null);
  const [updateHidden, setUpdateHidden] = useState(false);

  // Toast Notification
  const [toast, setToast] = useState(null);

  const showToast = (message) => {
    setToast(message);
    setTimeout(() => setToast(null), 3200);
  };

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('profit_profile', JSON.stringify(profile));
    } catch (e) {
      // Ignore storage quota errors
    }
  }, [profile]);

  useEffect(() => {
    try {
      localStorage.setItem('profit_weight_log', JSON.stringify(weightLog));
      localStorage.setItem('profit_activity', JSON.stringify(activityByDay));
    } catch (e) {
      // Ignore storage quota errors
    }
  }, [weightLog, activityByDay]);

  useEffect(() => {
    try {
      localStorage.setItem('profit_food_log', JSON.stringify(foodLog));
    } catch (e) {
      // Ignore storage quota errors
    }
  }, [foodLog]);

  // Calculate Daily Totals
  const todayLog = foodLog.filter((item: any) => (item.date || today) === today);
  const totals = todayLog.reduce(
    (acc: any, item: any) => ({
      calories: acc.calories + Number(item.calories || 0),
      protein: acc.protein + Number(item.protein || 0),
      carbs: acc.carbs + Number(item.carbs || 0),
      fats: acc.fats + Number(item.fats || 0)
    }),
    { calories: 0, protein: 0, carbs: 0, fats: 0 }
  );

  const remainingCalories = Math.max(0, profile.calorieTarget - totals.calories);
  const caloriePercent = Math.min(100, Math.round((totals.calories / profile.calorieTarget) * 100));
  const proteinPercent = Math.min(100, Math.round((totals.protein / profile.proteinTarget) * 100));
  const carbsPercent = Math.min(100, Math.round((totals.carbs / profile.carbsTarget) * 100));
  const fatsPercent = Math.min(100, Math.round((totals.fats / profile.fatsTarget) * 100));

  // Weight Progress Calculation
  const weightDiff = Math.abs(profile.currentWeight - profile.goalWeight).toFixed(1);
  const isLosing = profile.startWeight >= profile.goalWeight;
  const totalWeightChangeNeeded = Math.max(0.1, Math.abs(profile.startWeight - profile.goalWeight));
  const weightChangedSoFar = isLosing
    ? Math.max(0, profile.startWeight - profile.currentWeight)
    : Math.max(0, profile.currentWeight - profile.startWeight);
  const weightProgressPercent = Math.min(100, Math.max(8, Math.round((weightChangedSoFar / totalWeightChangeNeeded) * 100)));
  const estimatedWeeks = Math.max(1, Math.ceil(Number(weightDiff) / 0.5));

  // --- HANDLERS ---

  const handleSaveProfile = (e: any) => {
    e.preventDefault();
    const cw = parseFloat(tempCurrentWeight) || profile.currentWeight;
    setProfile((prev: any) => ({
      ...prev,
      startWeight: prev.setupDone ? prev.startWeight : cw,
      currentWeight: cw,
      goalWeight: parseFloat(tempGoalWeight) || prev.goalWeight,
      calorieTarget: parseInt(tempCalorieTarget, 10) || prev.calorieTarget,
      proteinTarget: parseInt(tempProteinTarget, 10) || prev.proteinTarget,
      setupDone: true
    }));
    setWeightLog((prev: any[]) => [...prev.filter((w) => w.date !== today), { date: today, kg: cw }].sort((a, b) => (a.date < b.date ? -1 : 1)));
    setShowWeightModal(false);
    showToast('Weight & macro targets updated!');
  };

  const openActivityModal = () => {
    setActForm({
      steps: activity.steps || '',
      activeCalories: activity.activeCalories || '',
      workoutMinutes: activity.workoutMinutes || '',
      avgHeartRate: activity.avgHeartRate || '',
      workoutName: activity.workoutName === EMPTY_ACTIVITY.workoutName ? '' : activity.workoutName
    });
    setShowActivityModal(true);
  };

  const handleSaveActivity = (e: any) => {
    e.preventDefault();
    setActivityByDay((prev: any) => ({
      ...prev,
      [today]: {
        steps: Number(actForm.steps) || 0,
        activeCalories: Number(actForm.activeCalories) || 0,
        workoutMinutes: Number(actForm.workoutMinutes) || 0,
        avgHeartRate: Number(actForm.avgHeartRate) || 0,
        workoutName: actForm.workoutName || EMPTY_ACTIVITY.workoutName
      }
    }));
    setShowActivityModal(false);
    showToast("Today's activity saved");
  };

  const syncHealth = async (userInitiated: boolean) => {
    setIsSyncing(true);
    let hcSteps = 0;
    let hcOk = false;
    let hcErr = '';
    try {
      const { activity: data, sources, week, granted } = await readToday(userInitiated);
      const day = todayKey();
      hcSteps = data.steps || 0;
      hcOk = true;
      setActivityByDay((prev: any) => ({ ...prev, [day]: { ...EMPTY_ACTIVITY, ...(prev[day] || {}), ...data } }));
      setHc({ connected: true, last: Date.now(), sources, week, granted });
    } catch (err: any) {
      hcErr = err?.message || 'Health Connect sync failed';
      if (/permission/i.test(hcErr)) setHc((p) => ({ ...p, connected: false }));
      try { const a = await Health.isAvailable(); setHcMissing(!a.available); } catch { /* ignore */ }
    }
    // Fallback: the phone's own step sensor (no other app needed).
    let phone: PhoneSteps = { steps: 0, state: 'unavailable' };
    if (hcSteps === 0 && (userInitiated || phoneOn)) {
      phone = await phoneSteps(userInitiated);
      if (phone.state === 'ok') {
        const day = todayKey();
        setPhoneOn(true);
        setPhoneLast(Date.now());
        if (phone.steps > 0) setActivityByDay((prev: any) => ({ ...prev, [day]: { ...EMPTY_ACTIVITY, ...(prev[day] || {}), steps: phone.steps } }));
      }
    }
    if (userInitiated) {
      if (hcSteps > 0) showToast('Steps synced from Health Connect ✓');
      else if (phone.state === 'ok') showToast(phone.steps > 0 ? 'Counting steps with this phone ✓' : 'Phone step counter is on. Walk a bit and check again.');
      else if (hcOk) { showToast('Health Connect connected ✓'); setShowHcHelp(true); }
      else { showToast(hcErr); setShowHcHelp(true); }
    }
    setIsSyncing(false);
  };

  // Android app: refresh silently on open and whenever the app returns to the foreground.
  useEffect(() => {
    if (!isNativeAndroid()) return;
    const refresh = () => { if (document.visibilityState === 'visible') syncHealth(false); };
    refresh();
    document.addEventListener('visibilitychange', refresh);
    return () => document.removeEventListener('visibilitychange', refresh);
  }, []);

  // Android app: look for a newer version on open and when returning to the app.
  useEffect(() => {
    if (!isNativeAndroid()) return;
    let last = 0;
    const look = async () => {
      if (document.visibilityState !== 'visible' || Date.now() - last < 30 * 60 * 1000) return;
      last = Date.now();
      const found = await checkForUpdate(pkg.version);
      if (found) setUpdate(found);
    };
    look();
    document.addEventListener('visibilitychange', look);
    return () => document.removeEventListener('visibilitychange', look);
  }, []);

  useEffect(() => { track('tab_view', { tab: String(activeTab) }); }, [activeTab]);

  const startUpdate = async () => {
    if (!update) return;
    setUpdatePct(0);
    const how = await installUpdate(update, setUpdatePct);
    setUpdatePct(null);
    showToast(how === 'installer'
      ? 'Tap Install on the Android screen. If it says "App not installed", uninstall ProFit AI once, then install again.'
      : 'Could not open the installer. Open the downloaded file from your browser and tap Install.');
  };

  const SRC: Record<string, RegExp> = {
    gfit: /fit|google/i,
    band: /noise|boat|mi\b|xiaomi|zepp|huami|amazfit|fitbit/i,
    samsung: /samsung|shealth/i,
    garmin: /garmin/i
  };
  const deviceOn = (id: string) => (id === 'hc' ? hc.connected : hc.connected && hc.sources.some((s) => SRC[id]?.test(s)));
  const deviceNote = (d: any) =>
    d.id === 'hc'
      ? hc.connected ? `Connected ✓ · last synced ${new Date(hc.last).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : d.status
      : deviceOn(d.id) ? 'Connected ✓ · sending data' : hc.connected ? 'No data from this app yet' : d.status;

  const handleSyncWearables = () => (isNativeAndroid() ? syncHealth(true) : openActivityModal());

  // Image Upload for AI Food Scanner
  const handleImageUpload = (file: any) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setScanError('Please upload a valid image file (JPG, PNG, WEBP).');
      return;
    }
    setScanError('');
    setScanResult(null);
    setUploadedMimeType(file.type);

    shrink(file, 800, 0.7)
      .then((dataUrl) => {
        setUploadedMimeType('image/jpeg');
        setUploadedImage(dataUrl);
        const base64 = dataUrl.split(',')[1];
        setUploadedBase64(base64);
        analyzeFoodWithGemini(base64, 'image/jpeg');
      })
      .catch(() => setScanError('Could not read that photo. Try another one.'));
  };

  const withAiConsent = (run: () => void) => {
    let ok = false;
    try { ok = localStorage.getItem('profit_ai_consent') === '1'; } catch { /* ignore */ }
    if (ok) return run();
    pendingAi.current = run;
    setAiConsentOpen(true);
  };

  // Built-in AI: the photo goes to the ProFit server function, which holds the Gemini key.
  const scanOnServer = async (base64Data: string, mimeType: string) => {
    setIsAnalyzing(true);
    setScanError('');
    try {
      const r = await callAI({ kind: 'scan', image: base64Data, mime: mimeType });
      setScanResult(r.result);
    } catch (err: any) {
      setScanError(err?.message || 'Could not analyze the photo.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Call Gemini Vision API to analyze food photo
  const analyzeFoodWithGemini = async (base64Data, mimeType) => {
    setIsAnalyzing(true);
    setScanError('');

    if (!aiKey) {
      setIsAnalyzing(false);
      withAiConsent(() => scanOnServer(base64Data, mimeType || 'image/jpeg'));
      return;
    }
    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(aiModel)}:generateContent`;

    const prompt = `Analyze this food image for a fitness and gym nutrition tracker app (like HealthifyMe). 
Identify every visible food item, estimate realistic portion sizes in grams or standard servings, and calculate total calories, protein (g), carbs (g), and fats (g). 
Also provide a brief 1-sentence gym nutrition tip about this meal.`;

    const payload = {
      contents: [
        {
          role: 'user',
          parts: [
            { text: prompt },
            {
              inlineData: {
                mimeType: mimeType || 'image/jpeg',
                data: base64Data
              }
            }
          ]
        }
      ],
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'OBJECT',
          properties: {
            mealTitle: { type: 'STRING' },
            totalCalories: { type: 'NUMBER' },
            totalProtein: { type: 'NUMBER' },
            totalCarbs: { type: 'NUMBER' },
            totalFats: { type: 'NUMBER' },
            gymTip: { type: 'STRING' },
            items: {
              type: 'ARRAY',
              items: {
                type: 'OBJECT',
                properties: {
                  name: { type: 'STRING' },
                  portion: { type: 'STRING' },
                  calories: { type: 'NUMBER' },
                  protein: { type: 'NUMBER' },
                  carbs: { type: 'NUMBER' },
                  fats: { type: 'NUMBER' }
                },
                required: ['name', 'portion', 'calories', 'protein', 'carbs', 'fats']
              }
            }
          },
          required: ['mealTitle', 'totalCalories', 'totalProtein', 'totalCarbs', 'totalFats', 'gymTip', 'items']
        }
      }
    };

    try {
      const result = await fetchWithBackoff(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': aiKey },
        body: JSON.stringify(payload)
      });

      const rawText = result?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) throw new Error('No analysis returned from AI.');
      const parsed = JSON.parse(rawText);
      setScanResult(parsed);
    } catch (err: any) {
      setScanError(`Could not analyze the photo: ${err?.message || 'unknown error'}. Check your API key/model in Settings, or pick a common meal below.`);
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Load Instant Sample Preset in Scanner
  const handleSelectPreset = (preset) => {
    setUploadedImage(null);
    setScanError('');
    setIsAnalyzing(true);
    setTimeout(() => {
      setScanResult({
        mealTitle: preset.title,
        totalCalories: preset.calories,
        totalProtein: preset.protein,
        totalCarbs: preset.carbs,
        totalFats: preset.fats,
        gymTip: `Great gym choice! Provides ${preset.protein}g of muscle-building protein (${Math.round(
          ((preset.protein * 4) / preset.calories) * 100
        )}% of total calories).`,
        items: preset.items
      });
      setIsAnalyzing(false);
    }, 550);
  };

  // Log Scanned Meal to Today
  const handleLogScannedMeal = () => {
    if (!scanResult) return;
    const newEntry = {
      id: Date.now().toString(),
      date: todayKey(),
      name: scanResult.mealTitle,
      mealType: selectedMealType,
      calories: Math.round(scanResult.totalCalories),
      protein: Math.round(scanResult.totalProtein),
      carbs: Math.round(scanResult.totalCarbs),
      fats: Math.round(scanResult.totalFats),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      source: 'AI Photo Scan'
    };
    setFoodLog((prev) => [newEntry, ...prev]);
    showToast(`Logged "${newEntry.name}" (+${newEntry.protein}g protein)`);
    setActiveTab('dashboard');
  };

  const logPantryMeal = (m: any) => {
    const entry = {
      id: Date.now().toString(),
      date: todayKey(),
      name: m.title,
      mealType: 'Meal',
      calories: Math.round(m.calories),
      protein: Math.round(m.protein),
      carbs: Math.round(m.carbs),
      fats: Math.round(m.fats),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      source: 'Pantry idea'
    };
    setFoodLog((prev: any[]) => [entry, ...prev]);
    showToast(`Logged "${entry.name}" (+${entry.protein}g protein)`);
  };

  // Manual Food Entry Submit
  // Older entries that were saved with only calories (0 protein, carbs, fat): fill them in from the food tables.
  const missingMacros = (e: any) => Number(e.calories) > 0 && !Number(e.protein) && !Number(e.carbs) && !Number(e.fats) && !e.fixTried;
  const repairFoodLog = async (useAI: boolean) => {
    const todo = foodLog.filter(missingMacros).slice(0, 10);
    if (!todo.length) return;
    setFoodLooking(true);
    const fixed: Record<string, any> = {};
    for (const e of todo) {
      const look = await autoFill(e.name, useAI);
      if (look && look.calories > 0) {
        const off = Math.abs(e.calories - look.calories) / look.calories;
        const k = off > 0.1 ? 1 : e.calories / look.calories;
        const r1 = (n: number) => Math.round(n * 10) / 10;
        fixed[e.id] = { calories: off > 0.1 ? look.calories : e.calories, protein: r1(look.protein * k), carbs: r1(look.carbs * k), fats: r1(look.fats * k), fiber: r1(look.fiber * k), source: look.source, fixTried: true };
      } else if (useAI) fixed[e.id] = { fixTried: true };
    }
    setFoodLooking(false);
    const n = Object.values(fixed).filter((x: any) => x.protein !== undefined).length;
    if (Object.keys(fixed).length) setFoodLog((prev) => prev.map((e) => (fixed[e.id] ? { ...e, ...fixed[e.id] } : e)));
    if (n) showToast(`Filled in nutrition for ${n} earlier meal${n === 1 ? '' : 's'}`);
    else if (useAI) showToast('Could not find nutrition for those meals. Delete and add them again.');
  };
  useEffect(() => { repairFoodLog(false); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const commitFood = (v: { name: string; mealType: string; calories: number; protein: number; carbs: number; fats: number; fiber: number; source: string }) => {
    const newEntry = {
      id: Date.now().toString(),
      date: todayKey(),
      ...v,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setFoodLog((prev) => [newEntry, ...prev]);
    setManualFood({ name: '', mealType: v.mealType, calories: '', protein: '', carbs: '', fats: '', fiber: '' });
    return newEntry;
  };

  const handleAddManualFood = async (e) => {
    e.preventDefault();
    const f = manualFood;
    const typed = (v: string) => v !== '' && v != null;
    if (!f.name.trim()) return;
    const num1 = (n: number) => Math.round(n * 10) / 10;
    let calories = Number(f.calories) || 0, protein = Number(f.protein) || 0, carbs = Number(f.carbs) || 0, fats = Number(f.fats) || 0, fiber = Number(f.fiber) || 0;
    const base = { name: f.name.trim(), mealType: f.mealType };
    const everything = typed(f.calories) && typed(f.protein) && typed(f.carbs) && typed(f.fats);
    setFoodLooking(true);
    const look = await autoFill(f.name);
    setFoodLooking(false);

    // 1) The person typed every number: only check them. Ask before changing anything.
    if (everything) {
      const reasons: string[] = [];
      let sug = { calories, protein, carbs, fats, fiber: typed(f.fiber) ? fiber : (look ? look.fiber : 0) };
      const est = 4 * protein + 4 * carbs + 9 * fats;
      if (calories > 0 && Math.abs(est - calories) / calories > 0.25 && Math.abs(est - calories) > 40) {
        reasons.push(`Your protein, carbs and fat add up to about ${Math.round(est)} kcal, but you entered ${calories} kcal.`);
        if (!look) sug = { ...sug, calories: Math.round(est) };
      }
      if (look && look.calories > 0) {
        const off = Math.abs(calories - look.calories) / look.calories;
        const pOff = Math.abs(protein - look.protein);
        if (off > 0.3 && Math.abs(calories - look.calories) > 50) reasons.push(`A typical ${base.name} is about ${look.calories} kcal (${look.source}), you entered ${calories} kcal.`);
        else if (pOff > 8 && pOff / Math.max(look.protein, 1) > 0.5) reasons.push(`A typical ${base.name} has about ${look.protein} g protein (${look.source}), you entered ${protein} g.`);
        if (reasons.length) sug = { calories: look.calories, protein: look.protein, carbs: look.carbs, fats: look.fats, fiber: look.fiber };
      }
      if (reasons.length) {
        setFoodCheck({ base, mine: { calories, protein, carbs, fats, fiber }, sug, reasons, source: look ? look.source : 'Manual' });
        return;
      }
      if (!typed(f.fiber) && look) fiber = look.fiber;
      const ent = commitFood({ ...base, calories, protein, carbs, fats, fiber, source: 'Manual' });
      showToast(`Added ${ent.name}: ${calories} kcal, ${protein}g protein`);
      return;
    }

    // 2) Something is blank: fill it in. If only calories were typed and they are far from the typical value, correct them.
    if (!look) {
      if (!typed(f.calories)) { showToast('Could not find this food. Please type the calories.'); return; }
      const ent = commitFood({ ...base, calories, protein, carbs, fats, fiber, source: 'Manual' });
      showToast(`Added ${ent.name}: ${calories} kcal. Could not find its protein, carbs and fat.`);
      return;
    }
    const noMacros = !typed(f.protein) && !typed(f.carbs) && !typed(f.fats);
    let note = `${look.source}: ${look.note}`;
    let k = 1;
    if (typed(f.calories) && noMacros && look.calories > 0) {
      const off = Math.abs(calories - look.calories) / look.calories;
      if (off > 0.1) {
        note = `Corrected ${calories} to ${look.calories} kcal (typical ${base.name}, ${look.source}).`;
        calories = look.calories;
      } else k = calories / look.calories;
    } else if (!typed(f.calories)) calories = look.calories;
    if (!typed(f.protein)) protein = num1(look.protein * k);
    if (!typed(f.carbs)) carbs = num1(look.carbs * k);
    if (!typed(f.fats)) fats = num1(look.fats * k);
    if (!typed(f.fiber)) fiber = num1(look.fiber * k);
    commitFood({ ...base, calories, protein, carbs, fats, fiber, source: look.source });
    showToast(`Added ${base.name}: ${calories} kcal, ${protein}g protein. ${note}`);
  };

  const handleDeleteFood = (id) => {
    setFoodLog((prev) => prev.filter((item) => item.id !== id));
    showToast('Meal removed from log');
  };

  // Log Recipe Directly to Food Log
  const handleLogRecipe = (recipe) => {
    const newEntry = {
      id: Date.now().toString(),
      date: todayKey(),
      name: recipe.title,
      mealType: 'Post-Workout',
      calories: recipe.calories,
      protein: recipe.protein,
      carbs: recipe.carbs,
      fats: recipe.fats,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      source: 'ProFit Kitchen'
    };
    setFoodLog((prev) => [newEntry, ...prev]);
    showToast(`Logged "${recipe.title}" (+${recipe.protein}g protein)!`);
  };

  // Filtered Gym Recipes
  const filteredRecipes = GYM_RECIPES.filter((r) => {
    const matchCat = recipeCategory === 'All' || r.category === recipeCategory || r.goal === recipeCategory;
    const matchPlay = activePlaylist === 'All' || r.playlist === activePlaylist;
    return matchCat && matchPlay;
  });

  const playlists = ['All', 'Indian Gym Meal Prep', '5-Min High Protein Snacks', 'Vegetarian Gym Gains', 'Pre & Post Workout Meals'];

  return (
    <div className="min-h-[100svh] bg-slate-950 text-slate-100 font-sans pb-24 md:pb-10">
      {/* Toast Banner */}
      {toast && (
        <div className="fixed top-4 right-4 z-50 bg-emerald-500 text-slate-950 font-semibold px-4 py-3 rounded-xl shadow-2xl flex items-center gap-2 animate-bounce">
          <CheckCircle2 className="w-5 h-5" />
          <span className="text-sm">{toast}</span>
        </div>
      )}

      {update && !updateHidden && (
        <div className="fixed bottom-20 md:bottom-4 inset-x-3 z-40 rounded-2xl shadow-2xl shadow-black/60 bg-emerald-400 text-slate-950 px-4 py-3 flex items-center gap-3">
          <div className="flex-1 text-sm">
            <p className="font-bold">New version {update.version} is ready</p>
            {update.notes && <p className="text-xs opacity-80">{update.notes}</p>}
            {updatePct !== null && <p className="text-xs font-semibold">Downloading… {updatePct}%</p>}
          </div>
          <button disabled={updatePct !== null} onClick={startUpdate} className="bg-slate-950 text-emerald-400 font-bold text-sm px-4 py-2 rounded-full disabled:opacity-60">Update</button>
          <button aria-label="Later" onClick={() => setUpdateHidden(true)} className="text-slate-950/70"><X className="w-5 h-5" /></button>
        </div>
      )}

      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-slate-950/90 backdrop-blur-md border-b border-slate-800/80">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-400 flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <Dumbbell className="w-6 h-6 text-slate-950" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-extrabold uppercase leading-none whitespace-nowrap text-white">Pro<span className="text-emerald-400">Fit</span> AI</h1>
                <span className="text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  Gym Edition
                </span>
              </div>
              <p className="text-xs text-slate-400 hidden sm:block">AI Calorie Scanner • Health Connect • High-Protein Kitchen</p>
            </div>
          </div>

          {/* Desktop Navigation Pills */}
          <nav className="hidden md:flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
            {[
              { id: 'dashboard', label: 'Dashboard', icon: Activity },
              { id: 'food', label: 'Food', icon: ChefHat },
              { id: 'macros', label: 'Macros', icon: Scale },
              { id: 'training', label: 'Training & Streak', icon: Dumbbell },
              { id: 'coach', label: 'AI Coach', icon: Sparkles }
            ].map((tab) => {
              const Icon = tab.icon;
              const active = tab.id === 'food' ? activeTab === 'scanner' || activeTab === 'kitchen' : activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id === 'food' ? foodSub : tab.id)}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-all ${
                    active
                      ? 'bg-emerald-500 text-slate-950 font-semibold shadow-md'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                </button>
              );
            })}
          </nav>

          <button
            onClick={() => setShowSettings(true)}
            className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800"
            title="Settings"
          >
            <SettingsIcon className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="max-w-6xl mx-auto px-4 pt-6">
        {/* ================= TAB 1: DASHBOARD ================= */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            {/* Steps & burn from steps */}
            {(() => {
              const steps = activity.steps || 0;
              const km = steps * 0.000762;
              const est = Math.round(0.57 * Number(profile.currentWeight || 70) * km);
              const burn = activity.activeCalories > 0 ? activity.activeCalories : est;
              const pct = Math.min(100, Math.round((steps / (profile.stepGoal || 10000)) * 100));
              return (
                <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-lg">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-base font-bold text-white flex items-center gap-2"><Footprints className="w-5 h-5 text-emerald-400" />Today's Steps</h3>
                    <button onClick={handleSyncWearables} disabled={isSyncing} className="flex items-center gap-1.5 bg-slate-800 text-white text-xs font-semibold px-3 py-1.5 rounded-full border border-slate-700">
                      <RefreshCw className={`w-3.5 h-3.5 text-emerald-400 ${isSyncing ? 'animate-spin' : ''}`} />
                      {isNativeAndroid() ? 'Sync' : 'Enter steps'}
                    </button>
                  </div>
                  <div className="flex items-end justify-between gap-3">
                    <div>
                      <p className="text-4xl font-extrabold text-white leading-none">{steps.toLocaleString()}</p>
                      <p className="text-xs text-slate-400 mt-1">{pct}% of {(profile.stepGoal || 10000).toLocaleString()} goal</p>
                    </div>
                    <div className="text-right text-sm">
                      <p className="text-orange-400 font-bold flex items-center justify-end gap-1"><Flame className="w-4 h-4" />{burn} kcal burned</p>
                      <p className="text-slate-400 text-xs">{km.toFixed(2)} km{activity.activeCalories > 0 ? '' : ' · estimated from steps'}</p>
                    </div>
                  </div>
                  <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden mt-3">
                    <div className="h-full bg-emerald-400 rounded-full transition-all duration-500" style={{ width: `${pct}%` }} />
                  </div>
                  {isNativeAndroid() && (
                    <p className="text-[11px] text-slate-400 mt-2">
                      {hc.connected || phoneOn
                        ? `${hc.connected && phoneOn ? 'Health Connect + phone step counter' : hc.connected ? 'Health Connect' : 'Phone step counter'} · synced ${new Date(Math.max(hc.last, phoneLast)).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.`
                        : 'Not connected yet.'}
                      {!phoneOn && <button onClick={() => syncHealth(true)} className="ml-1 text-emerald-400 underline">Count steps with this phone</button>}
                      {steps === 0 && <button onClick={() => setShowHcHelp(true)} className="ml-1 text-emerald-400 underline">Steps not showing?</button>}
                      <button onClick={() => setActiveTab('devices')} className="ml-2 text-emerald-400 underline">Devices</button>
                    </p>
                  )}
                </div>
              );
            })()}

            {/* Water */}
            {(() => {
              const goal = Math.max(6, Math.round((Number(profile.currentWeight) || 70) * 35 / 250));
              const n = water[today] || 0;
              const pct = Math.min(100, Math.round((n / goal) * 100));
              return (
                <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-base font-bold text-white flex items-center gap-2"><Droplets className="w-5 h-5 text-sky-400" />Water</h3>
                      <p className="text-xs text-slate-400 mt-0.5">{n} of {goal} glasses · {(n * 0.25).toFixed(2).replace(/\.?0+$/, '')} L</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button aria-label="Remove a glass" onClick={() => setWater((w) => ({ ...w, [today]: Math.max(0, (w[today] || 0) - 1) }))} className="w-9 h-9 rounded-xl bg-slate-800 text-white font-bold">−</button>
                      <button onClick={() => setWater((w) => ({ ...w, [today]: (w[today] || 0) + 1 }))} className="h-9 px-4 rounded-xl bg-sky-500 text-slate-950 font-bold text-sm">+ Glass</button>
                    </div>
                  </div>
                  <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden mt-3"><div className="h-full bg-sky-400 rounded-full transition-all" style={{ width: `${pct}%` }} /></div>
                </div>
              );
            })()}

            {/* Calorie and protein ring */}
            <div className="grid grid-cols-1 gap-6">
              {/* Daily Calorie & Macro Card */}
              <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xl">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                  <div>
                    <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                      <Flame className="w-5 h-5 text-emerald-400" />
                      Today's Nutrition & Protein Target
                    </h2>
                    <p className="text-xs text-slate-400">Hit your daily protein goal to maximize muscle protein synthesis</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setActiveTab('scanner')}
                      className="flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs px-3.5 py-2 rounded-xl shadow-lg shadow-emerald-500/20 transition"
                    >
                      <Camera className="w-4 h-4" />
                      Snap Food
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
                  {/* SVG Circular Calorie Progress Ring */}
                  <div className="sm:col-span-5 flex flex-col items-center justify-center relative">
                    <div className="relative w-44 h-44 flex items-center justify-center">
                      <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
                        <circle
                          cx="60"
                          cy="60"
                          r="50"
                          fill="none"
                          stroke="#1D2028"
                          strokeWidth="10"
                        />
                        <circle
                          cx="60"
                          cy="60"
                          r="50"
                          fill="none"
                          stroke="#C8FF00"
                          strokeWidth="10"
                          strokeLinecap="round"
                          strokeDasharray={314}
                          strokeDashoffset={314 - (314 * caloriePercent) / 100}
                          className="transition-all duration-700"
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                        <span className="text-2xl font-extrabold text-white">{remainingCalories}</span>
                        <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">kcal left</span>
                        <span className="text-[11px] text-emerald-400 mt-0.5 font-medium">
                          {totals.calories} / {profile.calorieTarget}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Macro Breakdown Bars (Protein Highlighted) */}
                  <div className="sm:col-span-7 space-y-4">
                    {/* Protein Bar */}
                    <div className="bg-slate-950/70 p-3.5 rounded-xl border border-emerald-500/30">
                      <div className="flex justify-between items-center mb-1.5">
                        <span className="text-sm font-bold text-emerald-400 flex items-center gap-1.5">
                          <Dumbbell className="w-4 h-4" /> Protein (Gym Priority)
                        </span>
                        <span className="text-sm font-bold text-white">
                          {totals.protein}g <span className="text-slate-400 font-normal">/ {profile.proteinTarget}g</span>
                        </span>
                      </div>
                      <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-emerald-400 rounded-full transition-all duration-500"
                          style={{ width: `${proteinPercent}%` }}
                        />
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1.5">
                        {totals.protein >= profile.proteinTarget
                          ? 'Daily muscle-building protein target smashed!'
                          : `${profile.proteinTarget - totals.protein}g protein remaining today`}
                      </p>
                    </div>

                    {/* Carbs & Fats Grid */}
                    <div className="grid grid-cols-2 gap-3">
                      <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800">
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-sky-400 font-semibold">Carbs</span>
                          <span className="text-slate-300 font-medium">
                            {totals.carbs}/{profile.carbsTarget}g
                          </span>
                        </div>
                        <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-sky-400 rounded-full transition-all duration-500"
                            style={{ width: `${carbsPercent}%` }}
                          />
                        </div>
                      </div>

                      <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800">
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-amber-400 font-semibold">Healthy Fats</span>
                          <span className="text-slate-300 font-medium">
                            {totals.fats}/{profile.fatsTarget}g
                          </span>
                        </div>
                        <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-amber-400 rounded-full transition-all duration-500"
                            style={{ width: `${fatsPercent}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

            </div>

            {/* Today's Food Log + Quick Manual Add */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Logged Meals List */}
              <div className="lg:col-span-2 bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-lg">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <Utensils className="w-5 h-5 text-emerald-400" />
                    Today's Food Intake ({todayLog.length} meals)
                  </h3>
                  <button
                    onClick={() => setActiveTab('scanner')}
                    className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 flex items-center gap-1"
                  >
                    <Camera className="w-3.5 h-3.5" /> Scan Meal Photo
                  </button>
                </div>
                {foodLog.some(missingMacros) && (
                  <button
                    onClick={() => repairFoodLog(true)}
                    disabled={foodLooking}
                    className="w-full mb-3 bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-semibold py-2 rounded-xl text-xs disabled:opacity-60"
                  >
                    {foodLooking ? 'Looking up nutrition…' : 'Some meals have no protein, carbs or fat. Tap to fill them in'}
                  </button>
                )}

                {todayLog.length === 0 ? (
                  <div className="text-center py-10 bg-slate-950/50 rounded-xl border border-dashed border-slate-800">
                    <p className="text-slate-400 text-sm">No meals logged yet today.</p>
                    <button
                      onClick={() => setActiveTab('scanner')}
                      className="mt-3 bg-emerald-500 text-slate-950 font-bold text-xs px-4 py-2 rounded-lg"
                    >
                      Scan Your First Meal
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {todayLog.map((item: any) => (
                      <div
                        key={item.id}
                        className="bg-slate-950/80 border border-slate-800 hover:border-slate-700 p-3.5 rounded-xl flex items-center justify-between gap-3 transition"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400">
                              {item.mealType}
                            </span>
                            <span className="text-[11px] text-slate-500">{item.time}</span>
                            <span className="text-[10px] text-slate-400 bg-slate-900 px-1.5 py-0.5 rounded border border-slate-800">
                              {item.source}
                            </span>
                          </div>
                          <p className="text-sm font-semibold text-white truncate">{item.name}</p>
                          <div className="flex items-center gap-3 text-xs text-slate-400 mt-1">
                            <span className="text-white font-bold">{item.calories} kcal</span>
                            <span className="text-emerald-400 font-semibold">{item.protein}g P</span>
                            <span>{item.carbs}g C</span>
                            <span>{item.fats}g F</span>
                            {item.fiber > 0 && <span>{item.fiber}g fibre</span>}
                          </div>
                        </div>

                        <button
                          onClick={() => handleDeleteFood(item.id)}
                          className="p-2 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition"
                          title="Delete entry"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Manual Calorie & Food Entry Form */}
              <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-lg">
                <h3 className="text-base font-bold text-white flex items-center gap-2 mb-1">
                  <Plus className="w-5 h-5 text-emerald-400" />
                  Manual Food & Calorie Entry
                </h3>
                <p className="text-xs text-slate-400 mb-4">Type a food name and tap Add. Calories, protein, carbs, fat and fibre fill in by themselves. Numbers you type are kept.</p>

                <form onSubmit={handleAddManualFood} className="space-y-3">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Food / Meal Name *</label>
                    <FoodPicker
                      name={manualFood.name}
                      onName={(v) => setManualFood((m) => ({ ...m, name: v }))}
                      onFill={(x) => setManualFood((m) => ({ ...m, ...x }))}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Meal Slot</label>
                      <select
                        value={manualFood.mealType}
                        onChange={(e) => setManualFood({ ...manualFood, mealType: e.target.value })}
                        className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-2.5 py-2 text-sm text-white outline-none"
                      >
                        <option>Breakfast</option>
                        <option>Lunch</option>
                        <option>Pre-Workout</option>
                        <option>Post-Workout</option>
                        <option>Dinner</option>
                        <option>High-Protein Snack</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Calories (kcal)</label>
                      <input
                        type="number"
                        min="1"
                        placeholder="auto"
                        value={manualFood.calories}
                        onChange={(e) => setManualFood({ ...manualFood, calories: e.target.value })}
                        className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-sm text-white outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-2">
                    <div>
                      <label className="block text-[11px] text-emerald-400 font-semibold mb-1">Protein (g)</label>
                      <input
                        type="number"
                        min="0"
                        placeholder="30"
                        value={manualFood.protein}
                        onChange={(e) => setManualFood({ ...manualFood, protein: e.target.value })}
                        className="w-full bg-slate-950 border border-emerald-500/30 focus:border-emerald-500 rounded-xl px-2.5 py-2 text-sm text-white outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Carbs (g)</label>
                      <input
                        type="number"
                        min="0"
                        placeholder="25"
                        value={manualFood.carbs}
                        onChange={(e) => setManualFood({ ...manualFood, carbs: e.target.value })}
                        className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-2.5 py-2 text-sm text-white outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Fats (g)</label>
                      <input
                        type="number"
                        min="0"
                        placeholder="8"
                        value={manualFood.fats}
                        onChange={(e) => setManualFood({ ...manualFood, fats: e.target.value })}
                        className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-2.5 py-2 text-sm text-white outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Fibre (g)</label>
                      <input
                        type="number"
                        min="0"
                        placeholder="3"
                        value={manualFood.fiber}
                        onChange={(e) => setManualFood({ ...manualFood, fiber: e.target.value })}
                        className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-2.5 py-2 text-sm text-white outline-none"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={foodLooking}
                    className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-bold py-2.5 rounded-xl text-sm shadow-lg shadow-emerald-500/20 transition mt-2"
                  >
                    {foodLooking ? 'Looking up nutrition…' : '+ Add to Daily Log'}
                  </button>
                </form>
              </div>
            </div>

            <button onClick={() => { setShowProgress(true); track('report_opened'); }} className="w-full flex items-center justify-between gap-3 bg-slate-900/90 border border-slate-800 hover:border-emerald-500/60 rounded-2xl p-4 text-left transition">
              <span>
                <span className="block text-base font-bold text-white">Weekly and monthly report</span>
                <span className="block text-xs text-slate-400">Charts of protein, calories, steps and workouts, plus what to improve next.</span>
              </span>
              <TrendingUp className="w-6 h-6 text-emerald-400 shrink-0" />
            </button>

            <button onClick={() => setShowMoreHome((v) => !v)} className="w-full text-xs font-semibold text-slate-300 bg-slate-900/60 border border-slate-800 rounded-xl py-2.5">
              {showMoreHome ? 'Hide extra cards' : 'More: weight goal, activity and band sync'}
            </button>
            {showMoreHome && (
              <div className="space-y-6">
              {/* Weight & Goal Weight Tracker Card */}
              <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xl flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                      <Scale className="w-5 h-5 text-teal-400" />
                      Weight Progress
                    </h2>
                    <button
                      onClick={() => {
                        setTempCurrentWeight(profile.currentWeight);
                        setTempGoalWeight(profile.goalWeight);
                        setTempCalorieTarget(profile.calorieTarget);
                        setTempProteinTarget(profile.proteinTarget);
                        setShowWeightModal(true);
                      }}
                      className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 bg-emerald-500/10 px-3 py-1.5 rounded-lg border border-emerald-500/20"
                    >
                      Update Weight
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-3 my-4">
                    <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800">
                      <p className="text-[11px] uppercase tracking-wider text-slate-400">Current Weight</p>
                      <p className="text-2xl font-extrabold text-white mt-0.5">
                        {profile.currentWeight} <span className="text-xs font-normal text-slate-400">kg</span>
                      </p>
                    </div>
                    <div className="bg-slate-950 p-3.5 rounded-xl border border-emerald-500/30">
                      <p className="text-[11px] uppercase tracking-wider text-emerald-400">Goal Weight</p>
                      <p className="text-2xl font-extrabold text-emerald-400 mt-0.5">
                        {profile.goalWeight} <span className="text-xs font-normal text-slate-400">kg</span>
                      </p>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="mt-2">
                    <div className="flex justify-between text-xs text-slate-400 mb-1.5">
                      <span>Start: {profile.startWeight} kg</span>
                      <span className="text-white font-semibold">{weightDiff} kg to go</span>
                    </div>
                    <div className="w-full h-3 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-400 rounded-full transition-all duration-500"
                        style={{ width: `${weightProgressPercent}%` }}
                      />
                    </div>
                  </div>
                </div>

                {weightLog.length > 1 && (() => {
                  const pts = weightLog.slice(-20);
                  const vals = pts.map((w: any) => w.kg);
                  const mn = Math.min(...vals, profile.goalWeight) - 0.5;
                  const mx = Math.max(...vals, profile.goalWeight) + 0.5;
                  const X = (i: number) => 4 + (i * 192) / (pts.length - 1);
                  const Y = (v: number) => 56 - ((v - mn) / (mx - mn)) * 52;
                  return (
                    <svg viewBox="0 0 200 60" className="w-full h-14 mt-4">
                      <line x1="4" x2="196" y1={Y(profile.goalWeight)} y2={Y(profile.goalWeight)} stroke="#FF7A1A" strokeDasharray="4 3" strokeWidth="1" />
                      <polyline fill="none" stroke="#C8FF00" strokeWidth="2" points={pts.map((w: any, i: number) => `${X(i)},${Y(w.kg)}`).join(' ')} />
                    </svg>
                  );
                })()}

                <div className="mt-5 pt-4 border-t border-slate-800 flex items-center justify-between text-xs">
                  <span className="text-slate-400 flex items-center gap-1.5">
                    {isLosing ? <TrendingDown className="w-4 h-4 text-emerald-400" /> : <TrendingUp className="w-4 h-4 text-emerald-400" />}
                    Est. Timeline (~0.5 kg/wk)
                  </span>
                  <span className="font-bold text-white bg-slate-800 px-2.5 py-1 rounded-md">
                    ~{estimatedWeeks} Weeks
                  </span>
                </div>
              </div>
            {/* Daily Activity & Health Connect Sync Strip */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-lg">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400">
                    <Watch className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-white">Daily Activity & Fitness Band Sync</h3>
                    <p className="text-xs text-slate-400">
                      Enter totals from your band app. Automatic <span className="text-emerald-400 font-medium">Health Connect</span> sync works in the Android app.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleSyncWearables}
                    disabled={isSyncing}
                    className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold px-3.5 py-2 rounded-xl border border-slate-700 transition"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 text-emerald-400 ${isSyncing ? 'animate-spin' : ''}`} />
                    Enter Today's Activity
                  </button>
                  <button
                    onClick={() => setActiveTab('devices')}
                    className="text-xs text-emerald-400 hover:underline px-2 py-1 font-medium"
                  >
                    Manage Bands
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-slate-950/80 p-3.5 rounded-xl border border-slate-800/90">
                  <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
                    <span>Daily Steps</span>
                    <Footprints className="w-4 h-4 text-emerald-400" />
                  </div>
                  <p className="text-xl font-extrabold text-white">{activity.steps.toLocaleString()}</p>
                  <p className="text-[11px] text-emerald-400 mt-0.5">
                    {Math.round((activity.steps / profile.stepGoal) * 100)}% of {profile.stepGoal.toLocaleString()} goal
                  </p>
                </div>

                <div className="bg-slate-950/80 p-3.5 rounded-xl border border-slate-800/90">
                  <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
                    <span>Active Burn</span>
                    <Flame className="w-4 h-4 text-orange-400" />
                  </div>
                  <p className="text-xl font-extrabold text-white">{activity.activeCalories} kcal</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">From Watch + Gym</p>
                </div>

                <div className="bg-slate-950/80 p-3.5 rounded-xl border border-slate-800/90">
                  <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
                    <span>Gym Session</span>
                    <Dumbbell className="w-4 h-4 text-sky-400" />
                  </div>
                  <p className="text-xl font-extrabold text-white">{activity.workoutMinutes} mins</p>
                  <p className="text-[11px] text-sky-400 truncate mt-0.5">{activity.workoutName}</p>
                </div>

                <div className="bg-slate-950/80 p-3.5 rounded-xl border border-slate-800/90">
                  <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
                    <span>Avg Workout HR</span>
                    <Heart className="w-4 h-4 text-rose-400" />
                  </div>
                  <p className="text-xl font-extrabold text-white">{activity.avgHeartRate} bpm</p>
                  <p className="text-[11px] text-rose-400 mt-0.5">Fat Burn / Hypertrophy Zone</p>
                </div>
              </div>
            </div>

              </div>
            )}
          </div>
        )}

        {/* ================= TAB 2: AI FOOD PHOTO SCANNER ================= */}
        {(activeTab === 'scanner' || activeTab === 'kitchen') && foodSwitch}
        {activeTab === 'scanner' && (
          <div className="space-y-6">
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xl">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20">
                    Powered by Gemini Vision AI
                  </span>
                  <h2 className="text-xl font-bold text-white mt-2">Snap or Upload Your Meal Photo</h2>
                  <p className="text-xs sm:text-sm text-slate-400">
                    Upload any plate photo (Indian thali, chicken bowl, protein shake, snacks) to auto-detect items, calories, and protein.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Left: Upload Zone & Sample Presets */}
                <div className="lg:col-span-5 space-y-4">
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (e.dataTransfer.files?.[0]) handleImageUpload(e.dataTransfer.files[0]);
                    }}
                    className="cursor-pointer border-2 border-dashed border-emerald-500/40 hover:border-emerald-400 bg-slate-950/70 rounded-2xl p-6 text-center transition flex flex-col items-center justify-center min-h-[220px]"
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      capture="environment"
                      className="hidden"
                      onChange={(e) => handleImageUpload(e.target.files?.[0])}
                    />

                    {uploadedImage ? (
                      <div className="space-y-3 w-full">
                        <img
                          src={uploadedImage}
                          alt="Uploaded meal"
                          className="w-full h-44 object-cover rounded-xl border border-slate-700"
                        />
                        <p className="text-xs text-emerald-400 font-medium">Tap to upload a different meal photo</p>
                      </div>
                    ) : (
                      <>
                        <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center mb-3">
                          <Camera className="w-7 h-7" />
                        </div>
                        <p className="text-sm font-bold text-white">Tap to Take Photo or Upload Image</p>
                        <p className="text-xs text-slate-400 mt-1">Supports JPG, PNG, WEBP • Works on phone camera</p>
                      </>
                    )}
                  </div>

                  {/* Instant 1-Click Sample Meals for Testing */}
                  <div>
                    <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2.5">
                      Or pick a common gym meal:
                    </p>
                    <div className="space-y-2">
                      {SAMPLE_MEAL_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          onClick={() => handleSelectPreset(preset)}
                          className="w-full text-left bg-slate-950 hover:bg-slate-800/80 border border-slate-800 hover:border-emerald-500/40 p-3 rounded-xl flex items-center justify-between transition"
                        >
                          <div>
                            <p className="text-xs font-bold text-white">{preset.title}</p>
                            <p className="text-[11px] text-slate-400">
                              {preset.calories} kcal • <span className="text-emerald-400 font-semibold">{preset.protein}g Protein</span>
                            </p>
                          </div>
                          <span className="text-[11px] bg-slate-900 text-emerald-400 px-2.5 py-1 rounded-lg font-semibold">
                            Select
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right: AI Analysis Breakdown & One-Tap Log */}
                <div className="lg:col-span-7 bg-slate-950/90 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between min-h-[340px]">
                  {isAnalyzing ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-center py-12">
                      <Loader2 className="w-10 h-10 text-emerald-400 animate-spin mb-3" />
                      <p className="text-base font-bold text-white">Scanning food items & portion macros...</p>
                      <p className="text-xs text-slate-400 mt-1">Gemini Vision is calculating protein, carbs, fats & total calories</p>
                    </div>
                  ) : scanError ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-center py-10">
                      <p className="text-sm text-rose-400 font-medium mb-3">{scanError}</p>
                    </div>
                  ) : scanResult ? (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-800 pb-3">
                        <div>
                          <span className="text-[11px] text-emerald-400 font-bold uppercase">AI Meal Breakdown</span>
                          <h3 className="text-lg font-bold text-white">{scanResult.mealTitle}</h3>
                        </div>
                        <div className="text-right">
                          <span className="text-2xl font-extrabold text-white">{Math.round(scanResult.totalCalories)}</span>
                          <span className="text-xs text-slate-400 ml-1">kcal</span>
                        </div>
                      </div>

                      {/* Macro Summary Pills */}
                      <div className="grid grid-cols-3 gap-3">
                        <div className="bg-emerald-500/10 border border-emerald-500/30 p-3 rounded-xl text-center">
                          <p className="text-[11px] text-emerald-400 font-semibold">Protein</p>
                          <p className="text-lg font-extrabold text-white">{Math.round(scanResult.totalProtein)}g</p>
                        </div>
                        <div className="bg-slate-900 border border-slate-800 p-3 rounded-xl text-center">
                          <p className="text-[11px] text-sky-400 font-semibold">Carbs</p>
                          <p className="text-lg font-extrabold text-white">{Math.round(scanResult.totalCarbs)}g</p>
                        </div>
                        <div className="bg-slate-900 border border-slate-800 p-3 rounded-xl text-center">
                          <p className="text-[11px] text-amber-400 font-semibold">Fats</p>
                          <p className="text-lg font-extrabold text-white">{Math.round(scanResult.totalFats)}g</p>
                        </div>
                      </div>

                      {/* Detected Individual Items */}
                      <div>
                        <p className="text-xs font-semibold text-slate-400 mb-2">Detected Ingredients & Portions:</p>
                        <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                          {scanResult.items?.map((foodItem, idx) => (
                            <div
                              key={idx}
                              className="bg-slate-900/90 border border-slate-800 px-3 py-2 rounded-xl flex items-center justify-between text-xs"
                            >
                              <div>
                                <p className="font-semibold text-white">{foodItem.name}</p>
                                <p className="text-slate-400 text-[11px]">{foodItem.portion}</p>
                              </div>
                              <div className="text-right">
                                <p className="font-bold text-white">{Math.round(foodItem.calories)} kcal</p>
                                <p className="text-emerald-400 text-[11px] font-semibold">{Math.round(foodItem.protein)}g P</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Gym Coach Tip */}
                      {scanResult.gymTip && (
                        <div className="bg-slate-900 border-l-4 border-emerald-500 p-3 rounded-r-xl text-xs text-slate-300">
                          <span className="font-bold text-emerald-400">Coach Tip: </span>
                          {scanResult.gymTip}
                        </div>
                      )}

                      {/* Log Action Bar */}
                      <div className="pt-2 flex flex-wrap items-center gap-3">
                        <select
                          value={selectedMealType}
                          onChange={(e) => setSelectedMealType(e.target.value)}
                          className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 text-xs font-semibold text-white outline-none"
                        >
                          <option>Breakfast</option>
                          <option>Lunch</option>
                          <option>Pre-Workout</option>
                          <option>Post-Workout</option>
                          <option>Dinner</option>
                          <option>Snack</option>
                        </select>
                        <button
                          onClick={handleLogScannedMeal}
                          className="flex-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold py-2.5 px-4 rounded-xl text-sm shadow-lg shadow-emerald-500/20 transition flex items-center justify-center gap-2"
                        >
                          <Check className="w-4 h-4" />
                          Log Meal to Today
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-center py-12 px-4">
                      <Sparkles className="w-10 h-10 text-emerald-400/70 mb-3" />
                      <h3 className="text-base font-bold text-white">Ready to Analyze Your Plate</h3>
                      <p className="text-xs text-slate-400 max-w-sm mt-1">
                        Upload a photo of your food on the left, or pick one of the common gym meals.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 3: GYM-ONLY HIGH-PROTEIN KITCHEN & PLAYLISTS ================= */}
        {activeTab === 'kitchen' && (
          <div className="space-y-6">
            <MealPlan
              diet={readLS('profit_macro_prefs', {}).diet || 'nonveg'}
              proteinTarget={profile.proteinTarget}
              withConsent={withAiConsent}
              onLog={logPantryMeal}
              notify={showToast}
            />
            <Pantry
              diet={readLS('profit_macro_prefs', {}).diet || 'nonveg'}
              proteinLeft={Math.max(0, profile.proteinTarget - totals.protein)}
              withConsent={withAiConsent}
              onLog={logPantryMeal}
            />
            {/* Header & Playlist Filter */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xl">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20">
                    100% Gym & Fitness Curated • Zero Junk
                  </span>
                  <h2 className="text-xl font-bold text-white mt-2">High-Protein Cooking Playlists & Gym Snacks</h2>
                  <p className="text-xs sm:text-sm text-slate-400">
                    Every recipe has a high protein-to-calorie ratio (&gt;24g–48g protein) with oil-free/air-fryer cooking methods.
                  </p>
                </div>

                {/* Category Filter Pills */}
                <div className="flex flex-wrap gap-1.5">
                  {['All', 'High Protein >30g', 'Quick Snacks >15g', 'Fat Loss', 'Lean Bulk'].map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setRecipeCategory(cat)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                        recipeCategory === cat
                          ? 'bg-emerald-500 text-slate-950'
                          : 'bg-slate-950 text-slate-300 border border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Cooking Playlists Horizontal Selector */}
              <div className="flex items-center gap-2 overflow-x-auto pb-2">
                <span className="text-xs font-semibold text-slate-400 whitespace-nowrap flex items-center gap-1">
                  <Play className="w-3.5 h-3.5 text-emerald-400" /> Playlists:
                </span>
                {playlists.map((pl) => (
                  <button
                    key={pl}
                    onClick={() => setActivePlaylist(pl)}
                    className={`whitespace-nowrap px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                      activePlaylist === pl
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : 'bg-slate-950 text-slate-400 border border-slate-800 hover:text-white'
                    }`}
                  >
                    {pl}
                  </button>
                ))}
              </div>
            </div>

            {/* Two-Column Interactive Video Cooking Player + Recipe Cards */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left 7 Cols: Recipe & Snack Grid */}
              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {filteredRecipes.map((recipe) => {
                  const isSelected = selectedRecipe?.id === recipe.id;
                  return (
                    <div
                      key={recipe.id}
                      onClick={() => {
                        setSelectedRecipe(recipe);
                      }}
                      className={`cursor-pointer rounded-2xl p-4 border transition flex flex-col justify-between ${
                        isSelected
                          ? 'bg-slate-900 border-emerald-500 shadow-lg shadow-emerald-500/10'
                          : 'bg-slate-900/70 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400">
                            {recipe.goal}
                          </span>
                        </div>
                        <h3 className="text-sm font-bold text-white leading-snug mb-1">{recipe.title}</h3>
                        <p className="text-[11px] text-slate-400 mb-3">{recipe.method}</p>
                      </div>

                      <div>
                        <div className="flex items-center justify-between bg-slate-950 px-3 py-2 rounded-xl border border-slate-800/80 mb-3">
                          <div>
                            <span className="text-xs font-extrabold text-emerald-400">{recipe.protein}g Protein</span>
                            <span className="text-[11px] text-slate-500 mx-1.5">•</span>
                            <span className="text-xs font-semibold text-white">{recipe.calories} kcal</span>
                          </div>
                          <a
                            href={`https://www.youtube.com/results?search_query=${encodeURIComponent(recipe.title.replace(/\(.*?\)/g, '') + ' recipe')}`}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="text-[11px] text-emerald-400 font-semibold flex items-center gap-0.5"
                          >
                            Watch <Play className="w-3 h-3 fill-current" />
                          </a>
                        </div>

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleLogRecipe(recipe);
                          }}
                          className="w-full py-2 rounded-xl bg-slate-800 hover:bg-emerald-500 hover:text-slate-950 text-white text-xs font-semibold transition"
                        >
                          + Log Meal ({recipe.protein}g P)
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Right 5 Cols: Interactive Cooking Guide & Step-by-Step Method */}
              {selectedRecipe && (
                <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl h-fit sticky top-20">
                  {/* Recipe video link */}
                  <div className="relative rounded-xl overflow-hidden bg-gradient-to-br from-slate-950 via-emerald-950/40 to-slate-950 border border-slate-800 p-5 mb-4">
                    <div className="text-[11px] text-emerald-400 font-semibold mb-2">PLAYLIST: {selectedRecipe.playlist.toUpperCase()}</div>
                    <h3 className="text-base font-bold text-white mb-4">{selectedRecipe.title}</h3>
                    <a
                      href={`https://www.youtube.com/results?search_query=${encodeURIComponent(selectedRecipe.title.replace(/\(.*?\)/g, '') + ' recipe')}`}
                      target="_blank"
                      rel="noreferrer"
                      className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 shadow-lg transition"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      Watch videos on YouTube
                    </a>
                  </div>

                  {/* Macro Pill Bar */}
                  <div className="grid grid-cols-4 gap-2 mb-4 text-center">
                    <div className="bg-slate-950 p-2 rounded-xl border border-slate-800">
                      <p className="text-[10px] text-slate-400">Calories</p>
                      <p className="text-xs font-bold text-white">{selectedRecipe.calories}</p>
                    </div>
                    <div className="bg-emerald-500/10 p-2 rounded-xl border border-emerald-500/30">
                      <p className="text-[10px] text-emerald-400 font-semibold">Protein</p>
                      <p className="text-xs font-extrabold text-emerald-400">{selectedRecipe.protein}g</p>
                    </div>
                    <div className="bg-slate-950 p-2 rounded-xl border border-slate-800">
                      <p className="text-[10px] text-slate-400">Carbs</p>
                      <p className="text-xs font-bold text-white">{selectedRecipe.carbs}g</p>
                    </div>
                    <div className="bg-slate-950 p-2 rounded-xl border border-slate-800">
                      <p className="text-[10px] text-slate-400">Fats</p>
                      <p className="text-xs font-bold text-white">{selectedRecipe.fats}g</p>
                    </div>
                  </div>

                  {/* Step-by-Step Cooking Instructions */}
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                      Clean Cooking Method ({selectedRecipe.method})
                    </h4>
                    <ol className="space-y-2.5">
                      {selectedRecipe.steps.map((step, i) => (
                        <li key={i} className="flex items-start gap-2.5 text-xs text-slate-300 bg-slate-950/70 p-2.5 rounded-xl border border-slate-800/80">
                          <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 font-bold flex items-center justify-center shrink-0 text-[11px]">
                            {i + 1}
                          </span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================= TAB: DEVICES (Health Connect) ================= */}
        {activeTab === 'devices' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left 6 Cols: Health Connect & Wearable Sync Manager */}
            <div className="lg:col-span-12 max-w-3xl bg-slate-900/90 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xl">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-lg font-bold text-white flex items-center gap-2">
                    <Watch className="w-5 h-5 text-emerald-400" />
                    Wearables & Health Connect Hub
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Google Fit, Noise, boAt, Mi Band, Samsung and Garmin all write into Android Health Connect. The Android app syncs from it automatically; on the web, enter your totals.
                  </p>
                </div>
                <button
                  onClick={handleSyncWearables}
                  className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs px-3 py-2 rounded-xl flex items-center gap-1.5"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                  {isNativeAndroid() ? 'Sync Now' : 'Enter Activity'}
                </button>
              </div>

              <div className="space-y-3">
                {wearables.map((device) => (
                  <div
                    key={device.id}
                    className="bg-slate-950/90 border border-slate-800 p-3.5 rounded-xl flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-bold text-white">{device.name}</p>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300">{device.type}</span>
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {deviceNote(device)}
                      </p>
                    </div>
                    <button
                      onClick={() => (device.id === 'hc' && hc.connected ? syncHealth(true) : setShowConnectModal(true))}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold ${deviceOn(device.id) ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
                    >
                      {deviceOn(device.id) ? 'Connected ✓' : 'Connect'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
        {activeTab === 'macros' && <Macros profile={profile} setProfile={setProfile} totals={totals} notify={showToast} withConsent={withAiConsent} />}
        {activeTab === 'training' && <Training notify={showToast} diet={readLS('profit_macro_prefs', {}).diet || 'nonveg'} withConsent={withAiConsent} />}
        {activeTab === 'coach' && (
          <Coach
            withConsent={withAiConsent}
            facts={{
              calorieTarget: profile.calorieTarget, proteinTargetG: profile.proteinTarget,
              caloriesEatenToday: totals.calories, proteinEatenTodayG: totals.protein,
              currentWeightKg: profile.currentWeight, goalWeightKg: profile.goalWeight, stepsToday: activity.steps,
              recentDaysNote: 'recentDays is the user\'s real logged history for the last 7 days, newest last. Use it to answer about yesterday, last week or trends. logged:false means nothing was logged that day.',
              recentDays: Array.from({ length: 7 }, (_, k) => {
                const dt = new Date(Date.now() - (6 - k) * 86400000);
                const date = new Date(dt.getTime() - dt.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
                const meals = foodLog.filter((f: any) => (f.date || '') === date);
                const done = (readLS('profit_train_days', {})[date]?.items || []).filter((i: any) => i.done).length;
                return {
                  date, logged: meals.length > 0,
                  calories: Math.round(meals.reduce((a: number, f: any) => a + (Number(f.calories) || 0), 0)),
                  proteinG: Math.round(meals.reduce((a: number, f: any) => a + (Number(f.protein) || 0), 0)),
                  steps: Number(activityByDay[date]?.steps || 0), exercisesDone: done,
                };
              }),
            }}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-slate-950/95 backdrop-blur-md border-t border-slate-800 px-2 py-2 flex justify-around">
        {[
          { id: 'dashboard', label: 'Home', icon: Activity },
          { id: 'food', label: 'Food', icon: ChefHat },
          { id: 'macros', label: 'Macros', icon: Scale },
          { id: 'training', label: 'Train', icon: Dumbbell },
          { id: 'coach', label: 'Coach', icon: Sparkles }
        ].map((tab) => {
          const Icon = tab.icon;
          const active = tab.id === 'food' ? activeTab === 'scanner' || activeTab === 'kitchen' : activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id === 'food' ? foodSub : tab.id)}
              className={`flex flex-col items-center gap-1 px-1 py-1 rounded-xl text-[11px] font-semibold transition ${
                active ? 'text-emerald-400' : 'text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Weight & Goal Update Modal */}
      {showWeightModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-white">{profile.setupDone ? 'Update Weight & Gym Targets' : 'Welcome! Two quick numbers'}</h3>
              <button onClick={() => setShowWeightModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Current Weight (kg)</label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={tempCurrentWeight}
                    onChange={(e) => setTempCurrentWeight(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Goal Weight (kg)</label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={tempGoalWeight}
                    onChange={(e) => setTempGoalWeight(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <details className="bg-slate-950/50 border border-slate-800 rounded-xl p-3">
                <summary className="text-xs text-slate-300 cursor-pointer">Calorie and protein targets (optional, you can change them later)</summary>
                <div className="mt-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Daily Calorie Target</label>
                  <input
                    type="number"
                    value={tempCalorieTarget}
                    onChange={(e) => setTempCalorieTarget(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-emerald-400 font-semibold mb-1">Daily Protein Goal (g)</label>
                  <input
                    type="number"
                    value={tempProteinTarget}
                    onChange={(e) => setTempProteinTarget(e.target.value)}
                    className="w-full bg-slate-950 border border-emerald-500/40 rounded-xl px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
                  />
                </div>
              </div>
                </div>
              </details>

              <button
                type="submit"
                className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold py-2.5 rounded-xl text-sm transition"
              >
                Save Targets
              </button>
            </form>
          </div>
        </div>
      )}

      {showHcHelp && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-3">
            <h3 className="text-lg font-bold text-white">{hc.connected ? 'Connected, but no steps yet' : 'Health Connect is not connected'}</h3>
            <p className="text-sm text-slate-300">
              {hc.connected
                ? 'ProFit AI can read Health Connect, but no fitness app has put today\'s data there yet. Health Connect only holds what other apps write into it.'
                : 'Allow ProFit AI to read steps, calories, heart rate and workouts when Android asks.'}
            </p>
            {hc.connected && (
              <div className="rounded-xl bg-slate-950 border border-slate-800 p-3 text-xs text-slate-300 space-y-1">
                <p className="font-bold text-white">What Health Connect has right now</p>
                <p>Allowed: {(hc.granted || []).join(', ') || 'nothing'}</p>
                <p>Apps sending data: {hc.sources.length ? hc.sources.join(', ') : 'none'}</p>
                <p>Steps, last 7 days: {(hc.week || []).length ? hc.week!.map((d) => `${d.date.slice(5)}: ${d.steps}`).join(' · ') : 'no records'}</p>
              </div>
            )}
            <ol className="text-sm text-slate-300 list-decimal pl-5 space-y-1">
              <li>Google Fit: open Fit, tap Profile, then Settings, then turn on "Sync Fit with Health Connect". For other apps (Mi Fitness, Samsung Health, Fitbit, Garmin), turn on Health Connect sharing in their settings.</li>
              <li>Open Health Connect, then Data and access, and check that app can write Steps.</li>
              <li>Come back and tap Sync Now.</li>
            </ol>
            <p className="text-xs text-slate-400">Google Fit is being phased out by Google, so a newer app may work better.</p>
            {(hcMissing || !hc.connected) && (
              <div className="rounded-xl bg-slate-950 border border-slate-800 p-3 text-xs text-slate-300 space-y-2">
                <p>{androidNew ? 'Health Connect is built into Android 14 and newer. Open Settings, search "Health Connect" and turn it on.' : 'Health Connect is a free app from Google. Install it once, then fitness apps can share steps with ProFit AI.'}</p>
                {!androidNew && <button onClick={() => { Browser.open({ url: 'https://play.google.com/store/apps/details?id=com.google.android.apps.healthdata' }); }} className="w-full bg-slate-800 text-white font-semibold py-2 rounded-lg">Get Health Connect</button>}
                <p className="text-emerald-300">No other app needed: ProFit AI can also count steps with this phone's own sensor.</p>
                <button onClick={() => { setShowHcHelp(false); syncHealth(true); }} className="w-full bg-emerald-500 text-slate-950 font-bold py-2 rounded-lg">Count steps with this phone</button>
              </div>
            )}
            <button onClick={() => openHealthConnect()} className="w-full bg-emerald-500 text-slate-950 font-bold py-2.5 rounded-xl text-sm">Open Health Connect</button>
            <button onClick={() => setShowHcHelp(false)} className="w-full bg-slate-800 text-slate-200 font-semibold py-2 rounded-xl text-xs">Close</button>
          </div>
        </div>
      )}

      {/* Connect fitness apps */}
      {showConnectModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">Connect your fitness app</h3>
              <button aria-label="Close" onClick={() => setShowConnectModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-slate-300">
              Google Fit, Samsung Health and band apps connect through <strong>Health Connect</strong>. First, turn on Health Connect
              sharing inside your fitness app.
            </p>
            {isNativeAndroid() ? (
              <button
                onClick={() => { setShowConnectModal(false); syncHealth(true); }}
                className="w-full bg-emerald-500 text-slate-950 font-bold py-2.5 rounded-xl text-sm"
              >
                Connect Health Connect
              </button>
            ) : (
              <>
                <p className="text-sm text-amber-300">A website cannot connect to these apps. Automatic sync works only in the Android app.</p>
                <a
                  href="https://github.com/PrashPrash-do/fitlife/releases/download/latest/FitLife.apk"
                  className="block text-center w-full bg-emerald-500 text-slate-950 font-bold py-2.5 rounded-xl text-sm"
                >
                  Download Android app (APK)
                </a>
              </>
            )}
            <button onClick={() => setShowConnectModal(false)} className="w-full bg-slate-800 text-slate-200 font-semibold py-2 rounded-xl text-xs">
              Skip for now
            </button>
          </div>
        </div>
      )}

      {/* Activity entry modal */}
      {showActivityModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-white">Today's Activity</h3>
              <button onClick={() => setShowActivityModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveActivity} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                {[
                  ['steps', 'Steps'],
                  ['activeCalories', 'Active burn (kcal)'],
                  ['workoutMinutes', 'Workout (mins)'],
                  ['avgHeartRate', 'Avg heart rate (bpm)']
                ].map(([k, label]) => (
                  <div key={k}>
                    <label className="block text-xs text-slate-400 mb-1">{label}</label>
                    <input
                      type="number"
                      min="0"
                      value={actForm[k] ?? ''}
                      onChange={(e) => setActForm({ ...actForm, [k]: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
                    />
                  </div>
                ))}
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Workout name</label>
                <input
                  type="text"
                  placeholder="e.g. Push Day"
                  value={actForm.workoutName ?? ''}
                  onChange={(e) => setActForm({ ...actForm, workoutName: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
                />
              </div>
              <button type="submit" className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold py-2.5 rounded-xl text-sm transition">
                Save
              </button>
            </form>
          </div>
        </div>
      )}

      {/* AI settings modal */}
      {showProgress && <Progress foodLog={foodLog} activityByDay={activityByDay} weightLog={weightLog} profile={profile} onClose={() => setShowProgress(false)} />}

      {foodCheck && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-sm w-full p-6 shadow-2xl space-y-3">
            <h3 className="text-lg font-bold text-white">Check these numbers</h3>
            {foodCheck.reasons.map((r, i) => <p key={i} className="text-sm text-slate-300">{r}</p>)}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-2.5">
                <div className="text-slate-400 mb-1">You entered</div>
                <div className="text-white font-bold">{foodCheck.mine.calories} kcal</div>
                <div className="text-slate-300">{foodCheck.mine.protein}P {foodCheck.mine.carbs}C {foodCheck.mine.fats}F</div>
              </div>
              <div className="bg-slate-950 border border-emerald-500/40 rounded-xl p-2.5">
                <div className="text-emerald-400 mb-1">Suggested</div>
                <div className="text-white font-bold">{foodCheck.sug.calories} kcal</div>
                <div className="text-slate-300">{foodCheck.sug.protein}P {foodCheck.sug.carbs}C {foodCheck.sug.fats}F</div>
              </div>
            </div>
            <button
              onClick={() => { const c = foodCheck; setFoodCheck(null); commitFood({ ...c.base, ...c.sug, source: c.source }); showToast(`Added ${c.base.name} with the suggested numbers`); }}
              className="w-full bg-emerald-500 text-slate-950 font-bold py-2.5 rounded-xl text-sm"
            >Use suggested numbers</button>
            <button
              onClick={() => { const c = foodCheck; setFoodCheck(null); commitFood({ ...c.base, ...c.mine, source: 'Manual' }); showToast(`Added ${c.base.name} with your numbers`); }}
              className="w-full bg-slate-800 text-slate-200 font-semibold py-2 rounded-xl text-xs"
            >Keep my numbers</button>
          </div>
        </div>
      )}

      {askUsage && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-sm w-full p-6 shadow-2xl space-y-3">
            <h3 className="text-lg font-bold text-white">Help improve ProFit AI?</h3>
            <p className="text-sm text-slate-300">We can count which features are used, such as the scanner or the Train tab, to decide what to improve. We never send your food, weight, photos, health reports or messages. You can change this any time in Settings.</p>
            <button onClick={() => chooseUsage(true)} className="w-full bg-emerald-500 text-slate-950 font-bold py-2.5 rounded-xl text-sm">Yes, share counts</button>
            <button onClick={() => chooseUsage(false)} className="w-full bg-slate-800 text-slate-200 font-semibold py-2 rounded-xl text-xs">No thanks</button>
          </div>
        </div>
      )}

      {showSettings && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-white">Settings</h3>
              <button onClick={() => setShowSettings(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <Reminders notify={showToast} />
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Your own Gemini API key (optional)</label>
                <input
                  type="password"
                  autoComplete="off"
                  placeholder="Paste your key"
                  value={aiKey}
                  onChange={(e) => setAiKey(e.target.value.trim())}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  Free key at aistudio.google.com/apikey. Leave empty to use ProFit's built-in AI (20 requests a day). A free key from aistudio.google.com/apikey gives unlimited use. It stays on this device.
                </p>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Model</label>
                <input
                  type="text"
                  value={aiModel}
                  onChange={(e) => setAiModel(e.target.value.trim())}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
                />
                <p className="text-[11px] text-slate-500 mt-1">If scans fail with a "model not found" error, try gemini-2.5-flash.</p>
              </div>
              <button
                onClick={() => {
                  try {
                    localStorage.setItem('profit_ai_key', aiKey);
                    localStorage.setItem('profit_ai_model', aiModel || 'gemini-3-flash-preview');
                  } catch (e) {
                    /* ignore */
                  }
                  setShowSettings(false);
                  showToast('AI settings saved');
                }}
                className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold py-2.5 rounded-xl text-sm transition"
              >
                Save
              </button>
              <div className="border-t border-slate-800 pt-3 space-y-2">
                <label className="block text-xs text-slate-400">Send feedback or report a problem</label>
                <textarea value={feedback} onChange={(e) => setFeedback(e.target.value.slice(0, 1000))} rows={3} placeholder="What would make ProFit AI better?" className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white outline-none focus:border-emerald-500" />
                <button disabled={sendingFeedback} onClick={sendFeedback} className="w-full bg-slate-800 hover:bg-slate-700 text-white font-semibold py-2 rounded-xl text-xs disabled:opacity-50">{sendingFeedback ? 'Sending…' : 'Send feedback'}</button>
              </div>
              {analyticsAvailable() && (
                <label className="flex items-start gap-2 text-xs text-slate-300 cursor-pointer">
                  <input type="checkbox" checked={shareUsage === 'on'} onChange={(e) => chooseUsage(e.target.checked)} className="mt-0.5 accent-emerald-500" />
                  <span>Share anonymous usage counts to help improve ProFit AI. Only which features are used, never your food, weight, photos, reports or messages.</span>
                </label>
              )}
              <button onClick={() => logOut()} className="w-full bg-slate-800 hover:bg-slate-700 text-white font-semibold py-2 rounded-xl text-xs">
                Log out
              </button>
              <button
                onClick={() => {
                  if (confirm('Erase ALL your ProFit data, on this device and in the cloud?'))
                    eraseData().then(() => location.reload()).catch(() => showToast('Could not erase. Check your internet connection.'));
                }}
                className="w-full bg-slate-800 hover:bg-rose-600 text-slate-200 font-semibold py-2 rounded-xl text-xs transition"
              >
                Erase all data
              </button>
              <button
                onClick={() => {
                  if (confirm('Permanently delete your account and all its data? This cannot be undone.'))
                    deleteAccount().catch(() => showToast('Could not delete the account. Check your internet connection.'));
                }}
                className="w-full text-rose-400 font-semibold py-2 text-xs"
              >
                Delete my account
              </button>
              <p className="text-center text-[11px] text-slate-600">ProFit AI v{pkg.version}</p>
            </div>
          </div>
        </div>
      )}

      {/* First-use notice for the built-in AI */}
      {aiConsentOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-3">
            <h3 className="text-lg font-bold text-white">Before you use the AI</h3>
            <p className="text-sm text-slate-300">
              Photos and messages you send to the AI go to Google's Gemini service. On Google's free service, Google may use this content to improve its products. Do not send anything you want kept private.
            </p>
            <button
              onClick={() => { try { localStorage.setItem('profit_ai_consent', '1'); } catch { /* ignore */ } setAiConsentOpen(false); pendingAi.current?.(); pendingAi.current = null; }}
              className="w-full bg-emerald-500 text-slate-950 font-bold py-2.5 rounded-xl text-sm"
            >
              I understand
            </button>
            <button onClick={() => { pendingAi.current = null; setAiConsentOpen(false); setIsAnalyzing(false); }} className="w-full bg-slate-800 text-slate-200 font-semibold py-2 rounded-xl text-xs">Not now</button>
          </div>
        </div>
      )}
    </div>
  );
}