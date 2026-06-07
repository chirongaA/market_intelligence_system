/**
 * GET /api/sentiment/articles
 *
 * Fetches sentiment articles from Supabase with filtering + pagination.
 * No Python backend required — reads directly from the DB.
 *
 * Query params:
 *   sentiment  = positive | neutral | negative | all  (default: all)
 *   source     = string filter                        (optional)
 *   company    = string filter                        (optional)
 *   search     = title keyword search                 (optional)
 *   page       = number (default: 1)
 *   limit      = number (default: 12, max: 50)
 *   sort       = confidence | date                    (default: confidence)
 */

import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export async function GET(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });

  const p = req.nextUrl.searchParams;
  const sentiment = p.get("sentiment") ?? "all";
  const source    = p.get("source") ?? "";
  const company   = p.get("company") ?? "";
  const search    = p.get("search") ?? "";
  const page      = Math.max(1, parseInt(p.get("page") ?? "1"));
  const limit     = Math.min(50, Math.max(1, parseInt(p.get("limit") ?? "12")));
  const sort      = p.get("sort") === "date" ? "article_date" : "confidence";
  const offset    = (page - 1) * limit;

  // ── Build query ────────────────────────────────────────────────────────────
  let query = supabaseAdmin
    .from("sentiment_articles")
    .select("id, title, url, source, article_date, sentiment, confidence, prob_positive, prob_neutral, prob_negative, company", { count: "exact" });

  if (sentiment !== "all") query = query.eq("sentiment", sentiment);
  if (source)              query = query.eq("source", source);
  if (company)             query = query.eq("company", company);
  if (search)              query = query.ilike("title", `%${search}%`);

  query = query
    .order(sort, { ascending: false })
    .range(offset, offset + limit - 1);

  const { data, count, error } = await query;

  if (error) {
    console.error("[Sentiment] Supabase error:", error.message);
    return NextResponse.json({ error: "Failed to fetch articles" }, { status: 500 });
  }

  // ── Summary stats (for the dashboard overview) ────────────────────────────
  // Only compute on first page to avoid extra queries on pagination
  let stats = null;
  if (page === 1) {
    const [pos, neu, neg, sources, companies] = await Promise.all([
      supabaseAdmin.from("sentiment_articles").select("id", { count: "exact", head: true }).eq("sentiment", "positive"),
      supabaseAdmin.from("sentiment_articles").select("id", { count: "exact", head: true }).eq("sentiment", "neutral"),
      supabaseAdmin.from("sentiment_articles").select("id", { count: "exact", head: true }).eq("sentiment", "negative"),
      supabaseAdmin.from("sentiment_articles").select("source").not("source", "is", null),
      supabaseAdmin.from("sentiment_articles").select("company").not("company", "is", null),
    ]);

    // Unique sources and companies for filter dropdowns
    const uniqueSources   = [...new Set((sources.data ?? []).map((r: { source: string }) => r.source))].sort();
    const uniqueCompanies = [...new Set((companies.data ?? []).map((r: { company: string }) => r.company))].sort();

    stats = {
      positive:  pos.count  ?? 0,
      neutral:   neu.count  ?? 0,
      negative:  neg.count  ?? 0,
      total:     (pos.count ?? 0) + (neu.count ?? 0) + (neg.count ?? 0),
      sources:   uniqueSources,
      companies: uniqueCompanies,
    };
  }

  return NextResponse.json({
    articles: data ?? [],
    total:    count ?? 0,
    page,
    limit,
    stats,
  });
}