import { afterEach, describe, expect, it } from 'vitest'
import { renderToString } from 'react-dom/server'
import { HelmetProvider } from 'react-helmet-async'
import { MemoryRouter } from 'react-router-dom'
import StoppingDistanceChallenge, { SEO_BESKRIVELSE, SEO_TITTEL } from '../StoppingDistanceChallenge'
import { NIVAER } from '../../data/stopplengdeNivaer'
import {
    STOPPLENGDE_KEY, erApen, erBestatt, erRiktigTall, lagreFremgang, lesFremgang, lesTall, registrer, stjerner, tomFremgang,
} from '../../utils/stopplengdeFremgang'
import { allePlassert, plasser, plasseringRiktig } from './Plassering'
import { ALL_SCENARIOS, DRY_SCENARIOS, calculate, isGuessCorrect } from './AnslagNiva'
import { beregnScene, plasserMerkelapper, posisjonVed, VARIGHET_MS } from './StoppVei'

const kasterLager = {
    getItem: () => { throw new Error('blokkert') },
    setItem: () => { throw new Error('full') },
}

describe('Nivådataene', () => {
    it('har nivå 1–5 i rekkefølge, og nivå 5 er anslagsspillet', () => {
        expect(NIVAER.map(n => n.nr)).toEqual([1, 2, 3, 4, 5])
        expect(NIVAER[4].type).toBe('anslag')
    })
    it('har gyldige oppgaver med unike id-er og ulike svaralternativer', () => {
        const ider = NIVAER.flatMap(n => n.oppgaver.map(o => o.id))
        expect(new Set(ider).size).toBe(ider.length)
        for (const o of NIVAER.flatMap(n => n.oppgaver)) {
            expect(o.forklaring.length).toBeGreaterThan(10)
            if (o.type === 'valg') {
                expect(new Set(o.alternativer).size).toBe(o.alternativer.length)
                expect(o.alternativer[o.riktig]).toBeTruthy()
            }
        }
    })
    it('oppgir alltid regnemåten når eleven skal regne', () => {
        for (const o of NIVAER.find(n => n.nr === 3)!.oppgaver) expect(o.regnemate).toBeTruthy()
    })
    it('godtar både 11 og 12 m for 40 km/t og 1,0 s, men ikke 14 m', () => {
        const o = NIVAER[2].oppgaver.find(x => x.id === 'n3-40-noyaktig')!
        if (o.type !== 'tall') throw new Error('feil type')
        expect(erRiktigTall(11, o.fasit, o.margin)).toBe(true)
        expect(erRiktigTall(12, o.fasit, o.margin)).toBe(true)
        expect(erRiktigTall(14, o.fasit, o.margin)).toBe(false)
    })
})

describe('Opplåsing og poeng', () => {
    it('har bare nivå 1 åpent fra start', () => {
        const f = tomFremgang()
        expect(NIVAER.map(n => erApen(f, n.nr))).toEqual([true, false, false, false, false])
    })
    it('åpner neste nivå ved minst 80 prosent riktig', () => {
        let f = registrer(tomFremgang(), 1, { riktig: 3, totalt: 5 })
        expect(erApen(f, 2)).toBe(false)
        f = registrer(f, 1, { riktig: 4, totalt: 5 })
        expect(erApen(f, 2)).toBe(true)
        expect(erApen(f, 3)).toBe(false)
        f = registrer(f, 2, { riktig: 7, totalt: 9 }) // 78 %
        expect(erApen(f, 3)).toBe(false)
        f = registrer(f, 2, { riktig: 8, totalt: 9 })
        expect(erApen(f, 3)).toBe(true)
    })
    it('beholder det beste resultatet, så et dårligere forsøk ikke låser nivåer igjen', () => {
        let f = registrer(tomFremgang(), 1, { riktig: 5, totalt: 5 })
        f = registrer(f, 1, { riktig: 1, totalt: 5 })
        expect(f.nivaer['1']).toEqual({ riktig: 5, totalt: 5 })
        expect(erApen(f, 2)).toBe(true)
    })
    it('gir stjerner etter andel riktige', () => {
        expect(stjerner(undefined)).toBe(0)
        expect(stjerner({ riktig: 2, totalt: 5 })).toBe(0)
        expect(stjerner({ riktig: 3, totalt: 6 })).toBe(1)
        expect(stjerner({ riktig: 8, totalt: 10 })).toBe(2)
        expect(stjerner({ riktig: 10, totalt: 10 })).toBe(3)
        expect(erBestatt({ riktig: 8, totalt: 10 })).toBe(true)
    })
    it('leser tall med komma, punktum og «m»', () => {
        expect(lesTall('27,5')).toBe(27.5)
        expect(lesTall(' 11.1 m')).toBe(11.1)
        expect(lesTall('elleve')).toBeNull()
        expect(lesTall('')).toBeNull()
    })
})

describe('Plassering i nivå 1', () => {
    it('er riktig bare når alle etikettene ligger i sitt felt', () => {
        let p = plasser({}, 'reaksjon', 'reaksjon')
        p = plasser(p, 'brems', 'stopp')
        expect(allePlassert(p)).toBe(false)
        p = plasser(p, 'stopp', 'brems')
        expect(allePlassert(p)).toBe(true)
        expect(plasseringRiktig(p)).toBe(false)
        p = plasser(p, 'brems', 'brems')
        expect(p.stopp).toBeUndefined()
        p = plasser(p, 'stopp', 'stopp')
        expect(plasseringRiktig(p)).toBe(true)
    })
})

describe('Nivå 5 har uendret fasit', () => {
    it('gir samme tall som før for alle oppgavene', () => {
        const gammel = (speed: number, multiplier: number) => Math.round((speed / 10) * 3 + (Math.pow(speed / 10, 2) / 2) * multiplier)
        for (const s of [...ALL_SCENARIOS, ...DRY_SCENARIOS]) expect(calculate(s).stopping).toBe(gammel(s.speed, s.multiplier))
        expect(ALL_SCENARIOS.map(s => s.multiplier)).toEqual([1, 1, 2, 4, 9, 1, 2, 2, 4, 1])
        expect(DRY_SCENARIOS.map(s => s.speed)).toEqual([30, 50, 60, 80, 100, 110])
    })
    it('godtar 10 prosent avvik, men minst 3 m', () => {
        expect(isGuessCorrect(59, 56)).toBe(true)
        expect(isGuessCorrect(62, 56)).toBe(false)
        expect(isGuessCorrect(11, 14)).toBe(true)
    })
})

describe('Veien sett fra siden', () => {
    it('stopper før hindringen når det er plass, og treffer den ellers', () => {
        const trygg = beregnScene({ fart: 50, hindringM: 34 })
        expect(trygg.kolliderer).toBe(false)
        expect(posisjonVed(VARIGHET_MS, trygg)).toBeCloseTo(27.5)
        const vat = beregnScene({ fart: 50, faktor: 2, hindringM: 36 })
        expect(vat.kolliderer).toBe(true)
        expect(posisjonVed(VARIGHET_MS, vat)).toBe(36)
    })
    it('lar ikke merkelappene for reaksjon og bremsing overlappe', () => {
        const { ax, bx } = plasserMerkelapper({ midt: 200, bredde: 140 }, { midt: 230, bredde: 150 }, 215)
        expect(ax + 140).toBeLessThanOrEqual(bx)
        expect(ax).toBeGreaterThanOrEqual(4)
    })
})

describe('Siden', () => {
    const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
    afterEach(() => {
        if (original) Object.defineProperty(globalThis, 'localStorage', original)
        else delete (globalThis as { localStorage?: unknown }).localStorage
    })
    const render = () => renderToString(
        <HelmetProvider context={{}}>
            <MemoryRouter><StoppingDistanceChallenge /></MemoryRouter>
        </HelmetProvider>,
    )

    it('viser nivåoversikten med bare nivå 1 åpent ved første opptegning', () => {
        const html = render()
        expect(html).toBe(render())
        expect(html).toContain('Stopplengde-utfordringen')
        for (const n of NIVAER) expect(html).toContain(n.tittel.replace('?', ''))
        expect(html.match(/disabled=""/g)?.length).toBe(4)
    })
    it('virker når localStorage kaster feil', () => {
        expect(lesFremgang(kasterLager)).toEqual(tomFremgang())
        expect(() => lagreFremgang(registrer(tomFremgang(), 1, { riktig: 5, totalt: 5 }), kasterLager)).not.toThrow()
        Object.defineProperty(globalThis, 'localStorage', { configurable: true, get: () => { throw new Error('blokkert') } })
        expect(() => render()).not.toThrow()
    })
    it('lagrer under riktig nøkkel og forkaster ødelagte data', () => {
        const map = new Map<string, string>()
        const lager = { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v) }
        const f = registrer(tomFremgang(), 1, { riktig: 4, totalt: 5 })
        lagreFremgang(f, lager)
        expect(map.has(STOPPLENGDE_KEY)).toBe(true)
        expect(lesFremgang(lager)).toEqual(f)
        map.set(STOPPLENGDE_KEY, JSON.stringify({ nivaer: { 1: { riktig: 9, totalt: 5 } } }))
        expect(lesFremgang(lager)).toEqual(tomFremgang())
    })
    it('har tittel som starter med «Stopplengde» og nevner nivåene', () => {
        expect(SEO_TITTEL.startsWith('Stopplengde')).toBe(true)
        expect(SEO_TITTEL).toMatch(/nivå/)
        expect(SEO_TITTEL.length).toBeLessThanOrEqual(60)
        expect(SEO_BESKRIVELSE.length).toBeLessThanOrEqual(155)
    })
})
