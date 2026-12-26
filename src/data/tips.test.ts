import { describe, expect, it } from 'vitest'
import { nesteTips, tips } from './tips'
import { theoryArticles, theoryTopics } from './theoryData'

describe('tips', () => {
    it('går gjennom alle tipsene før det første kommer igjen', () => {
        let sist: string | undefined
        const vist = tips.map(() => (sist = nesteTips(sist, [], [])!.id))
        expect(new Set(vist).size).toBe(tips.length)
        expect(nesteTips(sist, [], [])!.id).toBe(vist[0])
    })
    it('hopper over tips som er åpnet og artikler som er lest', () => {
        expect(nesteTips(undefined, ['spill-vikeplikt'], ['rundkjoring'])!.id).toBe('skiltsok')
        expect(nesteTips(undefined, tips.map(t => t.id), [])).toBeNull()
    })
    it('lenker bare til artikler som finnes', () => {
        const ids = [...theoryTopics, ...theoryArticles].map(t => t.id)
        for (const t of tips) if (t.artikkel) {
            expect(ids).toContain(t.artikkel)
            expect(t.to).toBe(`/laeringsressurser/${t.artikkel}/`)
        }
    })
})
