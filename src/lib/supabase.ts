import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// These two values are PUBLIC by design (they end up in the website code).
// Security comes from Row Level Security in the database, see supabase/schema.sql.
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabase: SupabaseClient | null =
  url && anonKey
    ? createClient(url, anonKey, { auth: { persistSession: true, autoRefreshToken: true } })
    : null;

/** True when no Supabase project is configured: data stays on this device. */
export const isDemoMode = supabase === null;
