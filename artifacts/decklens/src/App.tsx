import { useState } from "react";
import type { ReactElement } from "react";
import { X, Download } from "lucide-react";
import PhoneFrame from "@/components/PhoneFrame";
import BottomTabBar from "@/components/BottomTabBar";
import SpaceBackground from "@/components/SpaceBackground";
import LandingScreen from "@/screens/LandingScreen";
import UploadScreen from "@/screens/UploadScreen";
import ResultsScreen from "@/screens/ResultsScreen";
import AboutScreen from "@/screens/AboutScreen";
import { usePwaInstall } from "@/hooks/usePwaInstall";
import { useDeckStore } from "@/store/deckStore";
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
      <div className="flex items-center gap-3 bg-card border border-border rounded-2xl px-3.5 py-3 shadow-2xl">
        <Download size={16} className="text-primary flex-shrink-0" />
        <p className="text-xs text-foreground leading-tight flex-1">
          Install DeckLens for offline use
        </p>
        <button
          onClick={onInstall}
          className="text-xs font-semibold text-primary-foreground bg-primary hover:opacity-90 px-3 py-1.5 rounded-lg flex-shrink-0 transition-opacity"
        >
          Install
        </button>
        <button
          onClick={onDismiss}
          className="text-muted-foreground hover:text-foreground transition-colors flex-shrink-0"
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
  const { hasEnteredApp, setHasEnteredApp } = useDeckStore();

  const screenMap: Record<Tab, ReactElement> = {
    upload: <UploadScreen onSwitchTab={setActiveTab} />,
    results: <ResultsScreen onSwitchTab={setActiveTab} />,
    about: <AboutScreen />,
  };

  const screen = screenMap[activeTab];

  function handleHowItWorks() {
    setHasEnteredApp(true);
    setActiveTab("about");
  }

  return (
    <>
      {/* Persistent animated background — mounted once, never remounts */}
      <SpaceBackground />

      <div className="relative min-h-screen flex items-center justify-center" style={{ zIndex: 1 }}>
        {/* ── Landing page ─────────────────────────────────────────────────── */}
        {!hasEnteredApp ? (
          <>
            {/* Mobile: full-screen landing */}
            <div className="md:hidden w-full h-screen">
              <LandingScreen onHowItWorks={handleHowItWorks} />
            </div>
            {/* Desktop: landing inside phone frame */}
            <div className="hidden md:block">
              <PhoneFrame>
                <LandingScreen onHowItWorks={handleHowItWorks} />
              </PhoneFrame>
            </div>
          </>
        ) : (
          <>
            {/* ── Mobile: full-width, no frame ─────────────────────────────── */}
            <div className="md:hidden w-full h-screen flex flex-col relative bg-background">
              <main className="flex-1 overflow-hidden">{screen}</main>
              <BottomTabBar activeTab={activeTab} onTabChange={setActiveTab} />
              {showBanner && (
                <PwaInstallBanner onInstall={install} onDismiss={dismiss} />
              )}
            </div>

            {/* ── Desktop: phone-frame mockup ──────────────────────────────── */}
            <div className="hidden md:block">
              <PhoneFrame>
                <div className="relative flex flex-col h-full bg-background">
                  <main className="flex-1 overflow-hidden">{screen}</main>
                  <BottomTabBar activeTab={activeTab} onTabChange={setActiveTab} />
                  {showBanner && (
                    <PwaInstallBanner onInstall={install} onDismiss={dismiss} />
                  )}
                </div>
              </PhoneFrame>
            </div>
          </>
        )}
      </div>
    </>
  );
}

export default App;
