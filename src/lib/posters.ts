import { supabase } from './supabase'

/** A fan's holo-pass poster. Stored in Supabase `posters` (or localStorage if there's no backend). */
export type Poster = {
  id: string
  name: string
  show_id: string
  seat: string
  created_at: string
}

const LOCAL_KEY = 'holostage:posters'
const MINE_KEY = 'holostage:my-poster'

function localAll(): Poster[] {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_KEY) ?? '[]') as Poster[]
  } catch {
    return []
  }
}

/** The poster this device created, if any (so returning fans go straight to theirs). */
export const myPosterId = () => localStorage.getItem(MINE_KEY)

/** "Sign up": try anonymous auth (if enabled in Supabase), then create the poster. */
export async function createPoster(name: string, showId: string): Promise<Poster> {
  const clean = name.trim().slice(0, 32)

  if (!supabase) {
    const seat = `${String.fromCharCode(65 + Math.floor(Math.random() * 6))}${Math.floor(Math.random() * 9) + 1}-${Math.floor(Math.random() * 90) + 10}`
    const poster: Poster = { id: `local-${crypto.randomUUID()}`, name: clean, show_id: showId, seat, created_at: new Date().toISOString() }
    localStorage.setItem(LOCAL_KEY, JSON.stringify([poster, ...localAll()]))
    localStorage.setItem(MINE_KEY, poster.id)
    return poster
  }

  // Anonymous sign-in gives the fan a real account when enabled; if it's disabled we still create the poster.
  const { data: session } = await supabase.auth.getSession()
  let userId = session.session?.user.id ?? null
  if (!userId) {
    const { data } = await supabase.auth.signInAnonymously()
    userId = data.user?.id ?? null
  }

  const { data, error } = await supabase
    .from('posters')
    .insert({ name: clean, show_id: showId, user_id: userId })
    .select('id, name, show_id, seat, created_at')
    .single()
  if (error) throw error
  localStorage.setItem(MINE_KEY, data.id)
  return data as Poster
}

export async function getPoster(id: string): Promise<Poster | null> {
  if (id.startsWith('local-') || !supabase) return localAll().find((p) => p.id === id) ?? null
  const { data } = await supabase.from('posters').select('id, name, show_id, seat, created_at').eq('id', id).maybeSingle()
  return (data as Poster) ?? null
}

export async function recentPosters(limit = 12): Promise<{ posters: Poster[]; total: number }> {
  if (!supabase) {
    const all = localAll()
    return { posters: all.slice(0, limit), total: all.length }
  }
  const { data, count } = await supabase
    .from('posters')
    .select('id, name, show_id, seat, created_at', { count: 'exact' })
    .order('created_at', { ascending: false })
    .limit(limit)
  return { posters: (data as Poster[]) ?? [], total: count ?? 0 }
}

/** Live: call `onNew` whenever any fan creates a poster. Returns an unsubscribe function. */
export function subscribePosters(onNew: (p: Poster) => void): () => void {
  if (!supabase) return () => {}
  const client = supabase
  const channel = client
    .channel('posters-feed')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'posters' }, (payload) => onNew(payload.new as Poster))
    .subscribe()
  return () => {
    client.removeChannel(channel)
  }
}
