import { useRef, useState, type ChangeEvent } from 'react';
import {
  Camera,
  Upload,
  Mic,
  MicOff,
  Loader2,
  AlertCircle,
  ChefHat,
  Clock,
  UtensilsCrossed,
} from 'lucide-react';
import type { Recipe } from '../types';

interface RecipeStudioViewProps {
  selectedRecipe: Recipe | null;
  recentRecipes: Recipe[];
  onRecipeGenerated: (recipe: Recipe) => void;
  onSelectRecipe: (recipe: Recipe) => void;
}

const DIET_OPTIONS = [
  'None',
  'Traditional Nepali',
  'Vegetarian',
  'Vegan',
  'High-Protein',
  'Keto',
  'Halal',
  'Gluten-free',
  'Dairy-free',
  'Nut-free',
];

const PREP_METHODS = [
  'Any Method',
  'Steamed (Momo Style)',
  'Jhol / Spiced Broth',
  'Sekuwa / Grilled',
  'Bhuteko / Stir-Fried',
  'Slow-Simmered Dal',
  'Sadeko / Tossed',
  'Baked',
  'Raw/Fresh',
];

const NEPALI_IDEAS = [
  'Chicken Jhol Momo with roasted tomato sesame achar',
  'Classic Mustang Aloo with timur pepper & scallions',
  'Kalo Dal with jimbu tempering & sautéed mustard greens',
  'High-protein Bhatmas Sadeko with roasted soybeans & ginger',
];

const SERVING_OPTIONS = [1, 2, 3, 4, 5, 6, 8, 10, 12];

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export default function RecipeStudioView({
  selectedRecipe,
  recentRecipes,
  onRecipeGenerated,
  onSelectRecipe,
}: RecipeStudioViewProps) {
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const [inputMode, setInputMode] = useState<'image' | 'text'>('text');
  const [ingredientImage, setIngredientImage] = useState<string | null>(null);
  const [ingredientsText, setIngredientsText] = useState('');
  const [dietFilter, setDietFilter] = useState('None');
  const [preparationMethod, setPreparationMethod] = useState('Any Method');
  const [servings, setServings] = useState(2);

  const [isExtracting, setIsExtracting] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [imgFailed, setImgFailed] = useState(false);

  const handleImagePicked = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        setIngredientImage(reader.result);
        setStatusMessage('');
        setErrorMessage('');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleExtractIngredients = async () => {
    if (!ingredientImage) {
      setErrorMessage('Please choose or snap an ingredient photo first.');
      return;
    }
    setIsExtracting(true);
    setErrorMessage('');
    setStatusMessage('Detecting visible ingredients...');

    try {
      const response = await fetch('/api/extract-ingredients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: ingredientImage }),
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error || 'Could not extract ingredients.');
      }
      setIngredientsText(payload.ingredients);
      setInputMode('text');
      setStatusMessage('Ingredients detected. Review or adjust below before generating.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Ingredient detection failed.');
      setStatusMessage('');
    } finally {
      setIsExtracting(false);
    }
  };

  const toggleVoiceInput = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const RecognitionCtor = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!RecognitionCtor) {
      setErrorMessage('Voice dictation is not supported in this browser. Please type your ingredients.');
      return;
    }

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    setErrorMessage('');
    const recognition = new RecognitionCtor();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) {
        setIngredientsText((prev) => (prev ? `${prev}, ${transcript}` : transcript));
      }
    };
    recognition.onerror = () => {
      setIsListening(false);
      setErrorMessage('Voice input could not be captured. Try speaking again or typing.');
    };
    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    setIsListening(true);
    recognition.start();
  };

  const handleGenerateRecipe = async () => {
    if (inputMode === 'image') {
      await handleExtractIngredients();
      return;
    }

    const trimmed = ingredientsText.trim();
    if (!trimmed) {
      setErrorMessage('Enter ingredients or a recipe idea first.');
      return;
    }

    setIsGenerating(true);
    setErrorMessage('');
    setStatusMessage('Crafting recipe...');
    setImgFailed(false);

    try {
      const response = await fetch('/api/generate-recipe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ingredients: trimmed,
          dietFilter,
          preparationMethod,
          servings,
        }),
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error || 'Could not generate recipe.');
      }

      onRecipeGenerated(payload);
      setStatusMessage('');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Recipe generation failed.');
      setStatusMessage('');
    } finally {
      setIsGenerating(false);
    }
  };

  const activeRecipe = selectedRecipe;

  return (
    <section className="space-y-8">
      <div className="max-w-2xl">
        <h1 className="text-3xl sm:text-4xl font-semibold text-[#0F2942] tracking-tight text-balance">
          Nepali & Global Recipe Studio
        </h1>
        <p className="mt-2 text-base text-slate-600 leading-relaxed">
          Scan pantry ingredients from a photo, dictate them aloud, or pick a Nepali favorite to craft a step-by-step recipe with nutrition estimates.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Controls */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-5">
            {/* Segmented Mode Control */}
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => setInputMode('text')}
                className={`min-h-[40px] px-3 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  inputMode === 'text'
                    ? 'bg-white text-[#0F2942] shadow-sm'
                    : 'text-slate-600 hover:text-[#0F2942]'
                }`}
              >
                Text & Voice
              </button>
              <button
                type="button"
                onClick={() => setInputMode('image')}
                className={`min-h-[40px] px-3 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  inputMode === 'image'
                    ? 'bg-white text-[#0F2942] shadow-sm'
                    : 'text-slate-600 hover:text-[#0F2942]'
                }`}
              >
                Ingredient Photo
              </button>
            </div>

            {inputMode === 'image' ? (
              <div className="space-y-4">
                <div className="aspect-[16/10] w-full rounded-xl overflow-hidden bg-slate-100 border border-slate-200 flex items-center justify-center">
                  {ingredientImage ? (
                    <img
                      src={ingredientImage}
                      alt="Uploaded ingredients"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="text-center px-4">
                      <Camera className="w-7 h-7 text-slate-400 mx-auto mb-2" />
                      <p className="text-sm font-medium text-[#0F2942]">
                        Photograph your kitchen counter
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        We will identify the ingredients for you to review
                      </p>
                    </div>
                  )}
                </div>

                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleImagePicked}
                  className="hidden"
                />
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImagePicked}
                  className="hidden"
                />

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="min-h-[44px] inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-slate-200 text-[#0F2942] text-sm font-medium hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Camera</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => imageInputRef.current?.click()}
                    className="min-h-[44px] inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-slate-200 text-[#0F2942] text-sm font-medium hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Upload className="w-4 h-4" />
                    <span>Gallery</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="ingredients-input"
                    className="text-sm font-medium text-[#0F2942]"
                  >
                    Ingredients or Dish Idea
                  </label>
                  <button
                    type="button"
                    onClick={toggleVoiceInput}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      isListening
                        ? 'bg-red-50 border-red-200 text-red-700'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {isListening ? (
                      <>
                        <MicOff className="w-3.5 h-3.5" />
                        <span>Listening...</span>
                      </>
                    ) : (
                      <>
                        <Mic className="w-3.5 h-3.5" />
                        <span>Voice Input</span>
                      </>
                    )}
                  </button>
                </div>

                <textarea
                  id="ingredients-input"
                  rows={4}
                  value={ingredientsText}
                  onChange={(e) => setIngredientsText(e.target.value)}
                  placeholder="e.g., black lentils, timur pepper, ginger, garlic, mustard greens, basmati rice — or 'Chicken Jhol Momo'"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-[#0F2942] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-red-700/20 focus:border-red-700"
                />

                <div className="space-y-1.5">
                  <span className="text-xs font-medium text-slate-500 block">
                    Quick Nepali Ideas
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {NEPALI_IDEAS.map((idea) => (
                      <button
                        key={idea}
                        type="button"
                        onClick={() => setIngredientsText(idea)}
                        className="px-2.5 py-1 rounded-lg text-xs text-slate-700 bg-slate-50 border border-slate-200 hover:border-red-200 hover:bg-red-50/50 transition-colors cursor-pointer text-left"
                      >
                        {idea.split(' with ')[0]}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Dietary Filter */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-[#0F2942] block">
                Dietary Filter
              </label>
              <div className="flex flex-wrap gap-1.5">
                {DIET_OPTIONS.map((diet) => (
                  <button
                    key={diet}
                    type="button"
                    onClick={() => setDietFilter(diet)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                      dietFilter === diet
                        ? 'bg-red-700 text-white border-red-700'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {diet}
                  </button>
                ))}
              </div>
            </div>

            {/* Method + Servings */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="prep-method"
                  className="text-sm font-medium text-[#0F2942] block mb-1.5"
                >
                  Cooking Method
                </label>
                <select
                  id="prep-method"
                  value={preparationMethod}
                  onChange={(e) => setPreparationMethod(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-[#0F2942] focus:outline-none focus:ring-2 focus:ring-red-700/20 focus:border-red-700"
                >
                  {PREP_METHODS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="servings-select"
                  className="text-sm font-medium text-[#0F2942] block mb-1.5"
                >
                  Servings
                </label>
                <select
                  id="servings-select"
                  value={servings}
                  onChange={(e) => setServings(Number(e.target.value))}
                  className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-[#0F2942] font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-red-700/20 focus:border-red-700"
                >
                  {SERVING_OPTIONS.map((count) => (
                    <option key={count} value={count}>
                      {count} {count === 1 ? 'serving' : 'servings'}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              type="button"
              disabled={isExtracting || isGenerating}
              onClick={() => void handleGenerateRecipe()}
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-red-700 text-white text-sm font-semibold hover:bg-red-800 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {isExtracting || isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{isExtracting ? 'Scanning Ingredients...' : 'Generating Recipe...'}</span>
                </>
              ) : (
                <>
                  <ChefHat className="w-4 h-4" />
                  <span>
                    {inputMode === 'image' ? 'Scan Ingredients' : 'Generate Recipe'}
                  </span>
                </>
              )}
            </button>

            {statusMessage && !errorMessage && (
              <p className="text-xs text-[#0F2942] bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5">
                {statusMessage}
              </p>
            )}

            {errorMessage && (
              <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-900 text-xs">
                <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}
          </div>

          {/* Recent Recipes Quick List */}
          {recentRecipes.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[#0F2942]">Recent Recipes</h2>
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  {recentRecipes.length} saved
                </span>
              </div>
              <div className="divide-y divide-slate-100">
                {recentRecipes.slice(0, 5).map((recipe, idx) => {
                  const isCurrent = activeRecipe?.title === recipe.title && activeRecipe?.createdAt === recipe.createdAt;
                  return (
                    <button
                      key={recipe.id || `${recipe.title}-${idx}`}
                      type="button"
                      onClick={() => {
                        setImgFailed(false);
                        onSelectRecipe(recipe);
                      }}
                      className={`w-full px-5 py-3.5 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                        isCurrent ? 'bg-red-50/70' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#0F2942] truncate">
                          {recipe.title}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
                          {recipe.ingredients.length} ingredients · {recipe.steps.length} steps
                        </p>
                      </div>
                      <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Recipe Card */}
        <div className="lg:col-span-7">
          {activeRecipe ? (
            <article className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
              <div className="aspect-[16/9] w-full bg-slate-100 relative overflow-hidden">
                {!imgFailed && activeRecipe.imageUrl ? (
                  <img
                    src={activeRecipe.imageUrl}
                    alt={activeRecipe.title}
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-[#0F2942] to-red-900 flex flex-col items-center justify-center text-white p-6">
                    <UtensilsCrossed className="w-10 h-10 mb-2 opacity-80" />
                    <span className="text-sm font-medium opacity-90">{activeRecipe.title}</span>
                  </div>
                )}
              </div>

              <div className="p-6 sm:p-8 space-y-6">
                <div>
                  <h2 className="text-2xl font-semibold text-[#0F2942] tracking-tight">
                    {activeRecipe.title}
                  </h2>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                    <span>Method: {activeRecipe.preparationMethod}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      Serves {activeRecipe.servings}
                    </span>
                    {activeRecipe.dietFilter && activeRecipe.dietFilter !== 'None' && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{activeRecipe.dietFilter}</span>
                      </>
                    )}
                  </div>
                </div>

                {/* Nutrition Callout */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-sm text-[#0F2942] font-mono tabular-nums">
                  {activeRecipe.nutrition}
                </div>

                {/* Ingredients */}
                <div>
                  <h3 className="text-base font-semibold text-[#0F2942] mb-3">
                    Ingredients
                  </h3>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {activeRecipe.ingredients.map((item, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 text-sm text-slate-700 leading-relaxed"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-red-700 mt-2 shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Instructions */}
                <div className="pt-2 border-t border-slate-100">
                  <h3 className="text-base font-semibold text-[#0F2942] mb-4 pt-3">
                    Preparation Steps
                  </h3>
                  <ol className="space-y-4">
                    {activeRecipe.steps.map((step, idx) => (
                      <li key={idx} className="flex items-start gap-3.5 text-sm text-slate-700 leading-relaxed">
                        <span className="w-6 h-6 rounded-lg bg-red-700 text-white font-mono tabular-nums text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                          {idx + 1}
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            </article>
          ) : (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center flex flex-col items-center justify-center min-h-[420px]">
              <div className="w-12 h-12 rounded-xl bg-red-50 text-red-700 flex items-center justify-center mb-4">
                <ChefHat className="w-6 h-6" />
              </div>
              <h2 className="text-lg font-semibold text-[#0F2942]">
                Your generated recipe appears here
              </h2>
              <p className="mt-1.5 text-sm text-slate-500 max-w-md leading-relaxed">
                Pick a Nepali quick idea, dictate via microphone, or scan a photo of your ingredients on the left to build a step-by-step recipe.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
