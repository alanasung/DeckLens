import { Shield, Cpu, AlertTriangle, BookOpen, Layers } from "lucide-react";

const RUBRIC = [
  {
    pillar: "Storytelling",
    colorVar: "--chart-1",
    max: 35,
    checks: [
      { label: "10-20-30 slide count (8–12 slides = full, 6–14 = half)", pts: 10 },
      { label: "One idea per slide — 2 pts deducted per dense-text slide", pts: 15 },
      { label: "Airport test — Problem + Solution + Business Model in first 5 slides", pts: 10 },
    ],
  },
  {
    pillar: "Business Fundamentals",
    colorVar: "--chart-4",
    max: 40,
    checks: [
      { label: "4 pts × 10 Sequoia framework sections (Company Purpose, Problem, Solution, Why Now, Market Size, Competition, Product, Business Model, Team, Financials & Ask)", pts: 40 },
    ],
  },
  {
    pillar: "Financials",
    colorVar: "--chart-3",
    max: 25,
    checks: [
      { label: "Funding ask with specific amount and round type", pts: 10 },
      { label: "Use-of-funds breakdown (≥2 line items = full)", pts: 5 },
      { label: "TAM / SAM / SOM all present (~1.67 pts each)", pts: 5 },
      { label: "No hockey-stick projection detected", pts: 5 },
    ],
  },
];

const STACK = [
  { name: "Vite + React + TypeScript",    note: "App shell & build" },
  { name: "Tailwind CSS + framer-motion", note: "Styling & animation" },
  { name: "vite-plugin-pwa + Workbox",    note: "PWA & offline cache" },
  { name: "pdfjs-dist",                   note: "PDF parsing + slide rendering" },
  { name: "Tesseract.js",                 note: "OCR fallback for image-only slides" },
  { name: "@xenova/transformers",         note: "MiniLM embeddings (ONNX Runtime Web)" },
  { name: "Zustand",                      note: "Client state management" },
  { name: "jsPDF",                        note: "Client-side report generation" },
];

const LIMITATIONS = [
  "Works best with English-language decks — section detector is tuned for English vocabulary",
  "Dollar amounts embedded in charts or rasterised images won't be parsed by the financial extractor",
  "Very short slides (< 20 words) may confuse the section embeddings — add brief captions",
  "OCR accuracy varies with font quality and image resolution; blurry scans score lower",
  "Score is a heuristic signal, not a funding guarantee — investor preferences vary widely",
  "First run downloads ~25 MB of model weights; subsequent runs use the browser cache",
];

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={`rounded-2xl p-4 ${className}`}
      style={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))" }}
    >
      {children}
    </div>
  );
}

function SectionHeading({ icon: Icon, label }: { icon: React.ElementType; label: string }) {
  return (
    <div className="flex items-center gap-2 mb-3">
      <Icon size={15} className="text-muted-foreground flex-shrink-0" />
      <h2 className="text-sm font-semibold text-foreground">{label}</h2>
    </div>
  );
}

export default function AboutScreen() {
  return (
    <div className="flex flex-col h-full bg-background overflow-y-auto">
      <div className="px-4 pt-6 pb-4 flex-shrink-0">
        <h1
          className="text-2xl font-bold tracking-tight text-foreground"
          style={{ fontFamily: "var(--app-font-display)" }}
        >
          About
        </h1>
        <p className="text-sm text-muted-foreground mt-1">DeckLens — on-device pitch deck analysis</p>
      </div>

      <div className="px-4 pb-6 space-y-3">

        {/* What it does */}
        <Card>
          <SectionHeading icon={BookOpen} label="What DeckLens does" />
          <p className="text-xs text-muted-foreground leading-relaxed">
            DeckLens evaluates pitch decks entirely in your browser using semantic embeddings and
            heuristic layout analysis. Upload a PDF — text is extracted, slides are classified,
            sections are matched to the Sequoia framework, and financials are detected via pattern
            matching. A 0–100 score with three pillar breakdowns and actionable issues is produced
            in seconds.{" "}
            <span className="text-foreground font-medium">
              No slides, text, or data are ever sent to a server.
            </span>
          </p>
        </Card>

        {/* Scoring rubric */}
        <Card>
          <SectionHeading icon={Layers} label="Scoring rubric" />
          <div className="space-y-4">
            {RUBRIC.map(({ pillar, colorVar, max, checks }) => (
              <div key={pillar}>
                <div
                  className="flex items-center gap-2 mb-2 px-2.5 py-1.5 rounded-lg"
                  style={{
                    backgroundColor: `hsl(var(${colorVar}) / 0.10)`,
                    border: `1px solid hsl(var(${colorVar}) / 0.25)`,
                  }}
                >
                  <span
                    className="w-2 h-2 rounded-full flex-shrink-0"
                    style={{ backgroundColor: `hsl(var(${colorVar}))` }}
                  />
                  <span className="text-xs font-semibold" style={{ color: `hsl(var(${colorVar}))` }}>
                    {pillar}
                  </span>
                  <span className="ml-auto text-[11px] text-muted-foreground tabular-nums">{max} pts</span>
                </div>
                <div className="space-y-1.5 pl-1">
                  {checks.map((c) => (
                    <div key={c.label} className="flex items-start gap-2">
                      <span className="text-muted-foreground/50 text-[11px] mt-0.5 flex-shrink-0 tabular-nums w-8 text-right">{c.pts}pt</span>
                      <p className="text-[11px] text-muted-foreground leading-relaxed">{c.label}</p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Architecture */}
        <Card>
          <SectionHeading icon={Cpu} label="On-device architecture" />
          <div className="space-y-2 text-[11px] text-muted-foreground leading-relaxed font-mono">
            <div className="flex items-center gap-2">
              <span className="font-semibold" style={{ color: "hsl(var(--primary))" }}>PDF file</span>
              <span className="text-muted-foreground/40">→</span>
              <span>pdfjs-dist (text + slide render)</span>
            </div>
            <div className="pl-4 flex items-center gap-2">
              <span className="text-muted-foreground/40">↙ no text layer</span>
            </div>
            <div className="pl-8 flex items-center gap-2">
              <span style={{ color: "hsl(var(--chart-3))" }}>Tesseract.js OCR</span>
              <span className="text-muted-foreground/40">(~10 MB, one-time)</span>
            </div>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-muted-foreground/40">text →</span>
              <span style={{ color: "hsl(var(--chart-2))" }}>@xenova/transformers</span>
              <span className="text-muted-foreground/40">(MiniLM, ~25 MB)</span>
            </div>
            <div className="pl-4 flex items-center gap-2">
              <span className="text-muted-foreground/40">→ cosine similarity → section labels</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground/40">text →</span>
              <span style={{ color: "hsl(var(--chart-4))" }}>regex heuristics</span>
              <span className="text-muted-foreground/40">→ financial signals</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground/40">all →</span>
              <span className="text-foreground font-semibold">scoring.ts</span>
              <span className="text-muted-foreground/40">→ 0–100 score</span>
            </div>
          </div>
          <p className="text-[10px] text-muted-foreground/40 mt-3 italic">
            ONNX Runtime Web runs the transformer model directly in the browser via WebAssembly.
          </p>
        </Card>

        {/* Tech stack */}
        <Card>
          <SectionHeading icon={Layers} label="Tech stack" />
          <div className="space-y-2">
            {STACK.map(({ name, note }) => (
              <div key={name} className="flex items-start justify-between gap-3">
                <span className="text-xs text-foreground font-medium">{name}</span>
                <span className="text-[10px] text-muted-foreground text-right flex-shrink-0 mt-0.5">{note}</span>
              </div>
            ))}
          </div>
        </Card>

        {/* Limitations */}
        <Card>
          <SectionHeading icon={AlertTriangle} label="Limitations" />
          <div className="space-y-2">
            {LIMITATIONS.map((text, i) => (
              <div key={i} className="flex items-start gap-2">
                <span className="text-muted-foreground/40 text-xs mt-0.5 flex-shrink-0">·</span>
                <p className="text-xs text-muted-foreground leading-relaxed">{text}</p>
              </div>
            ))}
          </div>
        </Card>

        {/* Privacy */}
        <div
          className="rounded-2xl p-4"
          style={{ border: "1px dashed hsl(var(--border))" }}
        >
          <div className="flex items-center gap-2 mb-2">
            <Shield size={13} style={{ color: "hsl(var(--status-excellent))" }} />
            <span className="text-xs font-semibold" style={{ color: "hsl(var(--status-excellent))" }}>
              100% private
            </span>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            All PDF parsing, OCR, embedding inference, and scoring runs entirely on your device.
            DeckLens makes no network requests beyond the one-time model download from the Xenova
            CDN. Install it as a PWA for fully offline use.
          </p>
        </div>

      </div>
    </div>
  );
}
