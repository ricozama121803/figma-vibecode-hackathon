import { supabase } from './supabase'

export type Concert = { id: string; code: string; host_id: string; title: string; created_at: string }

const need = () => {
  if (!supabase) throw new Error('Concerts need the Supabase backend (.env.local).')
  return supabase
}

/** Create a concert for the signed-in DJ. The DB generates a unique 6-char code (retries on a rare clash). */
export async function createConcert(title: string): Promise<Concert> {
  const sb = need()
  for (let attempt = 0; attempt < 3; attempt++) {
    const { data, error } = await sb.from('concerts').insert({ title: title.trim().slice(0, 60) }).select().single()
    if (!error) return data as Concert
    if (error.code !== '23505') throw new Error(error.message)
  }
  throw new Error('Could not create a unique concert code. Try again.')
}

export async function myConcerts(userId: string): Promise<Concert[]> {
  const { data, error } = await need().from('concerts').select('*').eq('host_id', userId).order('created_at', { ascending: false })
  if (error) throw new Error(error.message)
  return data as Concert[]
}

export async function getConcert(code: string): Promise<Concert | null> {
  if (!supabase) return null
  const { data } = await supabase.from('concerts').select('*').eq('code', code.toUpperCase()).maybeSingle()
  return (data as Concert) ?? null
}

export async function deleteConcert(id: string) {
  const { error } = await need().from('concerts').delete().eq('id', id)
  if (error) throw new Error(error.message)
}
