export type Tab = "upload" | "results" | "about";

export type LayoutLabel =
  | "title"
  | "one_idea"
  | "dense_paragraph"
  | "chart_or_data"
  | "team"
  | "other";

export type SectionId =
  | "company_purpose"
  | "problem"
  | "solution"
  | "why_now"
  | "market_size"
  | "competition"
  | "product"
  | "business_model"
  | "team"
  | "financials_ask";

export interface SectionAnalysis {
  sectionsPresent: SectionId[];
  sectionsMissing: SectionId[];
  slideToSection: Record<number, SectionId | null>;
  similarityScores: Record<number, Record<SectionId, number>>;
}

// ── Financial extraction types ─────────────────────────────────────────────

export interface FinancialDollar {
  slideNumber: number;
  raw: string;
  valueUsd: number;
}

export interface FinancialPercentage {
  slideNumber: number;
  raw: string;
  value: number;
}

export interface TamSamSomEntry {
  slideNumber: number;
  valueUsd: number;
  raw: string;
}

export interface FundingAsk {
  slideNumber: number;
  amountUsd: number | null;
  raw: string;
  round: string | null;
}

export interface UseOfFunds {
  slideNumber: number;
  breakdown: Array<{ label: string; percentage: number }>;
}

export interface HockeyStickFlag {
  detected: boolean;
  reason: string;
  slideNumber: number | null;
}

export interface FinancialAnalysis {
  dollarsFound: FinancialDollar[];
  percentagesFound: FinancialPercentage[];
  tamSamSom: {
    tam: TamSamSomEntry | null;
    sam: TamSamSomEntry | null;
    som: TamSamSomEntry | null;
  };
  fundingAsk: FundingAsk | null;
  useOfFunds: UseOfFunds | null;
  hockeyStickFlag: HockeyStickFlag;
  /** Human-readable summary strings consumed by the scoring + results UI */
  signals: string[];
}
