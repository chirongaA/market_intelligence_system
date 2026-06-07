/**
 * GET /api/sentiment/charts
 *
 * Returns pre-aggregated sentiment data for the three dashboard charts:
 *   1. bySource  — top 10 sources by article volume, with pos/neu/neg breakdown
 *   2. byMonth   — monthly sentiment counts across all time
 *   3. byCompany — top 15 companies by article volume, with pos/neu/neg breakdown
 *
 * Data is fetched in a single bulk query then aggregated in JS to avoid
 * multiple round-trips and to stay compatible with Supabase's JS client.
 */

import { auth }            from "@clerk/nextjs/server";
import { NextResponse }    from "next/server";
import { supabaseAdmin }   from "@/lib/supabase";

interface RawRow {
  source:       string | null;
  company:      string | null;
  sentiment:    "positive" | "neutral" | "negative";
  article_date: string | null;
}

type SentCount = { positive: number; neutral: number; negative: number };

function emptyCounts(): SentCount {
  return { positive: 0, neutral: 0, negative: 0 };
}

function increment(map: Map<string, SentCount>, key: string, sentiment: "positive" | "neutral" | "negative") {
  if (!map.has(key)) map.set(key, emptyCounts());
  map.get(key)![sentiment]++;
}

function topN(
  map: Map<string, SentCount>,
  n: number,
  labelKey: string
): Array<Record<string, unknown>> {
  return [...map.entries()]
    .map(([label, counts]) => ({
      [labelKey]: label,
      ...counts,
      total: counts.positive + counts.neutral + counts.negative,
    }))
    .sort((a, b) => (b.total as number) - (a.total as number))
    .slice(0, n);
}

export async function GET() {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });

  // Single bulk fetch — only the columns we need for aggregation
  const { data, error } = await supabaseAdmin
    .from("sentiment_articles")
    .select("source, company, sentiment, article_date")
    .limit(15000);

  if (error) {
    console.error("[ChartsAPI] Supabase error:", error.message);
    return NextResponse.json({ error: "Failed to fetch chart data" }, { status: 500 });
  }

  const rows = (data ?? []) as RawRow[];

  const sourceMap:  Map<string, SentCount> = new Map();
  const monthMap:   Map<string, SentCount> = new Map();
  const companyMap: Map<string, SentCount> = new Map();

  for (const row of rows) {
    const s = row.sentiment;
    if (!["positive", "neutral", "negative"].includes(s)) continue;

    // Source
    if (row.source) increment(sourceMap, row.source, s);

    // Month (YYYY-MM)
    if (row.article_date) {
      const d = new Date(row.article_date);
      if (!isNaN(d.getTime())) {
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
        increment(monthMap, key, s);
      }
    }

    // Company
    if (row.company) increment(companyMap, row.company, s);
  }

  // Sort months chronologically
  const byMonth = [...monthMap.entries()]
    .map(([month, counts]) => ({ month, ...counts, total: counts.positive + counts.neutral + counts.negative }))
    .sort((a, b) => a.month.localeCompare(b.month));

  // Format month labels as "Jan 2025" for display
  const byMonthFormatted = byMonth.map(row => ({
    ...row,
    monthLabel: (() => {
      const [y, m] = row.month.split("-");
      return new Date(Number(y), Number(m) - 1).toLocaleDateString("en-KE", { month: "short", year: "numeric" });
    })(),
  }));

  return NextResponse.json({
    bySource:  topN(sourceMap,  10, "source"),
    byMonth:   byMonthFormatted,
    byCompany: topN(companyMap, 15, "company"),
    total:     rows.length,
  });
}