/**
 * Generates two synthetic sample pitch-deck PDFs for the DeckLens demo.
 * Run once: node scripts/generate-samples.mjs
 *
 * Outputs:
 *   public/samples/b2c-marketplace.pdf   (11 slides)
 *   public/samples/on-demand-platform.pdf (9 slides)
 *
 * Text content is designed so DeckLens section-detection, financial
 * extraction, and layout-classification pipelines all produce a
 * meaningful (non-perfect) score on first run.
 */

import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import { writeFileSync, mkdirSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const outDir = join(__dirname, "..", "public", "samples");
mkdirSync(outDir, { recursive: true });

// ── Helpers ────────────────────────────────────────────────────────────────

const W = 960;
const H = 540;
const MARGIN = 48;
const LINE = 22;

async function newDoc() {
  const doc = await PDFDocument.create();
  const boldFont = await doc.embedFont(StandardFonts.HelveticaBold);
  const bodyFont = await doc.embedFont(StandardFonts.Helvetica);
  return { doc, boldFont, bodyFont };
}

function addSlide(doc, boldFont, bodyFont, { title, body, bg = [0.06, 0.09, 0.16] }) {
  const page = doc.addPage([W, H]);
  const [r, g, b] = bg;

  // Background
  page.drawRectangle({ x: 0, y: 0, width: W, height: H, color: rgb(r, g, b) });

  // Title
  page.drawText(title, {
    x: MARGIN,
    y: H - MARGIN - 30,
    size: 28,
    font: boldFont,
    color: rgb(1, 1, 1),
    maxWidth: W - MARGIN * 2,
  });

  // Body lines
  const lines = body.split("\n");
  let y = H - MARGIN - 30 - 46;
  for (const line of lines) {
    if (y < MARGIN) break;
    const isBullet = line.startsWith("• ");
    page.drawText(line, {
      x: MARGIN + (isBullet ? 8 : 0),
      y,
      size: isBullet ? 14 : 13,
      font: isBullet ? bodyFont : boldFont,
      color: isBullet ? rgb(0.75, 0.78, 0.84) : rgb(0.88, 0.9, 0.95),
      maxWidth: W - MARGIN * 2 - (isBullet ? 8 : 0),
    });
    y -= LINE + (isBullet ? 2 : 6);
  }
}

// ── Deck 1: B2C Marketplace (11 slides) ───────────────────────────────────

async function generateMarketplace() {
  const { doc, boldFont, bodyFont } = await newDoc();

  const slides = [
    {
      title: "RoomShare — Your Home Away From Home",
      body: "Finding authentic accommodation, reimagined.\nSeed Round · 2024\n\nOur mission: connect travelers with local hosts\nfor meaningful stays around the world.",
      bg: [0.05, 0.07, 0.14],
    },
    {
      title: "The Problem",
      body: "Travelers are paying too much for impersonal hotel rooms.\n\n• 75 million leisure travelers overpay for accommodation every year\n• Hotels average 65% occupancy — billions in capacity wasted\n• Hosts have spare rooms generating zero income\n• Business travelers want authenticity, not sterile conference hotels\n• Existing rental platforms charge 15–20% fees and lack trust signals",
    },
    {
      title: "Our Solution",
      body: "RoomShare is a peer-to-peer marketplace that connects hosts\nwith verified spare rooms to travelers seeking local experiences.\n\n• Hosts list rooms in minutes with AI-assisted pricing\n• Travelers get verified reviews, photo tours, and price guarantees\n• Trust layer: government ID verification + $1M host guarantee\n• In-app messaging and instant booking — no back-and-forth email\n• 8% host fee, 6% traveler fee — 40% cheaper than hotels on average",
    },
    {
      title: "Why Now",
      body: "Three macro trends make this the right moment:\n\n• Remote work normalised: 35% of workers travel while working (2024)\n• Trust infrastructure mature: digital ID verification is mainstream\n• Regulatory clarity: 48 states now have clear short-term rental rules\n• Mobile-first generation: 73% of travel bookings on phone\n• Post-pandemic: authenticity demand surged 2.4× vs 2019",
    },
    {
      title: "Market Size",
      body: "A massive and growing global opportunity.\n\n• TAM: $285 billion global accommodation market\n• SAM: $62 billion peer-to-peer short-term rental segment\n• SOM: $4.2 billion reachable with current go-to-market (US + EU Year 1)\n\nMarket growing at 11% CAGR, driven by remote work and experience travel.",
    },
    {
      title: "Our Product",
      body: "Host Dashboard    Traveler App    Trust & Safety\n\n• Smart pricing engine: sets host price dynamically using local demand\n• Instant booking with 48h free cancellation — no commitment anxiety\n• Verified photo tours with 360° walk-through capability\n• Review system: dual-sided, posted after checkout\n• 24/7 in-app support with human escalation under 2 minutes\n• iOS, Android, and web — bookings sync in real time",
    },
    {
      title: "Business Model",
      body: "Transaction-based revenue with strong unit economics.\n\n• 8% service fee on every host payout\n• 6% booking fee on every traveler payment\n• Average booking value: $420 (3.2 nights × $131 avg nightly rate)\n• Gross take rate: 14% per transaction\n• LTV / CAC = 6.8× (host) and 4.2× (traveler)\n• Contribution margin: 68% at current scale, targeting 78% in Year 2",
    },
    {
      title: "Competitive Landscape",
      body: "We win on trust, price, and community — not just inventory.\n\n• Airbnb: scale leader but 15–18% fees and declining host satisfaction\n• Vrbo: vacation-home focused, poor urban supply, no instant booking\n• Hotels.com: no peer-to-peer, no authenticity\n• Direct rental Facebook groups: no trust, no payments, no support\n\nRoomShare advantage: lowest fees + ID-verified trust + 24/7 support",
    },
    {
      title: "Team",
      body: "We have done this before.\n\nCEO — Maya Chen: Ex-Airbnb Senior PM (Payments, Trust). Stanford MBA.\nCTO — David Park: Ex-Stripe engineering lead. 12 years distributed systems.\nCOO — Sofia Reyes: Ex-Booking.com VP Operations, scaled to 40 countries.\n\nAdvisors: Former head of Airbnb Trust & Safety, Partner at Andreessen Horowitz.",
    },
    {
      title: "Financials & Ask",
      body: "Raising $5.5M Seed round to reach 100K bookings by Q4 2025.\n\nUse of funds:\n• 45% — Engineering & Product (6 additional engineers)\n• 30% — Growth & Marketing (host acquisition campaigns)\n• 15% — Operations & Trust infrastructure\n• 10% — G&A and legal\n\nKey milestones: 10K active hosts by Month 6, launch in 3 EU cities by Month 9.\n18 months runway. Pre-money valuation: $18M.",
    },
    {
      title: "Appendix — Traction",
      body: "Early signals from private beta (6 months):\n\n• 2,400 verified hosts onboarded across 8 US cities\n• 8,100 completed bookings, 4.8/5 average guest rating\n• $1.2M gross booking value in beta period\n• 62% of guests re-book within 90 days\n• Host churn: 4% monthly (industry benchmark: 11%)",
    },
  ];

  for (const slide of slides) {
    addSlide(doc, boldFont, bodyFont, slide);
  }

  const bytes = await doc.save();
  writeFileSync(join(outDir, "b2c-marketplace.pdf"), bytes);
  console.log("✓ b2c-marketplace.pdf (11 slides)");
}

// ── Deck 2: On-Demand Platform (9 slides, intentionally lower score) ───────

async function generateOnDemand() {
  const { doc, boldFont, bodyFont } = await newDoc();

  const slides = [
    {
      title: "RideNow — Get a Ride in Minutes",
      body: "On-demand transportation for everyone, everywhere.\nSeed Round · 2024",
      bg: [0.05, 0.07, 0.14],
    },
    {
      title: "The Problem",
      body: "Getting around cities is broken for most people.\n\n• 40% of urban residents don't own a car\n• Taxi dispatch averages 18 minutes in secondary cities\n• Surge pricing creates unpredictable transport costs\n• Women report safety concerns in 61% of late-night taxi journeys\n• Drivers earn below minimum wage after platform fees in most markets",
    },
    {
      title: "Our Solution",
      body: "RideNow is a driver-owned ride-hailing co-op with flat pricing.\n\n• Ride request matched in under 3 minutes (guaranteed or free)\n• Fixed-price fare shown before booking — no surge pricing ever\n• Background-checked drivers with live GPS sharing and SOS button\n• Drivers earn 88% of fare (vs 72–75% on Uber/Lyft)\n• Works on basic 3G — no high-end smartphone required",
    },
    {
      title: "Market Size",
      body: "Global ride-hailing is a $185 billion market growing at 16% CAGR.\n\n• TAM: $185 billion global ride-hailing market\n• SAM: $34 billion US market for urban non-premium rides\n• SOM: $1.8 billion reachable in our initial 12 target cities\n\nWe are targeting the 85% of rides that are standard, not premium.",
    },
    {
      title: "Business Model",
      body: "Low take-rate, high volume — profitability through driver loyalty.\n\n• 12% platform fee per ride (vs 25–28% for Uber/Lyft)\n• Average fare: $14.80 per ride\n• Driver earnings: $13.02 per ride net of our fee\n• Target: 400,000 rides per month per city at maturity\n• Secondary revenue: B2B corporate accounts (flat monthly fleet fee)\n• Gross margin target: 34% at scale, break-even Month 22",
    },
    {
      title: "Competition",
      body: "We win on driver loyalty and price predictability.\n\n• Uber: massive scale but 25–28% fees, driver dissatisfaction at peak\n• Lyft: US-only, same fee structure as Uber, shrinking market share\n• Via: corporate-only, no consumer app\n• Local taxi apps: fragmented, poor UX, no safety features\n\nRideNow moat: driver co-op structure means churn is structurally lower.",
    },
    {
      title: "Product",
      body: "Three apps, one platform: Rider App · Driver App · Fleet Dashboard\n\n• Rider: instant fare estimate, live ETA, split-fare, saved locations\n• Driver: route optimisation, earnings dashboard, shift scheduling\n• Fleet: corporate accounts, invoicing, multi-driver management\n• Safety: panic button, live-share ride with trusted contacts\n• Accessibility: wheelchair-accessible vehicle filter, audio announcements",
    },
    {
      title: "Team",
      body: "Operators who have scaled mobility products.\n\nCEO — James Osei: Former Lyft City GM (Atlanta, Miami). Wharton MBA.\nCTO — Priya Nair: Ex-Google Maps infrastructure engineer. 10 years location tech.\nVP Growth — Carlos Mendez: Scaled Rappi to 8 countries as Head of Driver Operations.\n\nAdvisors include a former Uber General Manager and a partner at Sequoia Capital.",
    },
    {
      title: "Financials & Ask",
      body: "Raising $3M Seed to launch in 12 US cities and reach 1M rides.\n\n• Use of funds: Engineering 40%, Driver acquisition 35%, Operations 15%, G&A 10%\n• 18 months runway at current burn of $165K/month\n• Driver supply target: 2,500 active drivers across launch cities by Month 9\n• Revenue milestone: $500K ARR by end of Year 1",
    },
  ];

  for (const slide of slides) {
    addSlide(doc, boldFont, bodyFont, slide);
  }

  const bytes = await doc.save();
  writeFileSync(join(outDir, "on-demand-platform.pdf"), bytes);
  console.log("✓ on-demand-platform.pdf (9 slides)");
}

// ── Run ────────────────────────────────────────────────────────────────────

await Promise.all([generateMarketplace(), generateOnDemand()]);
console.log("Sample PDFs written to public/samples/");
