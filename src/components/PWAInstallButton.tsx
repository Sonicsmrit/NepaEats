import { useState } from 'react';
import { Smartphone, Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'inline' | 'card';
}

export default function PWAInstallButton({ variant = 'inline' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleAction = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  if (variant === 'card') {
    return (
      <>
        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-red-50 text-red-700 flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-[#0F2942]">
                Install NepaEats on Your Phone
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                Add NepaEats to your iOS or Android home screen for full-screen standalone access and quick camera scanning.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void handleAction()}
            className="min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#0F2942] text-white text-xs font-semibold hover:bg-slate-900 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>{isInstallable ? 'Install App' : isIOS ? 'Install on iPhone' : 'Phone Install Guide'}</span>
          </button>
        </div>

        {showGuide && (
          <InstallGuideModal isIOS={isIOS} onClose={() => setShowGuide(false)} />
        )}
      </>
    );
  }

  if (!isInstallable && !isIOS) {
    return null;
  }

  return (
    <>
      <button
        type="button"
        onClick={() => void handleAction()}
        className="min-h-[40px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-[#0F2942] text-xs font-medium hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
      >
        <Download className="w-3.5 h-3.5 text-red-700" />
        <span>{isInstallable ? 'Install App' : 'Add to Home Screen'}</span>
      </button>

      {showGuide && (
        <InstallGuideModal isIOS={isIOS} onClose={() => setShowGuide(false)} />
      )}
    </>
  );
}

function InstallGuideModal({ isIOS, onClose }: { isIOS: boolean; onClose: () => void }) {
  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F2942]/60 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwa-guide-title"
    >
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-sm overflow-hidden relative">
        <div className="h-1.5 w-full dhaka-strip" aria-hidden="true" />
        <div className="p-6 space-y-4">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close install instructions"
            className="absolute top-4 right-4 p-2 rounded-lg text-slate-400 hover:text-[#0F2942] hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-50 text-red-700 flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5" />
            </div>
            <h3 id="pwa-guide-title" className="text-lg font-semibold text-[#0F2942]">
              {isIOS ? 'Install on iPhone / iPad' : 'Install on Phone'}
            </h3>
          </div>

          {isIOS ? (
            <ol className="space-y-2.5 text-sm text-slate-600 leading-relaxed">
              <li>
                1. Open NepaEats in <strong className="text-[#0F2942]">Safari</strong>.
              </li>
              <li className="flex items-center gap-1.5 flex-wrap">
                <span>2. Tap the</span>
                <Share className="w-4 h-4 text-[#0F2942] inline" />
                <strong className="text-[#0F2942]">Share</strong>
                <span>button in the bottom toolbar.</span>
              </li>
              <li>
                3. Scroll down and tap <strong className="text-[#0F2942]">Add to Home Screen</strong>.
              </li>
            </ol>
          ) : (
            <ol className="space-y-2.5 text-sm text-slate-600 leading-relaxed">
              <li>
                1. Open your deployed NepaEats URL in <strong className="text-[#0F2942]">Chrome</strong> or <strong className="text-[#0F2942]">Edge</strong> on Android.
              </li>
              <li>
                2. Tap the browser menu (three dots) and choose <strong className="text-[#0F2942]">Install app</strong> or <strong className="text-[#0F2942]">Add to Home screen</strong>.
              </li>
            </ol>
          )}

          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[42px] rounded-xl bg-red-700 text-white text-sm font-medium hover:bg-red-800 transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
