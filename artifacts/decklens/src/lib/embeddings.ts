// @xenova/transformers is always dynamically imported by callers — this
// module is itself never statically imported, keeping it out of the
// initial bundle. (UploadScreen uses: await import("@/lib/embeddings"))

import { pipeline, env } from "@xenova/transformers";

// ── Environment config ─────────────────────────────────────────────────────
// Use CDN-hosted models only; disable any attempt to load from local FS.
env.allowLocalModels = false;

// Disable multi-threading to avoid needing SharedArrayBuffer / COOP+COEP
// headers which are not set in the dev proxy.
if (env.backends?.onnx?.wasm) {
  env.backends.onnx.wasm.numThreads = 1;
}

// ── Singleton ──────────────────────────────────────────────────────────────
type EmbedPipeline = Awaited<ReturnType<typeof pipeline>>;
let pipelineInstance: EmbedPipeline | null = null;

// Per-file progress tracking for accurate aggregate byte display
const fileProgress = new Map<string, { loaded: number; total: number }>();

/** Returns true if the model has already been loaded this session. */
export function isEmbedderReady(): boolean {
  return pipelineInstance !== null;
}

/**
 * Lazy-initialise the all-MiniLM-L6-v2 ONNX pipeline.
 * Safe to call multiple times — resolves immediately if already ready.
 * @param onProgress  Called with (totalLoaded, totalBytes) during download.
 */
export async function initEmbedder(
  onProgress?: (loaded: number, total: number) => void
): Promise<void> {
  if (pipelineInstance !== null) return;

  pipelineInstance = await pipeline(
    "feature-extraction",
    "Xenova/all-MiniLM-L6-v2",
    {
      quantized: true, // INT8 ONNX, ~23 MB
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      progress_callback: (data: any) => {
        if (data.status === "progress" && typeof data.total === "number" && data.total > 0) {
          fileProgress.set(data.file as string, {
            loaded: data.loaded as number,
            total: data.total as number,
          });
          let totalLoaded = 0;
          let totalSize = 0;
          for (const f of fileProgress.values()) {
            totalLoaded += f.loaded;
            totalSize += f.total;
          }
          onProgress?.(totalLoaded, totalSize);
        }
      },
    }
  );
}

/**
 * Embed a single string using the loaded pipeline.
 * Applies mean pooling and L2 normalisation.
 */
export async function embed(text: string): Promise<Float32Array> {
  if (!pipelineInstance) throw new Error("Embedder not initialised — call initEmbedder first.");
  // Cast options to any — @xenova/transformers v2 has a quirky intersection
  // type on `normalize` that rejects the plain boolean literal.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const output: any = await (pipelineInstance as any)(text, {
    pooling: "mean",
    normalize: true,
  } as any);
  // output is a Tensor; .data is the underlying Float32Array
  return new Float32Array(output.data as ArrayLike<number>);
}

/**
 * Cosine similarity between two equal-length normalised vectors.
 * Because MiniLM embeddings are L2-normalised, this equals the dot product,
 * but we compute it explicitly for safety.
 */
export function cosineSimilarity(a: Float32Array, b: Float32Array): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}
