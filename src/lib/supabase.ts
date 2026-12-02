import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/**
 * Supabase client, or null if env vars aren't set.
 * Always handle the null case (fall back to mock data) so the app works without a backend.
 */
export const supabase: SupabaseClient | null = url && key ? createClient(url, key) : null

export const hasBackend = supabase !== null
