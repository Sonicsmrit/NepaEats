import { useRef, useState, type ChangeEvent } from 'react';
import { Camera, Upload, Loader2, AlertCircle, Utensils } from 'lucide-react';
import type { NutritionInfo } from '../types';
import NutritionChart from './NutritionChart';

interface ScannerViewProps {
  onScanComplete: (scan: NutritionInfo) => void;
  latestScan: NutritionInfo | null;
}

const SAMPLE_MEALS = [
  {
    label: 'Steamed Momos',
    src: '/src/assets/images/nepaeats_momo_platter_1796452108327.jpg',
  },
  {
    label: 'Dal Bhat Thali',
    src: '/src/assets/images/nepaeats_dal_bhat_1796452108261.jpg',
  },
  {
    label: 'Chicken Thukpa',
    src: '/src/assets/images/nepaeats_thukpa_bowl_1796452708705.jpg',
  },
  {
    label: 'Newari Khaja Set',
    src: '/src/assets/images/nepaeats_choila_set_1796452707501.jpg',
  },
];

async function imageUrlToDataUrl(url: string): Promise<string> {
  const res = await fetch(url);
  const blob = await res.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

export default function ScannerView({ onScanComplete, latestScan }: ScannerViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  const [previewUrl, setPreviewUrl] = useState<string | null>(
    latestScan?.imagePreviewUrl ?? null
  );
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [currentResult, setCurrentResult] = useState<NutritionInfo | null>(latestScan);

  const analyzeImageData = async (dataUrl: string) => {
    setPreviewUrl(dataUrl);
    setIsAnalyzing(true);
    setErrorMessage('');

    try {
      const response = await fetch('/api/analyze-nutrition', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: dataUrl }),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error || 'Could not analyze food image.');
      }

      const resultWithPreview: NutritionInfo = {
        ...payload,
        imagePreviewUrl: dataUrl,
      };
      setCurrentResult(resultWithPreview);
      onScanComplete(resultWithPreview);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to analyze meal image.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        void analyzeImageData(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSampleClick = async (src: string) => {
    try {
      setErrorMessage('');
      setIsAnalyzing(true);
      const dataUrl = await imageUrlToDataUrl(src);
      await analyzeImageData(dataUrl);
    } catch {
      setIsAnalyzing(false);
      setErrorMessage('Could not load sample dish image.');
    }
  };

  return (
    <section className="space-y-8">
      <div className="max-w-2xl">
        <h1 className="text-3xl sm:text-4xl font-semibold text-[#0F2942] tracking-tight text-balance">
          Meal Nutrition Scanner
        </h1>
        <p className="mt-2 text-base text-slate-600 leading-relaxed">
          Snap or upload your Dal Bhat, Momo, Thukpa, or everyday meal to estimate calories, protein, carbs, fat, fiber, and tailored nutrition tips.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Capture & Upload */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-5">
            <div className="relative aspect-[4/3] w-full rounded-xl overflow-hidden bg-slate-100 border border-slate-200 flex items-center justify-center">
              {previewUrl ? (
                <>
                  <img
                    src={previewUrl}
                    alt="Selected meal for nutrition analysis"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  {isAnalyzing && (
                    <div className="absolute inset-0 bg-[#0F2942]/70 backdrop-blur-[2px] flex flex-col items-center justify-center text-white gap-3 p-4 text-center">
                      <Loader2 className="w-7 h-7 animate-spin" />
                      <span className="text-sm font-medium">
                        Analyzing dish and estimating macros...
                      </span>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-center px-6 py-8">
                  <div className="w-12 h-12 rounded-xl bg-red-50 text-red-700 flex items-center justify-center mx-auto mb-3">
                    <Camera className="w-6 h-6" />
                  </div>
                  <p className="text-sm font-medium text-[#0F2942]">
                    Snap or upload a meal photo
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Overhead daylight photos yield the clearest portion estimates
                  </p>
                </div>
              )}
            </div>

            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileChange}
              className="hidden"
            />
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={isAnalyzing}
                onClick={() => cameraInputRef.current?.click()}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-red-700 text-white text-sm font-medium hover:bg-red-800 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Camera className="w-4 h-4" />
                <span>Take Photo</span>
              </button>
              <button
                type="button"
                disabled={isAnalyzing}
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-[#0F2942] text-sm font-medium hover:bg-slate-50 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Upload className="w-4 h-4" />
                <span>Upload Image</span>
              </button>
            </div>

            <div className="pt-4 border-t border-slate-100">
              <p className="text-xs font-medium text-slate-500 mb-2.5">
                Quick-test with a Nepali dish
              </p>
              <div className="grid grid-cols-2 gap-2">
                {SAMPLE_MEALS.map((sample) => (
                  <button
                    key={sample.label}
                    type="button"
                    disabled={isAnalyzing}
                    onClick={() => void handleSampleClick(sample.src)}
                    className="flex items-center gap-2.5 p-2 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-red-50/50 hover:border-red-200 text-left transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    <img
                      src={sample.src}
                      alt={sample.label}
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded-lg object-cover shrink-0"
                    />
                    <span className="text-xs font-medium text-[#0F2942] truncate">
                      {sample.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {errorMessage && (
            <div className="flex items-start gap-3 p-4 rounded-xl bg-red-50 border border-red-200 text-red-900 text-sm">
              <AlertCircle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
              <div>
                <p className="font-medium">Analysis Error</p>
                <p className="mt-0.5 text-red-800">{errorMessage}</p>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Results */}
        <div className="lg:col-span-7">
          {isAnalyzing && !currentResult ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6 animate-pulse">
              <div className="h-6 bg-slate-200 rounded w-1/2" />
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
                <div className="sm:col-span-5 flex justify-center">
                  <div className="w-40 h-40 rounded-full border-[16px] border-slate-200" />
                </div>
                <div className="sm:col-span-7 space-y-3">
                  <div className="h-10 bg-slate-100 rounded-xl" />
                  <div className="h-10 bg-slate-100 rounded-xl" />
                  <div className="h-10 bg-slate-100 rounded-xl" />
                  <div className="h-10 bg-slate-100 rounded-xl" />
                </div>
              </div>
            </div>
          ) : currentResult ? (
            <NutritionChart nutritionInfo={currentResult} />
          ) : (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center flex flex-col items-center justify-center min-h-[380px]">
              <div className="w-12 h-12 rounded-xl bg-red-50 text-red-700 flex items-center justify-center mb-4">
                <Utensils className="w-6 h-6" />
              </div>
              <h2 className="text-lg font-semibold text-[#0F2942]">
                Nutrition breakdown will appear here
              </h2>
              <p className="mt-1.5 text-sm text-slate-500 max-w-md leading-relaxed">
                Upload a photo of your plate or pick one of the Nepali dishes on the left to inspect calories, macronutrient ratios, and health insights.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
