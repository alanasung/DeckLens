import type { ComponentType } from "react";
import { Upload, BarChart2, Info } from "lucide-react";
import type { Tab } from "@/types";

interface BottomTabBarProps {
  activeTab: Tab;
  onTabChange: (tab: Tab) => void;
}

const tabs: { id: Tab; label: string; Icon: ComponentType<{ size?: number; strokeWidth?: number }> }[] = [
  { id: "upload",  label: "Upload",  Icon: Upload   },
  { id: "results", label: "Results", Icon: BarChart2 },
  { id: "about",   label: "About",   Icon: Info      },
];

export default function BottomTabBar({ activeTab, onTabChange }: BottomTabBarProps) {
  return (
    <nav
      className="flex flex-shrink-0"
      style={{
        borderTop: "1px solid hsl(var(--border))",
        backgroundColor: "hsl(var(--card))",
      }}
    >
      {tabs.map(({ id, label, Icon }) => {
        const isActive = activeTab === id;
        return (
          <button
            key={id}
            onClick={() => onTabChange(id)}
            className="flex-1 flex flex-col items-center py-3 gap-1 text-xs font-medium transition-colors focus:outline-none relative"
            style={{ color: isActive ? "hsl(var(--primary))" : "hsl(var(--muted-foreground))" }}
          >
            {/* Glowing active dot above icon */}
            <span
              className="absolute top-1.5 h-1 w-1 rounded-full"
              style={{
                backgroundColor: isActive ? "hsl(var(--primary))" : "transparent",
                animation: isActive ? "tab-dot-pulse 2s ease-in-out infinite" : undefined,
              }}
            />
            <Icon size={20} strokeWidth={isActive ? 2.5 : 1.5} />
            <span>{label}</span>
          </button>
        );
      })}
    </nav>
  );
}
