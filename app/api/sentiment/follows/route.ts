/**
 * /app/api/sentiment/follows/route.ts
 *
 * Manages per-user company follows stored in Supabase.
 *
 * GET    — returns { companies: string[] } for the authenticated user
 * POST   — adds a follow   body: { company: string }
 * DELETE — removes a follow body: { company: string }
 *
 * Enforces a hard limit of MAX_FOLLOWS (4) companies per user.
 * Uses Clerk for auth and supabaseAdmin (service_role) for DB writes.
 */

import { auth }          from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { z }             from "zod";

const MAX_FOLLOWS = 4;

// ── GET ───────────────────────────────────────────────────────────────────────

export async function GET() {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });

  const { data, error } = await supabaseAdmin
    .from("user_company_follows")
    .select("company, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: true });

  if (error) {
    console.error("[Follows GET] Supabase error:", error.message);
    return NextResponse.json({ error: "Failed to fetch follows" }, { status: 500 });
  }

  return NextResponse.json({
    companies: (data ?? []).map((r: { company: string }) => r.company),
  });
}

// ── Shared body schema ────────────────────────────────────────────────────────

const BodySchema = z.object({
  company: z.string().min(1).max(200).trim(),
});

function parseBody(req: NextRequest) {
  return req.json()
    .then(b => BodySchema.safeParse(b))
    .catch(() => BodySchema.safeParse({}));
}

// ── POST (add follow) ─────────────────────────────────────────────────────────

export async function POST(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });

  const parsed = await parseBody(req);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid company name" }, { status: 400 });
  }
  const { company } = parsed.data;

  // Enforce limit (server-side guard even though client enforces too)
  const { count, error: countError } = await supabaseAdmin
    .from("user_company_follows")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId);

  if (countError) {
    console.error("[Follows POST] Count error:", countError.message);
    return NextResponse.json({ error: "Failed to check follow count" }, { status: 500 });
  }

  if ((count ?? 0) >= MAX_FOLLOWS) {
    return NextResponse.json(
      { error: `You can follow at most ${MAX_FOLLOWS} companies` },
      { status: 422 }
    );
  }

  // Upsert — idempotent if already followed
  const { error } = await (supabaseAdmin as any)
    .from("user_company_follows")
    .upsert(
      { user_id: userId, company },
      { onConflict: "user_id,company" }
    );

  if (error) {
    console.error("[Follows POST] Supabase error:", error.message);
    return NextResponse.json({ error: "Failed to follow company" }, { status: 500 });
  }

  return NextResponse.json({ ok: true, company });
}

// ── DELETE (remove follow) ────────────────────────────────────────────────────

export async function DELETE(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });

  const parsed = await parseBody(req);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid company name" }, { status: 400 });
  }
  const { company } = parsed.data;

  const { error } = await supabaseAdmin
    .from("user_company_follows")
    .delete()
    .eq("user_id", userId)
    .eq("company", company);

  if (error) {
    console.error("[Follows DELETE] Supabase error:", error.message);
    return NextResponse.json({ error: "Failed to unfollow company" }, { status: 500 });
  }

  return NextResponse.json({ ok: true, company });
}