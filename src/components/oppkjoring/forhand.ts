// Gjør byen klar mens eleven svarer på sikkerhetskontrollen, så turen starter med en gang.
import type { ForeId } from './fore'
import type { Ekstra } from './landskap'
import { hentModeller } from './modeller'
import { lagSimulering } from './simulering'
import type { TurId } from './turer'
import type { Variant } from './variant'
import type { Verden } from './verden'

export type Byvalg = { tur: TurId, ekstra?: Ekstra, variant?: Variant }
export type By = { nokkel: string, flate: HTMLCanvasElement, verden: Promise<Verden | null>, bort: boolean, brukt: boolean }

const enkel = () => matchMedia('(pointer: coarse)').matches || innerWidth < 900
const nokkel = (v: Byvalg) => [v.tur, v.variant?.fore as ForeId | undefined, enkel()].join()
const sparer = () => !!(navigator as { connection?: { saveData?: boolean } }).connection?.saveData
const pust = () => new Promise<void>(r => setTimeout(r, 60))

let klar: By | undefined, venter: ReturnType<typeof setTimeout> | undefined, fjernes: ReturnType<typeof setTimeout> | undefined

function bygg(valg: Byvalg): By {
    const flate = document.createElement('canvas')
    flate.setAttribute('role', 'img'); flate.setAttribute('aria-label', 'Utsikt fra førerplassen')
    const by: By = { nokkel: nokkel(valg), flate, bort: false, brukt: false, verden: Promise.resolve(null) }
    hentModeller().catch(() => { /* lagVerden melder fra om feilen */ })
    if (valg.ekstra?.modeller) hentModeller(valg.ekstra.modeller).catch(() => { /* lagVerden melder fra om feilen */ })
    by.verden = import('./verden').then(m => by.bort ? null : m.lagVerden(flate, { enkel: enkel(), ekstra: valg.ekstra, fore: valg.variant?.fore, avbrutt: () => by.bort }))
        .then(v => { if (v && by.bort) { v.fjern(); return null } return v })
    return by
}
function riv(by: By) { by.bort = true; by.verden.then(v => v?.fjern()).catch(() => { /* aldri bygget */ }) }

/** Laster ned 3D-koden og modellene uten å bygge noe. Merkes ikke mens eleven svarer. */
export function hentFiler() {
    if (sparer()) return
    hentModeller().catch(() => { /* prøves på nytt når turen starter */ })
    import('./verden').catch(() => { /* prøves på nytt når turen starter */ })
}

/** Bygger byen om litt. Siden kan stå stille et øyeblikk imens, så kall den når eleven leser. */
export function byggSnart(valg: Byvalg, om = 700) {
    if (sparer() || klar?.nokkel === nokkel(valg)) return
    kast()
    venter = setTimeout(() => {
        const by = klar = bygg(valg)
        by.verden.then(async v => {
            // De første bildene er tyngst. Vi tegner dem på forhånd, i miniatyr, med en egen kopi av turen.
            const sim = v && lagSimulering({ styrehjelp: true, tur: valg.tur, variant: valg.variant })
            for (let i = 0; i < 4; i++) {
                await pust()
                if (by.brukt || by.bort || !v || !sim) return
                v.tegn(sim, 0, { blikk: null, visning: 'forer', tid: 0, grense: null })
            }
            v?.nullstill()
        }).catch(() => { if (klar === by) klar = undefined })
    }, om)
}

/** Gir byen som er klar, eller begynner på en ny. */
export function taBy(valg: Byvalg): By {
    clearTimeout(venter); clearTimeout(fjernes)
    const by = klar?.nokkel === nokkel(valg) ? klar : undefined
    if (klar && !by) riv(klar)
    klar = undefined
    const ny = by ?? bygg(valg); ny.brukt = true
    return ny
}

/** Når turen er slutt. React kan koble fra og til igjen med en gang, så byen rives først etterpå. */
export function leverBy(by: By, odelagt: boolean) {
    if (odelagt || klar) { riv(by); return }
    klar = by; fjernes = setTimeout(kast)
}

export function kast() {
    clearTimeout(venter); clearTimeout(fjernes)
    if (klar) riv(klar)
    klar = undefined
}
