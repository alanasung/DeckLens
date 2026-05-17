import { create } from "zustand";

export interface Slide {
  slideNumber: number;
  imageDataUrl: string;
  rawText: string;
  width: number;
  height: number;
  needsOcr: boolean;
}

export type ParseStatus = "idle" | "parsing" | "done" | "error";

interface DeckState {
  file: File | null;
  status: ParseStatus;
  progress: { current: number; total: number };
  error: string | null;
  slides: Slide[];
  activeSlideIndex: number;
}

interface DeckActions {
  setFile: (file: File) => void;
  startLoad: () => void;
  beginParsing: (total: number) => void;
  tickProgress: (current: number) => void;
  setSlides: (slides: Slide[]) => void;
  setError: (error: string) => void;
  setActiveSlideIndex: (i: number) => void;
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

  setError: (error) => set({ status: "error", error }),

  setActiveSlideIndex: (activeSlideIndex) => set({ activeSlideIndex }),

  reset: () => set({ ...initialState }),
}));

export const selectOcrSlideCount = (s: DeckStore): number =>
  s.slides.filter((slide) => slide.needsOcr).length;
