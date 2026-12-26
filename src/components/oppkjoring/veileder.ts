import { mal, radius } from './bilmaal'
import { mellom, paaKanten, type Boks, type Gir, type Ovelse } from './rygging'

// Veilederen regner ut hvor rattet bør stå fra der bilen faktisk er. Den prøver banen videre før den gir et råd,
// så rådet alltid fører bilen inn på plassen, også når du har bommet litt.
export type Stilling = { x: number, y: number, h: number }
export type Plan = { fase: 'fram' | 'rygg' | 'framme' | 'fast', ratt: number, maal: Stilling | null, igjen: number }
const bakaksel = mal.akselavstand / 2, N = Math.PI / 2
const klem = (n: number, m = 1) => Math.max(-m, Math.min(m, n)), vinkel = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
const boks = (q: Stilling): Boks => ({ ...q, l: mal.lengde, b: mal.bredde })

export function flyttet(q: Stilling, ratt: number, d: number): Stilling {
    const dh = Math.tan(-ratt * mal.maksHjul) / mal.akselavstand * d, m = q.h + dh / 2, h = q.h + dh
    return { x: q.x - Math.cos(q.h) * bakaksel + Math.cos(m) * d + Math.cos(h) * bakaksel, y: q.y - Math.sin(q.h) * bakaksel + Math.sin(m) * d + Math.sin(h) * bakaksel, h }
}
// Bilen sett fra plassen: u langs plassen, w sidelengs for bakakselen, og vinkelen mellom dem.
function lokal(o: Ovelse, q: Stilling) {
    const m = o.maal, c = Math.cos(m.h), s = Math.sin(m.h), dx = q.x - m.x, dy = q.y - m.y, ax = dx - Math.cos(q.h) * bakaksel, ay = dy - Math.sin(q.h) * bakaksel
    return { u: dx * c + dy * s, w: ay * c - ax * s, vri: vinkel(q.h - m.h) }
}
// Rattutslaget som følger en sirkelbue inn til midten av plassen. Virker likt for vanlig plass og for luke.
// Hvor bratt den siste biten er, hvor hardt feil rettes, når rattet holdes på buen, og hvor langt fram den ser.
const still = { plass: { naer: .06, k: 5, blend: .5, se: .45 }, luke: { naer: .03, k: 5, blend: .5, se: .2 } }
function mot(o: Ovelse, fra: Stilling, R: number, ratt = 0) {
    const { naer, k, blend, se } = still[o.id === 'luke' ? 'luke' : 'plass'], q = flyttet(fra, ratt, -se), { u, w, vri } = lokal(o, q), a = Math.abs(w), side = Math.sign(w), bue = (n: number) => Math.acos(Math.max(0, 1 - n / R))
    // I luka må du først rygge rett bakover, forbi hjørnet på bilen foran, før du svinger inn.
    if (o.id === 'luke' && u > 5.15) return klem(-vri * 3)
    const feil = vinkel(side * (a < naer ? bue(naer) * a / naer : bue(a)) - vri)
    // Inne på buen holdes rattet der buen trenger det. Utenfor buen gjelder det å komme seg inn på den.
    const holdt = a > naer && a < R ? -side * Math.atan(mal.akselavstand / R) / mal.maksHjul * Math.max(0, 1 - Math.abs(feil) / blend) : 0
    return klem(feil * k + holdt)
}

export function lagVeileder(o: Ovelse) {
    const luke = o.id === 'luke', R = radius * (luke ? 1 : 1.1), innerst = luke ? -1.2 : -.3, godt = luke ? .8 : .08, naboer = o.parkerte.filter(p => Math.hypot(p.x - o.maal.x, p.y - o.maal.y) < 9.5 || Math.hypot(p.x - o.stans.x, p.y - o.stans.y) < 5)
    const luft = (q: Stilling) => { const b = boks(q); let ut = 9; for (const p of naboer) if (Math.hypot(p.x - q.x, p.y - q.y) < 5.6) ut = Math.min(ut, mellom(b, p)); return ut }
    // Rygger videre i tankene. Svaret er minste klaring på veien, eller -1 hvis bilen ikke kommer riktig inn.
    // Underveis godtas litt mer enn når et nytt sted skal velges, så rådet ikke skifter fram og tilbake.
    function prov(fra: Stilling, naaRatt: number, slakk = false) {
        let q = fra, ratt = naaRatt, klaring = 9
        for (let i = 0; i < 160; i++) {
            const l = lokal(o, q)
            if (l.u < godt && Math.abs(l.vri) < (slakk ? .09 : .06) && Math.abs(l.w) < (slakk ? .24 : .16)) return klaring
            if (l.u < innerst) return -1
            ratt += klem(mot(o, q, R, ratt) - ratt, .3)
            q = flyttet(q, ratt, -.12)
            if (i % 2) { klaring = Math.min(klaring, luft(q)); if (klaring < (slakk ? .04 : .1) || paaKanten(o, q)) return -1 }
        }
        return -1
    }
    // Finner nærmeste sted lenger framme der det går an å rygge rett inn, med god klaring.
    function sok(fra: Stilling): { maal: Stilling, ratt: number } | null {
        let best: { maal: Stilling, ratt: number } | null = null, verdi = -9
        for (const ratt of [0, -.5, .5, -1, 1]) {
            let q = fra
            for (let d = .25; d <= (ratt ? 6 : 18); d += .25) {
                q = flyttet(q, ratt, .25)
                if (luft(q) < .15 || paaKanten(o, q)) break
                if (Math.round(d * 4) % 2) continue
                // Målet skal tåle at du stanser litt for tidlig.
                const k = Math.min(prov(q, 0), prov(flyttet(q, ratt, -.3), 0)); if (k < 0) continue
                const v = Math.min(k, .45) - (ratt ? d * .03 + .05 : d * .004)
                if (v > verdi) { verdi = v; best = { maal: q, ratt } }
            }
            if (!ratt && verdi > .1) break // rett fram er enklest, når det holder
        }
        return best
    }
    let maal: { maal: Stilling, ratt: number } | null = null, fase: Plan['fase'] = 'fram', bom = 0, leting = 0
    const plan: Plan = { fase, ratt: 0, maal: null, igjen: 9 }
    return {
        plan,
        // Kalles noen ganger i sekundet mens bilen er i bruk.
        se(bil: Stilling & { ratt: number }, gir: Gir) {
            const q = { x: bil.x, y: bil.y, h: bil.h }, l = lokal(o, q), framme = l.u < godt + .14 && l.u > innerst - .15 && Math.abs(l.vri) < (luke ? .05 : .08) && Math.abs(l.w) < .2
            const igjen = maal ? (maal.maal.x - q.x) * Math.cos(maal.maal.h) + (maal.maal.y - q.y) * Math.sin(maal.maal.h) : 0
            if (framme) fase = 'framme'
            else {
                const slakk = fase === 'rygg', gaar = prov(q, bil.ratt, slakk) > 0 || prov(q, mot(o, q, R, bil.ratt), slakk) > 0
                if (fase === 'framme') fase = gaar ? 'rygg' : 'fram'
                if (fase === 'rygg') { bom = gaar ? 0 : bom + 1; if (bom > 5) { fase = 'fram'; maal = null } }
                else if (gaar && (gir === 'R' || maal && igjen < .15)) { fase = 'rygg'; bom = 0 }
                if (fase !== 'rygg') {
                    // Letingen koster litt, så den gjøres bare når målet mangler eller du har kommet bort fra det.
                    const skeivt = maal && (igjen < -.3 || Math.abs((maal.maal.y - q.y) * Math.cos(maal.maal.h) - (maal.maal.x - q.x) * Math.sin(maal.maal.h)) > .5 + Math.max(0, igjen) * .5)
                    if ((!maal || skeivt) && leting-- <= 0) { maal = sok(q); leting = 5 }
                    fase = maal ? 'fram' : 'fast'
                }
            }
            plan.fase = fase; plan.maal = fase === 'fram' ? maal!.maal : null
            plan.igjen = fase === 'fram' ? igjen : luke ? fase === 'framme' ? 0 : l.u - innerst : l.u
            plan.ratt = fase === 'rygg' ? mot(o, q, R, bil.ratt) : fase === 'fram' ? tilbake(q) : 0
            return plan
        },
    }
    // Buen fram til målet, regnet på nytt underveis så små feil rettes opp.
    function tilbake(q: Stilling) {
        const m = maal!.maal, dx = m.x - q.x, dy = m.y - q.y, avstand = Math.hypot(dx, dy)
        if (avstand < .5) return maal!.ratt
        const retning = vinkel(Math.atan2(dy, dx) - q.h)
        return Math.abs(retning) > N ? 0 : klem(-Math.atan(2 * Math.sin(retning) / avstand * mal.akselavstand) / mal.maksHjul)
    }
}
