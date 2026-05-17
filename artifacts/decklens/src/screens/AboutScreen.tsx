const PILLARS = ["Storytelling", "Business Fundamentals", "Financials"] as const;

const STACK = [
  { name: "Vite + React + TypeScript", status: "active" },
  { name: "Tailwind CSS", status: "active" },
  { name: "vite-plugin-pwa (PWA / offline)", status: "active" },
  { name: "Zustand (state management)", status: "active" },
  { name: "pdf.js (PDF parsing)", status: "active" },
  { name: "embla-carousel (slide viewer)", status: "active" },
  { name: "@xenova/transformers (embeddings)", status: "coming" },
  { name: "tesseract.js (OCR fallback)", status: "coming" },
] as const;

export default function AboutScreen() {
  return (
    <div className="flex flex-col h-full bg-slate-900 p-5 overflow-y-auto">
      <div className="pt-4 pb-5">
        <h1 className="text-2xl font-bold text-white tracking-tight">About</h1>
        <p className="text-sm text-slate-400 mt-1">DeckLens — on-device pitch analysis</p>
      </div>

      <div className="space-y-4 pb-4">
        {/* How it works */}
        <div className="rounded-xl bg-slate-800 border border-slate-700 p-4">
          <h2 className="text-sm font-semibold text-slate-200 mb-2">How it works</h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            DeckLens evaluates your pitch deck entirely in the browser using ONNX
            Runtime Web. No slides, text, or data are ever uploaded to a server —
            all ML inference runs on your device.
          </p>
        </div>

        {/* Scoring pillars */}
        <div className="rounded-xl bg-slate-800 border border-slate-700 p-4">
          <h2 className="text-sm font-semibold text-slate-200 mb-3">Evaluation pillars</h2>
          <div className="space-y-2">
            {PILLARS.map((pillar, i) => (
              <div key={pillar} className="flex items-center gap-3">
                <div className="w-6 h-6 rounded-full bg-indigo-500/20 flex items-center justify-center flex-shrink-0">
                  <span className="text-indigo-400 text-xs font-bold">{i + 1}</span>
                </div>
                <span className="text-sm text-slate-300">{pillar}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Tech stack */}
        <div className="rounded-xl bg-slate-800 border border-slate-700 p-4">
          <h2 className="text-sm font-semibold text-slate-200 mb-3">Tech stack</h2>
          <div className="space-y-2">
            {STACK.map(({ name, status }) => (
              <div key={name} className="flex items-center justify-between gap-2">
                <span className="text-xs text-slate-400">{name}</span>
                <span
                  className={`text-[10px] font-semibold px-1.5 py-0.5 rounded flex-shrink-0 ${
                    status === "active"
                      ? "bg-emerald-500/15 text-emerald-400"
                      : "bg-slate-700 text-slate-500"
                  }`}
                >
                  {status === "active" ? "active" : "soon"}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Privacy note */}
        <div className="rounded-xl border border-dashed border-slate-700 p-4">
          <p className="text-xs text-slate-500 text-center leading-relaxed">
            All processing happens on your device. DeckLens is a Progressive Web
            App — install it from your browser for offline use.
          </p>
        </div>
      </div>
    </div>
  );
}
