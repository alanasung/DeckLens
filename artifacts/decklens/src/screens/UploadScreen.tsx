import { useState, useRef } from "react";
import type { DragEvent, ChangeEvent } from "react";
import { Upload, FileText, AlertCircle, X } from "lucide-react";
import { useDeckStore } from "@/store/deckStore";
import { parseDeck } from "@/lib/pdfParser";
import SlideCarousel from "./SlideCarousel";
import type { Tab } from "@/types";

interface Props {
  onSwitchTab: (tab: Tab) => void;
}

export default function UploadScreen({ onSwitchTab }: Props) {
  const [isDragOver, setIsDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const {
    status,
    progress,
    ocrStatus,
    ocrProgress,
    currentSlideOcrProgress,
    error,
    setFile,
    startLoad,
    beginParsing,
    tickProgress,
    setSlides,
    setError,
    beginOcr,
    tickOcr,
    setSlideOcrProgress,
    updateSlideOcr,
    finishOcr,
    setSlideLayouts,
    reset,
  } = useDeckStore();

  // ── Routing ────────────────────────────────────────────────────────────────

  // Carousel: only when parsing AND OCR (if any) are both complete
  if (status === "done" && (ocrStatus === "idle" || ocrStatus === "done")) {
    return <SlideCarousel onSwitchTab={onSwitchTab} />;
  }

  // OCR overlay: shown between PDF-done and carousel-ready
  if (
    status === "done" &&
    (ocrStatus === "loading_engine" || ocrStatus === "running")
  ) {
    const ocrPct =
      ocrProgress.total > 0
        ? ((ocrProgress.current + currentSlideOcrProgress) /
            ocrProgress.total) *
          100
        : 0;

    return (
      <div className="flex flex-col items-center justify-center h-full bg-slate-900 px-8 text-center select-none">
        <div className="w-16 h-16 rounded-full border-4 border-slate-700 border-t-amber-500 animate-spin mb-6" />

        {ocrStatus === "loading_engine" ? (
          <>
            <p className="text-white font-semibold text-base mb-1">
              Downloading OCR engine…
            </p>
            <p className="text-slate-500 text-xs mt-1">
              One-time download, ~10 MB
            </p>
          </>
        ) : (
          <>
            <p className="text-white font-semibold text-base mb-1">
              Reading slide {ocrProgress.current + 1} of {ocrProgress.total}{" "}
              with OCR…
            </p>
            <div className="w-full max-w-xs mt-4">
              <div className="h-1.5 rounded-full bg-slate-700 overflow-hidden">
                <div
                  className="h-full bg-amber-500 rounded-full transition-[width] duration-100"
                  style={{ width: `${ocrPct.toFixed(1)}%` }}
                />
              </div>
              <p className="text-slate-500 text-xs mt-2">
                {Math.round(ocrPct)}%
              </p>
            </div>
          </>
        )}

        <p className="text-slate-600 text-xs mt-6">
          All processing happens in your browser
        </p>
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
      // ── Phase 1: PDF parsing ──────────────────────────────────────────
      const slides = await parseDeck(
        file,
        (total) => beginParsing(total),
        (current) => tickProgress(current)
      );

      const ocrCount = slides.filter((s) => s.needsOcr).length;

      if (ocrCount > 0) {
        // ── Phase 2a: OCR ─────────────────────────────────────────────
        // beginOcr BEFORE setSlides so ocrStatus is "loading_engine" by
        // the time status becomes "done" — carousel guard stays closed.
        beginOcr(ocrCount);
        setSlides(slides);

        try {
          const { runOcr, isWorkerReady } = await import("@/lib/ocr");

          if (isWorkerReady()) {
            tickOcr(0); // skip "loading_engine" banner on repeat uploads
          }

          let completed = 0;
          for (const slide of slides) {
            if (!slide.needsOcr) continue;
            tickOcr(completed);
            const text = await runOcr(
              slide.imageDataUrl,
              (p) => setSlideOcrProgress(p)
            );
            updateSlideOcr(slide.slideNumber, text);
            completed++;
          }

          // ── Phase 2b: layout classification (post-OCR) ────────────────
          // Use the store's latest slides so rawText includes OCR results.
          const { classifyLayout } = await import("@/lib/layoutClassifier");
          const latestSlides = useDeckStore.getState().slides;
          const layoutResults = await Promise.all(
            latestSlides.map(async (s) => ({
              slideNumber: s.slideNumber,
              label: await classifyLayout(s),
            }))
          );
          setSlideLayouts(layoutResults);

          finishOcr(); // ocrStatus → "done" → carousel appears with labels set
        } catch (err) {
          setError(
            err instanceof Error ? err.message : "OCR processing failed."
          );
        }
      } else {
        // ── Phase 2b (no-OCR path): classify before committing to store ──
        // Classify from the slides array directly (rawText is already final).
        // setSlides is called AFTER so the carousel appears with labels ready.
        const { classifyLayout } = await import("@/lib/layoutClassifier");
        const layoutResults = await Promise.all(
          slides.map(async (s) => ({
            slideNumber: s.slideNumber,
            label: await classifyLayout(s),
          }))
        );
        const labelMap = new Map(
          layoutResults.map((r) => [r.slideNumber, r.label])
        );
        // Embed labels before the store commit so a single render sees both
        setSlides(slides.map((s) => ({ ...s, layoutLabel: labelMap.get(s.slideNumber) })));
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "An unexpected error occurred."
      );
    }
  }

  function handleDragOver(e: DragEvent) {
    e.preventDefault();
    setIsDragOver(true);
  }

  function handleDragLeave(e: DragEvent) {
    e.preventDefault();
    setIsDragOver(false);
  }

  function handleDrop(e: DragEvent) {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    e.target.value = "";
  }

  // ── PDF parsing overlay ────────────────────────────────────────────────────

  if (status === "parsing") {
    const { current, total } = progress;
    const pct = total > 0 ? Math.round((current / total) * 100) : 0;

    return (
      <div className="flex flex-col items-center justify-center h-full bg-slate-900 px-8 text-center select-none">
        <div className="w-16 h-16 rounded-full border-4 border-slate-700 border-t-indigo-500 animate-spin mb-6" />

        <p className="text-white font-semibold text-base mb-1">
          {total === 0
            ? "Loading PDF…"
            : `Parsing slide ${current} of ${total}`}
        </p>

        {total > 0 && (
          <div className="w-full max-w-xs mt-4">
            <div className="h-1.5 rounded-full bg-slate-700 overflow-hidden">
              <div
                className="h-full bg-indigo-500 rounded-full transition-[width] duration-200"
                style={{ width: `${pct}%` }}
              />
            </div>
            <p className="text-slate-500 text-xs mt-2">{pct}%</p>
          </div>
        )}

        <p className="text-slate-600 text-xs mt-6">
          All processing happens in your browser
        </p>
      </div>
    );
  }

  // ── Drop zone (idle or error) ──────────────────────────────────────────────

  return (
    <div className="flex flex-col h-full bg-slate-900 p-5">
      <div className="pt-4 pb-5">
        <h1 className="text-2xl font-bold text-white tracking-tight">
          DeckLens
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Upload a pitch deck for on-device evaluation
        </p>
      </div>

      {status === "error" && error && (
        <div className="flex items-start gap-2 bg-red-500/10 border border-red-500/30 rounded-xl p-3 mb-4">
          <AlertCircle
            size={15}
            className="text-red-400 mt-0.5 flex-shrink-0"
          />
          <p className="text-xs text-red-300 leading-relaxed">{error}</p>
        </div>
      )}

      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`flex-1 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed transition-all duration-200 min-h-[240px] ${
          isDragOver
            ? "border-indigo-400 bg-indigo-500/10 scale-[1.01]"
            : "border-slate-600 bg-slate-800/40 hover:border-slate-500"
        }`}
      >
        <div className="flex flex-col items-center gap-2 px-6 text-center">
          <div
            className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-1 transition-colors ${
              isDragOver ? "bg-indigo-500/20" : "bg-slate-700/60"
            }`}
          >
            {isDragOver ? (
              <FileText size={28} className="text-indigo-400" />
            ) : (
              <Upload size={28} className="text-slate-400" />
            )}
          </div>
          <p className="text-slate-300 font-semibold text-sm">
            {isDragOver ? "Drop to analyse" : "Drop your pitch deck here"}
          </p>
          <p className="text-slate-500 text-xs">PDF files only</p>
        </div>
      </div>

      <div className="mt-5 space-y-3">
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf"
          className="hidden"
          onChange={handleFileChange}
        />
        <button
          onClick={() => inputRef.current?.click()}
          className="w-full py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white font-semibold text-sm transition-colors"
        >
          Choose PDF
        </button>

        {status === "error" && (
          <button
            onClick={reset}
            className="w-full py-3.5 rounded-2xl border border-slate-600 hover:border-slate-500 text-slate-300 hover:text-white text-sm font-medium transition-colors flex items-center justify-center gap-2"
          >
            <X size={15} />
            Clear
          </button>
        )}
      </div>
    </div>
  );
}
