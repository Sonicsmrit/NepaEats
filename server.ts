import 'dotenv/config';
import crypto from 'crypto';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import express, { type Request, type Response } from 'express';
import bcrypt from 'bcryptjs';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT =
  process.env.RENDER || process.env.NODE_ENV === 'production'
    ? Number(process.env.PORT) || 3000
    : 3000;
const SESSION_COOKIE = 'nepaeats_session';
const SESSION_SECRET = process.env.SESSION_SECRET || 'nepaeats-hackathon-session-key';

const DISH_IMAGES = {
  momo: '/src/assets/images/nepaeats_momo_platter_1796452108327.jpg',
  dalBhat: '/src/assets/images/nepaeats_dal_bhat_1796452108261.jpg',
  thukpa: '/src/assets/images/nepaeats_thukpa_bowl_1796452708705.jpg',
  choila: '/src/assets/images/nepaeats_choila_set_1796452707501.jpg',
  salmon: '/src/assets/images/nepaeats_herb_salmon_1796452108257.jpg',
  harvest: '/src/assets/images/nepaeats_harvest_bowl_1796452108624.jpg',
};

function selectThemeImage(title: string): string {
  const t = title.toLowerCase();
  if (
    t.includes('thukpa') ||
    t.includes('noodle') ||
    t.includes('soup') ||
    t.includes('broth')
  ) {
    return DISH_IMAGES.thukpa;
  }
  if (
    t.includes('choila') ||
    t.includes('khaja') ||
    t.includes('sadeko') ||
    t.includes('sekuwa') ||
    t.includes('aloo') ||
    t.includes('chiura') ||
    t.includes('tama')
  ) {
    return DISH_IMAGES.choila;
  }
  if (
    t.includes('momo') ||
    t.includes('dumpling') ||
    t.includes('steamed') ||
    t.includes('gyoza')
  ) {
    return DISH_IMAGES.momo;
  }
  if (
    t.includes('dal') ||
    t.includes('curry') ||
    t.includes('rice') ||
    t.includes('thali') ||
    t.includes('biryani') ||
    t.includes('masala') ||
    t.includes('bhat') ||
    t.includes('tarkari')
  ) {
    return DISH_IMAGES.dalBhat;
  }
  if (
    t.includes('salmon') ||
    t.includes('fish') ||
    t.includes('chicken') ||
    t.includes('steak') ||
    t.includes('grilled') ||
    t.includes('seafood') ||
    t.includes('keto') ||
    t.includes('protein')
  ) {
    return DISH_IMAGES.salmon;
  }
  return DISH_IMAGES.harvest;
}

interface StoredUser {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  createdAt: string;
}

interface StoredRecipe {
  id: string;
  userId: string;
  title: string;
  ingredients: string[];
  steps: string[];
  imageUrl: string;
  nutrition: string;
  preparationMethod: string;
  servings: number;
  dietFilter?: string;
  createdAt: string;
}

interface StoredScan {
  id: string;
  userId: string;
  foodName: string;
  calories: number;
  macros: { protein: number; carbs: number; fat: number; fiber: number };
  healthScore: number;
  description: string;
  nutritionTips: string[];
  createdAt: string;
}

interface StoredMealPlan {
  id: string;
  userId: string;
  dietFilter: string;
  preferencesSummary: string;
  days: Array<{ name: string; breakfast: string; lunch: string; dinner: string }>;
  createdAt: string;
}

interface StoreData {
  users: StoredUser[];
  recipes: StoredRecipe[];
  scans: StoredScan[];
  mealPlans: StoredMealPlan[];
}

const DATA_DIR = path.resolve(__dirname, '.data');
const STORE_PATH = path.join(DATA_DIR, 'nepaeats-store.json');

let store: StoreData = {
  users: [],
  recipes: [],
  scans: [],
  mealPlans: [],
};

function loadStore(): void {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<StoreData>;
      store = {
        users: Array.isArray(parsed.users) ? parsed.users : [],
        recipes: Array.isArray(parsed.recipes) ? parsed.recipes : [],
        scans: Array.isArray(parsed.scans) ? parsed.scans : [],
        mealPlans: Array.isArray(parsed.mealPlans) ? parsed.mealPlans : [],
      };
    }
  } catch (err) {
    console.warn('Could not read local store, starting fresh:', err);
  }
}

function saveStore(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf-8');
  } catch (err) {
    console.warn('Could not persist local store:', err);
  }
}

loadStore();

function parseCookies(req: Request): Record<string, string> {
  const header = req.headers.cookie;
  const result: Record<string, string> = {};
  if (!header) return result;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    result[key] = val;
  }
  return result;
}

function signToken(payload: string): string {
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('hex');
  return `${payload}.${sig}`;
}

function verifyToken(token: string): string | null {
  const dot = token.lastIndexOf('.');
  if (dot === -1) return null;
  const payload = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('hex');
  try {
    if (crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
      return payload;
    }
  } catch {
    return null;
  }
  return null;
}

function setSessionCookie(res: Response, userId: string): void {
  const signed = signToken(userId);
  res.cookie(SESSION_COOKIE, signed, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

function getSessionUserId(req: Request): string | null {
  const cookies = parseCookies(req);
  const raw = cookies[SESSION_COOKIE];
  if (!raw) return null;
  return verifyToken(raw);
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function parseDataUrl(dataUrlOrBase64: string, fallbackMime = 'image/jpeg'): { mimeType: string; data: string } {
  const trimmed = dataUrlOrBase64.trim();
  const match = /^data:([^;]+);base64,(.+)$/.exec(trimmed);
  if (match) {
    return { mimeType: match[1], data: match[2] };
  }
  return { mimeType: fallbackMime, data: trimmed };
}

function getErrorStatus(err: unknown): number {
  if (typeof err === 'object' && err !== null && 'status' in err) {
    const s = (err as { status?: unknown }).status;
    if (typeof s === 'number' && s >= 400 && s < 600) return s;
  }
  return 500;
}

function getErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  return 'Unexpected server error';
}

async function startServer(): Promise<void> {
  const app = express();
  const httpServer = http.createServer(app);
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', service: 'NepaEats' });
  });

  // ─── Auth Routes ────────────────────────────────────────────────────────────
  app.post('/api/auth/register', async (req: Request, res: Response) => {
    try {
      const name = String(req.body?.name ?? '').trim();
      const email = String(req.body?.email ?? '').trim().toLowerCase();
      const password = String(req.body?.password ?? '');

      if (!name || !email || password.length < 6) {
        res.status(400).json({ error: 'Please provide a name, valid email, and password (min 6 characters).' });
        return;
      }

      const existing = store.users.find((u) => u.email === email);
      if (existing) {
        res.status(409).json({ error: 'An account with this email already exists.' });
        return;
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const user: StoredUser = {
        id: `usr_${crypto.randomUUID()}`,
        name,
        email,
        passwordHash,
        createdAt: new Date().toISOString(),
      };
      store.users.push(user);
      saveStore();
      setSessionCookie(res, user.id);

      res.json({
        user: { id: user.id, name: user.name, email: user.email, isGuest: false },
      });
    } catch (err) {
      res.status(500).json({ error: getErrorMessage(err) });
    }
  });

  app.post('/api/auth/login', async (req: Request, res: Response) => {
    try {
      const email = String(req.body?.email ?? '').trim().toLowerCase();
      const password = String(req.body?.password ?? '');

      if (!email || !password) {
        res.status(400).json({ error: 'Email and password are required.' });
        return;
      }

      const user = store.users.find((u) => u.email === email);
      if (!user) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }

      const valid = await bcrypt.compare(password, user.passwordHash);
      if (!valid) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }

      setSessionCookie(res, user.id);
      res.json({
        user: { id: user.id, name: user.name, email: user.email, isGuest: false },
      });
    } catch (err) {
      res.status(500).json({ error: getErrorMessage(err) });
    }
  });

  app.post('/api/auth/guest', (_req: Request, res: Response) => {
    const guestId = `guest_${crypto.randomUUID()}`;
    setSessionCookie(res, guestId);
    res.json({
      user: {
        id: guestId,
        name: 'Guest Explorer',
        email: 'guest@nepaeats.app',
        isGuest: true,
      },
    });
  });

  app.post('/api/auth/logout', (_req: Request, res: Response) => {
    res.clearCookie(SESSION_COOKIE, { path: '/' });
    res.json({ ok: true });
  });

  app.get('/api/auth/me', (req: Request, res: Response) => {
    const userId = getSessionUserId(req);
    if (!userId) {
      res.json({ user: null });
      return;
    }
    if (userId.startsWith('guest_')) {
      res.json({
        user: {
          id: userId,
          name: 'Guest Explorer',
          email: 'guest@nepaeats.app',
          isGuest: true,
        },
      });
      return;
    }
    const user = store.users.find((u) => u.id === userId);
    if (!user) {
      res.json({ user: null });
      return;
    }
    res.json({
      user: { id: user.id, name: user.name, email: user.email, isGuest: false },
    });
  });

  // ─── History Routes ─────────────────────────────────────────────────────────
  app.get('/api/history', (req: Request, res: Response) => {
    const userId = getSessionUserId(req);
    if (!userId) {
      res.json({ recipes: [], scans: [], mealPlans: [] });
      return;
    }
    const recipes = store.recipes
      .filter((r) => r.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const scans = store.scans
      .filter((s) => s.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const mealPlans = store.mealPlans
      .filter((m) => m.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    res.json({ recipes, scans, mealPlans });
  });

  app.delete('/api/history/recipes/:id', (req: Request, res: Response) => {
    const userId = getSessionUserId(req);
    if (!userId) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const id = req.params.id;
    store.recipes = store.recipes.filter((r) => !(r.id === id && r.userId === userId));
    saveStore();
    res.json({ ok: true });
  });

  // ─── Gemini AI Routes ───────────────────────────────────────────────────────
  app.post('/api/analyze-nutrition', async (req: Request, res: Response) => {
    try {
      const imageInput = String(req.body?.image ?? '');
      const mimeOverride = req.body?.mimeType ? String(req.body.mimeType) : 'image/jpeg';
      if (!imageInput) {
        res.status(400).json({ error: 'Please provide a food image to analyze.' });
        return;
      }

      const { mimeType, data } = parseDataUrl(imageInput, mimeOverride);
      const ai = getGeminiClient();

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType,
                data,
              },
            },
            {
              text:
                'Analyze the food in this image and provide detailed nutritional estimates per serving. ' +
                'Estimate calories (integer kcal), protein/carbs/fat/fiber in grams, a healthScore from 1 to 10, ' +
                'a concise 1-2 sentence meal description, and 2-3 practical nutritionTips.',
            },
          ],
        },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              foodName: { type: Type.STRING, description: 'Specific name of the dish' },
              calories: { type: Type.INTEGER, description: 'Estimated calories in kcal' },
              macros: {
                type: Type.OBJECT,
                properties: {
                  protein: { type: Type.NUMBER, description: 'Protein in grams' },
                  carbs: { type: Type.NUMBER, description: 'Carbohydrates in grams' },
                  fat: { type: Type.NUMBER, description: 'Fat in grams' },
                  fiber: { type: Type.NUMBER, description: 'Dietary fiber in grams' },
                },
                required: ['protein', 'carbs', 'fat', 'fiber'],
              },
              healthScore: { type: Type.INTEGER, description: 'Nutrition score from 1 to 10' },
              description: { type: Type.STRING, description: 'Brief meal summary' },
              nutritionTips: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Actionable nutrition tips',
              },
            },
            required: ['foodName', 'calories', 'macros', 'healthScore', 'description', 'nutritionTips'],
          },
        },
      });

      const raw = (response.text ?? '').trim();
      if (!raw) {
        res.status(502).json({ error: 'Empty response received from Gemini nutrition analyzer.' });
        return;
      }

      const parsed = JSON.parse(raw) as Omit<StoredScan, 'id' | 'userId' | 'createdAt'>;
      const clampedScore = Math.max(1, Math.min(10, Math.round(Number(parsed.healthScore) || 6)));
      const scanResult: StoredScan = {
        id: `scn_${crypto.randomUUID()}`,
        userId: getSessionUserId(req) || 'anonymous',
        foodName: parsed.foodName || 'Analyzed Meal',
        calories: Math.max(0, Math.round(Number(parsed.calories) || 0)),
        macros: {
          protein: Math.max(0, Number(parsed.macros?.protein) || 0),
          carbs: Math.max(0, Number(parsed.macros?.carbs) || 0),
          fat: Math.max(0, Number(parsed.macros?.fat) || 0),
          fiber: Math.max(0, Number(parsed.macros?.fiber) || 0),
        },
        healthScore: clampedScore,
        description: parsed.description || '',
        nutritionTips: Array.isArray(parsed.nutritionTips) ? parsed.nutritionTips : [],
        createdAt: new Date().toISOString(),
      };

      const sessionUserId = getSessionUserId(req);
      if (sessionUserId) {
        store.scans.unshift(scanResult);
        if (store.scans.length > 100) store.scans = store.scans.slice(0, 100);
        saveStore();
      }

      res.json(scanResult);
    } catch (err) {
      console.error('Analyze nutrition error:', err);
      res.status(getErrorStatus(err)).json({ error: getErrorMessage(err) });
    }
  });

  app.post('/api/extract-ingredients', async (req: Request, res: Response) => {
    try {
      const imageInput = String(req.body?.image ?? '');
      const mimeOverride = req.body?.mimeType ? String(req.body.mimeType) : 'image/jpeg';
      if (!imageInput) {
        res.status(400).json({ error: 'Please provide an ingredient image to scan.' });
        return;
      }

      const { mimeType, data } = parseDataUrl(imageInput, mimeOverride);
      const ai = getGeminiClient();

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType,
                data,
              },
            },
            {
              text: 'List all edible ingredients visible in this image. Return ONLY a clean comma-separated list of ingredients, nothing else.',
            },
          ],
        },
      });

      const ingredients = (response.text ?? '').trim();
      if (!ingredients) {
        res.status(502).json({ error: 'Could not detect ingredients from this image.' });
        return;
      }

      res.json({ ingredients });
    } catch (err) {
      console.error('Extract ingredients error:', err);
      res.status(getErrorStatus(err)).json({ error: getErrorMessage(err) });
    }
  });

  app.post('/api/generate-recipe', async (req: Request, res: Response) => {
    try {
      const ingredients = String(req.body?.ingredients ?? '').trim();
      const dietFilter = String(req.body?.dietFilter ?? 'None').trim();
      const preparationMethod = String(req.body?.preparationMethod ?? 'Any Method').trim();
      const servings = Math.max(1, Math.min(20, Number(req.body?.servings) || 2));

      if (!ingredients) {
        res.status(400).json({ error: 'Please enter ingredients or a dish idea.' });
        return;
      }

      const dietClause = dietFilter === 'None' || !dietFilter ? '' : `${dietFilter} `;
      const methodClause =
        preparationMethod === 'Any Method' || !preparationMethod
          ? 'any suitable cooking method'
          : preparationMethod;

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents:
          `You are a culinary chef. Create a practical, delicious ${dietClause}recipe using: ${ingredients}. ` +
          `Preparation method: ${methodClause}. Servings: ${servings}. ` +
          `Include exact ingredient measurements, clear step-by-step instructions, and a concise nutrition summary line.`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING, description: 'Title of the dish' },
              ingredients: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'List of measured ingredients',
              },
              steps: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Step-by-step cooking instructions',
              },
              nutrition: {
                type: Type.STRING,
                description: 'Summary string like "Calories: ~420 kcal | Protein: 28g | Carbs: 44g | Fat: 14g"',
              },
            },
            required: ['title', 'ingredients', 'steps', 'nutrition'],
          },
        },
      });

      const raw = (response.text ?? '').trim();
      if (!raw) {
        res.status(502).json({ error: 'Empty response received from Gemini recipe generator.' });
        return;
      }

      const parsed = JSON.parse(raw) as {
        title: string;
        ingredients: string[];
        steps: string[];
        nutrition: string;
      };

      const title = parsed.title || `Custom ${ingredients.split(',')[0]} Recipe`;
      const recipe: StoredRecipe = {
        id: `rcp_${crypto.randomUUID()}`,
        userId: getSessionUserId(req) || 'anonymous',
        title,
        ingredients: Array.isArray(parsed.ingredients) ? parsed.ingredients : [],
        steps: Array.isArray(parsed.steps) ? parsed.steps : [],
        imageUrl: selectThemeImage(title),
        nutrition: parsed.nutrition || 'Nutritional estimate unavailable',
        preparationMethod,
        servings,
        dietFilter,
        createdAt: new Date().toISOString(),
      };

      const sessionUserId = getSessionUserId(req);
      if (sessionUserId) {
        store.recipes.unshift(recipe);
        if (store.recipes.length > 100) store.recipes = store.recipes.slice(0, 100);
        saveStore();
      }

      res.json(recipe);
    } catch (err) {
      console.error('Generate recipe error:', err);
      res.status(getErrorStatus(err)).json({ error: getErrorMessage(err) });
    }
  });

  app.post('/api/generate-meal-plan', async (req: Request, res: Response) => {
    try {
      const preferences = String(req.body?.preferences ?? '').trim();
      const dietFilter = String(req.body?.dietFilter ?? 'None').trim();
      const diet = dietFilter === 'None' || !dietFilter ? 'Balanced' : dietFilter;

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents:
          `You are a registered nutritionist. Create a complete 7-day meal plan starting Saturday through Friday.\n` +
          `Dietary filter: ${diet}.\n` +
          `User preferences:\n${preferences}\n` +
          `For every day, provide appetizing, specific meals for breakfast, lunch, and dinner.`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              days: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING, description: 'Day of the week (Saturday to Friday)' },
                    breakfast: { type: Type.STRING },
                    lunch: { type: Type.STRING },
                    dinner: { type: Type.STRING },
                  },
                  required: ['name', 'breakfast', 'lunch', 'dinner'],
                },
              },
            },
            required: ['days'],
          },
        },
      });

      const raw = (response.text ?? '').trim();
      if (!raw) {
        res.status(502).json({ error: 'Empty response received from Gemini meal planner.' });
        return;
      }

      const parsed = JSON.parse(raw) as {
        days: Array<{ name: string; breakfast: string; lunch: string; dinner: string }>;
      };

      const mealPlan: StoredMealPlan = {
        id: `pln_${crypto.randomUUID()}`,
        userId: getSessionUserId(req) || 'anonymous',
        dietFilter: diet,
        preferencesSummary: preferences,
        days: Array.isArray(parsed.days) ? parsed.days.slice(0, 7) : [],
        createdAt: new Date().toISOString(),
      };

      const sessionUserId = getSessionUserId(req);
      if (sessionUserId) {
        store.mealPlans.unshift(mealPlan);
        if (store.mealPlans.length > 30) store.mealPlans = store.mealPlans.slice(0, 30);
        saveStore();
      }

      res.json(mealPlan);
    } catch (err) {
      console.error('Generate meal plan error:', err);
      res.status(getErrorStatus(err)).json({ error: getErrorMessage(err) });
    }
  });

  // ─── Vite / Static Serving ──────────────────────────────────────────────────
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });

    app.get('/@vite/client', (_req: Request, res: Response) => {
      res.type('application/javascript').send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url) { return url; }
export class ErrorOverlay {}
`);
    });

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`NepaEats server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
