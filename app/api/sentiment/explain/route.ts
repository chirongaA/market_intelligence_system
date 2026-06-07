/**
 * POST /api/sentiment/explain
 *
 * Generates an ELI5 summary and financial impact analysis for a news article.
 * Uses Groq (llama-3.3-70b-versatile) — same gateway as the chat module.
 *
 * Request body: { title: string, content?: string, sentiment: string, company?: string }
 * Response:     { eli5: string, financial_impact: string, key_entities: string[] }
 */

import { auth } from "@clerk/nextjs/server";
import { groq } from "@ai-sdk/groq";
import { generateText } from "ai";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

const Schema = z.object({
  title:     z.string().min(5).max(500),
  content:   z.string().max(5000).optional(),
  sentiment: z.enum(["positive", "neutral", "negative"]),
  company:   z.string().max(100).optional(),
});

export async function POST(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });

  let body: unknown;
  try { body = await req.json(); } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = Schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }

  const { title, content, sentiment, company } = parsed.data;
  const articleText = content ? `${title}\n\n${content}` : title;
  const sentimentEmoji = sentiment === "positive" ? "📈" : sentiment === "negative" ? "📉" : "⚖️";

  const prompt = `You are a Kenyan financial markets expert explaining news to investors.

Analyse this financial news article:
"${articleText}"

FinBERT classified it as: ${sentimentEmoji} ${sentiment.toUpperCase()}
${company ? `Primary company mentioned: ${company}` : ""}

Return a JSON object with exactly these three fields — no markdown fences, raw JSON only:
{
  "eli5": "2-3 sentences explaining this news like the investor is 5 years old. Use simple, everyday language. No jargon.",
  "financial_impact": "2-3 sentences on how this could affect ${company ? `${company}'s` : "the relevant company's"} stock price, bond yields, or investor sentiment on the NSE. Be specific about direction (up/down/neutral) and why.",
  "key_entities": ["array", "of", "up to 5", "key companies, people, or terms mentioned"]
}`;

  try {
    const { text } = await generateText({
      model: groq("llama-3.3-70b-versatile"),
      prompt,
      temperature: 0.4,
      maxOutputTokens: 512,
    });

    // Extract JSON (Groq adds markdown fences)
    let result;
    const raw = text.trim();
    try { result = JSON.parse(raw); } catch {
      const start = raw.indexOf("{");
      const end   = raw.lastIndexOf("}");
      if (start !== -1 && end > start) {
        result = JSON.parse(raw.slice(start, end + 1));
      } else {
        throw new Error("Could not parse JSON from model");
      }
    }

    return NextResponse.json(result);
  } catch (e) {
    console.error("[SentimentExplain] Groq error:", e);
    return NextResponse.json({ error: "Explanation failed. Please try again." }, { status: 502 });
  }
}