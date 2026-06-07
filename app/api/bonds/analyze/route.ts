/**
 * POST /api/bonds/analyze
 *
 * CBK Bond Analyzer — PDF → market-context-aware LLM analysis.
 *
 * Pipeline:
 *  1. Auth + rate limit
 *  2. Parse PDF → text
 *  3. Fetch current market rates + analyst summaries from Supabase
 *  4. Build enriched prompt (bond doc + market context)
 *  5. Call Llama 3.3 70B on Groq
 *  6. Parse JSON response (3-strategy extractor)
 *  7. Persist to Supabase (non-fatal)
 *  8. Return to client
 */

import { auth } from "@clerk/nextjs/server";
import { groq } from "@ai-sdk/groq";
import { generateText } from "ai";
import { NextRequest, NextResponse } from "next/server";
import pdf from "pdf-parse";
import { getBondsLimiter, checkRateLimit } from "@/lib/ratelimit";
import { supabaseAdmin } from "@/lib/supabase";
import { supabasePublic } from "@/lib/supabase-public";
import { BondFileSchema, validate } from "@/lib/validation";

export const maxDuration = 120;

// ─── Types ────────────────────────────────────────────────────────────────────

interface MarketRate { name: string; rate_percent: number; reference_date: string }
interface MarketSummary {
  week_ending: string; source: string;
  fixed_income_outlook: string | null;
  bond_recommendation: string | null;
  tbill_364d: number | null;
  cbr: number | null;
  inflation: number | null;
}

// ─── Market context fetcher ───────────────────────────────────────────────────

async function fetchMarketContext(): Promise<{
  ratesBlock: string;
  analystBlock: string;
  rates: Record<string, number>;
}> {
  try {
    const { data: ratesData } = await supabasePublic
      .from("market_rates")
      .select("name, rate_percent, reference_date")
      .order("reference_date", { ascending: false });

    const rates: Record<string, number> = {};
    const uniqueRates: MarketRate[] = [];
    const seen = new Set<string>();
    for (const r of (ratesData ?? []) as MarketRate[]) {
      if (!seen.has(r.name)) {
        seen.add(r.name);
        rates[r.name] = r.rate_percent;
        uniqueRates.push(r);
      }
    }

    const { data: summaryData } = await supabasePublic
      .from("market_summaries")
      .select("week_ending, source, fixed_income_outlook, bond_recommendation, tbill_364d, cbr, inflation")
      .order("week_ending", { ascending: false })
      .limit(6);

    const latestSummaries: MarketSummary[] = [];
    const srcSeen = new Set<string>();
    for (const s of (summaryData ?? []) as MarketSummary[]) {
      if (!srcSeen.has(s.source)) {
        srcSeen.add(s.source);
        latestSummaries.push(s);
      }
    }

    const cbr       = rates["Central Bank Rate"] ?? 8.75;
    const tbill364  = rates["364-Day T-Bill"]     ?? 8.56;
    const inflation = rates["Inflation Rate"]      ?? 5.59;
    const mmFund    = rates["Money Market Fund Avg"] ?? 11.50;
    const tbill91   = rates["91-Day T-Bill"]       ?? 8.39;

    const ratesBlock = `
CURRENT KENYA MARKET RATES (use these as benchmarks in your analysis):
- Central Bank Rate (CBR): ${cbr}%
- Overnight interbank rate (KESONIA): ${rates["KESONIA"] ?? cbr}%
- 91-day T-bill: ${tbill91}% (short-term risk-free benchmark)
- 364-day T-bill: ${tbill364}% (1-year risk-free benchmark)
- Average Money Market Fund: ${mmFund}% (liquid alternative)
- Headline Inflation: ${inflation}% (April 2026)
- Commercial lending rate: ${rates["Lending Rate"] ?? 14.70}%

BENCHMARK IMPLICATIONS:
- A net bond yield above ${tbill364}% offers a positive spread over the 1-year risk-free rate.
- A net bond yield above ${inflation}% generates a positive real return.
- For FXD bonds, net yield = gross coupon × (1 − 0.10 WHT). Current WHT on listed government bonds is 10% (Finance Act 2023).
- For IFB (Infrastructure) bonds, net yield = gross coupon (0% WHT, fully exempt).
`.trim();

    // Build a detailed analyst block that labels each source clearly for the LLM to cite
    const analystLines = latestSummaries
      .map(s =>
        `[SOURCE: ${s.source} | WEEK ENDING: ${s.week_ending}]\n` +
        `Fixed Income Outlook: ${s.fixed_income_outlook ?? "N/A"}\n` +
        `Bond Recommendation: ${s.bond_recommendation ?? "N/A"}`
      )
      .join("\n\n---\n\n");

    const analystBlock = latestSummaries.length > 0
      ? `ANALYST MARKET COMMENTARY (you MUST cite these sources by name — CYTONN, SIB, CBK — in your verdict_reasoning, sentiment_explanation, and analyst_commentary fields):\n\n${analystLines}`
      : "";

    return { ratesBlock, analystBlock, rates };
  } catch (err) {
    console.error("[BondAnalyzer] Market context fetch failed (non-fatal):", err);
    return {
      ratesBlock: "CURRENT MARKET RATES: CBR 8.75%, 364-day T-bill ~8.56%, Inflation ~5.59%.",
      analystBlock: "",
      rates: { "364-Day T-Bill": 8.56, "Inflation Rate": 5.59, "Central Bank Rate": 8.75 },
    };
  }
}

// ─── Prompt builder ───────────────────────────────────────────────────────────

function buildBondPrompt(
  pdfText: string,
  ratesBlock: string,
  analystBlock: string
): string {
  return `You are a senior analyst of Central Bank of Kenya (CBK) fixed income securities.
Your audience is a first-time Kenyan retail investor who wants plain-English guidance.

${ratesBlock}

${analystBlock}

────────────────────────────────────────────────────────────────
Analyse the CBK document below and return ONLY a valid JSON object.
Do NOT use markdown fences. Do NOT add text before or after the JSON.
The very first character of your response MUST be "{".

JSON SCHEMA (fill every field; null only if genuinely absent):
{
  "doc_type": "RESULTS",
  "bond_name": "FXD1/2012/020",
  "bond_type": "FXD",
  "summary": "3–4 plain-English sentences. What is this document? What is the CBK offering or reporting? How many bonds are covered? Is this a new issue, re-opening, switch, or tap sale?",
  "positives": ["investor-friendly aspect (covering all bonds in the document)", "aspect 2"],
  "negatives":  ["risk or concern (covering all bonds in the document)", "concern 2"],

  "metrics": {
    "coupon_rate": 12.0,
    "tenor": 20,
    "tenor_to_maturity": 6.4,
    "withholding_tax": 10,
    "is_tax_exempt": false,
    "minimum_bid": 50000,
    "issue_date": "06/05/2026",
    "maturity_date": "01/11/2032",
    "value_date": "11/05/2026",
    "amount_offered_kshs_m": 80000.00
  },

  "cash_flows": {
    "gross_annual": 12000,
    "semi_annual_gross": 6000,
    "tax_deduction": 600,
    "net_semi_annual": 5400,
    "net_annual": 10800,
    "effective_yield_after_tax": 10.8,
    "ytm_approximate": 12.0
  },

  "auction_metrics": {
    "amount_offered_kshs_m": 80000.00,
    "bids_received_kshs_m": 106018.49,
    "amount_accepted_kshs_m": 94043.81,
    "competitive_bids_kshs_m": 74606.76,
    "non_competitive_bids_kshs_m": 19437.05,
    "weighted_avg_rate": 12.4655,
    "weighted_avg_accepted_rate": 12.4573,
    "price_per_100": 98.0026,
    "bid_to_cover": 1.13,
    "performance_rate": 132.52
  },

  "bonds": [
    {
      "bond_name": "FXD1/2012/020",
      "coupon_rate": 12.0,
      "tenor_to_maturity": 6.4,
      "maturity_date": "01/11/2032",
      "is_tax_exempt": false,
      "withholding_tax": 10,
      "auction_metrics": {
        "amount_offered_kshs_m": null,
        "bids_received_kshs_m": 47947.93,
        "amount_accepted_kshs_m": 47529.93,
        "competitive_bids_kshs_m": 40080.41,
        "non_competitive_bids_kshs_m": 7449.52,
        "weighted_avg_rate": 12.4655,
        "weighted_avg_accepted_rate": 12.4573,
        "price_per_100": 98.0026,
        "bid_to_cover": 1.01,
        "performance_rate": 59.93
      },
      "cash_flows": {
        "gross_annual": 12000,
        "semi_annual_gross": 6000,
        "tax_deduction": 600,
        "net_semi_annual": 5400,
        "net_annual": 10800,
        "effective_yield_after_tax": 10.8,
        "ytm_approximate": 12.4655
      },
      "benchmark_comparison": {
        "net_yield_pct": 10.8,
        "tbill_364d_pct": 8.56,
        "inflation_pct": 5.59,
        "spread_over_tbill_bps": 224,
        "real_return_pct": 5.21,
        "vs_money_market_bps": -70
      }
    },
    {
      "bond_name": "FXD1/2019/020",
      "coupon_rate": 12.873,
      "tenor_to_maturity": 12.8,
      "maturity_date": "21/03/2039",
      "is_tax_exempt": false,
      "withholding_tax": 10,
      "auction_metrics": {
        "amount_offered_kshs_m": null,
        "bids_received_kshs_m": 17573.92,
        "amount_accepted_kshs_m": 14539.36,
        "competitive_bids_kshs_m": 7463.35,
        "non_competitive_bids_kshs_m": 7076.01,
        "weighted_avg_rate": 13.3141,
        "weighted_avg_accepted_rate": 13.2126,
        "price_per_100": 99.1289,
        "bid_to_cover": 1.21,
        "performance_rate": 21.97
      },
      "cash_flows": {
        "gross_annual": 12873,
        "semi_annual_gross": 6436.5,
        "tax_deduction": 643.65,
        "net_semi_annual": 5792.85,
        "net_annual": 11585.7,
        "effective_yield_after_tax": 11.5857,
        "ytm_approximate": 13.3141
      },
      "benchmark_comparison": {
        "net_yield_pct": 11.59,
        "tbill_364d_pct": 8.56,
        "inflation_pct": 5.59,
        "spread_over_tbill_bps": 303,
        "real_return_pct": 6.00,
        "vs_money_market_bps": 9
      }
    },
    {
      "bond_name": "FXD1/2021/025",
      "coupon_rate": 13.924,
      "tenor_to_maturity": 20.0,
      "maturity_date": "09/04/2046",
      "is_tax_exempt": false,
      "withholding_tax": 10,
      "auction_metrics": {
        "amount_offered_kshs_m": null,
        "bids_received_kshs_m": 40496.64,
        "amount_accepted_kshs_m": 31974.52,
        "competitive_bids_kshs_m": 27063.00,
        "non_competitive_bids_kshs_m": 4911.52,
        "weighted_avg_rate": 13.766,
        "weighted_avg_accepted_rate": 13.6949,
        "price_per_100": 101.8136,
        "bid_to_cover": 1.27,
        "performance_rate": 50.62
      },
      "cash_flows": {
        "gross_annual": 13924,
        "semi_annual_gross": 6962,
        "tax_deduction": 696.2,
        "net_semi_annual": 6265.8,
        "net_annual": 12531.6,
        "effective_yield_after_tax": 12.5316,
        "ytm_approximate": 13.766
      },
      "benchmark_comparison": {
        "net_yield_pct": 12.53,
        "tbill_364d_pct": 8.56,
        "inflation_pct": 5.59,
        "spread_over_tbill_bps": 397,
        "real_return_pct": 6.94,
        "vs_money_market_bps": 103
      }
    }
  ],

  "analyst_commentary": [
    {
      "source": "CYTONN",
      "period": "Week of May 8, 2026",
      "excerpt": "Synthesise the most relevant point from the Cytonn commentary above about THIS auction or THESE bonds. Be specific — reference yield levels, performance rates, or real return figures mentioned."
    },
    {
      "source": "SIB",
      "period": "Week of May 11, 2026",
      "excerpt": "Synthesise the most relevant point from the SIB commentary above about THIS auction or THESE bonds."
    }
  ],

  "market_sentiment": "POSITIVE",
  "sentiment_explanation": "One sentence explaining the sentiment, citing specific analyst sources (e.g. 'Cytonn notes...', 'SIB observes...') and referencing current benchmarks.",

  "verdict": "BUY_NON_COMPETITIVE",
  "verdict_reasoning": "2–3 sentences. Cite specific analyst source names (CYTONN, SIB) where relevant. For RESULTS: was this a good auction? Which bond offers the best risk-adjusted return for a retail investor? Compare net yields to current T-bill and inflation rates from the context above.",
  "benchmark_comparison": {
    "net_yield_pct": 10.8,
    "tbill_364d_pct": 8.56,
    "inflation_pct": 5.59,
    "spread_over_tbill_bps": 224,
    "real_return_pct": 5.21,
    "vs_money_market_bps": -70
  }
}

────────────────────────────────────────────────────────────────
FIELD DEFINITIONS (read carefully):

doc_type: "PROSPECTUS" (bond offered before auction), "RESULTS" (auction outcomes published), or "UNKNOWN"
bond_type: "FXD" (fixed coupon, 10% WHT), "IFB" (infrastructure, 0% WHT), "SDB" (special dated), or "UNKNOWN"
is_tax_exempt: true only for IFB bonds (Infrastructure Bond) — these carry 0% withholding tax
tenor_to_maturity: remaining years until maturity (may differ from original tenor if re-opened)
verdict options: "BUY_NON_COMPETITIVE" | "BUY_COMPETITIVE" | "MONITOR" | "PASS"
  - BUY_NON_COMPETITIVE: net yield is attractive vs benchmarks; beginner should submit non-competitive bid
  - BUY_COMPETITIVE: sophisticated investor could bid at a specific rate
  - MONITOR: auction performance was mixed; watch for re-opening at better rates
  - PASS: rate is below benchmarks or demand was weak

CRITICAL MULTI-BOND RULE:
The "bonds" array MUST contain one entry for EVERY bond in the document — including the primary/first bond.
If the document shows 3 bonds in its table, bonds[] must have exactly 3 entries.
Each entry must include: bond_name, coupon_rate, tenor_to_maturity, maturity_date, is_tax_exempt, withholding_tax,
auction_metrics (with all fields), cash_flows (computed per KES 100,000), and benchmark_comparison.
NEVER leave bonds[] empty or partial when the document clearly shows multiple bonds.
The top-level auction_metrics should reflect the AGGREGATE totals across all bonds (total offered, total received, etc.).
The top-level bond_name, metrics, cash_flows, benchmark_comparison should reflect the primary/first bond.

ANALYST COMMENTARY RULE:
- Populate analyst_commentary[] only with sources that have directly commented on THIS specific auction or these bonds.
- Each excerpt must be a synthesis of the analyst's specific view, not generic commentary.
- If an analyst's data doesn't directly cover this auction, omit them from analyst_commentary.
- In verdict_reasoning, explicitly name the sources: "According to Cytonn..." or "SIB's analysis suggests..."

CRITICAL EXTRACTION RULES:
1. auction_metrics amounts are in Kshs. M exactly as they appear in the document — do NOT multiply.
   Example: if document says "15,000.00", output 15000.00.
2. bid_to_cover is a small decimal (typically 0.5 – 5.0). It is NOT the performance rate.
   "Bid-to-Cover Ratio" and "Performance Rate (%)" are two completely different rows in the table.
   Example: BTC = 1.21, Performance Rate = 21.97%. Do not swap them.
3. weighted_avg_rate = "Market Weighted Average Rate (%)" row
   weighted_avg_accepted_rate = "Weighted Average Rate of Accepted Bids (%)" row
4. For cash_flows on a PROSPECTUS or per-bond in bonds[], always compute per KES 100,000 face value.
   If is_tax_exempt = true, tax_deduction = 0 and net values equal gross values.
5. benchmark_comparison: compute net_yield_pct from the coupon and WHT in this document,
   then compare to the CURRENT MARKET RATES provided above.
   spread_over_tbill_bps = (net_yield_pct - tbill_364d_pct) × 100 (can be negative)
   real_return_pct = net_yield_pct - inflation_pct
   vs_money_market_bps = (net_yield_pct - 11.5) × 100  (use 11.5 as money market avg if not provided)

DOCUMENT TEXT:
${pdfText.slice(0, 80000)}`;
}

// ─── JSON extractor (3-strategy) ─────────────────────────────────────────────

function extractJSON(raw: string): Record<string, unknown> {
  const text = raw.trim();
  try { return JSON.parse(text); } catch { /* continue */ }
  const stripped = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```\s*$/i, "").trim();
  try { return JSON.parse(stripped); } catch { /* continue */ }
  const start = text.indexOf("{");
  const end   = text.lastIndexOf("}");
  if (start !== -1 && end > start) {
    try { return JSON.parse(text.slice(start, end + 1)); } catch { /* continue */ }
  }
  throw new Error("Could not extract valid JSON from model response");
}

// ─── Route handler ────────────────────────────────────────────────────────────

export async function POST(req: NextRequest) {
  // 1. Auth
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });

  // 2. Parse form
  let formData: FormData;
  try { formData = await req.formData(); }
  catch { return NextResponse.json({ error: "Invalid form data" }, { status: 400 }); }

  const file = formData.get("file");
  if (!(file instanceof File))
    return NextResponse.json({ error: "No file provided" }, { status: 400 });

  const fv = validate(BondFileSchema, { name: file.name, type: file.type, size: file.size });
  if (!fv.success) return NextResponse.json({ error: fv.error }, { status: 400 });

  // 3. Rate limit
  const limiter    = getBondsLimiter();
  const rateResult = await checkRateLimit(limiter, userId);
  if (rateResult && !rateResult.allowed)
    return NextResponse.json({ error: "Too many requests. Please wait before analysing another document." }, { status: 429 });

  // 4. PDF → text
  let pdfText: string;
  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const parsed = await pdf(buffer);
    pdfText = parsed.text;
    if (!pdfText || pdfText.trim().length < 100)
      return NextResponse.json({
        error: "Could not extract text from this PDF. It may be a scanned image — try a text-based PDF."
      }, { status: 422 });
  } catch {
    return NextResponse.json({ error: "Failed to read PDF. Please try a different file." }, { status: 422 });
  }

  // 5. Fetch market context (non-blocking — falls back gracefully)
  const { ratesBlock, analystBlock } = await fetchMarketContext();

  // 6. LLM call
  let rawResponse: string;
  try {
    const { text } = await generateText({
      model:           groq("llama-3.3-70b-versatile"),
      prompt:          buildBondPrompt(pdfText, ratesBlock, analystBlock),
      temperature:     0.1,
      maxOutputTokens: 4000,
    });
    rawResponse = text;
  } catch (e) {
    console.error("[BondAnalyzer] Groq error:", e);
    return NextResponse.json({ error: "AI analysis failed. Please try again in a moment." }, { status: 502 });
  }

  // 7. Parse JSON
  let parsed: Record<string, unknown>;
  try {
    parsed = extractJSON(rawResponse);
  } catch {
    console.error("[BondAnalyzer] JSON extraction failed. Raw:", rawResponse.slice(0, 800));
    return NextResponse.json({ error: "Could not parse AI response. Please try again." }, { status: 502 });
  }

  // 8. Persist (non-fatal)
  try {
    await supabaseAdmin.from("bond_analyses").insert({
      user_id:      userId,
      file_name:    file.name,
      doc_type:     (["PROSPECTUS","RESULTS"].includes(parsed.doc_type as string)
                      ? parsed.doc_type : "UNKNOWN") as "PROSPECTUS"|"RESULTS"|"UNKNOWN",
      bond_name:    parsed.bond_name ? String(parsed.bond_name) : null,
      summary:      String(parsed.summary ?? ""),
      positives:    Array.isArray(parsed.positives) ? parsed.positives as string[] : [],
      negatives:    Array.isArray(parsed.negatives) ? parsed.negatives as string[] : [],
      raw_response: rawResponse,
    } as never);
  } catch (dbErr) {
    console.error("[BondAnalyzer] Supabase insert error (non-fatal):", dbErr);
  }

  // 9. Return (strip raw_response)
  const { raw_response: _raw, ...clientResult } = { ...parsed, raw_response: rawResponse };
  void _raw;
  return NextResponse.json(clientResult, { status: 200 });
}