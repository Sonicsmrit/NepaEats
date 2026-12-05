import { useState } from 'react';
import { Flame, CheckCircle2, Info } from 'lucide-react';
import type { NutritionInfo } from '../types';

interface NutritionChartProps {
  nutritionInfo: NutritionInfo;
}

interface MacroSlice {
  key: 'protein' | 'carbs' | 'fat' | 'fiber';
  label: string;
  grams: number;
  color: string;
  dotClass: string;
}

function getScoreSummary(score: number): { label: string; textClass: string; bgClass: string } {
  if (score >= 8) {
    return {
      label: 'Nutrient Dense',
      textClass: 'text-emerald-900',
      bgClass: 'bg-emerald-50 border-emerald-200',
    };
  }
  if (score >= 6) {
    return {
      label: 'Balanced Meal',
      textClass: 'text-amber-900',
      bgClass: 'bg-amber-50 border-amber-200',
    };
  }
  return {
    label: 'Indulgent / Moderate',
    textClass: 'text-red-900',
    bgClass: 'bg-red-50 border-red-200',
  };
}

export default function NutritionChart({ nutritionInfo }: NutritionChartProps) {
  const [activeKey, setActiveKey] = useState<MacroSlice['key'] | null>(null);

  const slices: MacroSlice[] = [
    {
      key: 'protein',
      label: 'Protein',
      grams: nutritionInfo.macros.protein,
      color: '#B91C1C',
      dotClass: 'bg-red-700',
    },
    {
      key: 'carbs',
      label: 'Carbohydrates',
      grams: nutritionInfo.macros.carbs,
      color: '#0F2942',
      dotClass: 'bg-[#0F2942]',
    },
    {
      key: 'fat',
      label: 'Healthy & Total Fat',
      grams: nutritionInfo.macros.fat,
      color: '#D97706',
      dotClass: 'bg-amber-600',
    },
    {
      key: 'fiber',
      label: 'Dietary Fiber',
      grams: nutritionInfo.macros.fiber,
      color: '#0F766E',
      dotClass: 'bg-teal-700',
    },
  ];

  const totalGrams = slices.reduce((acc, s) => acc + s.grams, 0);
  const safeTotal = totalGrams > 0 ? totalGrams : 1;

  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  let runningOffset = 0;

  const activeSlice = slices.find((s) => s.key === activeKey) || null;
  const scoreSummary = getScoreSummary(nutritionInfo.healthScore);

  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
      {/* Header Row */}
      <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h3 className="text-xl font-semibold text-[#0F2942] tracking-tight">
            {nutritionInfo.foodName}
          </h3>
          <div className="mt-1.5 flex items-center gap-2 text-sm text-slate-600">
            <Flame className="w-4 h-4 text-red-700 shrink-0" aria-hidden="true" />
            <span className="font-mono tabular-nums font-semibold text-[#0F2942]">
              {nutritionInfo.calories} kcal
            </span>
            <span aria-hidden="true">·</span>
            <span>Estimated per serving</span>
          </div>
        </div>

        <div
          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium self-start sm:self-auto ${scoreSummary.bgClass} ${scoreSummary.textClass}`}
        >
          <span className="font-mono tabular-nums font-semibold">
            {nutritionInfo.healthScore}/10
          </span>
          <span aria-hidden="true">·</span>
          <span>{scoreSummary.label}</span>
        </div>
      </div>

      {/* Chart + Macro Breakdown */}
      <div className="p-6 grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
        <div className="sm:col-span-5 flex justify-center">
          <div className="relative w-44 h-44">
            <svg viewBox="0 0 150 150" className="w-full h-full -rotate-90" role="img" aria-label="Macronutrient distribution donut chart">
              <circle
                cx="75"
                cy="75"
                r={radius}
                fill="transparent"
                stroke="#F1F5F9"
                strokeWidth="18"
              />
              {slices.map((slice) => {
                const fraction = slice.grams / safeTotal;
                const segmentLength = fraction * circumference;
                const dashArray = `${Math.max(0, segmentLength - 2)} ${circumference}`;
                const dashOffset = -runningOffset;
                runningOffset += segmentLength;
                const isSelected = activeKey === slice.key;
                const isDimmed = activeKey !== null && !isSelected;

                return (
                  <circle
                    key={slice.key}
                    cx="75"
                    cy="75"
                    r={radius}
                    fill="transparent"
                    stroke={slice.color}
                    strokeWidth={isSelected ? 22 : 18}
                    strokeDasharray={dashArray}
                    strokeDashoffset={dashOffset}
                    opacity={isDimmed ? 0.35 : 1}
                    className="cursor-pointer transition-all duration-200"
                    onMouseEnter={() => setActiveKey(slice.key)}
                    onMouseLeave={() => setActiveKey(null)}
                    onClick={() => setActiveKey(isSelected ? null : slice.key)}
                  />
                );
              })}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
              <span className="text-xs text-slate-500 font-medium">
                {activeSlice ? activeSlice.label.split(' ')[0] : 'Total Macros'}
              </span>
              <span className="text-xl font-semibold font-mono tabular-nums text-[#0F2942] mt-0.5">
                {activeSlice ? `${activeSlice.grams.toFixed(1)}g` : `${totalGrams.toFixed(1)}g`}
              </span>
              {activeSlice && (
                <span className="text-[11px] font-mono tabular-nums text-slate-500">
                  {Math.round((activeSlice.grams / safeTotal) * 100)}%
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="sm:col-span-7 space-y-2.5">
          {slices.map((slice) => {
            const pct = Math.round((slice.grams / safeTotal) * 100);
            const isSelected = activeKey === slice.key;
            return (
              <button
                key={slice.key}
                type="button"
                onMouseEnter={() => setActiveKey(slice.key)}
                onMouseLeave={() => setActiveKey(null)}
                onClick={() => setActiveKey(isSelected ? null : slice.key)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-slate-50 border-slate-300'
                    : 'bg-white border-slate-100 hover:border-slate-200'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${slice.dotClass}`} />
                  <span className="text-sm font-medium text-slate-700 truncate">
                    {slice.label}
                  </span>
                </div>
                <div className="flex items-center gap-3 shrink-0 font-mono tabular-nums text-sm">
                  <span className="text-slate-400 text-xs">{pct}%</span>
                  <span className="font-semibold text-[#0F2942] w-14 text-right">
                    {slice.grams.toFixed(1)}g
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Meal Description & Actionable Tips */}
      <div className="px-6 pb-6 pt-2 space-y-5 border-t border-slate-100">
        {nutritionInfo.description && (
          <div className="pt-4 flex items-start gap-2.5 text-sm text-slate-600 leading-relaxed">
            <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
            <p>{nutritionInfo.description}</p>
          </div>
        )}

        {nutritionInfo.nutritionTips.length > 0 && (
          <div>
            <h4 className="text-sm font-semibold text-[#0F2942] mb-2.5">
              Nutrition Insights
            </h4>
            <ul className="space-y-2">
              {nutritionInfo.nutritionTips.map((tip, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-600">
                  <CheckCircle2
                    className="w-4 h-4 text-red-700 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
