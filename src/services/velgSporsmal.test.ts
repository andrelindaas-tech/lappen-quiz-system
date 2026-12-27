import { expect, it, vi } from 'vitest'
vi.mock('./supabase', () => ({ supabase: {} }))
import { velgSporsmal } from './questionService'

it('tar bort spørsmål som er slått av, og velger usette først', () => {
    const trukket = Array.from({ length: 12 }, (_, i) => ({ id: i + 1, is_active: i !== 0 }))
    expect(velgSporsmal(trukket, 5, new Set([2, 3, 4])).map(q => q.id)).toEqual([5, 6, 7, 8, 9])
    expect(velgSporsmal(trukket, 10, new Set([2, 3, 4])).map(q => q.id)).toEqual([5, 6, 7, 8, 9, 10, 11, 12, 2, 3])
    expect(velgSporsmal(trukket, 3).map(q => q.id)).toEqual([2, 3, 4])
})
