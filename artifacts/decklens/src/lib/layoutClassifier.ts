import type { Slide } from "@/store/deckStore";
import type { LayoutLabel } from "@/types";

// Re-export so consumers can import LayoutLabel from here if they prefer
export type { LayoutLabel };

// ── Tunable thresholds ──────────────────────────────────────────────────────
export const CONFIG = {
  /** Slides with fewer words than this are classified as "title" */
  WORD_COUNT_TITLE_MAX: 15,
  /** Slides with more words than this are classified as "dense_paragraph" */
  WORD_COUNT_DENSE_MIN: 80,
  /** Ratio of non-white pixels above which the slide is considered image-heavy */
  IMAGE_AREA_CHART_MIN: 0.4,
  /** Image-heavy slides must also be word-sparse to qualify as "chart_or_data" */
  IMAGE_AREA_CHART_MAX_WORDS: 40,
  /** Case-insensitive substrings that indicate a team slide */
  TEAM_KEYWORDS: [
    "team",
    "founders",
    "co-founder",
    "cofounder",
    "ceo",
    "cto",
    "cfo",
    "coo",
    "founder",
    "advisor",
    "advisors",
  ],
  /** Downsample slide image to at most this width before pixel analysis */
  DOWNSAMPLE_MAX_WIDTH: 400,
  /** avg(R,G,B) below this value (AND alpha > 0) counts as a non-white pixel */
  NON_WHITE_THRESHOLD: 240,
} as const;

// ── Feature: image area ratio ───────────────────────────────────────────────

/**
 * Loads the slide image into a downsampled canvas and returns the fraction of
 * non-white pixels.  Uses a hidden <canvas> so it works in any browser context
 * that has access to the DOM (i.e. the main thread, which is where we run).
 */
function computeImageAreaRatio(imageDataUrl: string): Promise<number> {
  return new Promise((resolve) => {
    const img = new Image();

    img.onload = () => {
      const scale = Math.min(1, CONFIG.DOWNSAMPLE_MAX_WIDTH / img.naturalWidth);
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const h = Math.max(1, Math.round(img.naturalHeight * scale));

      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;

      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(0);
        return;
      }

      ctx.drawImage(img, 0, 0, w, h);
      const { data } = ctx.getImageData(0, 0, w, h);

      let nonWhite = 0;
      // Each pixel is 4 bytes: R, G, B, A
      for (let i = 0; i < data.length; i += 4) {
        const avg = (data[i] + data[i + 1] + data[i + 2]) / 3;
        if (avg < CONFIG.NON_WHITE_THRESHOLD && data[i + 3] > 0) nonWhite++;
      }

      resolve(nonWhite / (w * h));
    };

    img.onerror = () => resolve(0);
    img.src = imageDataUrl;
  });
}

// ── Classifier ──────────────────────────────────────────────────────────────

/**
 * Classifies a single slide by heuristic rules.
 * Async because the image-area feature requires loading the image.
 * Rules are evaluated in priority order — first match wins.
 */
export async function classifyLayout(slide: Slide): Promise<LayoutLabel> {
  const words = slide.rawText.split(/\s+/).filter(Boolean);
  const wordCount = words.length;

  const lowerText = slide.rawText.toLowerCase();
  const hasTeamKeywords = CONFIG.TEAM_KEYWORDS.some((kw) =>
    lowerText.includes(kw)
  );

  const ratio = await computeImageAreaRatio(slide.imageDataUrl);

  // Rule 1: very few words → title slide
  if (wordCount < CONFIG.WORD_COUNT_TITLE_MAX) return "title";

  // Rule 2: wall of text → dense paragraph
  if (wordCount > CONFIG.WORD_COUNT_DENSE_MIN) return "dense_paragraph";

  // Rule 3: image-heavy + word-sparse → chart or data slide
  if (
    ratio > CONFIG.IMAGE_AREA_CHART_MIN &&
    wordCount < CONFIG.IMAGE_AREA_CHART_MAX_WORDS
  )
    return "chart_or_data";

  // Rule 4: team keywords present
  if (hasTeamKeywords) return "team";

  // Rule 5: moderate word count with no stronger signal → one idea
  if (
    wordCount >= CONFIG.WORD_COUNT_TITLE_MAX &&
    wordCount <= CONFIG.WORD_COUNT_DENSE_MIN
  )
    return "one_idea";

  return "other";
}
