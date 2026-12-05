import { User, LogOut, ChefHat, Flame, CalendarDays, ArrowUpRight, Trash2 } from 'lucide-react';
import type { MealPlan, NutritionInfo, Recipe, UserProfile } from '../types';
import PWAInstallButton from './PWAInstallButton';

interface ProfileViewProps {
  user: UserProfile | null;
  recipes: Recipe[];
  scans: NutritionInfo[];
  mealPlans: MealPlan[];
  onOpenAuth: () => void;
  onLogout: () => void;
  onSelectRecipe: (recipe: Recipe) => void;
  onSelectScan: (scan: NutritionInfo) => void;
  onDeleteRecipe: (recipeId: string) => void;
}

export default function ProfileView({
  user,
  recipes,
  scans,
  mealPlans,
  onOpenAuth,
  onLogout,
  onSelectRecipe,
  onSelectScan,
  onDeleteRecipe,
}: ProfileViewProps) {
  return (
    <section className="space-y-8">
      <div className="max-w-2xl">
        <h1 className="text-3xl sm:text-4xl font-semibold text-[#0F2942] tracking-tight text-balance">
          Profile & Culinary History
        </h1>
        <p className="mt-2 text-base text-slate-600 leading-relaxed">
          Review your account status, total generated recipes, past meal scans, and saved dishes.
        </p>
      </div>

      {/* Account Card */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="h-1.5 w-full dhaka-strip" aria-hidden="true" />
        <div className="p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-red-700 text-white flex items-center justify-center shrink-0">
              <User className="w-7 h-7" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-[#0F2942]">
                {user ? user.name : 'Not Signed In'}
              </h2>
              <p className="text-sm text-slate-500 mt-0.5">
                {user
                  ? `${user.email} · ${user.isGuest ? 'Guest Session' : 'Registered Account'}`
                  : 'Sign in or create an account to persist your recipes across devices'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {user && !user.isGuest ? (
              <button
                type="button"
                onClick={onLogout}
                className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 text-[#0F2942] text-sm font-medium hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-red-700 text-white text-sm font-medium hover:bg-red-800 transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>{user?.isGuest ? 'Create Account / Sign In' : 'Sign In'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Install on Phone PWA Card */}
      <PWAInstallButton variant="card" />

      {/* Activity Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Recipes Generated</span>
            <ChefHat className="w-4 h-4 text-red-700" />
          </div>
          <p className="mt-2 text-3xl font-semibold font-mono tabular-nums text-[#0F2942]">
            {recipes.length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Meals Scanned</span>
            <Flame className="w-4 h-4 text-amber-600" />
          </div>
          <p className="mt-2 text-3xl font-semibold font-mono tabular-nums text-[#0F2942]">
            {scans.length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Weekly Plans Created</span>
            <CalendarDays className="w-4 h-4 text-[#0F2942]" />
          </div>
          <p className="mt-2 text-3xl font-semibold font-mono tabular-nums text-[#0F2942]">
            {mealPlans.length}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Saved / Recent Recipes */}
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-base font-semibold text-[#0F2942]">Saved Recipes</h3>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {recipes.length} total
            </span>
          </div>

          {recipes.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-medium text-[#0F2942]">No recipes generated yet</p>
              <p className="text-xs text-slate-500 mt-1">
                Visit Recipe Studio to synthesize your first dish.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recipes.map((recipe, idx) => (
                <div
                  key={recipe.id || `${recipe.title}-${idx}`}
                  className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onSelectRecipe(recipe)}
                    className="flex-1 min-w-0 text-left cursor-pointer"
                  >
                    <p className="text-sm font-medium text-[#0F2942] truncate">
                      {recipe.title}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
                      {recipe.ingredients.length} ingredients · {recipe.steps.length} steps · Serves {recipe.servings}
                    </p>
                  </button>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onSelectRecipe(recipe)}
                      aria-label={`Open ${recipe.title}`}
                      className="p-2 text-slate-500 hover:text-red-700 rounded-lg hover:bg-slate-100 cursor-pointer"
                    >
                      <ArrowUpRight className="w-4 h-4" />
                    </button>
                    {recipe.id && (
                      <button
                        type="button"
                        onClick={() => onDeleteRecipe(recipe.id!)}
                        aria-label={`Delete ${recipe.title}`}
                        className="p-2 text-slate-400 hover:text-red-700 rounded-lg hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Nutrition Scans */}
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-base font-semibold text-[#0F2942]">Recent Meal Scans</h3>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {scans.length} total
            </span>
          </div>

          {scans.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-medium text-[#0F2942]">No meal scans yet</p>
              <p className="text-xs text-slate-500 mt-1">
                Scan a meal photo in the Scanner tab to inspect its macro breakdown.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {scans.map((scan, idx) => (
                <button
                  key={scan.id || `${scan.foodName}-${idx}`}
                  type="button"
                  onClick={() => onSelectScan(scan)}
                  className="w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#0F2942] truncate">
                      {scan.foodName}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
                      {scan.calories} kcal · P {scan.macros.protein}g · C {scan.macros.carbs}g · F {scan.macros.fat}g
                    </p>
                  </div>
                  <span className="text-xs font-mono tabular-nums font-semibold text-red-700 shrink-0">
                    {scan.healthScore}/10
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
