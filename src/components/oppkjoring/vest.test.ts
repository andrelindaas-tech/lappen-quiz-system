import { describe, expect, it } from 'vitest'
import { helning, hoyde, hoydeFor } from './hoyde'
import { byen, kartFor } from './kart'
import { tilVei, tilVeiFor } from './landskap'
import { kjor, ignorer, type Sjafor } from './testhjelp'
import { stederVest as S, turVest } from './turVest'
import { rekkefolge, turer } from './turer'
import { krapp, smalbane, smalHalv, vestomraadet } from './vest'
import { standard } from './variant'

const med = (utfall: Record<string, string>) => ({ utfall: { ...standard(turVest.steder), ...utfall }, fro: 0 })
// Kjører forbi traktoren: ser seg om, blinker ut, gir gass og blinker inn igjen når den er godt bak.
const forbi = (o: { se?: boolean, fra?: number, luke?: number } = {}): Sjafor => {
    let fase = 0
    return (sim, k) => {
        const { bil } = sim, t = sim.aktorer.find(a => a.type === 'traktor' && !a.slutt); if (!t || bil.s < S.traktor + (o.fra ?? 60) || bil.s > S.lauv - 60) return k
        const foran = sim.tur.rute.naermest(t.x, t.y, bil.s, 90).s - bil.s
        if (fase === 0 && foran < 40) { if (o.se !== false) { sim.se('m'); sim.se('v') } fase = 1; if (bil.blink !== 'v') sim.blink('v') }
        if (fase === 1 && foran < -(o.luke ?? 24)) { fase = 2; sim.blink('h') }
        return fase === 1 ? { gass: bil.v < 21.5 ? 1 : .15, brems: 0, ratt: 0 } : fase === 2 && bil.avvik < -.3 ? { gass: .2, brems: 0, ratt: 0 } : k
    }
}
describe('traktoren på landeveien', () => {
    it('kan kjøres forbi når det er fritt', () => {
        const { sim, id } = kjor(forbi(), { tur: 'vest', variant: med({ traktor: 'fri' }) })
        expect(id).toEqual([]); expect(sim.ferdig).toBe(true)
        expect(sim.bra).toContain('Du kjørte trygt forbi traktoren.')
        expect(sim.bil.avvik).toBeGreaterThan(-.1)
    })
    it.each(['to', 'en', 'tomt'])('tas igjen tidlig nok til å kjøre forbi, også når du venter litt (%s)', landevei => {
        const { id, sim } = kjor(forbi({ fra: 250 }), { tur: 'vest', variant: med({ traktor: 'fri', landevei }) })
        expect(id).toEqual([]); expect(sim.bra).toContain('Du kjørte trygt forbi traktoren.')
    })
    it.each([
        ['uten å se seg om', { traktor: 'fri' }, forbi({ se: false }), 'forbi-blikk'],
        ['med møtende trafikk', { traktor: 'mot' }, forbi(), 'forbi-mot'],
        ['mens traktoren svinger til venstre', { traktor: 'svinger' }, forbi({ fra: 235 }), 'forbi-svinger'],
        ['og går tilbake for tidlig', { traktor: 'fri' }, forbi({ luke: 4.6 }), 'forbi-inn'],
    ] as [string, Record<string, string>, Sjafor, string][])('gir tilbakemelding når du kjører forbi %s', (_, utfall, sjafor, ventet) => {
        const { id } = kjor(sjafor, { tur: 'vest', variant: med(utfall), tilS: S.lauv }); expect(id).toContain(ventet)
    })
})
describe('feil på turen vest blir vurdert', () => {
    it.each([
        ['kjører på rødt ved planovergangen', {}, ignorer(S.tog - 70, S.tog + 15, 12), 'planovergang', S.tog],
        ['kjører ut på sporet i kø', { tog: 'ko' }, ignorer(S.tog - 30, S.tog + 3, 4), 'sporet', S.tog],
        ['kjører forbi møteplassen', {}, ignorer(S.mote - 30, S.mote + 12, 8), 'vike-mote', S.mote],
        ['holder for høy fart inn i svingen', { sving: 'tomt' }, ignorer(S.sving - 70, S.sving + 5, 14), 'svingfart', S.sving],
        ['bremser ikke for sauene', {}, ignorer(S.sving - 20, S.sving + 30, 8), 'svingen', S.sving],
        ['kjører rett ut på landeveien', {}, ignorer(S.landevei - 25, S.landevei + 10, 7), 'vike-landevei', S.landevei],
        ['kjører for fort i gatetunet', { tun: 'tomt' }, ignorer(S.tun, S.uttun - 20, 7), 'gangfart', S.tun + 30],
        ['stanser ikke for barnet', {}, ignorer(S.tun + 2, S.uttun - 6, 4), 'tunfolk', S.tun + 40],
        ['kjører ut av gatetunet foran en bil', {}, ignorer(S.uttun - 14, S.uttun + 12, 5), 'vike-uttun', S.uttun],
    ] as [string, Record<string, string>, Sjafor, string, number][])('%s', (_, utfall, sjafor, ventet, sted) => {
        const { sim, id } = kjor(sjafor, { tur: 'vest', variant: med(utfall), tilS: sted + 45 })
        expect(id.some(i => i === ventet || i.startsWith('sammenstot') && ['svingen', 'tunfolk'].includes(ventet)), id.join(', ')).toBe(true)
        expect(sim.ferdig || sim.bil.s > sted + 40).toBe(true)
    })
    it('den som stopper før møteplassen, blir ikke stående fast', () => {
        let ventet = 0
        const { sim } = kjor((q, k) => { if (q.bil.s > S.mote - 40 && ventet < 6) { ventet += q.bil.v < .1 ? 1 / 60 : 0; return { gass: 0, brems: 1, ratt: 0 } } return k }, { tur: 'vest', tilS: S.sving - 60, maks: 200 })
        expect(sim.bil.s).toBeGreaterThan(S.sving - 61)
    })
})
describe('området i vest', () => {
    it('endrer ikke noe for de andre turene', () => {
        expect(kartFor(undefined)).toBe(byen); expect(byen.veier.some(v => v.id === 'smalveien')).toBe(false)
        for (const t of rekkefolge.filter(t => t !== 'vest')) expect(turer[t].ekstra?.omraade).toBeUndefined()
        expect(hoydeFor(undefined)).toBe(hoyde)
    })
    it('har ruta på veien hele veien', () => {
        const vei = tilVeiFor(vestomraadet)
        for (let s = 32; s < turVest.rute.lengde - 1; s += 2) { if (Math.abs(turVest.rute.krumning(s)) > .06) continue; const p = turVest.rute.ved(s); expect(vei(p.x, p.y), `ved ${s}`).toBeLessThan(-.6) }
    })
    it('har plass til to biler i bredden bare ved møteplassen', () => {
        const vei = tilVeiFor(vestomraadet), p = smalbane.ved(90, -3.6), q = smalbane.ved(150, -3.6)
        expect(vei(p.x, p.y)).toBeLessThan(-.5); expect(vei(q.x, q.y)).toBeGreaterThan(1)
    })
    it('skjuler det som er bak den krappe svingen', () => {
        const a = smalbane.ved(krapp - 30, 0), b = smalbane.ved(krapp + 17, 0), vei = tilVeiFor(vestomraadet)
        // Siktlinja går over skogbunnen innenfor svingen, der det alltid står trær.
        expect(Math.max(...Array.from({ length: 20 }, (_, i) => vei(a.x + (b.x - a.x) * i / 19, a.y + (b.y - a.y) * i / 19)))).toBeGreaterThan(2)
        expect(smalHalv * 2).toBeLessThan(4.5)
    })
    it('har svingskilt som viser samme vei som svingen', () => {
        const s = vestomraadet.skilt.find(x => x.bilde.includes('skilt-100'))!, l = smalbane.naermest(s.x, s.y).s
        const sving = smalbane.ved(krapp + 25).h - smalbane.ved(l).h, hoyre = Math.atan2(Math.sin(sving), Math.cos(sving)) < 0
        expect(s.bilde).toContain(hoyre ? 'til-hoyre' : 'til-venstre')
    })
    it('har flate kryss og en flat planovergang', () => {
        const h = hoydeFor(vestomraadet)
        for (const k of [...vestomraadet.kryss, { x: -700, y: 200 }]) for (const [dx, dy] of [[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4]]) if (tilVeiFor(vestomraadet)(k.x + dx, k.y + dy) < 0) expect(Math.hypot(...helning(k.x + dx, k.y + dy, h)), `${k.x},${k.y}`).toBeLessThan(.025)
        expect(tilVei(0, 110)).toBeLessThan(0)
    })
})
