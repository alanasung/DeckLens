import type { Slide } from "@/store/deckStore";
import type {
  FinancialAnalysis,
  FinancialDollar,
  FinancialPercentage,
  TamSamSomEntry,
  FundingAsk,
  UseOfFunds,
  HockeyStickFlag,
} from "@/types";

// ── Pattern definitions ────────────────────────────────────────────────────
//  All patterns live here so they can be tuned without touching logic.
//
//  DOLLAR_EXPLICIT:     always matches — requires $ sign or K/M/B suffix
//  DOLLAR_CONTEXTUAL:   requires full word ("million" / "billion" / "thousand")
//                       only used inside windows around financial keywords to
//                       avoid false positives (e.g. "5 million views").

export const PATTERNS = {
  // $5M  $5.5M  $1,500,000  $1.5 million  $500K  $2B  $250,000
  DOLLAR_EXPLICIT: /\$\s*[\d,]+(?:\.\d+)?\s*(?:[KkMmBb](?!\w)|thousand|million|billion)?/gi,

  // 5 million  2.5 billion  500 thousand dollars  — only used near keywords
  DOLLAR_CONTEXTUAL: /\b[\d,]+(?:\.\d+)?\s*(?:billion|million|thousand)(?:\s+dollars?)?\b/gi,

  // 40%  12.5%  100 percent  35 percentage
  PERCENTAGE: /\b(\d+(?:\.\d+)?)\s*(?:%|percent(?:age)?)/gi,

  // TAM  total addressable market
  TAM_KEYWORD: /\bTAM\b|total\s+addressable\s+market/gi,

  // SAM  serviceable addressable market
  SAM_KEYWORD: /\bSAM\b|serviceable\s+addressable\s+market/gi,

  // SOM  serviceable obtainable/available market
  SOM_KEYWORD: /\bSOM\b|serviceable\s+(?:obtainable|available)\s+market/gi,

  // raising  seeking  ask of  round of  looking to raise  in this round
  FUNDING_ASK_TRIGGER:
    /\b(?:rais(?:ing|ed)|seek(?:ing)?|ask\s+of|round\s+of|looking\s+to\s+raise|in\s+this\s+round|we[\u2019']?re\s+rais(?:ing|ed))\b/gi,

  // Seed  Series A  Series B  Series C  pre-seed  bridge  convertible note
  ROUND_NAMES: /\b(?:pre-?seed|seed|series\s+[a-c]|bridge(?:\s+(?:round|note))?|convertible\s+note?)\b/gi,

  // use of funds  use of proceeds  capital allocation  how we'll spend
  USE_OF_FUNDS_TRIGGER:
    /\b(?:use\s+of\s+(?:funds?|proceeds)|capital\s+allocation|how\s+(?:we[\u2019']?(?:ll|d|ve|re)\s+(?:use|spend)|funds?\s+(?:will\s+be\s+)?used?))\b/gi,

  // projection  forecast  ARR  MRR  CAGR  revenue  growth rate
  PROJECTION_KEYWORDS: /\b(?:projection|forecast|ARR|MRR|CAGR|revenue|growth\s+rate?)\b/gi,
} as const;

// ── Utility: clone a regex to reset lastIndex before single-match exec ─────
function re(pattern: RegExp): RegExp {
  return new RegExp(pattern.source, pattern.flags);
}

// ── Exported helper ────────────────────────────────────────────────────────

/**
 * Normalise a raw dollar string to a USD number.
 * "$5M" → 5_000_000   "$1,500,000" → 1_500_000   "2.5 billion" → 2_500_000_000
 * Returns null if unparseable.
 */
export function normalizeDollarToUsd(raw: string): number | null {
  const cleaned = raw.replace(/[$,\s]/g, "");
  const m = cleaned.match(/^([\d.]+)([KkMmBb]|thousand|million|billion)?$/i);
  if (!m) return null;
  const num = parseFloat(m[1]);
  if (isNaN(num)) return null;
  const suffix = (m[2] ?? "").toLowerCase();
  const mult: Record<string, number> = {
    k: 1e3, thousand: 1e3,
    m: 1e6, million: 1e6,
    b: 1e9, billion: 1e9,
  };
  return num * (mult[suffix] ?? 1);
}

/**
 * Find the first dollar value within `windowChars` of a keyword match on the
 * given slide.  Tries DOLLAR_EXPLICIT first, then DOLLAR_CONTEXTUAL.
 */
export function findOnSlideNearKeyword(
  slides: Slide[],
  slideNumber: number,
  keywordPattern: RegExp,
  valuePattern: RegExp,
  windowChars = 150
): { raw: string; valueUsd: number | null } | null {
  const slide = slides.find((s) => s.slideNumber === slideNumber);
  if (!slide?.rawText.trim()) return null;

  const text = slide.rawText;
  const kwMatch = re(keywordPattern).exec(text);
  if (!kwMatch) return null;

  const start = Math.max(0, kwMatch.index - windowChars);
  const end = Math.min(text.length, kwMatch.index + kwMatch[0].length + windowChars);
  const window = text.slice(start, end);

  const valMatch = re(valuePattern).exec(window);
  if (!valMatch) return null;
  return { raw: valMatch[0], valueUsd: normalizeDollarToUsd(valMatch[0]) };
}

// ── Private helpers ────────────────────────────────────────────────────────

/** Format a USD number as a short string: $1.5M, $2B, $500K, etc. */
function fmtUsd(n: number): string {
  if (n >= 1e9) return `$${(n / 1e9).toFixed(1)}B`;
  if (n >= 1e6) return `$${(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `$${(n / 1e3).toFixed(0)}K`;
  return `$${n}`;
}

/** Minimum USD amount to consider meaningful (filters per-unit prices, slide IDs, etc.) */
const USD_MIN = 1_000;

/**
 * Find the first instance of a TAM/SAM/SOM keyword on a slide and return the
 * nearest dollar amount within ±150 chars.
 */
function findMarketEntry(
  text: string,
  slideNumber: number,
  keywordRe: RegExp
): TamSamSomEntry | null {
  const kwMatch = re(keywordRe).exec(text);
  if (!kwMatch) return null;

  const start = Math.max(0, kwMatch.index - 150);
  const end = Math.min(text.length, kwMatch.index + kwMatch[0].length + 150);
  const win = text.slice(start, end);

  // Prefer explicit $ sign; fall back to contextual word form
  let raw = re(PATTERNS.DOLLAR_EXPLICIT).exec(win)?.[0] ?? null;
  if (!raw) raw = re(PATTERNS.DOLLAR_CONTEXTUAL).exec(win)?.[0] ?? null;
  if (!raw) return null;

  const valueUsd = normalizeDollarToUsd(raw);
  if (valueUsd === null || valueUsd < USD_MIN) return null;
  return { slideNumber, raw, valueUsd };
}

function findFundingAskOnSlide(text: string, slideNumber: number): FundingAsk | null {
  const askMatch = re(PATTERNS.FUNDING_ASK_TRIGGER).exec(text);
  if (!askMatch) return null;

  // Look for an amount in a 250-char window around the trigger
  const start = Math.max(0, askMatch.index - 50);
  const end = Math.min(text.length, askMatch.index + askMatch[0].length + 250);
  const win = text.slice(start, end);

  let raw = re(PATTERNS.DOLLAR_EXPLICIT).exec(win)?.[0] ?? null;
  if (!raw) raw = re(PATTERNS.DOLLAR_CONTEXTUAL).exec(win)?.[0] ?? null;

  const amountUsd = raw ? normalizeDollarToUsd(raw) : null;

  // Round name may appear anywhere on the same slide
  const roundMatch = re(PATTERNS.ROUND_NAMES).exec(text);
  // Capitalise first letter for display: "seed" → "Seed"
  const round = roundMatch
    ? roundMatch[0].trim().replace(/^\w/, (c) => c.toUpperCase())
    : null;

  return {
    slideNumber,
    amountUsd: amountUsd !== null && amountUsd >= USD_MIN ? amountUsd : null,
    raw: raw ?? askMatch[0],
    round,
  };
}

function findUseOfFundsOnSlide(text: string, slideNumber: number): UseOfFunds | null {
  const triggerMatch = re(PATTERNS.USE_OF_FUNDS_TRIGGER).exec(text);
  if (!triggerMatch) return null;

  // Search in the 400 chars following the trigger phrase
  const afterTrigger = text.slice(
    triggerMatch.index + triggerMatch[0].length,
    triggerMatch.index + triggerMatch[0].length + 400
  );

  const breakdown: Array<{ label: string; percentage: number }> = [];

  // Pattern A: "40% Engineering" or "40% of engineering"
  const patA = /(\d+(?:\.\d+)?)\s*%\s*(?:of\s+)?([a-zA-Z][a-zA-Z &/]{1,25})/g;
  // Pattern B: "Engineering: 40%" or "Engineering — 40%"
  const patB = /([a-zA-Z][a-zA-Z &/]{1,25})\s*[:—\-]\s*(\d+(?:\.\d+)?)\s*%/g;

  let m: RegExpExecArray | null;
  const seen = new Set<string>();

  while ((m = patA.exec(afterTrigger)) !== null) {
    const pct = parseFloat(m[1]);
    const label = m[2].trim().replace(/[,;.]+$/, "").toLowerCase();
    if (pct > 0 && pct <= 100 && label.length > 1 && !seen.has(label)) {
      seen.add(label);
      breakdown.push({ label, percentage: pct });
    }
  }

  // If Pattern A found nothing, try Pattern B
  if (breakdown.length === 0) {
    while ((m = patB.exec(afterTrigger)) !== null) {
      const label = m[1].trim().replace(/[,;.]+$/, "").toLowerCase();
      const pct = parseFloat(m[2]);
      if (pct > 0 && pct <= 100 && label.length > 1 && !seen.has(label)) {
        seen.add(label);
        breakdown.push({ label, percentage: pct });
      }
    }
  }

  if (breakdown.length === 0) return null;
  return { slideNumber, breakdown };
}

/**
 * Hockey-stick detection.
 * Scans slides with projection keywords for (year, amount) pairs.
 * Flags unanchored year-over-year jumps exceeding 5×.
 * Conservative: suppresses the flag if any year ≤ current year has
 * a revenue figure (real anchor makes the jump credible).
 */
function detectHockeyStick(slides: Slide[]): HockeyStickFlag {
  const currentYear = new Date().getFullYear();

  type Pair = { year: number; usd: number; slideNumber: number };
  const allPairs: Pair[] = [];

  for (const slide of slides) {
    if (!re(PATTERNS.PROJECTION_KEYWORDS).test(slide.rawText)) continue;
    const text = slide.rawText;

    const yearRe = /\b(20\d{2})\b/g;
    let yMatch: RegExpExecArray | null;
    while ((yMatch = yearRe.exec(text)) !== null) {
      const year = parseInt(yMatch[1], 10);
      // Only care about reasonable forecast years
      if (year < 2015 || year > 2040) continue;

      const yPos = yMatch.index;
      const winStart = Math.max(0, yPos - 80);
      const winEnd = Math.min(text.length, yPos + 80);
      const win = text.slice(winStart, winEnd);

      const dMatch = re(PATTERNS.DOLLAR_EXPLICIT).exec(win);
      if (dMatch) {
        const usd = normalizeDollarToUsd(dMatch[0]);
        if (usd !== null && usd >= USD_MIN) {
          allPairs.push({ year, usd, slideNumber: slide.slideNumber });
        }
      }
    }
  }

  if (allPairs.length < 2) {
    return {
      detected: false,
      reason: "Insufficient projection data to evaluate",
      slideNumber: null,
    };
  }

  // Deduplicate by year — keep the largest USD value per year
  const yearMap = new Map<number, { usd: number; slideNumber: number }>();
  for (const p of allPairs) {
    const ex = yearMap.get(p.year);
    if (!ex || p.usd > ex.usd) yearMap.set(p.year, { usd: p.usd, slideNumber: p.slideNumber });
  }

  if (yearMap.size < 2) {
    return { detected: false, reason: "Only one year of data found", slideNumber: null };
  }

  const sorted = [...yearMap.entries()]
    .sort(([a], [b]) => a - b)
    .map(([year, { usd, slideNumber }]) => ({ year, usd, slideNumber }));

  // Suppression: any year ≤ current year with a positive value is an anchor
  const hasRevenueAnchor = allPairs.some((p) => p.year <= currentYear && p.usd > 0);

  for (let i = 0; i < sorted.length - 1; i++) {
    const from = sorted[i];
    const to = sorted[i + 1];
    if (from.usd === 0) continue; // avoid division by zero

    const ratio = to.usd / from.usd;
    if (ratio > 5) {
      if (hasRevenueAnchor) continue; // suppressed — credible projection anchored by real revenue
      return {
        detected: true,
        reason: `${ratio.toFixed(1)}× unanchored jump: ${fmtUsd(from.usd)} → ${fmtUsd(to.usd)} (${from.year}→${to.year})`,
        slideNumber: to.slideNumber,
      };
    }
  }

  return {
    detected: false,
    reason: "No unanchored jumps > 5× detected",
    slideNumber: null,
  };
}

// ── Main export ────────────────────────────────────────────────────────────

/**
 * Extract all financial signals from the slide deck.
 * Pure regex + heuristics — synchronous, no ML.
 */
export function extractFinancials(slides: Slide[]): FinancialAnalysis {
  const dollarsFound: FinancialDollar[] = [];
  const percentagesFound: FinancialPercentage[] = [];
  let tam: TamSamSomEntry | null = null;
  let sam: TamSamSomEntry | null = null;
  let som: TamSamSomEntry | null = null;
  let fundingAsk: FundingAsk | null = null;
  let useOfFunds: UseOfFunds | null = null;

  for (const slide of slides) {
    const text = slide.rawText;
    if (!text.trim()) continue;
    const sn = slide.slideNumber;

    // ── Dollar amounts (explicit only for global scan) ──────────────────
    for (const m of text.matchAll(re(PATTERNS.DOLLAR_EXPLICIT))) {
      const valueUsd = normalizeDollarToUsd(m[0]);
      if (valueUsd !== null && valueUsd >= USD_MIN) {
        dollarsFound.push({ slideNumber: sn, raw: m[0], valueUsd });
      }
    }

    // ── Percentages ──────────────────────────────────────────────────────
    for (const m of text.matchAll(re(PATTERNS.PERCENTAGE))) {
      const value = parseFloat(m[1]);
      if (!isNaN(value) && value >= 0 && value <= 100) {
        percentagesFound.push({ slideNumber: sn, raw: m[0], value });
      }
    }

    // ── TAM / SAM / SOM (first occurrence across all slides wins) ────────
    if (!tam) tam = findMarketEntry(text, sn, PATTERNS.TAM_KEYWORD);
    if (!sam) sam = findMarketEntry(text, sn, PATTERNS.SAM_KEYWORD);
    if (!som) som = findMarketEntry(text, sn, PATTERNS.SOM_KEYWORD);

    // ── Funding ask ──────────────────────────────────────────────────────
    if (!fundingAsk) fundingAsk = findFundingAskOnSlide(text, sn);

    // ── Use of funds ─────────────────────────────────────────────────────
    if (!useOfFunds) useOfFunds = findUseOfFundsOnSlide(text, sn);
  }

  const hockeyStickFlag = detectHockeyStick(slides);

  // ── Build signals (human-readable, used by scoring + results UI) ────────
  const signals: string[] = [];

  if (tam) signals.push(`TAM: ${fmtUsd(tam.valueUsd)}`);
  if (sam) signals.push(`SAM: ${fmtUsd(sam.valueUsd)}`);
  if (som) signals.push(`SOM: ${fmtUsd(som.valueUsd)}`);

  if (fundingAsk) {
    const parts: string[] = [];
    if (fundingAsk.amountUsd) parts.push(fmtUsd(fundingAsk.amountUsd));
    if (fundingAsk.round) parts.push(fundingAsk.round);
    signals.push(`Funding ask: ${parts.join(" ") || fundingAsk.raw}`);
  }

  if (useOfFunds && useOfFunds.breakdown.length > 0) {
    const summary = useOfFunds.breakdown
      .map((b) => `${b.percentage}% ${b.label}`)
      .join(", ");
    signals.push(`Use of funds: ${summary}`);
  }

  if (hockeyStickFlag.detected) {
    signals.push(`⚠ Hockey stick: ${hockeyStickFlag.reason}`);
  }

  // Generic fallback if no structured signals found but dollars exist
  if (signals.length === 0 && dollarsFound.length > 0) {
    signals.push(
      `${dollarsFound.length} financial figure${dollarsFound.length > 1 ? "s" : ""} found`
    );
  }

  return {
    dollarsFound,
    percentagesFound,
    tamSamSom: { tam, sam, som },
    fundingAsk,
    useOfFunds,
    hockeyStickFlag,
    signals,
  };
}
