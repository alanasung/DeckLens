# DeckLens

> On-device pitch deck evaluator — 100% browser, no server, no data leaves your device.

DeckLens is a mobile-first Progressive Web App that scores pitch decks across three investor-relevant pillars: Storytelling, Business Fundamentals, and Financials. All PDF parsing, OCR, embedding inference, and scoring runs locally via WebAssembly — nothing is uploaded.

---

## Architecture

```mermaid
flowchart LR
    A[PDF file] --> B[pdfjs-dist\ntext + slide render]
    B -->|text layer present| D[Layout classifier\nheuristics]
    B -->|no text layer| C[Tesseract.js OCR\n~10 MB one-time]
    C --> D
    D --> E[@xenova/transformers\nMiniLM embeddings\nONNX Runtime Web\n~25 MB one-time]
    E --> F[Section detector\ncosine similarity\nvs Sequoia anchors]
    D --> G[Financial extractor\nregex patterns\nTAM/SAM/SOM · ask · UoF]
    F --> H[scoring.ts\n0-100 score\n3 pillar breakdown]
    G --> H
    H --> I[ResultsScreen\nframer-motion UI\njsPDF report]
```

---

## Scoring Rubric

| Pillar | Check | Max pts | How measured |
|---|---|---|---|
| **Storytelling** (35) | Slide count compliance | 10 | 8–12 slides = full; 6–14 = half; else 0 |
| | One idea per slide | 15 | −2 pts per `dense_paragraph` slide, floor 0 |
| | Airport test | 10 | Problem + Solution + Business Model in first 5 slides |
| **Business** (40) | Sequoia coverage | 40 | 4 pts × 10 framework sections present |
| **Financials** (25) | Funding ask | 10 | Amount + round type both present = full |
| | Use of funds | 5 | ≥2 line items = full, 1 = half, none = 0 |
| | TAM / SAM / SOM | 5 | ~1.67 pts per metric present |
| | No hockey-stick | 5 | 0 if projections flagged as unrealistic |

Qualitative labels: **Excellent** (≥90) · **Solid** (≥70) · **Needs work** (≥50) · **Rough** (<50)

All weights and thresholds live in `src/lib/scoring.ts → SCORING_CONFIG`.

---

## Getting Started

**Prerequisites:** Node.js 18+, pnpm 9+

```bash
# Clone and install
git clone <repo>
pnpm install

# Run DeckLens dev server
pnpm --filter @workspace/decklens run dev
```

The app is available at the port printed in the terminal (default: 5173).

**Generate sample decks** (committed to `public/samples/`, run only if regenerating):
```bash
node artifacts/decklens/scripts/generate-samples.mjs
```

**Build for production:**
```bash
pnpm --filter @workspace/decklens run build
# Output: artifacts/decklens/dist/public/
```

---

## PWA Install

DeckLens registers a service worker via `vite-plugin-pwa` + Workbox.

| Browser | How to install |
|---|---|
| Chrome / Edge (desktop) | Click the install icon in the address bar |
| Chrome (Android) | Tap the banner → "Add to Home Screen" |
| Safari (iOS 16.4+) | Share → "Add to Home Screen" |
| Firefox | Menu → "Install" |

On first run, ~35 MB of model weights (MiniLM + Tesseract) are downloaded and cached by the service worker. All subsequent runs — including offline — use the cache.

---

## Project Structure

```
artifacts/decklens/
├── public/
│   ├── icons/               PWA icons (192, 512)
│   ├── samples/             Synthetic sample PDFs
│   └── opengraph.jpg
├── scripts/
│   └── generate-samples.mjs Node script to regenerate sample PDFs
├── src/
│   ├── hooks/
│   │   └── usePwaInstall.ts beforeinstallprompt handler
│   ├── lib/
│   │   ├── pdfParser.ts     PDF → slide images + text (pdfjs-dist)
│   │   ├── ocr.ts           OCR fallback (Tesseract.js)
│   │   ├── layoutClassifier.ts  Heuristic slide layout labels
│   │   ├── embeddings.ts    MiniLM via @xenova/transformers
│   │   ├── sequoiaSections.ts   10 Sequoia framework section anchors
│   │   ├── sectionDetector.ts   Cosine similarity → section labels
│   │   ├── financialExtractor.ts TAM/SAM/SOM · funding ask · UoF
│   │   └── scoring.ts       SCORING_CONFIG + pillar scorers
│   ├── screens/
│   │   ├── UploadScreen.tsx  Drop zone + sample deck cards
│   │   ├── SlideCarousel.tsx Embla carousel + finance/section badges
│   │   ├── ResultsScreen.tsx Animated score + issues + PDF report
│   │   └── AboutScreen.tsx   Methodology + rubric + limitations
│   ├── store/
│   │   └── deckStore.ts      Zustand store (all analysis state)
│   └── types.ts
└── vite.config.ts            Vite + PWA + onnxruntime-web alias
```

---

## Constraints

- **No server calls** beyond the one-time CDN model download
- **No analytics, accounts, or tracking** of any kind
- All analysis is synchronous or uses the browser's Web Worker API
- Works on iOS Safari 16.4+, Chrome 90+, Firefox 89+, Edge 90+

---

## Appendix: Porting to Android with TFLite

This appendix outlines how to reproduce DeckLens as a native Android app using TensorFlow Lite.

### Model — Sentence-BERT → TFLite

Replace `@xenova/transformers` (ONNX Runtime Web + MiniLM) with a TFLite converted model:

```bash
# Convert MiniLM-L6-v2 to TFLite via optimum-lite
pip install optimum[exporters]
optimum-cli export tflite \
  --model sentence-transformers/all-MiniLM-L6-v2 \
  --task feature-extraction \
  --sequence_length 128 \
  minilm_tflite/

# INT8 quantize for smaller APK
python quantize.py --model minilm_tflite/ --output minilm_int8.tflite
```

Target model size: ~22 MB (FP32) or ~6 MB (INT8 with minimal accuracy loss).

Use the [TFLite Task Library — NLClassifier](https://www.tensorflow.org/lite/inference_with_metadata/task_library/nl_classifier) or run inference directly via `Interpreter`.

### PDF Parsing

| Option | Notes |
|---|---|
| [Apache PDFBox Android](https://github.com/TomRoush/PdfBox-Android) | Full text extraction, no native code |
| [MuPDF](https://mupdf.com/docs/android.html) | Faster rendering, AGPL licensed |
| Google Drive Picker API | Let users pick from Drive, avoid local file handling |

### OCR

Use [ML Kit Text Recognition](https://developers.google.com/ml-kit/vision/text-recognition/android) — on-device, no extra download, handles Latin + CJK scripts. Replaces Tesseract.js entirely.

### Layout Classifier

The heuristic classifier (`src/lib/layoutClassifier.ts`) uses word count and keyword matching — port directly to Kotlin:

```kotlin
fun classifyLayout(text: String): LayoutLabel {
    val words = text.trim().split(Regex("\\s+")).filter { it.isNotEmpty() }
    return when {
        words.size > 80 -> LayoutLabel.DENSE_PARAGRAPH
        TITLE_KEYWORDS.any { text.lowercase().contains(it) } -> LayoutLabel.TITLE
        // ... etc
        else -> LayoutLabel.OTHER
    }
}
```

### Financial Extractor

Port the regex patterns from `src/lib/financialExtractor.ts` to Kotlin using `Regex`. The patterns are language-agnostic and map 1:1.

### Scoring

`src/lib/scoring.ts` contains pure functions with no browser dependencies. Port to Kotlin data classes + functions — the `SCORING_CONFIG` values are identical.

### Architecture (Android)

```
PDF file
  └─ PdfBox/MuPDF → text + bitmap per page
       ├─ text layer → Layout classifier (Kotlin heuristics)
       │               Financial extractor (Kotlin regex)
       │               TFLite MiniLM embeddings → section detector
       └─ no text → ML Kit OCR → same pipeline
                    ↓
              Scoring.kt → ScoreResult
                    ↓
              ResultsActivity (Jetpack Compose)
                    ↓
              PDF report (iText or Android Print API)
```

Estimated APK size with INT8 model: ~18 MB (excluding ML Kit, which is downloaded on demand).
