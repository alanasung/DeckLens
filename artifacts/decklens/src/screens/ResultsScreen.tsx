import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { BarChart3, ChevronDown, ChevronUp, ArrowLeft } from "lucide-react";
import { useDeckStore } from "@/store/deckStore";
import { scoreDeck } from "@/lib/scoring";
import type { DeckScore, Issue, PillarResult } from "@/lib/scoring";
import type { Tab } from "@/types";

interface Props {
  onSwitchTab: (tab: Tab) => void;
}

// ── Config ─────────────────────────────────────────────────────────────────

const PILLAR_CONFIG = [
  {
    key: "storytelling" as const,
    label: "Storytelling",
    bar: "bg-indigo-500",
    text: "text-indigo-400",
  },
  {
    key: "business" as const,
    label: "Business Fundamentals",
    bar: "bg-emerald-500",
    text: "text-emerald-400",
  },
  {
    key: "financials" as const,
    label: "Financials",
    bar: "bg-amber-500",
    text: "text-amber-400",
  },
];

const LABEL_DISPLAY: Record<DeckScore["label"], { text: string; color: string }> = {
  Excellent:    { text: "Excellent pitch",  color: "text-emerald-400" },
  Solid:        { text: "Solid pitch",      color: "text-indigo-400"  },
  "Needs work": { text: "Needs work",       color: "text-amber-400"   },
  Rough:        { text: "Rough draft",      color: "text-red-400"     },
};

const SEVERITY_DOT: Record<Issue["severity"], string> = {
  high:   "bg-red-500",
  medium: "bg-amber-500",
  low:    "bg-slate-500",
};

// ── Framer-motion variants ─────────────────────────────────────────────────

const cardVariants = {
  hidden: { opacity: 0, y: 28 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      delay: i * 0.10,
      type: "spring" as const,
      stiffness: 280,
      damping: 24,
    },
  }),
};

// ── Sub-components ─────────────────────────────────────────────────────────

function PillarCard({
  cfg,
  pillar,
  index,
  onSlideLink,
}: {
  cfg: (typeof PILLAR_CONFIG)[number];
  pillar: PillarResult;
  index: number;
  onSlideLink: (slideNumber: number) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const pct = (pillar.score / pillar.max) * 100;
  const issueCount = pillar.issues.length;

  return (
    <motion.div
      variants={cardVariants}
      initial="hidden"
      animate="visible"
      custom={index}
      className="rounded-2xl bg-slate-800 border border-slate-700 overflow-hidden"
    >
      <div className="p-4">
        {/* Header */}
        <div className="flex justify-between items-center mb-3">
          <span className="text-sm font-semibold text-slate-200">{cfg.label}</span>
          <span className={`text-sm font-bold tabular-nums ${cfg.text}`}>
            {pillar.score}
            <span className="text-slate-500 font-normal"> / {pillar.max}</span>
          </span>
        </div>

        {/* Animated bar */}
        <div className="h-2 rounded-full bg-slate-700 overflow-hidden mb-3">
          <motion.div
            className={`h-full rounded-full ${cfg.bar}`}
            initial={{ width: "0%" }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.8, ease: "easeOut", delay: index * 0.10 + 0.25 }}
          />
        </div>

        {/* Expand toggle */}
        {issueCount > 0 && (
          <button
            onClick={() => setExpanded((v) => !v)}
            className="flex items-center gap-1 text-xs text-slate-400 hover:text-slate-200 transition-colors"
          >
            {expanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            {issueCount} issue{issueCount !== 1 ? "s" : ""}
          </button>
        )}
        {issueCount === 0 && (
          <p className="text-xs text-slate-600 italic">No issues found</p>
        )}
      </div>

      {/* Issue list */}
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            key="issues"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: "easeInOut" }}
            className="overflow-hidden"
          >
            <div className="border-t border-slate-700 divide-y divide-slate-700/60">
              {pillar.issues.map((issue) => (
                <div key={issue.id} className="px-4 py-3 flex items-start gap-2.5">
                  <span
                    className={`mt-1.5 w-1.5 h-1.5 rounded-full flex-shrink-0 ${SEVERITY_DOT[issue.severity]}`}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {issue.message}
                    </p>
                    {issue.slideNumber !== null && (
                      <button
                        onClick={() => onSlideLink(issue.slideNumber!)}
                        className="mt-1 text-[11px] text-indigo-400 hover:text-indigo-300 transition-colors font-medium"
                      >
                        → Slide {issue.slideNumber}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ── Empty state ────────────────────────────────────────────────────────────

function EmptyState({ onGoUpload }: { onGoUpload: () => void }) {
  return (
    <div className="flex flex-col h-full bg-slate-900 items-center justify-center px-6 text-center">
      <div className="rounded-2xl bg-slate-800 border border-slate-700/60 p-8 w-full max-w-xs flex flex-col items-center gap-4">
        <BarChart3 size={48} className="text-slate-600" />
        <div>
          <h2 className="text-base font-semibold text-slate-300">No deck analyzed yet</h2>
          <p className="mt-1.5 text-sm text-slate-500 leading-relaxed">
            Upload a pitch deck and run the full analysis to see your score here.
          </p>
        </div>
        <button
          onClick={onGoUpload}
          className="mt-1 w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white font-semibold text-sm transition-colors flex items-center justify-center gap-2"
        >
          <ArrowLeft size={15} />
          Go to Upload
        </button>
      </div>
    </div>
  );
}

// ── Score counter hook ─────────────────────────────────────────────────────

function useCountUp(target: number | null): number {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (target === null) { setDisplay(0); return; }
    const end = target; // capture non-null for closure
    const start = performance.now();
    const duration = 600;
    let raf: number;
    function tick() {
      const elapsed = performance.now() - start;
      const t = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3); // cubic easeOut
      setDisplay(Math.round(eased * end));
      if (t < 1) raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target]);

  return display;
}

// ── Main component ─────────────────────────────────────────────────────────

export default function ResultsScreen({ onSwitchTab }: Props) {
  const { status, sectionAnalysis, financialAnalysis, slides, setActiveSlideIndex, reset } =
    useDeckStore();

  const isReady =
    status === "done" && sectionAnalysis !== null && financialAnalysis !== null;

  const result = isReady
    ? scoreDeck({ slides, sectionAnalysis: sectionAnalysis!, financialAnalysis: financialAnalysis! })
    : null;

  const displayScore = useCountUp(result?.total ?? null);

  const handleSlideLink = useCallback(
    (slideNumber: number) => {
      setActiveSlideIndex(slideNumber - 1); // store index is 0-based
      onSwitchTab("upload"); // carousel lives in the upload tab
    },
    [setActiveSlideIndex, onSwitchTab]
  );

  const handleReset = useCallback(() => {
    reset();
    onSwitchTab("upload");
  }, [reset, onSwitchTab]);

  if (!isReady) {
    return <EmptyState onGoUpload={() => onSwitchTab("upload")} />;
  }

  const labelCfg = LABEL_DISPLAY[result!.label];

  return (
    <div className="flex flex-col h-full bg-slate-900 overflow-y-auto">
      <div className="px-4 pt-6 pb-4 flex-shrink-0">
        {/* Score hero */}
        <div className="flex flex-col items-center gap-1 mb-6">
          <div className="flex items-baseline gap-1.5">
            <span className="text-6xl font-black text-white tabular-nums leading-none">
              {displayScore}
            </span>
            <span className="text-2xl font-bold text-slate-500 leading-none">/ 100</span>
          </div>
          <span className={`text-sm font-semibold tracking-wide ${labelCfg.color}`}>
            {labelCfg.text}
          </span>
        </div>

        {/* Pillar cards */}
        <div className="flex flex-col gap-3">
          {PILLAR_CONFIG.map((cfg, i) => (
            <PillarCard
              key={cfg.key}
              cfg={cfg}
              pillar={result![cfg.key]}
              index={i}
              onSlideLink={handleSlideLink}
            />
          ))}
        </div>

        {/* Footer CTA */}
        <div className="mt-5 mb-2">
          <button
            onClick={handleReset}
            className="w-full py-3.5 rounded-2xl border border-slate-600 hover:border-slate-400 text-slate-300 hover:text-white font-semibold text-sm transition-colors flex items-center justify-center gap-2"
          >
            <ArrowLeft size={15} />
            Analyze another deck
          </button>
        </div>

        <p className="text-[11px] text-slate-600 text-center mt-3 px-2">
          All ML inference runs in your browser — no data is sent to any server.
        </p>
      </div>
    </div>
  );
}
