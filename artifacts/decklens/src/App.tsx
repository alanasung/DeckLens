import { useState } from "react";
import type { ReactElement } from "react";
import PhoneFrame from "@/components/PhoneFrame";
import BottomTabBar from "@/components/BottomTabBar";
import UploadScreen from "@/screens/UploadScreen";
import ResultsScreen from "@/screens/ResultsScreen";
import AboutScreen from "@/screens/AboutScreen";
import type { Tab } from "@/types";

function App() {
  const [activeTab, setActiveTab] = useState<Tab>("upload");

  const screenMap: Record<Tab, ReactElement> = {
    upload: <UploadScreen onSwitchTab={setActiveTab} />,
    results: <ResultsScreen onSwitchTab={setActiveTab} />,
    about: <AboutScreen />,
  };

  const screen = screenMap[activeTab];

  return (
    <div className="min-h-screen bg-[#0F172A] flex items-center justify-center">
      {/* Mobile: full-width, no frame */}
      <div className="md:hidden w-full h-screen flex flex-col">
        <main className="flex-1 overflow-hidden">{screen}</main>
        <BottomTabBar activeTab={activeTab} onTabChange={setActiveTab} />
      </div>

      {/* Desktop: phone-frame mockup */}
      <div className="hidden md:block">
        <PhoneFrame>
          <main className="flex-1 overflow-hidden">{screen}</main>
          <BottomTabBar activeTab={activeTab} onTabChange={setActiveTab} />
        </PhoneFrame>
      </div>
    </div>
  );
}

export default App;
