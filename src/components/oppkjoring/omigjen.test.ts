import { expect, it } from 'vitest'
import { autopilot } from './autopilot'
import { steder as N } from './loype'
import { erForbi, gikkBra, kjorTilFor } from './omigjen'
import { lagSimulering, type Observasjon } from './simulering'
import { ignorer, kjor, type Sjafor } from './testhjelp'
import { stederBolig as B } from './turBolig'
import { stederSkolen as S } from './turSkolen'
import { turer, type TurId } from './turer'
import { standard } from './variant'

// [tur, sted, utfall, stedet på ruta, meter før, meter etter, fart, feilen]
const feil: [TurId, string, string, number, number, number, number, string][] = [
    ['sentrum', 'hoyre', 'to', N.bjorkeveien, 40, 5, 8, 'vike-hoyre'],
    ['sentrum', 'storgata', 'en', N.svingStorgata, 30, 10, 7, 'vike-storgata'],
    ['sentrum', 'gangfelt', 'barn', N.gangfelt, 40, 5, 11, 'gangfelt'],
    ['sentrum', 'buss', 'ut', N.buss, 60, 20, 13, 'buss'],
    ['sentrum', 'rundkjoring', 'en', N.rundkjoring, 35, 8, 8, 'vike-rundkjoring'],
    ['sentrum', 'elg', 'venstre', N.elg, 110, 10, 21, 'elg|sammenstot'],
    ['sentrum', 'stopp', 'en', N.stopp, 12, 6, 4, 'stoppskilt'],
    ['skolen', 'arbeid', 'en', S.arbeid, 60, 40, 12, 'vike-veiarbeid'],
    ['skolen', 'buss', 'ut', S.buss, 60, 20, 13, 'buss'],
    ['skolen', 'ball', 'hoyre', S.ball, 40, 6, 8, 'ball|sammenstot'],
    ['bolig', 'kryss', 'bil', B.kryss, 45, 8, 8, 'vike-syklisthoyre'],
    ['bolig', 'hinder', 'en', B.hinder, 45, 45, 8, 'vike-hinder'],
]
async function omigjen(o: Observasjon, sjafor: Sjafor, valg: Parameters<typeof lagSimulering>[0]) {
    const sim = lagSimulering(valg); await kjorTilFor(sim, o)
    const foran = o.s - sim.bil.s, ferdigSving = Math.abs(sim.tur.rute.krumning(sim.bil.s)), fra = sim.t
    expect([sim.observasjoner.length, sim.bra.length, sim.valg.styrehjelp]).toEqual([0, 0, valg.styrehjelp])
    sim.valg.styrehjelp = true
    while (!erForbi(sim, o) && sim.t < fra + 120) { sim.steg(sjafor(sim, autopilot(sim)), 1 / 60); if (sim.inngrep) break }
    return { bra: gikkBra(sim, o), forbi: erForbi(sim, o), foran, ferdigSving, id: sim.observasjoner.map(x => x.id).join() }
}
it.each(feil)('%s, %s: %s kan prøves på nytt', async (tur, sted, u, s, fra, til, fart, venter) => {
    const variant = { utfall: { ...standard(turer[tur].steder), [sted]: u }, fro: 0 }, feilkjoring = ignorer(s - fra, s + til, fart)
    const o = kjor(feilkjoring, { tur, tilS: s + 60, variant }).sim.observasjoner.find(x => venter.split('|').some(v => x.id.startsWith(v)))!
    const valg = { styrehjelp: false, tur, variant }
    const bra = await omigjen(o, (_, k) => k, valg)
    expect(bra).toMatchObject({ bra: true, forbi: true }); expect(bra.foran).toBeGreaterThan(38); expect(bra.foran).toBeLessThan(200)
    const igjen = await omigjen(o, feilkjoring, valg)
    expect(igjen.bra, `foran ${igjen.foran.toFixed(0)}: ${igjen.id}`).toBe(false)
}, 30000)
it('starter ved instruksen når feilen var stansen, og fra begynnelsen når det skjedde helt i starten', async () => {
    const o = { id: 'stans', tema: 'plassering', alvor: 'alvorlig', tittel: '', forklaring: '', t: 0 } as const
    const sim = lagSimulering({ styrehjelp: true }), siste = sim.tur.instrukser.slice(-1)[0].s
    await kjorTilFor(sim, { ...o, s: siste + 60 }); expect(Math.abs(sim.bil.s - siste + 3)).toBeLessThan(1)
    const ny = lagSimulering({ styrehjelp: true }), foer = ny.bil.s
    await kjorTilFor(ny, { ...o, id: 'vike-ut', s: foer + 12 }); expect(ny.bil.s).toBe(foer)
})
it('regner for høy fart som samme feil, uansett hvor mye for fort', () => {
    const o = (id: string) => ({ id, alvor: 'merknad' }) as Observasjon, sim = lagSimulering({ styrehjelp: true })
    sim.observasjoner.push(o('fart-hoy')); expect(gikkBra(sim, o('fart'))).toBe(false); expect(gikkBra(sim, o('avstand'))).toBe(true)
})
