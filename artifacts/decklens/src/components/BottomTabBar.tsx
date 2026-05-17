import type { ComponentType } from "react";
import { Upload, BarChart2, Info } from "lucide-react";
import type { Tab } from "@/types";

interface BottomTabBarProps {
  activeTab: Tab;
  onTabChange: (tab: Tab) => void;
}

const tabs: { id: Tab; label: string; Icon: ComponentType<{ size?: number; strokeWidth?: number }> }[] = [
  { id: "upload", label: "Upload", Icon: Upload },
  { id: "results", label: "Results", Icon: BarChart2 },
  { id: "about", label: "About", Icon: Info },
];

export default function BottomTabBar({ activeTab, onTabChange }: BottomTabBarProps) {
  return (
    <nav className="flex border-t border-slate-700 bg-slate-900 flex-shrink-0">
      {tabs.map(({ id, label, Icon }) => {
        const isActive = activeTab === id;
        return (
          <button
            key={id}
            onClick={() => onTabChange(id)}
            className={`flex-1 flex flex-col items-center py-3 gap-1 text-xs font-medium transition-colors focus:outline-none ${
              isActive
                ? "text-indigo-400"
                : "text-slate-500 hover:text-slate-300 active:text-slate-200"
            }`}
          >
            <Icon size={20} strokeWidth={isActive ? 2.5 : 1.5} />
            <span>{label}</span>
          </button>
        );
      })}
    </nav>
  );
}
