/**
 * /app/api/sentiment/followed-feed/route.ts
 *
 * Returns a feed of the latest articles grouped by the authenticated user's
 * followed companies, alongside per-company sentiment distribution counts.
 *
 * Response shape:
 *   {
 *     feeds: Array<{
 *       company:            string
 *       articles:           Article[]       // latest 3
 *       counts:             { positive, neutral, negative, total }
 *       dominant_sentiment: "positive" | "neutral" | "negative"
 *       positive_pct:       number          // 0–1
 *       neutral_pct:        number
 *       negative_pct:       number
 *     }>
 *   }
 *
 * The route reads the user's follows first, then fans out up to 4 parallel
 * Supabase queries (latest articles + all sentiments per company).
 */

import { auth }          from "@clerk/nextjs/server";
import { NextResponse }  from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

// ─── Types ────────────────────────────────────────────────────────────────────

interface ArticleRow {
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

interface SentimentRow { sentiment: string }

type Sentiment = "positive" | "neutral" | "negative";

function dominant(counts: { positive: number; neutral: number; negative: number }): Sentiment {
  const { positive, neutral, negative } = counts;
  if (positive >= neutral && positive >= negative) return "positive";
  if (negative > positive && negative >= neutral) return "negative";
  return "neutral";
}


export async function GET() {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });

  // 1. Fetch the user's followed companies (max 4, insertion order)
  const { data: followData, error: followError } = await supabaseAdmin
    .from("user_company_follows")
    .select("company")
    .eq("user_id", userId)
    .order("created_at", { ascending: true })
    .limit(4);

  if (followError) {
    console.error("[FollowedFeed] Follows fetch error:", followError.message);
    return NextResponse.json({ error: "Failed to fetch follows" }, { status: 500 });
  }

  const companies = (followData ?? []).map((f: { company: string }) => f.company);
  if (!companies.length) return NextResponse.json({ feeds: [] });

  // 2. Fan out — for each company fetch (a) latest 3 articles and (b) all
  //    sentiment labels for the distribution bar (counts only, no content).
  const feeds = await Promise.all(
    companies.map(async (company: string) => {
      const [latestRes, distRes] = await Promise.all([
        supabaseAdmin
          .from("sentiment_articles")
          .select(
            "id, title, url, source, article_date, sentiment, confidence, " +
            "prob_positive, prob_neutral, prob_negative, company"
          )
          .eq("company", company)
          .order("article_date", { ascending: false, nullsFirst: false })
          .limit(3),

        supabaseAdmin
          .from("sentiment_articles")
          .select("sentiment")
          .eq("company", company),
      ]);

      const articles   = (latestRes.data ?? []) as ArticleRow[];
      const sentiments = (distRes.data   ?? []) as SentimentRow[];

      // Tally distribution
      const counts = { positive: 0, neutral: 0, negative: 0, total: 0 };
      for (const { sentiment } of sentiments) {
        if (sentiment === "positive" || sentiment === "neutral" || sentiment === "negative") {
          counts[sentiment]++;
          counts.total++;
        }
      }

      const t = counts.total || 1; // avoid division by zero

      return {
        company,
        articles,
        counts,
        dominant_sentiment: dominant(counts),
        positive_pct:       counts.positive / t,
        neutral_pct:        counts.neutral  / t,
        negative_pct:       counts.negative / t,
      };
    })
  );

  return NextResponse.json({ feeds });
}