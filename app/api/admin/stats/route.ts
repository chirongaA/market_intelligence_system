/**
 * GET /api/admin/stats
 * Returns platform-wide statistics for the admin dashboard.
 * Protected: middleware.ts restricts this route to admin role only.
 */

import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export async function GET() {
  // Double-check auth (middleware handles redirect, this catches direct API calls)
  const { userId, sessionClaims } = await auth();
  const role = (sessionClaims?.metadata as { role?: string })?.role;
  if (!userId || role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  // Run queries in parallel
  const [usersResult, messagesResult, analysesResult, recentResult] = await Promise.all([
    supabaseAdmin.from("user_profiles").select("id", { count: "exact", head: true }),
    supabaseAdmin.from("chat_messages").select("id", { count: "exact", head: true }),
    supabaseAdmin.from("bond_analyses").select("id", { count: "exact", head: true }),
    supabaseAdmin
      .from("bond_analyses")
      .select("id, user_id, file_name, doc_type, bond_name, created_at")
      .order("created_at", { ascending: false })
      .limit(10),
  ]);

  return NextResponse.json({
    totalUsers:        usersResult.count ?? 0,
    totalChatMessages: messagesResult.count ?? 0,
    totalBondAnalyses: analysesResult.count ?? 0,
    recentAnalyses:    recentResult.data ?? [],
  });
}
