import { useEffect, useState } from 'react';
import { Camera, CalendarDays, ChefHat, User } from 'lucide-react';
import type { ActiveTab, MealPlan, NutritionInfo, Recipe, UserProfile } from './types';
import ScannerView from './components/ScannerView';
import MealPlannerView from './components/MealPlannerView';
import RecipeStudioView from './components/RecipeStudioView';
import ProfileView from './components/ProfileView';
import AboutView from './components/AboutView';
import AuthModal from './components/AuthModal';
import OfflineBanner from './components/OfflineBanner';
import PWAInstallButton from './components/PWAInstallButton';

const NAV_LINKS: Array<{ id: ActiveTab; label: string }> = [
  { id: 'scanner', label: 'Scanner' },
  { id: 'planner', label: 'Planner' },
  { id: 'recipes', label: 'Recipes' },
  { id: 'profile', label: 'Profile' },
  { id: 'about', label: 'About' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('scanner');
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isAuthOpen, setIsAuthOpen] = useState(false);

  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [scans, setScans] = useState<NutritionInfo[]>([]);
  const [mealPlans, setMealPlans] = useState<MealPlan[]>([]);

  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [latestScan, setLatestScan] = useState<NutritionInfo | null>(null);
  const [latestMealPlan, setLatestMealPlan] = useState<MealPlan | null>(null);

  const loadHistory = async () => {
    try {
      const res = await fetch('/api/history');
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.recipes)) {
        setRecipes(data.recipes);
        if (data.recipes.length > 0 && !selectedRecipe) {
          setSelectedRecipe(data.recipes[0]);
        }
      }
      if (Array.isArray(data.scans)) {
        setScans(data.scans);
        if (data.scans.length > 0 && !latestScan) {
          setLatestScan(data.scans[0]);
        }
      }
      if (Array.isArray(data.mealPlans)) {
        setMealPlans(data.mealPlans);
        if (data.mealPlans.length > 0 && !latestMealPlan) {
          setLatestMealPlan(data.mealPlans[0]);
        }
      }
    } catch {
      // Ignore transient load error
    }
  };

  useEffect(() => {
    const initSession = async () => {
      try {
        const res = await fetch('/api/auth/me');
        const data = await res.json();
        if (data.user) {
          setUser(data.user);
          await loadHistory();
        } else {
          const guestRes = await fetch('/api/auth/guest', { method: 'POST' });
          if (guestRes.ok) {
            const guestData = await guestRes.json();
            setUser(guestData.user);
          }
        }
      } catch {
        // Allow local workspace usage even if session fetch fails
      }
    };
    void initSession();
  }, []);

  const handleAuthenticated = async (authedUser: UserProfile) => {
    setUser(authedUser);
    await loadHistory();
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    setRecipes([]);
    setScans([]);
    setMealPlans([]);
    setSelectedRecipe(null);
    setLatestScan(null);
    setLatestMealPlan(null);
    setIsAuthOpen(true);
  };

  const handleScanComplete = (scan: NutritionInfo) => {
    setLatestScan(scan);
    setScans((prev) => [scan, ...prev]);
  };

  const handleRecipeGenerated = (recipe: Recipe) => {
    setSelectedRecipe(recipe);
    setRecipes((prev) => [recipe, ...prev]);
  };

  const handleMealPlanGenerated = (plan: MealPlan) => {
    setLatestMealPlan(plan);
    setMealPlans((prev) => [plan, ...prev]);
  };

  const handleDeleteRecipe = async (recipeId: string) => {
    try {
      const res = await fetch(`/api/history/recipes/${encodeURIComponent(recipeId)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setRecipes((prev) => prev.filter((r) => r.id !== recipeId));
        if (selectedRecipe?.id === recipeId) {
          setSelectedRecipe(null);
        }
      }
    } catch {
      // Ignore error
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FB] text-[#0F2942]">
      {/* Authentic Nepali Dhaka Geometric Trim */}
      <div className="h-1.5 w-full dhaka-strip" aria-hidden="true" />

      {/* Three-Zone Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element brand wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('scanner');
            }}
            className="text-xl font-bold tracking-tight text-[#0F2942] font-display whitespace-nowrap shrink-0"
          >
            NepaEats
          </a>

          {/* Zone 2: Clean single-line navigation links */}
          <nav
            className="hidden md:flex items-center gap-6 text-sm font-medium"
            aria-label="Primary navigation"
          >
            {NAV_LINKS.map((link) => {
              const isActive = activeTab === link.id;
              return (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => setActiveTab(link.id)}
                  className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'border-red-700 text-[#0F2942]'
                      : 'border-transparent text-slate-600 hover:text-[#0F2942] hover:border-slate-300'
                  }`}
                >
                  {link.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => {
                if (user && !user.isGuest) {
                  setActiveTab('profile');
                } else {
                  setIsAuthOpen(true);
                }
              }}
              className="px-4 py-2 rounded-xl bg-red-700 text-white text-xs font-semibold hover:bg-red-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {user && !user.isGuest ? user.name.split(' ')[0] : 'Sign In'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Workspace */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10 pb-24 md:pb-12">
        <div className="mb-6 flex justify-end md:hidden empty:hidden">
          <PWAInstallButton variant="inline" />
        </div>
        {activeTab === 'scanner' && (
          <ScannerView onScanComplete={handleScanComplete} latestScan={latestScan} />
        )}
        {activeTab === 'planner' && (
          <MealPlannerView
            latestMealPlan={latestMealPlan}
            onMealPlanGenerated={handleMealPlanGenerated}
          />
        )}
        {activeTab === 'recipes' && (
          <RecipeStudioView
            selectedRecipe={selectedRecipe}
            recentRecipes={recipes}
            onRecipeGenerated={handleRecipeGenerated}
            onSelectRecipe={(recipe) => setSelectedRecipe(recipe)}
          />
        )}
        {activeTab === 'profile' && (
          <ProfileView
            user={user}
            recipes={recipes}
            scans={scans}
            mealPlans={mealPlans}
            onOpenAuth={() => setIsAuthOpen(true)}
            onLogout={() => void handleLogout()}
            onSelectRecipe={(recipe) => {
              setSelectedRecipe(recipe);
              setActiveTab('recipes');
            }}
            onSelectScan={(scan) => {
              setLatestScan(scan);
              setActiveTab('scanner');
            }}
            onDeleteRecipe={(id) => void handleDeleteRecipe(id)}
          />
        )}
        {activeTab === 'about' && (
          <AboutView onNavigateScanner={() => setActiveTab('scanner')} />
        )}
      </main>

      {/* Desktop Footer */}
      <footer className="hidden md:block border-t border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-6 py-5 flex items-center justify-between text-xs text-slate-500">
          <span>NepaEats · Himalayan Culinary & Nutrition Intelligence</span>
          <button
            type="button"
            onClick={() => setActiveTab('about')}
            className="hover:text-[#0F2942] transition-colors cursor-pointer"
          >
            About NepaEats
          </button>
        </div>
      </footer>

      {/* Mobile Bottom Tab Bar (Compact <= 15% viewport height) */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-4 h-14 pb-[env(safe-area-inset-bottom)]"
        aria-label="Mobile navigation"
      >
        <button
          type="button"
          onClick={() => setActiveTab('scanner')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer ${
            activeTab === 'scanner' ? 'text-red-700' : 'text-slate-500'
          }`}
        >
          <Camera className="w-5 h-5" />
          <span>Scanner</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('planner')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer ${
            activeTab === 'planner' ? 'text-red-700' : 'text-slate-500'
          }`}
        >
          <CalendarDays className="w-5 h-5" />
          <span>Planner</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('recipes')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer ${
            activeTab === 'recipes' ? 'text-red-700' : 'text-slate-500'
          }`}
        >
          <ChefHat className="w-5 h-5" />
          <span>Recipes</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('profile')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer ${
            activeTab === 'profile' ? 'text-red-700' : 'text-slate-500'
          }`}
        >
          <User className="w-5 h-5" />
          <span>Profile</span>
        </button>
      </nav>

      <OfflineBanner />

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onAuthenticated={(authedUser) => void handleAuthenticated(authedUser)}
      />
    </div>
  );
}
