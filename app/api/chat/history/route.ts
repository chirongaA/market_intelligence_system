/**
 * \app\api\chat\history\route.ts
 * GET  /api/chat/history          — list all sessions for the logged-in user
 * GET  /api/chat/history?id=UUID  — get messages for a specific session
 * DELETE /api/chat/history?id=UUID — delete a session and its messages
 */

import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export async function GET(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });

  const sessionId = req.nextUrl.searchParams.get("id");

  if (sessionId) {
    // Return messages for a specific session — verify ownership first
    const { data: session } = await supabaseAdmin
      .from("chat_sessions")
      .select("id")
      .eq("id", sessionId)
      .eq("user_id", userId)   // ← ownership check
      .single();

    if (!session) return NextResponse.json({ error: "Session not found" }, { status: 404 });

    const { data: messages } = await supabaseAdmin
      .from("chat_messages")
      .select("id, role, content, source, created_at")
      .eq("session_id", sessionId)
      .order("created_at", { ascending: true });

    return NextResponse.json({ messages: messages ?? [] });
  }

  // Return all sessions for the user
  const { data: sessions } = await supabaseAdmin
    .from("chat_sessions")
    .select("id, title, created_at, updated_at")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false })
    .limit(50);

  return NextResponse.json({ sessions: sessions ?? [] });
}

export async function DELETE(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });

  const sessionId = req.nextUrl.searchParams.get("id");
  if (!sessionId) return NextResponse.json({ error: "Session ID required" }, { status: 400 });

  // Verify ownership before deleting
  const { data: session } = await supabaseAdmin
    .from("chat_sessions")
    .select("id")
    .eq("id", sessionId)
    .eq("user_id", userId)
    .single();

  if (!session) return NextResponse.json({ error: "Session not found" }, { status: 404 });

  // Delete messages first (FK constraint), then session
  await supabaseAdmin.from("chat_messages").delete().eq("session_id", sessionId);
  await supabaseAdmin.from("chat_sessions").delete().eq("id", sessionId);

  return NextResponse.json({ success: true });
}
