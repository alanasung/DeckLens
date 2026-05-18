import { useState, useRef } from "react";
import type { DragEvent, ChangeEvent } from "react";
import { Upload, FileText, AlertCircle, X, Sparkles } from "lucide-react";
import { useDeckStore } from "@/store/deckStore";
import { parseDeck } from "@/lib/pdfParser";
import SlideCarousel from "./SlideCarousel";
import type { Tab } from "@/types";

interface Props {
  onSwitchTab: (tab: Tab) => void;
}

// ── Sample deck catalogue ──────────────────────────────────────────────────

const SAMPLE_DECKS = [
  {
    file: "b2c-marketplace.pdf",
    title: "B2C Marketplace",
    subtitle: "11 slides · Seed stage",
    dotColor: "hsl(var(--primary))",
    borderHsl: "hsl(var(--primary) / 0.35)",
  },
  {
    file: "on-demand-platform.pdf",
    title: "On-Demand Platform",
    subtitle: "9 slides · Seed stage",
    dotColor: "hsl(var(--chart-4))",
    borderHsl: "hsl(var(--chart-4) / 0.35)",
  },
] as const;

// ── Orbital progress ring ──────────────────────────────────────────────────

const R = 52;
const CIRC = 2 * Math.PI * R; // ≈ 326.7

function OrbitalRing({
  pct,
  label,
  sublabel,
  strokeColor,
}: {
  pct: number;
  label: string;
  sublabel: string;
  strokeColor: string;
}) {
  const offset = CIRC * (1 - Math.min(pct, 100) / 100);
  const θ = -Math.PI / 2 + 2 * Math.PI * (Math.min(pct, 100) / 100);
  const dotX = 60 + R * Math.cos(θ);
  const dotY = 60 + R * Math.sin(θ);

  return (
    <svg width="120" height="120" viewBox="0 0 120 120" className="mb-4">
      {/* Track */}
      <circle
        cx="60" cy="60" r={R}
        fill="none"
        stroke="hsl(var(--border))"
        strokeWidth="3"
      />
      {/* Progress arc */}
      <circle
        cx="60" cy="60" r={R}
        fill="none"
        stroke={strokeColor}
        strokeWidth="3"
        strokeDasharray={CIRC}
        strokeDashoffset={offset}
        strokeLinecap="round"
        transform="rotate(-90 60 60)"
        style={{ filter: `drop-shadow(0 0 4px ${strokeColor})`, transition: "stroke-dashoffset 0.2s ease" }}
      />
      {/* Glowing head dot */}
      {pct > 2 && (
        <circle
          cx={dotX} cy={dotY} r="4"
          fill={strokeColor}
          style={{ filter: `drop-shadow(0 0 5px ${strokeColor})` }}
        />
      )}
      {/* Inner text */}
      <text x="60" y="54" textAnchor="middle" fontSize="9" fontWeight="600"
        fill="hsl(var(--foreground))" fontFamily="var(--app-font-sans)">
        {label}
      </text>
      <text x="60" y="70" textAnchor="middle" fontSize="7.5"
        fill="hsl(var(--muted-foreground))" fontFamily="var(--app-font-sans)">
        {sublabel}
      </text>
    </svg>
  );
}

export default function UploadScreen({ onSwitchTab }: Props) {
  const [isDragOver, setIsDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const {
    status, progress,
    ocrStatus, ocrProgress, currentSlideOcrProgress,
    sectionsStatus, modelLoadProgress,
    error,
    setFile, startLoad, beginParsing, tickProgress, setSlides, setError,
    beginOcr, tickOcr, setSlideOcrProgress, updateSlideOcr, finishOcr,
    setSlideLayouts,
    beginSectionAnalysis, setModelReady, tickModelLoad,
    setSectionAnalysis, setFinancialAnalysis,
    reset,
  } = useDeckStore();

  // ── Routing ────────────────────────────────────────────────────────────────

  if (
    status === "done" &&
    (ocrStatus === "idle" || ocrStatus === "done") &&
    (sectionsStatus === "idle" || sectionsStatus === "done")
  ) {
    return <SlideCarousel onSwitchTab={onSwitchTab} />;
  }

  // ── Section-analysis overlay ───────────────────────────────────────────────

  if (
    status === "done" &&
    (ocrStatus === "idle" || ocrStatus === "done") &&
    (sectionsStatus === "loading_model" || sectionsStatus === "analyzing")
  ) {
    const { loaded, total } = modelLoadProgress;
    const loadedMB = (loaded / 1_048_576).toFixed(1);
    const totalMB  = (total  / 1_048_576).toFixed(1);
    const modelPct = total > 0 ? (loaded / total) * 100 : 0;
    const isFirstDownload = sectionsStatus === "loading_model" && total > 0;

    return (
      <div className="flex flex-col items-center justify-center h-full bg-background px-8 text-center select-none">
        <OrbitalRing
          pct={sectionsStatus === "analyzing" ? 100 : modelPct}
          label={sectionsStatus === "analyzing" ? "Matching…" : isFirstDownload ? "Downloading" : "Loading"}
          sublabel={sectionsStatus === "analyzing" ? "Sequoia map" : isFirstDownload ? `${loadedMB} / ${totalMB} MB` : "model"}
          strokeColor="hsl(var(--chart-2))"
        />

        {sectionsStatus === "loading_model" ? (
          <>
            <p className="text-foreground font-semibold text-base mb-1">
              {isFirstDownload ? "Setting up your on-device evaluator…" : "Loading evaluation model…"}
            </p>
            <p className="text-muted-foreground text-xs mt-1">
              {isFirstDownload
                ? "This happens once — model weights are cached for offline use"
                : "One-time download, ~25 MB"}
            </p>
          </>
        ) : (
          <>
            <p className="text-foreground font-semibold text-base mb-1">Analyzing sections…</p>
            <p className="text-muted-foreground text-xs mt-1">Matching slides to Sequoia framework</p>
          </>
        )}

        <p className="text-muted-foreground/50 text-xs mt-6">All processing happens in your browser</p>
      </div>
    );
  }

  // ── OCR overlay ────────────────────────────────────────────────────────────

  if (status === "done" && (ocrStatus === "loading_engine" || ocrStatus === "running")) {
    const ocrPct =
      ocrProgress.total > 0
        ? ((ocrProgress.current + currentSlideOcrProgress) / ocrProgress.total) * 100
        : 0;

    return (
      <div className="flex flex-col items-center justify-center h-full bg-background px-8 text-center select-none">
        <OrbitalRing
          pct={ocrStatus === "loading_engine" ? 0 : ocrPct}
          label={ocrStatus === "loading_engine" ? "OCR" : `${Math.round(ocrPct)}%`}
          sublabel={ocrStatus === "loading_engine" ? "downloading" : `slide ${ocrProgress.current + 1} / ${ocrProgress.total}`}
          strokeColor="hsl(var(--chart-3))"
        />

        {ocrStatus === "loading_engine" ? (
          <>
            <p className="text-foreground font-semibold text-base mb-1">Downloading OCR engine…</p>
            <p className="text-muted-foreground text-xs mt-1">One-time download, ~10 MB</p>
          </>
        ) : (
          <p className="text-foreground font-semibold text-base mb-1">
            Reading slide {ocrProgress.current + 1} of {ocrProgress.total} with OCR…
          </p>
        )}

        <p className="text-muted-foreground/50 text-xs mt-6">All processing happens in your browser</p>
      </div>
    );
  }

  // ── File handler ───────────────────────────────────────────────────────────

  async function handleFile(file: File) {
    if (file.type !== "application/pdf") {
      setError("Only PDF files are supported.");
      return;
    }
    setFile(file);
    startLoad();
    try {
      const slides = await parseDeck(
        file,
        (total) => beginParsing(total),
        (current) => tickProgress(current)
      );
      const ocrCount = slides.filter((s) => s.needsOcr).length;

      if (ocrCount > 0) {
        beginOcr(ocrCount);
        setSlides(slides);
        try {
          const { runOcr, isWorkerReady } = await import("@/lib/ocr");
          if (isWorkerReady()) tickOcr(0);
          let completed = 0;
          for (const slide of slides) {
            if (!slide.needsOcr) continue;
            tickOcr(completed);
            const text = await runOcr(slide.imageDataUrl, (p) => setSlideOcrProgress(p));
            updateSlideOcr(slide.slideNumber, text);
            completed++;
          }
          const { classifyLayout } = await import("@/lib/layoutClassifier");
          const latestSlides = useDeckStore.getState().slides;
          const layoutResults = await Promise.all(
            latestSlides.map(async (s) => ({
              slideNumber: s.slideNumber,
              label: await classifyLayout(s),
            }))
          );
          setSlideLayouts(layoutResults);
          const { isEmbedderReady } = await import("@/lib/embeddings");
          beginSectionAnalysis(isEmbedderReady());
          finishOcr();
          await runSectionAndFinancialAnalysis();
        } catch (err) {
          setError(err instanceof Error ? err.message : "Processing failed.");
        }
      } else {
        const { classifyLayout } = await import("@/lib/layoutClassifier");
        const layoutResults = await Promise.all(
          slides.map(async (s) => ({
            slideNumber: s.slideNumber,
            label: await classifyLayout(s),
          }))
        );
        const labelMap = new Map(layoutResults.map((r) => [r.slideNumber, r.label]));
        const { isEmbedderReady } = await import("@/lib/embeddings");
        beginSectionAnalysis(isEmbedderReady());
        setSlides(slides.map((s) => ({ ...s, layoutLabel: labelMap.get(s.slideNumber) })));
        await runSectionAndFinancialAnalysis();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "An unexpected error occurred.");
    }
  }

  async function runSectionAndFinancialAnalysis() {
    const { initEmbedder, isEmbedderReady } = await import("@/lib/embeddings");
    const { detectSections } = await import("@/lib/sectionDetector");
    const { extractFinancials } = await import("@/lib/financialExtractor");
    if (!isEmbedderReady()) {
      await initEmbedder((loaded, total) => tickModelLoad(loaded, total));
      setModelReady();
    }
    const slides = useDeckStore.getState().slides;
    const sectionAnalysis = await detectSections(slides);
    const financials = extractFinancials(slides);
    setFinancialAnalysis(financials);
    setSectionAnalysis(sectionAnalysis);
  }

  async function loadSampleDeck(filename: string) {
    try {
      const base = import.meta.env.BASE_URL ?? "/";
      const url = base.endsWith("/") ? `${base}samples/${filename}` : `${base}/samples/${filename}`;
      const response = await fetch(url);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const blob = await response.blob();
      const file = new File([blob], filename, { type: "application/pdf" });
      await handleFile(file);
    } catch {
      setError("Failed to load sample deck. Please try uploading a PDF directly.");
    }
  }

  function handleDragOver(e: DragEvent) { e.preventDefault(); setIsDragOver(true); }
  function handleDragLeave(e: DragEvent) { e.preventDefault(); setIsDragOver(false); }
  function handleDrop(e: DragEvent) {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) void handleFile(file);
  }
  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) void handleFile(file);
    e.target.value = "";
  }

  // ── PDF parsing overlay ────────────────────────────────────────────────────

  if (status === "parsing") {
    const { current, total } = progress;
    const pct = total > 0 ? Math.round((current / total) * 100) : 0;

    return (
      <div className="flex flex-col items-center justify-center h-full bg-background px-8 text-center select-none">
        <OrbitalRing
          pct={total === 0 ? 0 : pct}
          label={total === 0 ? "Loading…" : `${pct}%`}
          sublabel={total === 0 ? "PDF" : `slide ${current} / ${total}`}
          strokeColor="hsl(var(--primary))"
        />
        <p className="text-foreground font-semibold text-base mb-1">
          {total === 0 ? "Loading PDF…" : `Parsing slide ${current} of ${total}`}
        </p>
        <p className="text-muted-foreground/50 text-xs mt-6">All processing happens in your browser</p>
      </div>
    );
  }

  // ── Drop zone (idle or error) ──────────────────────────────────────────────

  return (
    <div className="flex flex-col h-full bg-background p-4 overflow-y-auto">
      <div className="pt-4 pb-4">
        <h1
          className="text-2xl font-bold tracking-tight text-foreground"
          style={{ fontFamily: "var(--app-font-display)" }}
        >
          DeckLens
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Upload a pitch deck for on-device evaluation
        </p>
      </div>

      {status === "error" && error && (
        <div
          className="flex items-start gap-2 rounded-xl p-3 mb-4"
          style={{
            backgroundColor: "hsl(var(--destructive) / 0.10)",
            border: "1px solid hsl(var(--destructive) / 0.30)",
          }}
        >
          <AlertCircle size={15} className="text-destructive mt-0.5 flex-shrink-0" />
          <p className="text-xs text-destructive leading-relaxed">{error}</p>
        </div>
      )}

      {/* Drop zone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed transition-all duration-200 min-h-[200px]"
        style={{
          borderColor: isDragOver ? "hsl(var(--primary))" : "hsl(var(--border))",
          backgroundColor: isDragOver ? "hsl(var(--primary) / 0.06)" : "hsl(var(--muted) / 0.5)",
          transform: isDragOver ? "scale(1.01)" : undefined,
        }}
      >
        <div className="flex flex-col items-center gap-2 px-6 py-8 text-center">
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center mb-1 transition-colors"
            style={{
              backgroundColor: isDragOver ? "hsl(var(--primary) / 0.15)" : "hsl(var(--secondary))",
            }}
          >
            {isDragOver
              ? <FileText size={28} className="text-primary" />
              : <Upload size={28} className="text-muted-foreground" />
            }
          </div>
          <p className="text-foreground font-semibold text-sm">
            {isDragOver ? "Drop to analyse" : "Drop your pitch deck here"}
          </p>
          <p className="text-muted-foreground text-xs">PDF files only</p>
        </div>
      </div>

      {/* Actions */}
      <div className="mt-4 space-y-3">
        <input ref={inputRef} type="file" accept="application/pdf" className="hidden" onChange={handleFileChange} />
        <button
          onClick={() => inputRef.current?.click()}
          className="w-full py-3.5 rounded-2xl font-semibold text-sm transition-colors"
          style={{
            backgroundColor: "hsl(var(--primary))",
            color: "hsl(var(--primary-foreground))",
          }}
        >
          Choose PDF
        </button>

        {status === "error" && (
          <button
            onClick={reset}
            className="w-full py-3.5 rounded-2xl border border-border hover:border-primary/50 text-muted-foreground hover:text-foreground text-sm font-medium transition-colors flex items-center justify-center gap-2"
          >
            <X size={15} />
            Clear
          </button>
        )}
      </div>

      {/* Sample decks */}
      <div className="mt-5">
        <div className="flex items-center gap-2 mb-2.5">
          <Sparkles size={13} className="text-muted-foreground" />
          <p className="text-xs text-muted-foreground font-medium">Try a sample deck</p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {SAMPLE_DECKS.map((sample) => (
            <button
              key={sample.file}
              onClick={() => void loadSampleDeck(sample.file)}
              className="flex flex-col items-start gap-1 rounded-xl p-3 text-left transition-all duration-150"
              style={{
                backgroundColor: "hsl(var(--card))",
                border: `1px solid ${sample.borderHsl}`,
              }}
            >
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ backgroundColor: sample.dotColor }} />
                <span className="text-xs font-semibold text-foreground leading-tight">{sample.title}</span>
              </div>
              <span className="text-[10px] text-muted-foreground pl-3">{sample.subtitle}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
