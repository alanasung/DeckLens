import { createWorker } from "tesseract.js";

// Module-level singleton — never imported statically; always via dynamic import
// so tesseract.js stays out of the initial bundle.
type TesseractWorker = Awaited<ReturnType<typeof createWorker>>;

let workerInstance: TesseractWorker | null = null;

// Mutable ref updated before each recognize() call.
// Safe because OCR is always sequential (never parallel).
let currentProgressCallback: ((p: number) => void) | null = null;

/** Returns true if the Tesseract worker has already been initialised this session. */
export function isWorkerReady(): boolean {
  return workerInstance !== null;
}

/**
 * Run OCR on a single image data URL.
 * On the very first call the worker is initialised (downloads ~10 MB of eng
 * language data). Subsequent calls reuse the cached singleton.
 *
 * @param imageDataUrl  PNG data URL of the slide image
 * @param onSubProgress Called with progress 0.0–1.0 during recognition
 */
export async function runOcr(
  imageDataUrl: string,
  onSubProgress: (p: number) => void
): Promise<string> {
  if (!workerInstance) {
    workerInstance = await createWorker("eng", 1, {
      logger: (m: { status: string; progress: number }) => {
        if (
          m.status === "recognizing text" &&
          typeof m.progress === "number"
        ) {
          currentProgressCallback?.(m.progress);
        }
      },
    });
  }

  currentProgressCallback = onSubProgress;
  try {
    const { data } = await workerInstance.recognize(imageDataUrl);
    return data.text.trim();
  } finally {
    currentProgressCallback = null;
  }
}
