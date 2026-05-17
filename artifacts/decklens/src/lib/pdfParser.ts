import * as pdfjsLib from "pdfjs-dist";
import type { Slide } from "@/store/deckStore";

// Vite's ?url suffix copies pdf.worker.min.mjs into dist/assets/ and returns
// its resolved URL at runtime. No CDN dependency; works fully offline as a PWA.
// Verified path: node_modules/pdfjs-dist/build/pdf.worker.min.mjs (v4.10.38)
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

const RENDER_SCALE = 1.5;

export async function parseDeck(
  file: File,
  onTotalKnown: (total: number) => void,
  onPageStart: (current: number) => void
): Promise<Slide[]> {
  const arrayBuffer = await file.arrayBuffer();

  let pdf: pdfjsLib.PDFDocumentProxy;
  try {
    pdf = await pdfjsLib.getDocument({
      data: arrayBuffer,
      disableRange: true,
      disableStream: true,
    }).promise;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    if (/password|encrypted/i.test(msg)) {
      throw new Error(
        "This PDF is password-protected. Remove the password and try again."
      );
    }
    throw new Error(
      "Could not parse this PDF. The file may be corrupted or in an unsupported format."
    );
  }

  const total = pdf.numPages;
  onTotalKnown(total);

  const slides: Slide[] = [];

  for (let pageNum = 1; pageNum <= total; pageNum++) {
    // Signal before render so the progress counter leads the visible work
    onPageStart(pageNum);

    const page = await pdf.getPage(pageNum);
    const viewport = page.getViewport({ scale: RENDER_SCALE });

    const canvas = document.createElement("canvas");
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);

    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context unavailable.");

    await page.render({ canvasContext: ctx, viewport }).promise;
    const imageDataUrl = canvas.toDataURL("image/png");

    const textContent = await page.getTextContent();
    const rawText = textContent.items
      .map((item) => ("str" in item ? item.str : ""))
      .join(" ")
      .trim();

    slides.push({
      slideNumber: pageNum,
      imageDataUrl,
      rawText,
      width: canvas.width,
      height: canvas.height,
      needsOcr: rawText === "",
    });

    page.cleanup();
  }

  return slides;
}
