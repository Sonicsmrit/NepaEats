import { Camera, ChefHat, CalendarDays, FileDown } from 'lucide-react';

interface AboutViewProps {
  onNavigateScanner: () => void;
}

export default function AboutView({ onNavigateScanner }: AboutViewProps) {
  return (
    <section className="space-y-8 max-w-4xl">
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="h-1.5 w-full dhaka-strip" aria-hidden="true" />
        <div className="p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
          <div className="space-y-2.5 max-w-xl">
            <h1 className="text-3xl sm:text-4xl font-semibold text-[#0F2942] tracking-tight text-balance">
              About NepaEats
            </h1>
            <p className="text-base text-slate-600 leading-relaxed">
              Built for Nepali kitchens and balanced global plates — from Dal Bhat Tarkari, Newari Khaja sets, and Jhol Momo to high-protein weekly meal prep.
            </p>
          </div>
          <svg
            viewBox="0 0 180 72"
            className="w-40 h-16 shrink-0 text-[#0F2942]"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M8 62L46 22L72 48L108 12L144 46L158 34L174 62H8Z"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <path
              d="M94 26L108 12L122 26L113 30L108 25L103 30L94 26Z"
              fill="#B91C1C"
            />
            <path
              d="M36 33L46 22L56 33"
              stroke="#D97706"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-2.5">
          <Camera className="w-5 h-5 text-red-700" />
          <h2 className="text-base font-semibold text-[#0F2942]">
            Visual Meal Nutrition Scanner
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Snap or upload any plate to estimate total calories, protein, carbohydrates, fat, fiber, and a contextual meal score with practical adjustments.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-2.5">
          <ChefHat className="w-5 h-5 text-red-700" />
          <h2 className="text-base font-semibold text-[#0F2942]">
            Nepali & Global Recipe Studio
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Detect ingredients from counter photos, dictate pantry items by voice, or pick traditional cooking styles like steaming, jhol broth, sekuwa grilling, or sadeko tossing.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-2.5">
          <CalendarDays className="w-5 h-5 text-red-700" />
          <h2 className="text-base font-semibold text-[#0F2942]">
            10-Point Weekly Meal Planner
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Tailor a full Saturday-to-Friday breakfast, lunch, and dinner calendar around your cooking skill, prep time, allergies, budget, and Nepali or international cuisine tastes.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-2.5">
          <FileDown className="w-5 h-5 text-red-700" />
          <h2 className="text-base font-semibold text-[#0F2942]">
            Portable PDF Schedules & History
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Export generated weekly schedules directly to printable PDF files and revisit your saved recipes and food scans anytime in your profile.
          </p>
        </div>
      </div>

      <div>
        <button
          type="button"
          onClick={onNavigateScanner}
          className="min-h-[44px] inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-red-700 text-white text-sm font-medium hover:bg-red-800 transition-colors cursor-pointer"
        >
          Open Nutrition Scanner
        </button>
      </div>
    </section>
  );
}
