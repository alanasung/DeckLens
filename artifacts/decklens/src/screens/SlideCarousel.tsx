import { useCallback, useEffect } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { ArrowLeft, ArrowRight, ScanText } from "lucide-react";
import { useDeckStore } from "@/store/deckStore";
import type { Tab } from "@/types";

interface Props {
  onSwitchTab: (tab: Tab) => void;
}

export default function SlideCarousel({ onSwitchTab }: Props) {
  const { slides, activeSlideIndex, setActiveSlideIndex, reset } =
    useDeckStore();

  const [emblaRef, emblaApi] = useEmblaCarousel({
    loop: false,
    align: "center",
    dragFree: false,
  });

  const totalSlides = slides.length;
  const showDots = totalSlides <= 20;
  const currentSlide = slides[activeSlideIndex];

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setActiveSlideIndex(emblaApi.selectedScrollSnap());
  }, [emblaApi, setActiveSlideIndex]);

  useEffect(() => {
    if (!emblaApi) return;
    emblaApi.on("select", onSelect);
    return () => {
      emblaApi.off("select", onSelect);
    };
  }, [emblaApi, onSelect]);

  const scrollTo = useCallback(
    (index: number) => {
      emblaApi?.scrollTo(index);
    },
    [emblaApi]
  );

  return (
    <div className="flex flex-col h-full bg-slate-900">
      {/* Header row */}
      <div className="flex items-center justify-between px-4 pt-5 pb-3 flex-shrink-0">
        <button
          onClick={reset}
          className="flex items-center gap-1.5 text-slate-400 hover:text-white transition-colors text-sm font-medium"
        >
          <ArrowLeft size={16} />
          Back
        </button>
        <span className="text-sm font-semibold text-slate-300 tabular-nums">
          {activeSlideIndex + 1} / {totalSlides}
        </span>
      </div>

      {/* Embla carousel */}
      <div className="overflow-hidden flex-shrink-0" ref={emblaRef}>
        <div className="flex touch-pan-y">
          {slides.map((slide, i) => {
            const aspectRatio = slide.height / slide.width;
            return (
              <div key={slide.slideNumber} className="min-w-full px-4">
                <div
                  className="relative w-full rounded-xl overflow-hidden shadow-xl bg-slate-800"
                  style={{ paddingBottom: `${(aspectRatio * 100).toFixed(2)}%` }}
                >
                  <img
                    src={slide.imageDataUrl}
                    alt={`Slide ${slide.slideNumber}`}
                    className="absolute inset-0 w-full h-full object-cover"
                    loading={Math.abs(i - activeSlideIndex) <= 1 ? "eager" : "lazy"}
                    draggable={false}
                  />
                  {/* Provenance badge — shown whenever OCR was needed, even after text is filled */}
                  {slide.needsOcr && (
                    <div className="absolute top-2 right-2 flex items-center gap-1 bg-amber-500/90 rounded px-1.5 py-0.5">
                      <ScanText size={10} className="text-amber-950" />
                      <span className="text-[10px] font-semibold text-amber-950">
                        {slide.ocrUsed ? "OCR" : "No text layer"}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Dot indicators (≤20 slides) or hint */}
      <div className="flex justify-center mt-3 flex-shrink-0 min-h-[16px]">
        {showDots ? (
          <div className="flex items-center gap-1.5">
            {slides.map((_, i) => (
              <button
                key={i}
                onClick={() => scrollTo(i)}
                aria-label={`Go to slide ${i + 1}`}
                className={`rounded-full transition-all duration-200 ${
                  i === activeSlideIndex
                    ? "w-4 h-1.5 bg-indigo-400"
                    : "w-1.5 h-1.5 bg-slate-600 hover:bg-slate-400"
                }`}
              />
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-600">Swipe to navigate</p>
        )}
      </div>

      {/* Extracted text preview */}
      <div className="mx-4 mt-3 flex-1 min-h-0">
        <div className="h-full rounded-xl bg-slate-800 border border-slate-700 p-3 overflow-y-auto">
          {currentSlide?.rawText ? (
            // Text available — either from PDF layer or OCR
            <p className="text-xs text-slate-400 leading-relaxed whitespace-pre-wrap">
              {currentSlide.rawText}
            </p>
          ) : currentSlide?.needsOcr ? (
            // needsOcr but no rawText yet (shouldn't reach here in practice,
            // since carousel only shows after OCR is done — kept as a safe fallback)
            <p className="text-xs text-amber-400/70 italic leading-relaxed">
              No text layer detected on this slide.
            </p>
          ) : (
            <p className="text-xs text-slate-600 italic">No text extracted.</p>
          )}
        </div>
      </div>

      {/* CTA */}
      <div className="px-4 pt-4 pb-5 flex-shrink-0">
        <button
          onClick={() => onSwitchTab("results")}
          className="w-full py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white font-semibold text-sm transition-colors flex items-center justify-center gap-2"
        >
          See evaluation
          <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
}
