import type { SectionId } from "@/types";

export interface SequoiaSection {
  id: SectionId;
  name: string;
  /** Reference text used as the embedding anchor for similarity matching.
   *  Drafted to match vocabulary that appears on real pitch-deck slides for
   *  this section, and tuned to minimise overlap with adjacent sections.    */
  description: string;
}

export const SEQUOIA_SECTIONS: SequoiaSection[] = [
  {
    id: "company_purpose",
    name: "Company Purpose",
    description:
      "Our mission is to transform and democratize access to this industry. " +
      "We believe in a bold vision for the future. " +
      "The company exists to enable and empower customers in a meaningful way. " +
      "We are the platform for this category and customer segment. " +
      "Our purpose and reason for being is to create lasting impact.",
  },
  {
    id: "problem",
    name: "Problem",
    description:
      "Customers today struggle with a painful and broken process. " +
      "The current approach is manual, expensive, slow, and error-prone. " +
      "Existing solutions fail to address the root cause of the problem. " +
      "Many people face this challenge every day without an adequate solution. " +
      "The status quo is fundamentally broken and causes real harm.",
  },
  {
    id: "solution",
    name: "Solution",
    description:
      "We solve this problem through a novel mechanism and key insight. " +
      "Our approach enables customers to achieve a transformative outcome. " +
      "Unlike current alternatives, our differentiated method addresses the root cause. " +
      "The core innovation is the unique way we deliver value to users. " +
      "Our value proposition delivers measurable and quantified benefit.",
  },
  {
    id: "why_now",
    name: "Why Now",
    description:
      "Three macro trends converge to make this the right moment. " +
      "Recent shifts in technology, regulation, and consumer behavior create a market inflection point. " +
      "New capabilities in AI, cloud, and mobile infrastructure now make this solution possible. " +
      "The timing is uniquely favorable because of these recent developments. " +
      "This window of opportunity is open now and will not last.",
  },
  {
    id: "market_size",
    name: "Market Size",
    description:
      "Total addressable market of several billion dollars. " +
      "TAM, SAM, and SOM analysis shows enormous opportunity. " +
      "The market is growing at a strong compound annual growth rate. " +
      "Hundreds of millions of potential customers each spending significant amounts annually. " +
      "The addressable market opportunity is large and expanding.",
  },
  {
    id: "competition",
    name: "Competition",
    description:
      "The competitive landscape includes several major incumbents and startups. " +
      "Unlike competitors, we offer a superior differentiated advantage. " +
      "Our competitive moat and unfair advantage protects our position. " +
      "Comparison matrix shows we win on the key dimensions that matter. " +
      "We outperform alternatives on price, speed, accuracy, and ease of use.",
  },
  {
    id: "product",
    name: "Product",
    description:
      "Our product features include these specific capabilities and functionalities. " +
      "How it works: the user workflow is straightforward and intuitive. " +
      "Built with modern technology stack and scalable architecture. " +
      "Current product capabilities and roadmap of upcoming features. " +
      "The platform integrates seamlessly with existing tools and systems.",
  },
  {
    id: "business_model",
    name: "Business Model",
    description:
      "Revenue model based on SaaS subscription, marketplace fees, or transactional pricing. " +
      "Pricing tiers at specific dollar amounts per seat per month. " +
      "Unit economics: LTV to CAC ratio with strong payback period. " +
      "Gross margin is high with attractive operating leverage. " +
      "Multiple revenue streams including subscriptions, services, and transactions.",
  },
  {
    id: "team",
    name: "Team",
    description:
      "Our founding team includes CEO, CTO, and COO with deep domain expertise. " +
      "Previously worked at leading technology companies and startups. " +
      "Decades of combined experience in this industry and function. " +
      "Board of directors and advisors include prominent names from the sector. " +
      "Key hires in engineering, sales, and operations round out the team.",
  },
  {
    id: "financials_ask",
    name: "Financials & Ask",
    description:
      "Raising this amount in a Seed or Series A funding round. " +
      "Pre-money valuation and current annual recurring revenue. " +
      "Financial projections show strong revenue growth over the next few years. " +
      "Use of funds: product development, go-to-market, and hiring. " +
      "Months of runway and key milestones to be achieved with this capital.",
  },
];
