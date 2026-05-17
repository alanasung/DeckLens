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
  /** Section IDs matched by at least one slide */
  sectionsPresent: SectionId[];
  /** Section IDs with no matching slide */
  sectionsMissing: SectionId[];
  /** slideNumber → best-match section ID, or null if below threshold */
  slideToSection: Record<number, SectionId | null>;
  /** slideNumber → per-section cosine similarity (for debug/inspection) */
  similarityScores: Record<number, Record<SectionId, number>>;
}
