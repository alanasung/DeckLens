const PILLARS = [
  { label: "Storytelling", color: "bg-indigo-500" },
  { label: "Business Fundamentals", color: "bg-violet-500" },
  { label: "Financials", color: "bg-sky-500" },
] as const;

export default function ResultsScreen() {
  return (
    <div className="flex flex-col h-full bg-slate-900 p-5">
      {/* Header */}
      <div className="pt-4 pb-5">
        <h1 className="text-2xl font-bold text-white tracking-tight">Results</h1>
        <p className="text-sm text-slate-400 mt-1">
          Your evaluation scores will appear here
        </p>
      </div>

      {/* Overall score placeholder */}
      <div className="rounded-2xl bg-slate-800 border border-slate-700 p-5 flex flex-col items-center gap-2 mb-4">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest">
          Overall Score
        </p>
        <p className="text-5xl font-bold text-slate-600">—</p>
        <p className="text-xs text-slate-600">Upload a deck to get started</p>
      </div>

      {/* Pillar breakdown placeholders */}
      <div className="space-y-3">
        {PILLARS.map(({ label, color }) => (
          <div
            key={label}
            className="rounded-xl bg-slate-800 border border-slate-700 p-4"
          >
            <div className="flex justify-between items-center mb-2.5">
              <span className="text-sm font-medium text-slate-300">{label}</span>
              <span className="text-sm font-bold text-slate-600">—</span>
            </div>
            <div className="h-2 rounded-full bg-slate-700 overflow-hidden">
              <div className={`h-full w-0 ${color} rounded-full`} />
            </div>
          </div>
        ))}
      </div>

      <p className="text-xs text-slate-600 text-center mt-5 px-4">
        All ML inference runs in your browser — no data is sent to any server.
      </p>
    </div>
  );
}
