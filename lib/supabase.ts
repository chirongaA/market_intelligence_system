/**
 * Supabase client instances. lib/supabase.ts
 *
 * TWO clients are used intentionally:
 *
 * 1. `supabaseClient` — uses the public ANON key.
 *    Safe to use in browser code and in API routes where you want
 *    Supabase's Row Level Security (RLS) to be enforced. RLS rules
 *    ensure each user only reads/writes their own rows.
 *
 * 2. `supabaseAdmin` — uses the SERVICE_ROLE key.
 *    Bypasses RLS entirely. Use ONLY in server-side code (API routes,
 *    server components) for admin operations like seeding data or
 *    analytics queries. Never expose this key to the browser.
 */

import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

const supabaseUrl  = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabaseServiceRole = process.env.SUPABASE_SERVICE_ROLE_KEY!;

// Public client — respects RLS
export const supabase = createClient<Database>(supabaseUrl, supabaseAnon);

// Admin client — bypasses RLS, server-only
export const supabaseAdmin = createClient<Database>(supabaseUrl, supabaseServiceRole, {
  auth: { persistSession: false },
});

/**
 * Create a Supabase client authenticated as a specific Clerk user.
 * Pass the Clerk userId so that RLS policies can match `auth.uid()`.
 *
 * Usage in API routes:
 *   const db = supabaseForUser(userId);
 *   const { data } = await db.from("chat_messages").select("*");
 */
export function supabaseForUser(clerkUserId: string) {
  return createClient<Database>(supabaseUrl, supabaseAnon, {
    global: {
      headers: {
        // We pass Clerk's userId as a custom header; RLS policies read it via
        // current_setting('request.jwt.claims', true)::json->>'sub'
        "x-clerk-user-id": clerkUserId,
      },
    },
  });
}
