import { useState } from 'react';
import { CalendarDays, Download, Loader2, AlertCircle } from 'lucide-react';
import { jsPDF } from 'jspdf';
import type { MealPlan, QuizQuestion } from '../types';

interface MealPlannerViewProps {
  latestMealPlan: MealPlan | null;
  onMealPlanGenerated: (plan: MealPlan) => void;
}

const PLANNER_DIETS = [
  'Traditional Nepali Balanced',
  'None',
  'Vegetarian',
  'Vegan',
  'High-Protein',
  'Keto',
  'Halal',
  'Gluten-free',
  'Dairy-free',
  'Nut-free',
];

const INITIAL_QUESTIONS: QuizQuestion[] = [
  {
    id: 'skill',
    question: 'How would you describe your cooking skill level?',
    options: ['Beginner', 'Intermediate', 'Advanced'],
    answer: 'Beginner',
  },
  {
    id: 'time',
    question: 'How much time do you have for meal preparation?',
    options: ['15 minutes or less', '30 minutes', '1 hour or more'],
    answer: '30 minutes',
  },
  {
    id: 'allergies',
    question: 'Do you have any food allergies?',
    options: ['None', 'Dairy', 'Nuts', 'Gluten', 'Seafood'],
    answer: 'None',
  },
  {
    id: 'goal',
    question: 'What is your primary goal for meal planning?',
    options: ['Weight loss', 'Muscle building', 'Maintenance', 'Energy boost'],
    answer: 'Maintenance',
  },
  {
    id: 'people',
    question: 'How many people are you cooking for?',
    options: ['Just me', '2 people', '3-4 people', '5+ people'],
    answer: 'Just me',
  },
  {
    id: 'seasonal',
    question: 'Do you prefer seasonal ingredients?',
    options: ['Yes, always', 'When possible', 'No preference'],
    answer: 'When possible',
  },
  {
    id: 'prep',
    question: 'How many meals would you like to prep in advance?',
    options: ['None', '1-2 meals', '3-5 meals', 'All meals'],
    answer: '1-2 meals',
  },
  {
    id: 'budget',
    question: 'What is your budget per meal?',
    options: ['Budget-friendly', 'Moderate', 'Premium ingredients'],
    answer: 'Moderate',
  },
  {
    id: 'cuisine',
    question: 'Do you have any cultural cuisine preferences?',
    options: [
      'Nepali & Himalayan',
      'South Asian',
      'Asian',
      'Mediterranean',
      'American',
      'International Mix',
      'No preference',
    ],
    answer: 'Nepali & Himalayan',
  },
  {
    id: 'snacks',
    question: 'Would you like to include snacks in your meal plan?',
    options: ['Yes', 'No'],
    answer: 'Yes',
  },
];

export default function MealPlannerView({
  latestMealPlan,
  onMealPlanGenerated,
}: MealPlannerViewProps) {
  const [dietFilter, setDietFilter] = useState('Traditional Nepali Balanced');
  const [questions, setQuestions] = useState<QuizQuestion[]>(INITIAL_QUESTIONS);
  const [mealPlan, setMealPlan] = useState<MealPlan | null>(latestMealPlan);
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleSelectOption = (questionId: string, option: string) => {
    setQuestions((prev) =>
      prev.map((q) => (q.id === questionId ? { ...q, answer: option } : q))
    );
  };

  const handleGeneratePlan = async () => {
    setIsGenerating(true);
    setErrorMessage('');

    const preferences = questions
      .map((q) => `${q.question}: ${q.answer}`)
      .join('\n');

    try {
      const response = await fetch('/api/generate-meal-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ preferences, dietFilter }),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error || 'Could not generate meal plan.');
      }

      setMealPlan(payload);
      onMealPlanGenerated(payload);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to generate 7-day meal plan.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleExportPdf = () => {
    if (!mealPlan) return;
    const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 44;
    const maxLineWidth = pageWidth - margin * 2;
    let y = 52;

    const ensureSpace = (needed: number) => {
      if (y + needed > doc.internal.pageSize.getHeight() - 48) {
        doc.addPage();
        y = 52;
      }
    };

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(20);
    doc.setTextColor(185, 28, 28);
    doc.text('NepaEats — 7-Day Meal Plan', margin, y);
    y += 24;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105);
    doc.text(`Dietary Filter: ${mealPlan.dietFilter || dietFilter}`, margin, y);
    y += 22;

    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y, pageWidth - margin, y);
    y += 20;

    mealPlan.days.forEach((day, index) => {
      ensureSpace(120);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      doc.setTextColor(15, 41, 66);
      doc.text(`Day ${index + 1}: ${day.name}`, margin, y);
      y += 18;

      const meals: Array<[string, string]> = [
        ['Breakfast', day.breakfast],
        ['Lunch', day.lunch],
        ['Dinner', day.dinner],
      ];

      meals.forEach(([label, desc]) => {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.setTextColor(185, 28, 28);
        doc.text(`${label}:`, margin + 8, y);

        doc.setFont('helvetica', 'normal');
        doc.setTextColor(51, 65, 85);
        const lines = doc.splitTextToSize(desc, maxLineWidth - 76);
        doc.text(lines, margin + 72, y);
        y += Math.max(16, lines.length * 14);
        ensureSpace(24);
      });

      y += 10;
    });

    doc.save('NepaEats-7-Day-Meal-Plan.pdf');
  };

  return (
    <section className="space-y-8">
      <div className="max-w-2xl">
        <h1 className="text-3xl sm:text-4xl font-semibold text-[#0F2942] tracking-tight text-balance">
          Weekly Meal Planner
        </h1>
        <p className="mt-2 text-base text-slate-600 leading-relaxed">
          Answer 10 quick culinary and nutrition questions to generate a Saturday-to-Friday meal plan tailored to Nepali and global kitchens, with one-click PDF export.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Dietary Filter & 10-Question Quiz */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-6">
          <div>
            <label
              htmlFor="planner-diet"
              className="block text-sm font-semibold text-[#0F2942] mb-2"
            >
              Dietary Preference
            </label>
            <select
              id="planner-diet"
              value={dietFilter}
              onChange={(e) => setDietFilter(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#0F2942] focus:outline-none focus:ring-2 focus:ring-red-700/20 focus:border-red-700"
            >
              {PLANNER_DIETS.map((diet) => (
                <option key={diet} value={diet}>
                  {diet}
                </option>
              ))}
            </select>
          </div>

          <div className="pt-4 border-t border-slate-100 space-y-5">
            <h2 className="text-base font-semibold text-[#0F2942]">
              Preferences Quiz
            </h2>

            {questions.map((q, idx) => (
              <div key={q.id} className="space-y-2">
                <p className="text-sm font-medium text-[#0F2942]">
                  <span className="font-mono tabular-nums text-slate-400 mr-1.5">
                    {idx + 1}.
                  </span>
                  {q.question}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {q.options.map((opt) => {
                    const selected = q.answer === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => handleSelectOption(q.id, opt)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                          selected
                            ? 'bg-red-700 text-white border-red-700'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            disabled={isGenerating}
            onClick={() => void handleGeneratePlan()}
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-red-700 text-white text-sm font-semibold hover:bg-red-800 disabled:opacity-50 transition-colors cursor-pointer"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Building 7-Day Plan...</span>
              </>
            ) : (
              <>
                <CalendarDays className="w-4 h-4" />
                <span>Generate 7-Day Plan</span>
              </>
            )}
          </button>

          {errorMessage && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-900 text-xs">
              <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}
        </div>

        {/* Right Column: Generated 7-Day Plan */}
        <div className="lg:col-span-7 space-y-5">
          {mealPlan ? (
            <>
              <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h2 className="text-xl font-semibold text-[#0F2942]">
                    Your 7-Day Schedule
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Diet: {mealPlan.dietFilter || dietFilter} · Saturday through Friday
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleExportPdf}
                  className="min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#0F2942] text-white text-xs font-medium hover:bg-slate-900 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Download className="w-4 h-4" />
                  <span>Export PDF</span>
                </button>
              </div>

              <div className="space-y-4">
                {mealPlan.days.map((day, idx) => (
                  <div
                    key={day.name || idx}
                    className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4"
                  >
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                      <h3 className="text-base font-semibold text-[#0F2942]">
                        Day {idx + 1} · {day.name}
                      </h3>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                      <div className="space-y-1">
                        <p className="text-xs font-semibold text-red-700">Breakfast</p>
                        <p className="text-slate-700 leading-relaxed">{day.breakfast}</p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-xs font-semibold text-red-700">Lunch</p>
                        <p className="text-slate-700 leading-relaxed">{day.lunch}</p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-xs font-semibold text-red-700">Dinner</p>
                        <p className="text-slate-700 leading-relaxed">{day.dinner}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center flex flex-col items-center justify-center min-h-[420px]">
              <div className="w-12 h-12 rounded-xl bg-red-50 text-red-700 flex items-center justify-center mb-4">
                <CalendarDays className="w-6 h-6" />
              </div>
              <h2 className="text-lg font-semibold text-[#0F2942]">
                7-day meal schedule will appear here
              </h2>
              <p className="mt-1.5 text-sm text-slate-500 max-w-md leading-relaxed">
                Customize your prep time, budget, allergies, and Nepali or global cuisine choices on the left, then click Generate 7-Day Plan.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
