import { useCallback, useEffect, useMemo, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { ArrowLeft, ArrowRight, DollarSign, ScanText, X } from "lucide-react";
import { useDeckStore } from "@/store/deckStore";
import { SEQUOIA_SECTIONS } from "@/lib/sequoiaSections";
import type { FinancialAnalysis, Tab, LayoutLabel } from "@/types";

interface Props {
  onSwitchTab: (tab: Tab) => void;
}

// ── Layout badge config — muted chart-palette variants ────────────────────
const LAYOUT_BADGE: Record<LayoutLabel, { bg: string; text: string; label: string }> = {
  title:           { bg: "hsl(var(--muted))",                    text: "hsl(var(--muted-foreground))", label: "title"    },
  one_idea:        { bg: "hsl(var(--chart-4) / 0.15)",           text: "hsl(var(--chart-4))",          label: "one idea" },
  dense_paragraph: { bg: "hsl(var(--chart-5) / 0.15)",           text: "hsl(var(--chart-5))",          label: "dense"    },
  chart_or_data:   { bg: "hsl(var(--chart-2) / 0.15)",           text: "hsl(var(--chart-2))",          label: "chart"    },
  team:            { bg: "hsl(var(--chart-3) / 0.15)",           text: "hsl(var(--chart-3))",          label: "team"     },
  other:           { bg: "hsl(var(--muted))",                    text: "hsl(var(--muted-foreground))", label: "other"    },
};

const SECTION_NAME: Record<string, string> = Object.fromEntries(
  SEQUOIA_SECTIONS.map((s) => [s.id, s.name])
);

function fmtUsd(n: number): string {
  if (n >= 1e9) return `$${(n / 1e9).toFixed(1)}B`;
  if (n >= 1e6) return `$${(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `$${(n / 1e3).toFixed(0)}K`;
  return `$${n}`;
}

function buildFinanceSlides(fa: FinancialAnalysis): Set<number> {
  const s = new Set<number>();
  for (const d of fa.dollarsFound) s.add(d.slideNumber);
  if (fa.tamSamSom.tam) s.add(fa.tamSamSom.tam.slideNumber);
  if (fa.tamSamSom.sam) s.add(fa.tamSamSom.sam.slideNumber);
  if (fa.tamSamSom.som) s.add(fa.tamSamSom.som.slideNumber);
  if (fa.fundingAsk) s.add(fa.fundingAsk.slideNumber);
  if (fa.useOfFunds) s.add(fa.useOfFunds.slideNumber);
  if (fa.hockeyStickFlag.detected && fa.hockeyStickFlag.slideNumber !== null) {
    s.add(fa.hockeyStickFlag.slideNumber);
  }
  return s;
}

// ── Finance detail panel ───────────────────────────────────────────────────

function FinancePanel({
  slideNumber,
  analysis,
  onClose,
}: {
  slideNumber: number;
  analysis: FinancialAnalysis;
  onClose: () => void;
}) {
  const { tam, sam, som } = analysis.tamSamSom;
  const dollars = analysis.dollarsFound.filter((d) => d.slideNumber === slideNumber);
  const ask = analysis.fundingAsk?.slideNumber === slideNumber ? analysis.fundingAsk : null;
  const uof = analysis.useOfFunds?.slideNumber === slideNumber ? analysis.useOfFunds : null;
  const tamHere = tam?.slideNumber === slideNumber ? tam : null;
  const samHere = sam?.slideNumber === slideNumber ? sam : null;
  const somHere = som?.slideNumber === slideNumber ? som : null;
  const stick =
    analysis.hockeyStickFlag.detected &&
    analysis.hockeyStickFlag.slideNumber === slideNumber
      ? analysis.hockeyStickFlag
      : null;
  const hasStructured = tamHere || samHere || somHere || ask || uof || stick;

  return (
    <div className="mx-4 mt-3 flex-1 min-h-0">
      <div
        className="h-full rounded-xl p-3 overflow-y-auto"
        style={{
          backgroundColor: "hsl(var(--card))",
          border: "1px solid hsl(var(--chart-1) / 0.25)",
        }}
      >
        <div className="flex items-center justify-between mb-2.5">
          <span
            className="text-[11px] font-semibold uppercase tracking-wide"
            style={{ color: "hsl(var(--chart-1))" }}
          >
            Financial signals — slide {slideNumber}
          </span>
          <button
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground transition-colors"
            aria-label="Close finance panel"
          >
            <X size={13} />
          </button>
        </div>

        <div className="space-y-1.5">
          {tamHere && <Row label="TAM" value={fmtUsd(tamHere.valueUsd)} raw={tamHere.raw} />}
          {samHere && <Row label="SAM" value={fmtUsd(samHere.valueUsd)} raw={samHere.raw} />}
          {somHere && <Row label="SOM" value={fmtUsd(somHere.valueUsd)} raw={somHere.raw} />}
          {ask && (
            <Row
              label="Funding ask"
              value={[ask.amountUsd ? fmtUsd(ask.amountUsd) : null, ask.round].filter(Boolean).join(" ") || ask.raw}
            />
          )}
          {uof && uof.breakdown.length > 0 && (
            <div>
              <p className="text-[10px] text-muted-foreground mb-0.5 uppercase tracking-wide">Use of funds</p>
              {uof.breakdown.map((b, i) => (
                <p key={i} className="text-xs text-foreground ml-1">
                  · {b.percentage}% <span className="capitalize">{b.label}</span>
                </p>
              ))}
            </div>
          )}
          {stick && (
            <p className="text-[11px] mt-0.5" style={{ color: "hsl(var(--chart-3))" }}>
              ⚠ {stick.reason}
            </p>
          )}
          {!hasStructured && dollars.length > 0 && (
            <div>
              <p className="text-[10px] text-muted-foreground mb-0.5 uppercase tracking-wide">Amounts found</p>
              <div className="flex flex-wrap gap-1">
                {dollars.slice(0, 8).map((d, i) => (
                  <span key={i} className="text-[10px] bg-secondary text-foreground px-1.5 py-0.5 rounded">
                    {d.raw}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Row({ label, value, raw }: { label: string; value: string; raw?: string }) {
  return (
    <p className="text-xs text-foreground">
      <span className="text-muted-foreground">{label}: </span>
      <span className="font-medium">{value}</span>
      {raw && raw !== value && <span className="text-muted-foreground/50 ml-1">({raw})</span>}
    </p>
  );
}

// ── Main component ─────────────────────────────────────────────────────────

export default function SlideCarousel({ onSwitchTab }: Props) {
  const { slides, activeSlideIndex, setActiveSlideIndex, sectionAnalysis, financialAnalysis, reset } =
    useDeckStore();

  const [financePanelSlide, setFinancePanelSlide] = useState<number | null>(null);

  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: false, align: "center", dragFree: false });

  const totalSlides = slides.length;
  const showDots = totalSlides <= 20;
  const currentSlide = slides[activeSlideIndex];

  const financeSlides = useMemo(
    () => (financialAnalysis ? buildFinanceSlides(financialAnalysis) : new Set<number>()),
    [financialAnalysis]
  );

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setActiveSlideIndex(emblaApi.selectedScrollSnap());
    setFinancePanelSlide(null);
  }, [emblaApi, setActiveSlideIndex]);

  useEffect(() => {
    if (!emblaApi) return;
    emblaApi.on("select", onSelect);
    return () => { emblaApi.off("select", onSelect); };
  }, [emblaApi, onSelect]);

  useEffect(() => {
    if (!emblaApi) return;
    if (emblaApi.selectedScrollSnap() === activeSlideIndex) return;
    emblaApi.scrollTo(activeSlideIndex);
  }, [emblaApi, activeSlideIndex]);

  const scrollTo = useCallback((index: number) => emblaApi?.scrollTo(index), [emblaApi]);

  return (
    <div className="flex flex-col h-full bg-background">
      {/* Header */}
      <div className="flex items-center justify-between px-4 pt-5 pb-3 flex-shrink-0">
        <button
          onClick={reset}
          className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground transition-colors text-sm font-medium"
        >
          <ArrowLeft size={16} />
          Back
        </button>
        <span className="text-sm font-semibold text-foreground tabular-nums">
          {activeSlideIndex + 1} / {totalSlides}
        </span>
      </div>

      {/* Embla carousel */}
      <div className="overflow-hidden flex-shrink-0" ref={emblaRef}>
        <div className="flex touch-pan-y">
          {slides.map((slide, i) => {
            const aspectRatio = slide.height / slide.width;
            const layoutBadge = slide.layoutLabel ? LAYOUT_BADGE[slide.layoutLabel] : null;
            const detectedSection = sectionAnalysis?.slideToSection[slide.slideNumber] ?? null;
            const sectionName = detectedSection ? SECTION_NAME[detectedSection] : null;
            const hasFinance = financeSlides.has(slide.slideNumber);
            const financePanelOpen = financePanelSlide === slide.slideNumber;

            return (
              <div key={slide.slideNumber} className="min-w-full px-4">
                <div
                  className="relative w-full rounded-xl overflow-hidden shadow-xl"
                  style={{
                    backgroundColor: "hsl(var(--card))",
                    paddingBottom: `${(aspectRatio * 100).toFixed(2)}%`,
                  }}
                >
                  <img
                    src={slide.imageDataUrl}
                    alt={`Slide ${slide.slideNumber}`}
                    className="absolute inset-0 w-full h-full object-cover"
                    loading={Math.abs(i - activeSlideIndex) <= 1 ? "eager" : "lazy"}
                    draggable={false}
                  />

                  {/* Section chip — violet via chart-2 */}
                  {sectionName && (
                    <div className="absolute top-2 left-2">
                      <span
                        className="text-[10px] font-semibold px-1.5 py-0.5 rounded"
                        style={{
                          backgroundColor: "hsl(var(--chart-2) / 0.15)",
                          color: "hsl(var(--chart-2))",
                        }}
                      >
                        {sectionName}
                      </span>
                    </div>
                  )}

                  {/* Layout + OCR badges */}
                  <div className="absolute top-2 right-2 flex flex-col items-end gap-1">
                    {layoutBadge && (
                      <span
                        className="text-[10px] font-semibold px-1.5 py-0.5 rounded"
                        style={{ backgroundColor: layoutBadge.bg, color: layoutBadge.text }}
                      >
                        {layoutBadge.label}
                      </span>
                    )}
                    {slide.needsOcr && (
                      <span
                        className="text-[10px] font-semibold px-1.5 py-0.5 rounded flex items-center gap-1"
                        style={{
                          backgroundColor: "hsl(var(--chart-3) / 0.15)",
                          color: "hsl(var(--chart-3))",
                        }}
                      >
                        <ScanText size={10} />
                        {slide.ocrUsed ? "OCR" : "No text layer"}
                      </span>
                    )}
                  </div>

                  {/* Finance badge — cyan via chart-1 */}
                  {hasFinance && (
                    <div className="absolute bottom-2 left-2">
                      <button
                        onClick={() => setFinancePanelSlide(financePanelOpen ? null : slide.slideNumber)}
                        className="flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded transition-colors"
                        style={{
                          backgroundColor: financePanelOpen
                            ? "hsl(var(--chart-1) / 0.35)"
                            : "hsl(var(--chart-1) / 0.15)",
                          color: "hsl(var(--chart-1))",
                        }}
                        aria-label="Show financial signals"
                      >
                        <DollarSign size={10} />$
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Dot indicators */}
      <div className="flex justify-center mt-3 flex-shrink-0 min-h-[16px]">
        {showDots ? (
          <div className="flex items-center gap-1.5">
            {slides.map((_, i) => (
              <button
                key={i}
                onClick={() => scrollTo(i)}
                aria-label={`Go to slide ${i + 1}`}
                className="rounded-full transition-all duration-200"
                style={{
                  width: i === activeSlideIndex ? "16px" : "6px",
                  height: "6px",
                  backgroundColor: i === activeSlideIndex
                    ? "hsl(var(--primary))"
                    : "hsl(var(--border))",
                }}
              />
            ))}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">Swipe to navigate</p>
        )}
      </div>

      {/* Finance detail panel or text preview */}
      {financePanelSlide !== null && financialAnalysis ? (
        <FinancePanel
          slideNumber={financePanelSlide}
          analysis={financialAnalysis}
          onClose={() => setFinancePanelSlide(null)}
        />
      ) : (
        <div className="mx-4 mt-3 flex-1 min-h-0">
          <div
            className="h-full rounded-xl p-3 overflow-y-auto"
            style={{
              backgroundColor: "hsl(var(--card))",
              border: "1px solid hsl(var(--border))",
            }}
          >
            {currentSlide?.rawText ? (
              <p className="text-xs text-muted-foreground leading-relaxed whitespace-pre-wrap">
                {currentSlide.rawText}
              </p>
            ) : currentSlide?.needsOcr ? (
              <p className="text-xs italic leading-relaxed" style={{ color: "hsl(var(--chart-3) / 0.7)" }}>
                No text layer detected on this slide.
              </p>
            ) : (
              <p className="text-xs text-muted-foreground/50 italic">No text extracted.</p>
            )}
          </div>
        </div>
      )}

      {/* CTA */}
      <div className="px-4 pt-4 pb-5 flex-shrink-0">
        <button
          onClick={() => onSwitchTab("results")}
          className="w-full py-3.5 rounded-2xl font-semibold text-sm transition-colors flex items-center justify-center gap-2"
          style={{
            backgroundColor: "hsl(var(--primary))",
            color: "hsl(var(--primary-foreground))",
          }}
        >
          See evaluation
          <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
}
