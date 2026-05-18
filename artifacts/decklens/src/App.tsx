import { useState } from "react";
import type { ReactElement } from "react";
import { X, Download } from "lucide-react";
import PhoneFrame from "@/components/PhoneFrame";
import BottomTabBar from "@/components/BottomTabBar";
import UploadScreen from "@/screens/UploadScreen";
import ResultsScreen from "@/screens/ResultsScreen";
import AboutScreen from "@/screens/AboutScreen";
import { usePwaInstall } from "@/hooks/usePwaInstall";
import type { Tab } from "@/types";

// ── PWA install banner ─────────────────────────────────────────────────────

function PwaInstallBanner({
  onInstall,
  onDismiss,
}: {
  onInstall: () => void;
  onDismiss: () => void;
}) {
  return (
    <div className="absolute bottom-[60px] left-3 right-3 z-50 animate-in slide-in-from-bottom-2 duration-300">
      <div className="flex items-center gap-3 bg-slate-800 border border-slate-600 rounded-2xl px-3.5 py-3 shadow-2xl">
        <Download size={16} className="text-indigo-400 flex-shrink-0" />
        <p className="text-xs text-slate-300 leading-tight flex-1">
          Install DeckLens for offline use
        </p>
        <button
          onClick={onInstall}
          className="text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 px-3 py-1.5 rounded-lg flex-shrink-0 transition-colors"
        >
          Install
        </button>
        <button
          onClick={onDismiss}
          className="text-slate-500 hover:text-slate-300 transition-colors flex-shrink-0"
          aria-label="Dismiss"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
}

// ── App ────────────────────────────────────────────────────────────────────

function App() {
  const [activeTab, setActiveTab] = useState<Tab>("upload");
  const { showBanner, install, dismiss } = usePwaInstall();

  const screenMap: Record<Tab, ReactElement> = {
    upload: <UploadScreen onSwitchTab={setActiveTab} />,
    results: <ResultsScreen onSwitchTab={setActiveTab} />,
    about: <AboutScreen />,
  };

  const screen = screenMap[activeTab];

  return (
    <div className="min-h-screen bg-[#0F172A] flex items-center justify-center">
      {/* Mobile: full-width, no frame */}
      <div className="md:hidden w-full h-screen flex flex-col relative">
        <main className="flex-1 overflow-hidden">{screen}</main>
        <BottomTabBar activeTab={activeTab} onTabChange={setActiveTab} />
        {showBanner && (
          <PwaInstallBanner onInstall={install} onDismiss={dismiss} />
        )}
      </div>

      {/* Desktop: phone-frame mockup */}
      <div className="hidden md:block">
        <PhoneFrame>
          <div className="relative flex flex-col h-full">
            <main className="flex-1 overflow-hidden">{screen}</main>
            <BottomTabBar activeTab={activeTab} onTabChange={setActiveTab} />
            {showBanner && (
              <PwaInstallBanner onInstall={install} onDismiss={dismiss} />
            )}
          </div>
        </PhoneFrame>
      </div>
    </div>
  );
}

export default App;
