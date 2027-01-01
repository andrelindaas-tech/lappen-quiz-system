import { describe, expect, it, vi } from 'vitest'
import { etterSvar, getRepetisjon, ikkeFunnet, klareNaa, OKT, velgOkt, type Repetisjon } from './repetisjon'

const d = (dato: number) => new Date(2026, 11, dato, 20)
const tom: Repetisjon = { koe: {}, laert: [] }
const q = (...ids: number[]) => ids.map(id => ({ id }))

describe('repetisjon', () => {
    it('lar et rettet feilsvar komme igjen én gang, etter noen dager', () => {
        const en = etterSvar(tom, 5, true, true, d(1)); expect(en.koe[5]).toEqual({ trinn: 1, klar: '2026-12-04' })
        expect(etterSvar(en, 5, true, false, d(2))).toBe(en)
        expect(etterSvar(en, 5, true, false, d(9))).toEqual({ koe: {}, laert: [5] })
    })
    it('begynner på nytt ved feil, også når det var lært', () => {
        expect(etterSvar({ koe: { 5: { trinn: 2, klar: '2026-12-10' } }, laert: [7] }, 5, false, false, d(10))).toEqual({ koe: {}, laert: [7] })
        expect(etterSvar({ koe: {}, laert: [5, 7] }, 5, false, false, d(10)).laert).toEqual([7])
    })
    it('lagrer ikke spørsmål eleven kunne med en gang', () => expect(etterSvar(tom, 5, true, false, d(1))).toBe(tom))
    it('finner det som er klart', () => {
        const r: Repetisjon = { koe: { 1: { trinn: 1, klar: '2026-12-29' }, 2: { trinn: 1, klar: '2026-12-28' }, 3: { trinn: 2, klar: '2027-01-02' }, 4: { trinn: 2, klar: '2027-01-02' } }, laert: [] }
        expect(klareNaa(r, [9, 1], d(29))).toEqual([2, 1, 9])
    })
    it('setter sammen ti ulike spørsmål', () => {
        const okt = velgOkt(q(1, 2, 3, 4, 5, 6, 7), q(1, 11, 12, 13, 14), q(11, 21, 22, 23, 24)).map(x => x.id)
        expect(okt).toEqual([1, 2, 3, 4, 5, 11, 12, 13, 21, 22])
        expect(velgOkt([], [], q(...Array.from({ length: 20 }, (_, i) => i)))).toHaveLength(OKT.antall)
        expect(velgOkt(q(1, 2, 3, 4, 5, 6), [], q(8)).map(x => x.id)).toEqual([1, 2, 3, 4, 5, 8, 6])
    })
})

it('beholder et feilsvar som ikke kunne hentes, og gir opp etter tre forsøk', () => {
    const l = new Map<string, string>()
    vi.stubGlobal('localStorage', { getItem: (k: string) => l.get(k) ?? null, setItem: (k: string, v: string) => void l.set(k, v) })
    l.set('lappen_wrong_answers', JSON.stringify({ questionIds: [1, 2] })); l.set('tt_repetisjon', JSON.stringify({ koe: { 9: { trinn: 1, klar: '2026-12-01' } }, laert: [] }))
    const feil = () => JSON.parse(l.get('lappen_wrong_answers')!).questionIds
    ikkeFunnet(1); expect(feil()).toEqual([2, 1]); ikkeFunnet(1); ikkeFunnet(1); expect(feil()).toEqual([2])
    ikkeFunnet(9, d(10)); expect(getRepetisjon().koe[9].klar).toBe('2026-12-13'); ikkeFunnet(9); ikkeFunnet(9); expect(getRepetisjon().koe).toEqual({})
    vi.unstubAllGlobals()
})
