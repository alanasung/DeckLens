import type { SectionId, SectionAnalysis, FinancialAnalysis, LayoutLabel } from "@/types";
import type { Slide } from "@/store/deckStore";

// ── Types ──────────────────────────────────────────────────────────────────

export interface Issue {
  id: string;
  pillar: "storytelling" | "business" | "financials";
  severity: "low" | "medium" | "high";
  message: string;
  slideNumber: number | null;
}

export interface PillarResult {
  score: number;
  max: number;
  issues: Issue[];
}

export interface DeckScore {
  total: number;
  label: "Excellent" | "Solid" | "Needs work" | "Rough";
  storytelling: PillarResult;
  business: PillarResult;
  financials: PillarResult;
}

// ── Input shape (read-only view of store state) ────────────────────────────

export interface DeckInput {
  slides: Slide[];
  sectionAnalysis: SectionAnalysis;
  financialAnalysis: FinancialAnalysis;
}

// ── SCORING_CONFIG — single source of truth for every threshold ────────────

export const SCORING_CONFIG = {
  storytelling: {
    slideCount: {
      max: 10,
      fullMin: 8,
      fullMax: 12,
      halfMin: 6,
      halfMax: 14,
    },
    dense: {
      max: 15,
      penaltyPerSlide: 2,
    },
    airportTest: {
      max: 10,
      requiredSections: ["problem", "solution", "business_model"] as SectionId[],
      withinFirstN: 5,
    },
  },
  business: {
    max: 40,
    perSection: 4,
  },
  financials: {
    fundingAsk: { max: 10 },
    useOfFunds: { max: 5, halfMin: 1, fullMin: 2 },
    tamSamSom: { max: 5 },
    hockeyStick: { max: 5 },
  },
  labels: {
    excellent: 90,
    solid: 70,
    needsWork: 50,
  },
} as const;

// ── Helpers ────────────────────────────────────────────────────────────────

function sectionNameFor(id: SectionId): string {
  const names: Record<SectionId, string> = {
    company_purpose: "Company Purpose",
    problem: "Problem",
    solution: "Solution",
    why_now: "Why Now",
    market_size: "Market Size",
    competition: "Competition",
    product: "Product",
    business_model: "Business Model",
    team: "Team",
    financials_ask: "Financials & Ask",
  };
  return names[id] ?? id;
}

function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

// ── Pillar scorers ─────────────────────────────────────────────────────────

export function scoreStorytelling(deck: DeckInput): PillarResult {
  const cfg = SCORING_CONFIG.storytelling;
  const issues: Issue[] = [];
  let score = 0;

  // 1. 10-20-30 slide count compliance (10 pts)
  const count = deck.slides.length;
  const { fullMin, fullMax, halfMin, halfMax, max: countMax } = cfg.slideCount;

  if (count >= fullMin && count <= fullMax) {
    score += countMax;
  } else if (count >= halfMin && count <= halfMax) {
    score += countMax / 2;
    const dir = count < fullMin ? "short" : "long";
    issues.push({
      id: `story-count-${dir}`,
      pillar: "storytelling",
      severity: "low",
      message:
        count < fullMin
          ? `Deck has ${count} slides — aim for 8–12 for best pacing (currently ${fullMin - count} too few)`
          : `Deck has ${count} slides — aim for 8–12 to stay concise (currently ${count - fullMax} too many)`,
      slideNumber: null,
    });
  } else {
    const dir = count < halfMin ? "short" : "long";
    issues.push({
      id: `story-count-${dir}`,
      pillar: "storytelling",
      severity: "medium",
      message:
        count < halfMin
          ? `Deck has only ${count} slide${count === 1 ? "" : "s"} — investors expect at least 8`
          : `Deck has ${count} slides — cut to 12 or fewer for executive attention`,
      slideNumber: null,
    });
  }

  // 2. One-idea-per-slide (15 pts)
  const { max: denseMax, penaltyPerSlide } = cfg.dense;
  const denseSlides = deck.slides.filter(
    (s) => s.layoutLabel === ("dense_paragraph" as LayoutLabel)
  );
  const densePenalty = Math.min(denseSlides.length * penaltyPerSlide, denseMax);
  score += Math.max(denseMax - densePenalty, 0);
  for (const slide of denseSlides) {
    const words = wordCount(slide.rawText);
    issues.push({
      id: `story-dense-${slide.slideNumber}`,
      pillar: "storytelling",
      severity: "medium",
      message: `Slide ${slide.slideNumber}: dense paragraph detected (${words} words) — break into one key idea`,
      slideNumber: slide.slideNumber,
    });
  }

  // 3. Airport test — Problem + Solution + Business Model in first 5 slides (10 pts)
  const { requiredSections, withinFirstN, max: airportMax } = cfg.airportTest;
  const firstNSlideNumbers = deck.slides
    .slice(0, withinFirstN)
    .map((s) => s.slideNumber);
  const sectionsInFirstN = new Set<SectionId>(
    firstNSlideNumbers
      .map((n) => deck.sectionAnalysis.slideToSection[n])
      .filter((id): id is SectionId => id !== null && id !== undefined)
  );
  const foundRequired = requiredSections.filter((id) => sectionsInFirstN.has(id));
  const missingRequired = requiredSections.filter((id) => !sectionsInFirstN.has(id));

  if (foundRequired.length === requiredSections.length) {
    score += airportMax;
  } else if (foundRequired.length >= 2) {
    score += airportMax / 2;
  }
  for (const id of missingRequired) {
    const shortId = id === "business_model" ? "bizmodel" : id;
    issues.push({
      id: `story-airport-${shortId}`,
      pillar: "storytelling",
      severity: "high",
      message: `"${sectionNameFor(id)}" not found in the first ${withinFirstN} slides — front-load your core story`,
      slideNumber: null,
    });
  }

  return { score: Math.round(score), max: 35, issues };
}

export function scoreBusiness(deck: DeckInput): PillarResult {
  const cfg = SCORING_CONFIG.business;
  const issues: Issue[] = [];

  const pts = deck.sectionAnalysis.sectionsPresent.length * cfg.perSection;
  const score = Math.min(pts, cfg.max);

  for (const id of deck.sectionAnalysis.sectionsMissing) {
    issues.push({
      id: `biz-missing-${id}`,
      pillar: "business",
      severity: "medium",
      message: `Missing "${sectionNameFor(id)}" slide — Sequoia framework requires it`,
      slideNumber: null,
    });
  }

  return { score, max: cfg.max, issues };
}

export function scoreFinancials(deck: DeckInput): PillarResult {
  const cfg = SCORING_CONFIG.financials;
  const { fundingAsk: fa, useOfFunds: uof, tamSamSom: tss, hockeyStick: hs } = cfg;
  const issues: Issue[] = [];
  let score = 0;

  // 1. Funding ask (10 pts)
  const ask = deck.financialAnalysis.fundingAsk;
  if (ask === null) {
    issues.push({
      id: "fin-ask-missing",
      pillar: "financials",
      severity: "high",
      message: "No funding ask found — state a specific raise amount and round",
      slideNumber: null,
    });
  } else {
    const hasAmount = ask.amountUsd !== null;
    const hasRound = ask.round !== null;
    if (hasAmount && hasRound) {
      score += fa.max;
    } else if (hasAmount || hasRound) {
      score += fa.max / 2;
      if (!hasAmount) {
        issues.push({
          id: "fin-ask-no-amount",
          pillar: "financials",
          severity: "high",
          message: `Slide ${ask.slideNumber}: funding round detected but no specific dollar amount`,
          slideNumber: ask.slideNumber,
        });
      }
      if (!hasRound) {
        issues.push({
          id: "fin-ask-no-round",
          pillar: "financials",
          severity: "medium",
          message: `Slide ${ask.slideNumber}: raise amount found but round type unclear (Seed? Series A?)`,
          slideNumber: ask.slideNumber,
        });
      }
    } else {
      issues.push({
        id: "fin-ask-missing",
        pillar: "financials",
        severity: "high",
        message: "No funding ask found — state a specific raise amount and round",
        slideNumber: null,
      });
    }
  }

  // 2. Use of funds (5 pts)
  const funds = deck.financialAnalysis.useOfFunds;
  if (funds === null || funds.breakdown.length === 0) {
    issues.push({
      id: "fin-funds-missing",
      pillar: "financials",
      severity: "medium",
      message: "No use-of-funds breakdown detected — show how the raise will be allocated",
      slideNumber: null,
    });
  } else if (funds.breakdown.length >= uof.fullMin) {
    score += uof.max;
  } else {
    score += Math.floor(uof.max / 2);
  }

  // 3. TAM / SAM / SOM (5 pts, ~1.67 each)
  const { tam, sam, som } = deck.financialAnalysis.tamSamSom;
  const perMetric = tss.max / 3;
  let tssScore = 0;
  if (tam) tssScore += perMetric;
  else {
    issues.push({
      id: "fin-tam-missing",
      pillar: "financials",
      severity: "medium",
      message: "TAM (Total Addressable Market) not found — add a market-size slide",
      slideNumber: null,
    });
  }
  if (sam) tssScore += perMetric;
  else {
    issues.push({
      id: "fin-sam-missing",
      pillar: "financials",
      severity: "low",
      message: "SAM (Serviceable Addressable Market) not quantified",
      slideNumber: null,
    });
  }
  if (som) tssScore += perMetric;
  else {
    issues.push({
      id: "fin-som-missing",
      pillar: "financials",
      severity: "low",
      message: "SOM (Serviceable Obtainable Market) not quantified",
      slideNumber: null,
    });
  }
  score += tssScore;

  // 4. Hockey-stick flag (5 pts)
  const flag = deck.financialAnalysis.hockeyStickFlag;
  if (!flag.detected) {
    score += hs.max;
  } else {
    issues.push({
      id: "fin-hockey-stick",
      pillar: "financials",
      severity: "high",
      message: `Slide ${flag.slideNumber ?? "?"}: hockey-stick projection flagged — ${flag.reason}`,
      slideNumber: flag.slideNumber,
    });
  }

  return { score: Math.round(score), max: 25, issues };
}

// ── Master scorer ──────────────────────────────────────────────────────────

export function scoreDeck(deck: DeckInput): DeckScore {
  const storytelling = scoreStorytelling(deck);
  const business = scoreBusiness(deck);
  const financials = scoreFinancials(deck);

  const total = Math.min(
    storytelling.score + business.score + financials.score,
    100
  );

  const { excellent, solid, needsWork } = SCORING_CONFIG.labels;
  const label: DeckScore["label"] =
    total >= excellent
      ? "Excellent"
      : total >= solid
      ? "Solid"
      : total >= needsWork
      ? "Needs work"
      : "Rough";

  return { total, label, storytelling, business, financials };
}
