import { autopilot } from './autopilot'
import type { TurId } from './turer'
import type { Variant } from './variant'
import { lagSimulering, type Kontroll, type Melding, type Simulering } from './simulering'

export type Sjafor = (sim: Simulering, trygg: Kontroll) => Kontroll
export function kjor(sjafor: Sjafor = (_, k) => k, valg: { styrehjelp?: boolean, parkerS?: number, tur?: TurId, maks?: number, tilS?: number, variant?: Variant } = {}) {
    const sim = lagSimulering({ styrehjelp: valg.styrehjelp ?? true, tur: valg.tur, variant: valg.variant }), meldinger: Melding[] = []
    while (!sim.ferdig && sim.t < (valg.maks ?? 700) && sim.bil.s < (valg.tilS ?? Infinity)) {
        meldinger.push(...sim.steg(sjafor(sim, autopilot(sim, valg)), 1 / 60))
        if (sim.inngrep) sim.fortsett()
    }
    return { sim, meldinger, id: sim.observasjoner.map(o => o.id) }
}
// Overser alt i nærheten av et sted og holder jevn fart.
export const ignorer = (fra: number, til: number, fart: number): Sjafor => (sim, k) =>
    sim.bil.s > fra && sim.bil.s < til ? { gass: sim.bil.v < fart ? 1 : .1, brems: 0, ratt: 0 } : k
// Ser etter kjøretøy som står oppå hverandre i nærheten av spilleren.
export function krasjvakt() {
    let krasj = '', stopp = 0
    const sjafor: Sjafor = (q, k) => {
        if (q.bil.v < .1) stopp++
        const n = q.aktorer.filter(a => !a.slutt && a.lengde > 1.5 && Math.hypot(a.x - q.bil.x, a.y - q.bil.y) < 160)
        n.forEach((a, i) => n.slice(i + 1).forEach(b => {
            const dx = b.x - a.x, dy = b.y - a.y; if (Math.abs(dx) + Math.abs(dy) > 9) return
            const langs = Math.abs(dx * Math.cos(a.h) + dy * Math.sin(a.h)), tvers = Math.abs(dy * Math.cos(a.h) - dx * Math.sin(a.h)), lik = Math.abs(Math.cos(a.h - b.h)) > .8
            if (lik ? langs < (a.lengde + b.lengde) / 2 - .3 && tvers < (a.bredde + b.bredde) / 2 - .15 : Math.hypot(dx, dy) < 1.9) krasj ||= `${a.type} og ${b.type} ved ${a.x.toFixed(0)},${a.y.toFixed(0)}`
        }))
        return k
    }
    return { sjafor, krasj: () => krasj, stopp: () => stopp / 60 }
}
