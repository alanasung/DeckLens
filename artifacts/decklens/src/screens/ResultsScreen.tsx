import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { BarChart3, ChevronDown, ChevronUp, ArrowLeft, Share2 } from "lucide-react";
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

// ── jsPDF report ───────────────────────────────────────────────────────────

async function downloadReport(result: DeckScore, slideCount: number) {
  const { default: jsPDF } = await import("jspdf");
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

  const W = 210;
  const MARGIN = 18;
  const COL = W - MARGIN * 2;

  // Palette
  const BG   = [15,  23,  42 ] as const;  // slate-900
  const CARD = [30,  41,  59 ] as const;  // slate-800
  const ACC  = [99,  102, 241] as const;  // indigo-500
  const WHT  = [255, 255, 255] as const;
  const MUTE = [148, 163, 184] as const;  // slate-400
  const DIM  = [71,  85,  105] as const;  // slate-600

  // Background
  doc.setFillColor(...BG);
  doc.rect(0, 0, W, 297, "F");

  let y = MARGIN;

  // Header
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(...WHT);
  doc.text("DeckLens Evaluation Report", MARGIN, y);
  y += 7;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...MUTE);
  const dateStr = new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
  doc.text(`Generated ${dateStr} · ${slideCount} slides analyzed`, MARGIN, y);
  y += 2;

  // Divider
  doc.setDrawColor(...DIM);
  doc.setLineWidth(0.3);
  doc.line(MARGIN, y, W - MARGIN, y);
  y += 8;

  // Score hero card
  doc.setFillColor(...CARD);
  doc.roundedRect(MARGIN, y, COL, 32, 4, 4, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(36);
  doc.setTextColor(...WHT);
  doc.text(String(result.total), MARGIN + 10, y + 22);

  const scoreW = doc.getTextWidth(String(result.total));
  doc.setFont("helvetica", "normal");
  doc.setFontSize(14);
  doc.setTextColor(...MUTE);
  doc.text("/ 100", MARGIN + 10 + scoreW + 2, y + 22);

  const labelCfg = LABEL_DISPLAY[result.label];
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  // Map label color to rgb
  const labelColor: [number, number, number] =
    result.label === "Excellent" ? [52, 211, 153] :
    result.label === "Solid"     ? [99, 102, 241] :
    result.label === "Needs work"? [251, 191, 36] :
                                   [248, 113, 113];
  doc.setTextColor(...labelColor);
  doc.text(labelCfg.text, W - MARGIN - 10, y + 22, { align: "right" });
  y += 40;

  // Pillar breakdown
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(...MUTE);
  doc.text("PILLAR BREAKDOWN", MARGIN, y);
  y += 5;

  const pillarColors: Record<string, [number, number, number]> = {
    storytelling: [99, 102, 241],
    business:     [52, 211, 153],
    financials:   [251, 191, 36],
  };

  for (const cfg of PILLAR_CONFIG) {
    const pillar = result[cfg.key];
    const pct = pillar.score / pillar.max;
    const BAR_W = COL - 60;
    const BAR_H = 4;

    doc.setFillColor(...CARD);
    doc.roundedRect(MARGIN, y, COL, 14, 2, 2, "F");

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(...WHT);
    doc.text(cfg.label, MARGIN + 4, y + 9);

    doc.setTextColor(...MUTE);
    const scoreStr = `${pillar.score} / ${pillar.max}`;
    doc.text(scoreStr, W - MARGIN - 4, y + 9, { align: "right" });

    // Bar track
    doc.setFillColor(...DIM);
    doc.roundedRect(MARGIN + 4, y + 11, BAR_W, BAR_H, 1, 1, "F");

    // Bar fill
    const color = pillarColors[cfg.key] ?? ACC;
    doc.setFillColor(...color);
    doc.roundedRect(MARGIN + 4, y + 11, Math.max(BAR_W * pct, 1), BAR_H, 1, 1, "F");

    y += 18;
  }
  y += 4;

  // Top issues
  const allIssues = [
    ...result.storytelling.issues,
    ...result.business.issues,
    ...result.financials.issues,
  ]
    .sort((a, b) => {
      const rank = { high: 0, medium: 1, low: 2 };
      return rank[a.severity] - rank[b.severity];
    })
    .slice(0, 5);

  if (allIssues.length > 0) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(...MUTE);
    doc.text("TOP ISSUES", MARGIN, y);
    y += 5;

    for (const issue of allIssues) {
      const dot: [number, number, number] =
        issue.severity === "high"   ? [248, 113, 113] :
        issue.severity === "medium" ? [251, 191, 36]  :
                                      [100, 116, 139];
      doc.setFillColor(...CARD);
      doc.roundedRect(MARGIN, y, COL, 11, 2, 2, "F");

      doc.setFillColor(...dot);
      doc.circle(MARGIN + 5, y + 5.5, 1.5, "F");

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      doc.setTextColor(...WHT);
      const prefix = issue.slideNumber !== null ? `Slide ${issue.slideNumber}: ` : "";
      const msg = `${prefix}${issue.message}`.replace(/^Slide \d+: /, "");
      const fullMsg = issue.slideNumber !== null ? `Slide ${issue.slideNumber}: ${msg}` : msg;
      const lines = doc.splitTextToSize(fullMsg, COL - 14);
      doc.text(lines[0] as string, MARGIN + 10, y + 7);

      y += 14;
    }
    y += 2;
  }

  // Footer
  doc.setDrawColor(...DIM);
  doc.setLineWidth(0.3);
  doc.line(MARGIN, y, W - MARGIN, y);
  y += 5;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...DIM);
  doc.text(
    "Generated by DeckLens · All analysis ran on your device · No slide content was transmitted to any server.",
    MARGIN,
    y
  );

  const dateTag = new Date().toISOString().slice(0, 10);
  doc.save(`decklens-report-${dateTag}.pdf`);
}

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
        <div className="flex justify-between items-center mb-3">
          <span className="text-sm font-semibold text-slate-200">{cfg.label}</span>
          <span className={`text-sm font-bold tabular-nums ${cfg.text}`}>
            {pillar.score}
            <span className="text-slate-500 font-normal"> / {pillar.max}</span>
          </span>
        </div>

        <div className="h-2 rounded-full bg-slate-700 overflow-hidden mb-3">
          <motion.div
            className={`h-full rounded-full ${cfg.bar}`}
            initial={{ width: "0%" }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.8, ease: "easeOut", delay: index * 0.10 + 0.25 }}
          />
        </div>

        {issueCount > 0 ? (
          <button
            onClick={() => setExpanded((v) => !v)}
            className="flex items-center gap-1 text-xs text-slate-400 hover:text-slate-200 transition-colors"
          >
            {expanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            {issueCount} issue{issueCount !== 1 ? "s" : ""}
          </button>
        ) : (
          <p className="text-xs text-slate-600 italic">No issues found</p>
        )}
      </div>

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
                    <p className="text-xs text-slate-300 leading-relaxed">{issue.message}</p>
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
    const end = target;
    const start = performance.now();
    const duration = 600;
    let raf: number;
    function tick() {
      const elapsed = performance.now() - start;
      const t = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3);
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

  const [sharing, setSharing] = useState(false);

  const isReady =
    status === "done" && sectionAnalysis !== null && financialAnalysis !== null;

  const result = isReady
    ? scoreDeck({ slides, sectionAnalysis: sectionAnalysis!, financialAnalysis: financialAnalysis! })
    : null;

  const displayScore = useCountUp(result?.total ?? null);

  const handleSlideLink = useCallback(
    (slideNumber: number) => {
      setActiveSlideIndex(slideNumber - 1);
      onSwitchTab("upload");
    },
    [setActiveSlideIndex, onSwitchTab]
  );

  const handleReset = useCallback(() => {
    reset();
    onSwitchTab("upload");
  }, [reset, onSwitchTab]);

  const handleShare = useCallback(async () => {
    if (!result) return;
    setSharing(true);
    try {
      await downloadReport(result, slides.length);
    } finally {
      setSharing(false);
    }
  }, [result, slides.length]);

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

        {/* Share Report */}
        <div className="mt-4">
          <button
            onClick={() => void handleShare()}
            disabled={sharing}
            className="w-full py-3.5 rounded-2xl bg-slate-700 hover:bg-slate-600 active:bg-slate-800 text-slate-200 hover:text-white font-semibold text-sm transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-wait"
          >
            <Share2 size={15} />
            {sharing ? "Generating PDF…" : "Share report"}
          </button>
        </div>

        {/* Analyze another */}
        <div className="mt-2 mb-2">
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
