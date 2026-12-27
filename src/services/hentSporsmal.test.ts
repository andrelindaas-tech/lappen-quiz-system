import { beforeEach, expect, it, vi } from 'vitest'
const kall: number[] = []
let neste = 1
vi.mock('./supabase', () => ({ supabase: { rpc: async (_: string, { p_count }: { p_count: number }) => {
    kall.push(p_count)
    return { data: Array.from({ length: p_count }, () => ({ id: neste++, is_active: true })), error: null }
} } }))
import { fetchRandomQuestions, MAKS_PER_KALL } from './questionService'

beforeEach(() => { kall.length = 0; neste = 1 })
it.each([[0, 1], [50, 1], [400, 2]])('med %i sette spørsmål går det %i kall, aldri over grensen', async (sett, antall) => {
    const q = await fetchRandomQuestions(45, new Set(Array.from({ length: sett }, (_, i) => i + 5000)))
    expect(q).toHaveLength(45); expect(new Set(q.map(x => x.id)).size).toBe(45)
    expect(kall).toHaveLength(antall); expect(Math.max(...kall)).toBeLessThanOrEqual(MAKS_PER_KALL)
})
it('velger de usette, også når de fleste er sett', async () => {
    const q = await fetchRandomQuestions(45, new Set([...Array.from({ length: 70 }, (_, i) => i + 1), ...Array.from({ length: 50 }, (_, i) => i + 9000)]))
    expect(q.filter(x => x.id > 70)).toHaveLength(45)
})
