import { create } from "zustand";
import type { LayoutLabel, SectionId, SectionAnalysis, FinancialAnalysis } from "@/types";

export interface Slide {
  slideNumber: number;
  imageDataUrl: string;
  rawText: string;
  width: number;
  height: number;
  needsOcr: boolean;
  ocrUsed?: boolean;       // true once OCR has populated rawText; needsOcr stays for provenance
  layoutLabel?: LayoutLabel; // set after heuristic classification
}

export type ParseStatus = "idle" | "parsing" | "done" | "error";
export type OcrStatus = "idle" | "loading_engine" | "running" | "done";
export type SectionsStatus = "idle" | "loading_model" | "analyzing" | "done";

interface DeckState {
  file: File | null;
  status: ParseStatus;
  progress: { current: number; total: number };
  error: string | null;
  slides: Slide[];
  activeSlideIndex: number;
  // OCR phase
  ocrStatus: OcrStatus;
  ocrProgress: { current: number; total: number };
  currentSlideOcrProgress: number;
  // Section-detection phase
  sectionsStatus: SectionsStatus;
  modelLoadProgress: { loaded: number; total: number };
  sectionAnalysis: SectionAnalysis | null;
  // Financial extraction (synchronous, no loading phase)
  financialAnalysis: FinancialAnalysis | null;
}

interface DeckActions {
  setFile: (file: File) => void;
  startLoad: () => void;
  beginParsing: (total: number) => void;
  tickProgress: (current: number) => void;
  setSlides: (slides: Slide[]) => void;
  setError: (error: string) => void;
  setActiveSlideIndex: (i: number) => void;
  // OCR actions
  beginOcr: (total: number) => void;
  tickOcr: (current: number) => void;
  setSlideOcrProgress: (p: number) => void;
  updateSlideOcr: (slideNumber: number, text: string) => void;
  finishOcr: () => void;
  // Layout classification
  setSlideLayouts: (labels: { slideNumber: number; label: LayoutLabel }[]) => void;
  // Section-detection actions
  beginSectionAnalysis: (modelAlreadyReady: boolean) => void;
  setModelReady: () => void;
  tickModelLoad: (loaded: number, total: number) => void;
  setSectionAnalysis: (analysis: SectionAnalysis) => void;
  // Financial extraction action
  setFinancialAnalysis: (analysis: FinancialAnalysis) => void;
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
  sectionsStatus: "idle",
  modelLoadProgress: { loaded: 0, total: 0 },
  sectionAnalysis: null,
  financialAnalysis: null,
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
      sectionsStatus: "idle",
    }),

  setActiveSlideIndex: (activeSlideIndex) => set({ activeSlideIndex }),

  // ── OCR ──────────────────────────────────────────────────────────────────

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

  // ── Layout classification ─────────────────────────────────────────────────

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

  // ── Section detection ─────────────────────────────────────────────────────

  beginSectionAnalysis: (modelAlreadyReady) =>
    set({
      sectionsStatus: modelAlreadyReady ? "analyzing" : "loading_model",
      modelLoadProgress: { loaded: 0, total: 0 },
    }),

  setModelReady: () => set({ sectionsStatus: "analyzing" }),

  tickModelLoad: (loaded, total) =>
    set({ modelLoadProgress: { loaded, total } }),

  setSectionAnalysis: (sectionAnalysis) =>
    set({ sectionAnalysis, sectionsStatus: "done" }),

  // ── Financial extraction ──────────────────────────────────────────────────

  setFinancialAnalysis: (financialAnalysis) => set({ financialAnalysis }),

  reset: () => set({ ...initialState }),
}));

// ── Derived selectors ──────────────────────────────────────────────────────
export const selectOcrSlideCount = (s: DeckStore): number =>
  s.slides.filter((slide) => slide.needsOcr).length;
