// types/sentiment.ts
// Shared type definitions consumed by the sentiment page, API routes,
// and the FollowedSection component.

export interface Article {
  id:            string;
  title:         string;
  url:           string;
  source:        string | null;
  article_date:  string | null;
  sentiment:     "positive" | "neutral" | "negative";
  confidence:    number;
  prob_positive: number;
  prob_neutral:  number;
  prob_negative: number;
  company:       string | null;
}

export interface Stats {
  positive:  number;
  neutral:   number;
  negative:  number;
  total:     number;
  sources:   string[];
  companies: string[];
}

export interface Explanation {
  eli5:             string;
  financial_impact: string;
  key_entities:     string[];
}

/** One company's feed entry returned by /api/sentiment/followed-feed */
export interface FollowedFeed {
  company:            string;
  articles:           Article[];
  counts: {
    positive: number;
    neutral:  number;
    negative: number;
    total:    number;
  };
  dominant_sentiment: "positive" | "neutral" | "negative";
  positive_pct:       number;
  neutral_pct:        number;
  negative_pct:       number;
}

// ── Design tokens (shared so both page and component stay in sync) ────────────

export const SENT = {
  positive: {
    color:  "#1fe01f",
    bg:     "rgba(31,224,31,0.1)",
    border: "rgba(31,224,31,0.25)",
  },
  neutral: {
    color:  "#fbbf24",
    bg:     "rgba(251,191,36,0.1)",
    border: "rgba(251,191,36,0.25)",
  },
  negative: {
    color:  "#f87171",
    bg:     "rgba(248,113,113,0.1)",
    border: "rgba(248,113,113,0.25)",
  },
} as const;

export const MAX_FOLLOWS = 4;