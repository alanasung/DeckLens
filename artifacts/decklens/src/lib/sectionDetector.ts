import type { Slide } from "@/store/deckStore";
import type { SectionId, SectionAnalysis } from "@/types";
import { SEQUOIA_SECTIONS } from "@/lib/sequoiaSections";
import { embed, cosineSimilarity } from "@/lib/embeddings";

// ── Config ─────────────────────────────────────────────────────────────────
/** Minimum cosine similarity for a slide to be assigned to a section. */
export const SIMILARITY_THRESHOLD = 0.35;

// ── Reference embedding cache ──────────────────────────────────────────────
// Computed once per session after the model is loaded; constant thereafter.
let refEmbeddings: Map<SectionId, Float32Array> | null = null;

async function getRefEmbeddings(): Promise<Map<SectionId, Float32Array>> {
  if (refEmbeddings !== null) return refEmbeddings;

  const entries = await Promise.all(
    SEQUOIA_SECTIONS.map(async (section) => {
      const vec = await embed(section.description);
      return [section.id, vec] as [SectionId, Float32Array];
    })
  );

  refEmbeddings = new Map(entries);
  return refEmbeddings;
}

// ── Main export ────────────────────────────────────────────────────────────

/**
 * Detect which of the 10 Sequoia sections are present in the deck.
 * Requires the embedder to already be initialised (call initEmbedder first).
 * Slide embeddings are computed in parallel; reference embeddings are cached.
 */
export async function detectSections(slides: Slide[]): Promise<SectionAnalysis> {
  const sectionIds = SEQUOIA_SECTIONS.map((s) => s.id);
  const refs = await getRefEmbeddings();

  // Embed all slide texts in parallel (safe — independent per slide)
  const slideEmbeddings = await Promise.all(
    slides.map((slide) => {
      const text = slide.rawText.trim() || "blank slide no text";
      return embed(text);
    })
  );

  const slideToSection: Record<number, SectionId | null> = {};
  const similarityScores: Record<number, Record<SectionId, number>> = {};

  for (let i = 0; i < slides.length; i++) {
    const slideNum = slides[i].slideNumber;
    const slideVec = slideEmbeddings[i];

    let bestSection: SectionId | null = null;
    let bestScore = -Infinity;
    const scores = {} as Record<SectionId, number>;

    for (const id of sectionIds) {
      const refVec = refs.get(id)!;
      const score = cosineSimilarity(slideVec, refVec);
      scores[id] = score;
      if (score > bestScore) {
        bestScore = score;
        bestSection = id;
      }
    }

    slideToSection[slideNum] =
      bestScore >= SIMILARITY_THRESHOLD ? bestSection : null;
    similarityScores[slideNum] = scores;
  }

  const assigned = new Set(
    Object.values(slideToSection).filter((s): s is SectionId => s !== null)
  );

  return {
    sectionsPresent: sectionIds.filter((id) => assigned.has(id)),
    sectionsMissing: sectionIds.filter((id) => !assigned.has(id)),
    slideToSection,
    similarityScores,
  };
}
