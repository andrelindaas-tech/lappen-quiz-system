// Task Layer: Question Data Service
import { supabase, type Question } from './supabase'

/**
 * Databasen trekker også spørsmål som er slått av. Vi ber om noen ekstra, tar bort dem som er av,
 * og velger spørsmål eleven ikke har sett, først.
 */
export function velgSporsmal<T extends { id: number }>(trukket: T[], antall: number, sett: Set<number> = new Set()): T[] {
  const aktive = trukket.filter(q => (q as { is_active?: boolean }).is_active !== false)
  return [...aktive.filter(q => !sett.has(q.id)), ...aktive.filter(q => sett.has(q.id))].slice(0, antall)
}
const EKSTRA = 10
/** Så mange spørsmål henter siden høyst i ett kall. Databasen skal ha samme grense. */
export const MAKS_PER_KALL = 60

/**
 * Fetches random questions from Supabase
 * Self-healing: Handles errors gracefully with descriptive messages
 */
export async function fetchRandomQuestions(count: number, sett: Set<number> = new Set()): Promise<Question[]> {
  try {
    console.log(`📡 Fetching questions from Supabase...`)

    // Fetch random questions from database using RPC
    // Har eleven sett mange fra før, henter vi to ganger, så det blir nok nye å velge mellom.
    const p_count = Math.min(MAKS_PER_KALL, sett.size ? MAKS_PER_KALL : count + EKSTRA)
    const svar = await Promise.all(Array.from({ length: sett.size > 100 ? 2 : 1 }, () => (supabase as any).rpc('get_random_questions', { p_count })))
    const error = svar.find(s => s.error)?.error
    const data = [...new Map(svar.flatMap(s => (s.data ?? []) as Question[]).map(q => [q.id, q])).values()]

    if (error) {
      console.error('❌ Supabase RPC error:', error)
      throw new Error(`Database feil: ${error.message}`)
    }

    if (!data || data.length === 0) {
      throw new Error('Ingen spørsmål funnet i databasen. Vennligst legg til spørsmål først.')
    }

    console.log(`✅ Loaded ${data.length} random questions from server`)
    return shuffleArray(velgSporsmal(data, count, sett))

  } catch (err) {
    // Self-healing: Log error for debugging but re-throw for UI handling
    console.error('💥 Question service error:', err)

    if (err instanceof Error) {
      throw err
    }

    throw new Error('En ukjent feil oppstod ved lasting av spørsmål.')
  }
}

/**
 * Fetches random questions from a specific category
 * Used for specialized tests like "Skilttest"
 */
export async function fetchQuestionsByCategory(count: number, category: string): Promise<Question[]> {
  try {
    console.log(`📡 Fetching ${count} questions from category: ${category}`)

    // Fetch questions filtered by category using RPC
    const { data, error } = await (supabase as any)
      .rpc('get_random_questions_by_category', {
        p_count: count + EKSTRA,
        p_category: category
      })

    if (error) {
      console.error('❌ Supabase RPC error:', error)
      throw new Error(`Database feil: ${error.message}`)
    }

    if (!data || data.length === 0) {
      throw new Error(`Ingen spørsmål funnet for kategori "${category}". Vennligst sjekk databasen.`)
    }

    console.log(`✅ Loaded ${data.length} questions from server for category "${category}"`)
    return shuffleArray(velgSporsmal(data as Question[], count))

  } catch (err) {
    console.error('💥 Question service error:', err)

    if (err instanceof Error) {
      throw err
    }

    throw new Error('En ukjent feil oppstod ved lasting av spørsmål.')
  }
}

/**
 * Fetches specific questions by their IDs
 * Used for Fokus mode to practice only incorrect answers
 */
export async function fetchQuestionsByIds(ids: number[]): Promise<Question[]> {
  try {
    if (ids.length === 0) {
      console.warn('⚠️ No question IDs provided')
      return []
    }

    console.log(`📡 Fetching ${ids.length} specific questions for Fokus mode`)

    // Fetch questions filtered by IDs using RPC
    const { data, error } = await (supabase as any)
      .rpc('get_questions_by_ids', { p_ids: ids })

    if (error) {
      console.error('❌ Supabase query error:', error)
      throw new Error(`Database feil: ${error.message}`)
    }

    if (!data || data.length === 0) {
      throw new Error('Ingen spørsmål funnet. Fokus mode kan ikke lastes.')
    }

    console.log(`✅ Loaded ${data.length} questions for Fokus mode`)

    // Return shuffled to avoid same order each time
    return shuffleArray(data)

  } catch (err) {
    console.error('💥 Question service error:', err)

    if (err instanceof Error) {
      throw err
    }

    throw new Error('En ukjent feil oppstod ved lasting av Fokus mode.')
  }
}

/**
 * Fisher-Yates shuffle algorithm for randomizing questions
 */
function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  return shuffled
}

/**
 * Get total count of questions in database
 * Useful for validation and UI feedback
 */
export async function getQuestionCount(): Promise<number> {
  try {
    const { data, error } = await (supabase as any)
      .rpc('get_question_count')

    if (error) {
      console.error('❌ Count query error:', error)
      return 0
    }

    return data || 0
  } catch (err) {
    console.error('💥 Error getting question count:', err)
    return 0
  }
}
