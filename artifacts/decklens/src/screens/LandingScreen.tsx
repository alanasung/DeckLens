import { useDeckStore } from "@/store/deckStore";

interface Props {
  onHowItWorks: () => void;
}

export default function LandingScreen({ onHowItWorks }: Props) {
  const setHasEnteredApp = useDeckStore((s) => s.setHasEnteredApp);

  return (
    <div className="relative flex flex-col h-full min-h-screen select-none">

      {/* Top wordmark */}
      <div className="flex-shrink-0 px-6 pt-8">
        <span
          className="text-[10px] font-semibold tracking-[0.25em] uppercase"
          style={{ color: "hsl(var(--muted-foreground))" }}
        >
          DECKLENS
        </span>
      </div>

      {/* Centred hero */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 pb-4">
        <h1
          className="text-5xl font-bold tracking-tight text-center leading-none mb-4"
          style={{
            fontFamily: "var(--app-font-display)",
            color: "hsl(var(--primary))",
          }}
        >
          DeckLens
        </h1>

        <p
          className="text-lg text-center leading-snug max-w-[280px] mb-8"
          style={{ color: "hsl(var(--muted-foreground))" }}
        >
          Pitch deck evaluation.
          <br />
          Entirely on your device.
        </p>

        {/* Running locally indicator */}
        <div className="flex items-center gap-2">
          <span
            className="w-2 h-2 rounded-full flex-shrink-0"
            style={{
              backgroundColor: "hsl(var(--primary))",
              animation: "local-pulse 2s ease-in-out infinite",
            }}
          />
          <span
            className="text-xs font-medium"
            style={{ color: "hsl(var(--muted-foreground))" }}
          >
            Running locally
          </span>
        </div>
      </div>

      {/* Bottom CTAs */}
      <div className="flex-shrink-0 px-6 pb-10 flex flex-col gap-3">
        {/* Primary CTA */}
        <button
          onClick={() => setHasEnteredApp(true)}
          className="w-full py-4 rounded-2xl font-semibold text-base transition-all duration-200 active:scale-[0.98]"
          style={{
            backgroundColor: "hsl(var(--primary))",
            color: "hsl(var(--primary-foreground))",
            fontFamily: "var(--app-font-display)",
            animation: "cta-glow-pulse 3s ease-in-out infinite",
          }}
        >
          Begin analysis →
        </button>

        {/* Ghost CTA */}
        <button
          onClick={onHowItWorks}
          className="w-full py-3.5 rounded-2xl font-medium text-sm transition-colors border"
          style={{
            borderColor: "hsl(var(--border))",
            color: "hsl(var(--muted-foreground))",
            background: "transparent",
          }}
        >
          How it works
        </button>

        <p
          className="text-center text-[11px] mt-1"
          style={{ color: "hsl(220 12% 38%)" }}
        >
          No uploads. No tracking. Models run in your browser.
        </p>
      </div>
    </div>
  );
}
