import { create } from "zustand";
import type { LayoutLabel } from "@/types";

export interface Slide {
  slideNumber: number;
  imageDataUrl: string;
  rawText: string;
  width: number;
  height: number;
  needsOcr: boolean;
  ocrUsed?: boolean;      // true once OCR has populated rawText; needsOcr stays true for provenance
  layoutLabel?: LayoutLabel; // set after heuristic classification
}

export type ParseStatus = "idle" | "parsing" | "done" | "error";
export type OcrStatus = "idle" | "loading_engine" | "running" | "done";

interface DeckState {
  file: File | null;
  status: ParseStatus;
  progress: { current: number; total: number };
  error: string | null;
  slides: Slide[];
  activeSlideIndex: number;
  ocrStatus: OcrStatus;
  ocrProgress: { current: number; total: number };
  currentSlideOcrProgress: number; // 0.0–1.0 sub-progress within the current OCR slide
}

interface DeckActions {
  setFile: (file: File) => void;
  startLoad: () => void;
  beginParsing: (total: number) => void;
  tickProgress: (current: number) => void;
  setSlides: (slides: Slide[]) => void;
  setError: (error: string) => void;
  setActiveSlideIndex: (i: number) => void;
  // OCR phase actions
  beginOcr: (total: number) => void;
  tickOcr: (current: number) => void;
  setSlideOcrProgress: (p: number) => void;
  updateSlideOcr: (slideNumber: number, text: string) => void;
  finishOcr: () => void;
  // Layout classification action
  setSlideLayouts: (labels: { slideNumber: number; label: LayoutLabel }[]) => void;
  reset: () => void;
}

export type DeckStore = DeckState & DeckActions;

const initialState: DeckState = {
  file: null,
  status: "idle",
  progress: { current: 0, total: 0 },
  error: null,
  slides: [],
  activeSlideIndex: 0,
  ocrStatus: "idle",
  ocrProgress: { current: 0, total: 0 },
  currentSlideOcrProgress: 0,
};

export const useDeckStore = create<DeckStore>((set) => ({
  ...initialState,

  setFile: (file) => set({ file }),

  startLoad: () =>
    set({ status: "parsing", progress: { current: 0, total: 0 }, error: null }),

  beginParsing: (total) =>
    set((s) => ({ progress: { ...s.progress, total } })),

  tickProgress: (current) =>
    set((s) => ({ progress: { ...s.progress, current } })),

  setSlides: (slides) =>
    set({ slides, status: "done", activeSlideIndex: 0 }),

  setError: (error) =>
    set({
      status: "error",
      error,
      ocrStatus: "idle",
      currentSlideOcrProgress: 0,
    }),

  setActiveSlideIndex: (activeSlideIndex) => set({ activeSlideIndex }),

  // ── OCR actions ────────────────────────────────────────────────────────────

  beginOcr: (total) =>
    set({
      ocrStatus: "loading_engine",
      ocrProgress: { current: 0, total },
      currentSlideOcrProgress: 0,
    }),

  tickOcr: (current) =>
    set((s) => ({
      ocrStatus: "running" as OcrStatus,
      ocrProgress: { ...s.ocrProgress, current },
      currentSlideOcrProgress: 0,
    })),

  setSlideOcrProgress: (p) => set({ currentSlideOcrProgress: p }),

  updateSlideOcr: (slideNumber, text) =>
    set((s) => ({
      slides: s.slides.map((slide) =>
        slide.slideNumber === slideNumber
          ? { ...slide, rawText: text, ocrUsed: true }
          : slide
      ),
    })),

  finishOcr: () =>
    set({ ocrStatus: "done", currentSlideOcrProgress: 0 }),

  // ── Layout classification action ───────────────────────────────────────────

  setSlideLayouts: (labels) => {
    const labelMap = new Map(labels.map((l) => [l.slideNumber, l.label]));
    set((s) => ({
      slides: s.slides.map((slide) =>
        labelMap.has(slide.slideNumber)
          ? { ...slide, layoutLabel: labelMap.get(slide.slideNumber) }
          : slide
      ),
    }));
  },

  reset: () => set({ ...initialState }),
}));

// ── Derived selectors ──────────────────────────────────────────────────────
export const selectOcrSlideCount = (s: DeckStore): number =>
  s.slides.filter((slide) => slide.needsOcr).length;
