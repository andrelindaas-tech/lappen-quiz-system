import { describe, expect, it } from 'vitest'
import { helning as helning_, hoydeFor, lagBakke } from './hoyde'
import { lagSimulering } from './simulering'
import { gangfelt, kryss } from './loype'
import { rekkefolge, turer } from './turer'

describe.each(rekkefolge)('bakkene på turen %s', tur => {
    const { rute, soner, ekstra } = turer[tur], hoyde = hoydeFor(ekstra?.omraade), helning = (x: number, y: number) => helning_(x, y, hoyde), steder = Array.from({ length: Math.floor((rute.lengde - 20) / 2) }, (_, i) => 10 + i * 2)
    it('er merkbare, men ikke brattere enn vanlige veier', () => {
        const langs = steder.map(s => { const p = rute.ved(s), [gx, gy] = helning(p.x, p.y); return Math.abs(gx * Math.cos(p.h) + gy * Math.sin(p.h)) })
        expect(Math.max(...langs)).toBeGreaterThan(.03); expect(Math.max(...langs)).toBeLessThan(.085)
    })
    it('gir ikke veien helling sideveis', () => {
        for (const s of steder) { const p = rute.ved(s), [gx, gy] = helning(p.x, p.y); if (Math.abs(rute.krumning(s)) < .005) expect(Math.abs(gx * Math.sin(p.h) - gy * Math.cos(p.h)), `ved ${s}`).toBeLessThan(.012) }
    })
    it('skjuler ikke et barn eller en bil bak en bakketopp', () => {
        // Fra førerens øyne til noe som er 60 cm høyt, så langt fram som du trenger for å stoppe
        for (const s of steder) {
            const grense = soner.reduce((g, z) => z.s <= s ? z.grense : g, soner[0].grense), sikt = { 30: 40, 50: 75, 80: 130 }[grense]!, a = rute.ved(s), b = rute.ved(s + sikt)
            if (s + sikt > rute.lengde || Math.hypot(b.x - a.x, b.y - a.y) < sikt * .995) continue
            const fra = hoyde(a.x, a.y) + 1.25, til = hoyde(b.x, b.y) + .6
            for (let d = 2; d < sikt; d += 2) { const p = rute.ved(s + d); expect(fra + (til - fra) * d / sikt - hoyde(p.x, p.y), `fra ${s} til ${s + sikt}`).toBeGreaterThan(.05) }
        }
    })
})
it('kryss og gangfelt er nesten flate', () => {
    for (const k of kryss) for (const [dx, dy] of [[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5]]) expect(Math.hypot(...helning_(k.x + dx, k.y + dy)), `kryss ${k.x},${k.y}`).toBeLessThan(.02)
    for (const g of gangfelt) expect(Math.hypot(...helning_(g.x, g.y))).toBeLessThan(.045)
})
it('bakken ligger like under veien', () => {
    for (const tur of rekkefolge) for (const o of [turer[tur].ekstra?.omraade]) for (const hoyde of [hoydeFor(o)]) for (const bakke of [lagBakke(hoyde, o?.midt[0])]) for (let s = 10; s < turer[tur].rute.lengde; s += 3) for (const avvik of [-6, 0, 4]) { const p = turer[tur].rute.ved(s, avvik), d = hoyde(p.x, p.y) - bakke(p.x, p.y); expect(d, `${tur} ${s}`).toBeGreaterThan(.012); expect(d).toBeLessThan(.18) }
})
it('bakken virker på bilen, men den ruller ikke av seg selv', () => {
    // Granveien heller ned mot Storgata.
    const trill = (y: number, fart: number) => {
        const sim = lagSimulering({ styrehjelp: true }), s = sim.tur.rute.naermest(1.65, y).s
        Object.assign(sim.bil, sim.tur.rute.ved(s), { s, v: fart })
        for (let i = 0; i < 120; i++) sim.steg({ gass: 0, brems: 0, ratt: 0 }, 1 / 60)
        return sim.bil.v
    }
    expect(trill(145, 8)).toBeGreaterThan(7.8)   // på flat vei ville farten falt til rundt 6,5
    expect(trill(155, 0)).toBe(0)
})
