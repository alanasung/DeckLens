import type { ReactNode } from "react";
import { Wifi, Battery, Signal } from "lucide-react";

interface PhoneFrameProps {
  children: ReactNode;
}

export default function PhoneFrame({ children }: PhoneFrameProps) {
  return (
    <div
      className="relative w-[420px] h-[820px] rounded-[44px] shadow-2xl overflow-hidden flex flex-col"
      style={{
        backgroundColor: "hsl(var(--background))",
        border: "4px solid hsl(var(--border))",
      }}
    >
      {/* Status bar */}
      <div
        className="flex items-center justify-between px-7 pt-3 pb-2 flex-shrink-0"
        style={{ backgroundColor: "hsl(var(--background))" }}
      >
        <span
          className="text-xs font-semibold tabular-nums"
          style={{ color: "hsl(var(--muted-foreground))" }}
        >
          9:41
        </span>
        <div
          className="flex items-center gap-1.5"
          style={{ color: "hsl(var(--muted-foreground))" }}
        >
          <Signal size={13} strokeWidth={2} />
          <Wifi   size={13} strokeWidth={2} />
          <Battery size={14} strokeWidth={2} />
        </div>
      </div>

      {/* App content */}
      <div className="flex flex-col flex-1 overflow-hidden">
        {children}
      </div>

      {/* Home indicator */}
      <div
        className="flex justify-center pb-2 flex-shrink-0"
        style={{ backgroundColor: "hsl(var(--background))" }}
      >
        <div
          className="w-24 h-1 rounded-full"
          style={{ backgroundColor: "hsl(var(--border))" }}
        />
      </div>
    </div>
  );
}
