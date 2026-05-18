import { create } from "zustand";
import type { LayoutLabel, SectionId, SectionAnalysis, FinancialAnalysis } from "@/types";

export interface Slide {
  slideNumber: number;
  imageDataUrl: string;
  rawText: string;
  width: number;
  height: number;
  needsOcr: boolean;
  ocrUsed?: boolean;
  layoutLabel?: LayoutLabel;
}

export type ParseStatus = "idle" | "parsing" | "done" | "error";
export type OcrStatus = "idle" | "loading_engine" | "running" | "done";
export type SectionsStatus = "idle" | "loading_model" | "analyzing" | "done";

interface DeckState {
  hasEnteredApp: boolean;
  file: File | null;
  status: ParseStatus;
  progress: { current: number; total: number };
  error: string | null;
  slides: Slide[];
  activeSlideIndex: number;
  ocrStatus: OcrStatus;
  ocrProgress: { current: number; total: number };
  currentSlideOcrProgress: number;
  sectionsStatus: SectionsStatus;
  modelLoadProgress: { loaded: number; total: number };
  sectionAnalysis: SectionAnalysis | null;
  financialAnalysis: FinancialAnalysis | null;
}

interface DeckActions {
  setHasEnteredApp: (v: boolean) => void;
  setFile: (file: File) => void;
  startLoad: () => void;
  beginParsing: (total: number) => void;
  tickProgress: (current: number) => void;
  setSlides: (slides: Slide[]) => void;
  setError: (error: string) => void;
  setActiveSlideIndex: (i: number) => void;
  beginOcr: (total: number) => void;
  tickOcr: (current: number) => void;
  setSlideOcrProgress: (p: number) => void;
  updateSlideOcr: (slideNumber: number, text: string) => void;
  finishOcr: () => void;
  setSlideLayouts: (labels: { slideNumber: number; label: LayoutLabel }[]) => void;
  beginSectionAnalysis: (modelAlreadyReady: boolean) => void;
  setModelReady: () => void;
  tickModelLoad: (loaded: number, total: number) => void;
  setSectionAnalysis: (analysis: SectionAnalysis) => void;
  setFinancialAnalysis: (analysis: FinancialAnalysis) => void;
  reset: () => void;
}

export type DeckStore = DeckState & DeckActions;

const initialState: DeckState = {
  hasEnteredApp: false,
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

  setHasEnteredApp: (v) => set({ hasEnteredApp: v }),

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

  setFinancialAnalysis: (financialAnalysis) => set({ financialAnalysis }),

  reset: () => set({ ...initialState, hasEnteredApp: true }),
}));

export const selectOcrSlideCount = (s: DeckStore): number =>
  s.slides.filter((slide) => slide.needsOcr).length;
