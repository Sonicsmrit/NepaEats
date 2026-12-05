export interface UserProfile {
  id: string;
  name: string;
  email: string;
  isGuest?: boolean;
}

export interface NutritionMacros {
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
}

export interface NutritionInfo {
  id?: string;
  foodName: string;
  calories: number;
  macros: NutritionMacros;
  healthScore: number;
  description: string;
  nutritionTips: string[];
  imagePreviewUrl?: string;
  createdAt?: string;
}

export interface Recipe {
  id?: string;
  title: string;
  ingredients: string[];
  steps: string[];
  imageUrl: string;
  nutrition: string;
  preparationMethod: string;
  servings: number;
  dietFilter?: string;
  createdAt?: string;
}

export interface DayPlan {
  name: string;
  breakfast: string;
  lunch: string;
  dinner: string;
}

export interface MealPlan {
  id?: string;
  dietFilter: string;
  preferencesSummary: string;
  days: DayPlan[];
  createdAt?: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  answer: string;
}

export type ActiveTab = 'scanner' | 'planner' | 'recipes' | 'profile' | 'about';
