/**
 * lib/supabase-public.ts
 *
 * A lightweight Supabase client for reading PUBLIC market data
 * (NSE predictions, price history, cleaned model data).
 *
 * This client uses only the anon key — no Clerk user header is attached,
 * because the NSE tables have open SELECT policies (market data is public).
 *
 * DO NOT use this client for user-specific tables (chat_sessions,
 * bond_analyses, etc.) — those require supabaseForUser() instead.
 */

import { createClient, SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

const supabaseUrl  = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

if (!supabaseUrl || !supabaseAnon) {
  throw new Error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY env vars."
  );
}

/**
 * Public Supabase client — safe to instantiate in browser or server.
 * Use only for SELECT queries on NSE market data tables.
 */
export const supabasePublic: SupabaseClient<Database> = createClient<Database>(
  supabaseUrl,
  supabaseAnon
);