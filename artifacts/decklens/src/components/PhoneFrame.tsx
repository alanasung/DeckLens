import type { ReactNode } from "react";
import { Wifi, Battery, Signal } from "lucide-react";

interface PhoneFrameProps {
  children: ReactNode;
}

export default function PhoneFrame({ children }: PhoneFrameProps) {
  return (
    <div className="relative w-[420px] h-[820px] bg-slate-900 rounded-[44px] border-4 border-slate-700 shadow-2xl overflow-hidden flex flex-col">
      {/* Status bar mock */}
      <div className="flex items-center justify-between px-7 pt-3 pb-2 bg-slate-900 flex-shrink-0">
        <span className="text-slate-300 text-xs font-semibold tabular-nums">9:41</span>
        <div className="flex items-center gap-1.5 text-slate-300">
          <Signal size={13} strokeWidth={2} />
          <Wifi size={13} strokeWidth={2} />
          <Battery size={14} strokeWidth={2} />
        </div>
      </div>

      {/* App content */}
      <div className="flex flex-col flex-1 overflow-hidden">
        {children}
      </div>

      {/* Home indicator */}
      <div className="flex justify-center pb-2 flex-shrink-0 bg-slate-900">
        <div className="w-24 h-1 rounded-full bg-slate-600" />
      </div>
    </div>
  );
}
