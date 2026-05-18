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

// ── Config — all bars use primary cyan ────────────────────────────────────

const PILLAR_CONFIG = [
  { key: "storytelling" as const, label: "Storytelling" },
  { key: "business"     as const, label: "Business Fundamentals" },
  { key: "financials"   as const, label: "Financials" },
];

const LABEL_DISPLAY: Record<DeckScore["label"], { text: string; colorVar: string }> = {
  Excellent:    { text: "Excellent pitch", colorVar: "--status-excellent" },
  Solid:        { text: "Solid pitch",     colorVar: "--status-solid"     },
  "Needs work": { text: "Needs work",      colorVar: "--status-needswork" },
  Rough:        { text: "Rough draft",     colorVar: "--status-rough"     },
};

const SEVERITY_COLOR: Record<Issue["severity"], string> = {
  high:   "hsl(var(--chart-5))",
  medium: "hsl(var(--chart-3))",
  low:    "hsl(var(--muted-foreground))",
};

// ── Framer-motion variants ─────────────────────────────────────────────────

const cardVariants = {
  hidden: { opacity: 0, y: 28 },
  visible: (i: number) => ({
    opacity: 1, y: 0,
    transition: { delay: i * 0.10, type: "spring" as const, stiffness: 280, damping: 24 },
  }),
};

// ── jsPDF report ───────────────────────────────────────────────────────────

async function downloadReport(result: DeckScore, slideCount: number) {
  const { default: jsPDF } = await import("jspdf");
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const W = 210, MARGIN = 18, COL = W - MARGIN * 2;

  const BG   = [5,   8,  18] as const;
  const CARD = [14, 20, 40] as const;
  const ACC  = [0, 210, 240] as const;
  const WHT  = [240, 248, 255] as const;
  const MUTE = [100, 120, 150] as const;
  const DIM  = [40,  55,  80] as const;

  doc.setFillColor(...BG);
  doc.rect(0, 0, W, 297, "F");

  let y = MARGIN;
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

  doc.setDrawColor(...DIM);
  doc.setLineWidth(0.3);
  doc.line(MARGIN, y, W - MARGIN, y);
  y += 8;

  doc.setFillColor(...CARD);
  doc.roundedRect(MARGIN, y, COL, 32, 4, 4, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(36);
  doc.setTextColor(...ACC);
  doc.text(String(result.total), MARGIN + 10, y + 22);

  const scoreW = doc.getTextWidth(String(result.total));
  doc.setFont("helvetica", "normal");
  doc.setFontSize(14);
  doc.setTextColor(...MUTE);
  doc.text("/ 100", MARGIN + 10 + scoreW + 2, y + 22);

  const labelCfg = LABEL_DISPLAY[result.label];
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  const labelRgb: [number, number, number] =
    result.label === "Excellent"    ? [80, 200, 120] :
    result.label === "Solid"        ? [0, 210, 240]  :
    result.label === "Needs work"   ? [220, 160, 50] :
                                      [220, 80,  80];
  doc.setTextColor(...labelRgb);
  doc.text(labelCfg.text, W - MARGIN - 10, y + 22, { align: "right" });
  y += 40;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(...MUTE);
  doc.text("PILLAR BREAKDOWN", MARGIN, y);
  y += 5;

  for (const cfg of PILLAR_CONFIG) {
    const pillar = result[cfg.key];
    const pct = pillar.score / pillar.max;
    const BAR_W = COL - 60, BAR_H = 4;
    doc.setFillColor(...CARD);
    doc.roundedRect(MARGIN, y, COL, 14, 2, 2, "F");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(...WHT);
    doc.text(cfg.label, MARGIN + 4, y + 9);
    doc.setTextColor(...MUTE);
    doc.text(`${pillar.score} / ${pillar.max}`, W - MARGIN - 4, y + 9, { align: "right" });
    doc.setFillColor(...DIM);
    doc.roundedRect(MARGIN + 4, y + 11, BAR_W, BAR_H, 1, 1, "F");
    doc.setFillColor(...ACC);
    doc.roundedRect(MARGIN + 4, y + 11, Math.max(BAR_W * pct, 1), BAR_H, 1, 1, "F");
    y += 18;
  }
  y += 4;

  const allIssues = [
    ...result.storytelling.issues,
    ...result.business.issues,
    ...result.financials.issues,
  ].sort((a, b) => ({ high: 0, medium: 1, low: 2 }[a.severity] - { high: 0, medium: 1, low: 2 }[b.severity]))
   .slice(0, 5);

  if (allIssues.length > 0) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(...MUTE);
    doc.text("TOP ISSUES", MARGIN, y);
    y += 5;

    for (const issue of allIssues) {
      const dot: [number, number, number] =
        issue.severity === "high"   ? [220, 80,  80 ] :
        issue.severity === "medium" ? [220, 160, 50 ] :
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

  doc.setDrawColor(...DIM);
  doc.setLineWidth(0.3);
  doc.line(MARGIN, y, W - MARGIN, y);
  y += 5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...DIM);
  doc.text(
    "Generated by DeckLens · All analysis ran on your device · No slide content was transmitted to any server.",
    MARGIN, y
  );

  doc.save(`decklens-report-${new Date().toISOString().slice(0, 10)}.pdf`);
}

// ── Pillar bar with shimmer ────────────────────────────────────────────────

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
      className="rounded-2xl overflow-hidden"
      style={{
        backgroundColor: "hsl(var(--card))",
        border: "1px solid hsl(var(--border))",
      }}
    >
      <div className="p-4">
        <div className="flex justify-between items-center mb-3">
          <span className="text-sm font-semibold text-foreground">{cfg.label}</span>
          <span
            className="text-sm font-bold tabular-nums"
            style={{
              fontFamily: "var(--app-font-display)",
              color: "hsl(var(--primary))",
            }}
          >
            {pillar.score}
            <span className="text-muted-foreground font-normal text-xs"> / {pillar.max}</span>
          </span>
        </div>

        {/* Bar with shimmer */}
        <div
          className="h-2 rounded-full overflow-hidden mb-3 relative"
          style={{ backgroundColor: "hsl(var(--muted))" }}
        >
          <motion.div
            className="h-full rounded-full relative overflow-hidden"
            style={{ backgroundColor: "hsl(var(--primary))" }}
            initial={{ width: "0%" }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.8, ease: "easeOut", delay: index * 0.10 + 0.25 }}
          >
            {/* One-shot shimmer */}
            <div
              className="absolute inset-y-0 w-10"
              style={{
                background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.45), transparent)",
                animation: `shimmer-bar 1s ease forwards`,
                animationDelay: `${index * 0.12 + 1.1}s`,
                animationFillMode: "both",
              }}
            />
          </motion.div>
        </div>

        {issueCount > 0 ? (
          <button
            onClick={() => setExpanded((v) => !v)}
            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            {expanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            {issueCount} issue{issueCount !== 1 ? "s" : ""}
          </button>
        ) : (
          <p className="text-xs text-muted-foreground/50 italic">No issues found</p>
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
            <div
              className="divide-y"
              style={{
                borderTop: "1px solid hsl(var(--border))",
                borderColor: "hsl(var(--border))",
              }}
            >
              {pillar.issues.map((issue) => (
                <div
                  key={issue.id}
                  className="px-4 py-3 flex items-start gap-2.5"
                  style={{ borderColor: "hsl(var(--border) / 0.6)" }}
                >
                  <span
                    className="mt-1.5 w-1.5 h-1.5 rounded-full flex-shrink-0"
                    style={{ backgroundColor: SEVERITY_COLOR[issue.severity] }}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-foreground leading-relaxed">{issue.message}</p>
                    {issue.slideNumber !== null && (
                      <button
                        onClick={() => onSlideLink(issue.slideNumber!)}
                        className="mt-1 text-[11px] font-medium transition-colors"
                        style={{ color: "hsl(var(--primary))" }}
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
    <div className="flex flex-col h-full bg-background items-center justify-center px-6 text-center">
      <div
        className="rounded-2xl p-8 w-full max-w-xs flex flex-col items-center gap-4"
        style={{
          backgroundColor: "hsl(var(--card))",
          border: "1px solid hsl(var(--border))",
        }}
      >
        <BarChart3 size={48} className="text-muted-foreground/40" />
        <div>
          <h2 className="text-base font-semibold text-foreground">No deck analyzed yet</h2>
          <p className="mt-1.5 text-sm text-muted-foreground leading-relaxed">
            Upload a pitch deck and run the full analysis to see your score here.
          </p>
        </div>
        <button
          onClick={onGoUpload}
          className="mt-1 w-full py-3 rounded-xl font-semibold text-sm transition-colors flex items-center justify-center gap-2"
          style={{
            backgroundColor: "hsl(var(--primary))",
            color: "hsl(var(--primary-foreground))",
          }}
        >
          <ArrowLeft size={15} />
          Go to Upload
        </button>
      </div>
    </div>
  );
}

// ── Score count-up hook ────────────────────────────────────────────────────

function useCountUp(target: number | null): { display: number; done: boolean } {
  const [display, setDisplay] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (target === null) { setDisplay(0); setDone(false); return; }
    setDone(false);
    const end = target;
    const start = performance.now();
    const duration = 600;
    let raf: number;
    function tick() {
      const elapsed = performance.now() - start;
      const t = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(eased * end));
      if (t < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        setDone(true);
      }
    }
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target]);

  return { display, done };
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

  const { display: displayScore, done: countDone } = useCountUp(result?.total ?? null);

  const handleSlideLink = useCallback(
    (slideNumber: number) => {
      setActiveSlideIndex(slideNumber - 1);
      onSwitchTab("upload");
    },
    [setActiveSlideIndex, onSwitchTab]
  );

  const handleReset = useCallback(() => { reset(); onSwitchTab("upload"); }, [reset, onSwitchTab]);

  const handleShare = useCallback(async () => {
    if (!result) return;
    setSharing(true);
    try { await downloadReport(result, slides.length); }
    finally { setSharing(false); }
  }, [result, slides.length]);

  if (!isReady) {
    return <EmptyState onGoUpload={() => onSwitchTab("upload")} />;
  }

  const labelCfg = LABEL_DISPLAY[result!.label];

  return (
    <div className="flex flex-col h-full bg-background overflow-y-auto">
      <div className="px-4 pt-6 pb-4 flex-shrink-0">

        {/* Score hero */}
        <div className="flex flex-col items-center gap-1 mb-6">
          <div className="flex items-baseline gap-1.5">
            <span
              className="text-6xl font-black tabular-nums leading-none"
              style={{
                fontFamily: "var(--app-font-display)",
                color: "hsl(var(--primary))",
                textShadow: countDone
                  ? "0 0 8px hsl(190 95% 60% / 0.5)"
                  : undefined,
                animation: countDone ? "score-glow 0.5s ease forwards" : undefined,
              }}
            >
              {displayScore}
            </span>
            <span className="text-2xl font-bold text-muted-foreground leading-none">/ 100</span>
          </div>
          <span
            className="text-sm font-semibold tracking-wide"
            style={{ color: `hsl(var(${labelCfg.colorVar}))` }}
          >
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
            className="w-full py-3.5 rounded-2xl font-semibold text-sm transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-wait"
            style={{
              backgroundColor: "hsl(var(--secondary))",
              color: "hsl(var(--foreground))",
              border: "1px solid hsl(var(--border))",
            }}
          >
            <Share2 size={15} />
            {sharing ? "Generating PDF…" : "Share report"}
          </button>
        </div>

        {/* Analyze another */}
        <div className="mt-2 mb-2">
          <button
            onClick={handleReset}
            className="w-full py-3.5 rounded-2xl font-semibold text-sm transition-colors flex items-center justify-center gap-2"
            style={{
              border: "1px solid hsl(var(--border))",
              color: "hsl(var(--muted-foreground))",
              background: "transparent",
            }}
          >
            <ArrowLeft size={15} />
            Analyze another deck
          </button>
        </div>

        <p className="text-[11px] text-muted-foreground/40 text-center mt-3 px-2">
          All ML inference runs in your browser — no data is sent to any server.
        </p>
      </div>
    </div>
  );
}
