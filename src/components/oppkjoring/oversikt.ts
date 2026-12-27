import { mal } from './bilmaal'
import { hjorner, videre, type Boks, type Rygging } from './rygging'

// Øvelsen sett rett ovenfra, med startretningen opp. Brukes både som hjelp underveis og i vurderingen.
export function tegnOversikt(l: HTMLCanvasElement, sim: Rygging, valg: { spor?: boolean } = {}) {
    const B = l.clientWidth, H = l.clientHeight, tett = Math.min(2, devicePixelRatio || 1), c = l.getContext('2d')
    if (!c || !B) return
    if (l.width !== Math.round(B * tett) || l.height !== Math.round(H * tett)) { l.width = Math.round(B * tett); l.height = Math.round(H * tett) }
    const { ovelse: o, bil } = sim, h = o.start.h, skala = Math.min(B / 16.5, H / 19.6)
    const tilbake = 1.4, x0 = (o.maal.x + o.stans.x) / 2 - Math.cos(h) * tilbake, y0 = (o.maal.y + o.stans.y) / 2 - Math.sin(h) * tilbake
    c.setTransform(tett, 0, 0, tett, 0, 0); c.fillStyle = '#4d5a5f'; c.fillRect(0, 0, B, H)
    // Kart til skjerm: vri startretningen opp, og snu y-aksen.
    c.translate(B / 2, H / 2); c.rotate(h - Math.PI / 2); c.scale(skala, -skala); c.translate(-x0, -y0)
    const boks = (q: Boks, fyll: string | null, strek?: string, bredde = .12, stiplet = false) => {
        c.save(); c.translate(q.x, q.y); c.rotate(q.h); c.beginPath(); c.roundRect(-q.l / 2, -q.b / 2, q.l, q.b, fyll === null ? .1 : Math.min(.4, q.b / 3))
        if (fyll) { c.fillStyle = fyll; c.fill() }
        if (strek) { c.strokeStyle = strek; c.lineWidth = bredde; c.setLineDash(stiplet ? [.5, .35] : []); c.stroke() }
        c.restore()
    }
    const ruter = (q: Boks) => { c.save(); c.translate(q.x, q.y); c.rotate(q.h); c.fillStyle = 'rgba(12,28,34,.75)'; c.fillRect(q.l * .1, -q.b * .38, q.l * .15, q.b * .76); c.fillRect(-q.l * .4, -q.b * .36, q.l * .1, q.b * .72); c.restore() }
    c.fillStyle = '#a9b0ad'; for (const k of o.kanter) c.fillRect(k.x0, k.y0, k.x1 - k.x0, k.y1 - k.y0)
    c.fillStyle = '#f3f5f4'; for (const k of o.ekstra.striper ?? []) c.fillRect(k.x0, k.y0, k.x1 - k.x0, k.y1 - k.y0)
    boks({ ...o.maal, l: o.maal.l - .3, b: o.maal.b - .3 }, 'rgba(70,214,168,.28)', '#54e0b4')
    const maal = sim.plan?.maal, riktig = sim.plan?.fase === 'rygg' && Math.abs(sim.plan.ratt - bil.ratt) < .22, gul = riktig ? '#54e0b4' : '#ffd166'
    if (!valg.spor && maal) boks({ ...maal, l: mal.lengde, b: mal.bredde }, 'rgba(70,214,168,.3)', '#54e0b4', .16, true)
    for (const p of o.parkerte) { boks(p, '#1d2b33'); ruter(p) }
    if (valg.spor) {
        const midt = sim.spor
        for (const bak of [false, true]) { c.beginPath(); midt.forEach((p, i) => { if (i && p.r === bak) { c.moveTo(midt[i - 1].x, midt[i - 1].y); c.lineTo(p.x, p.y) } }); c.strokeStyle = bak ? '#ffd166' : '#fff'; c.lineWidth = .16; c.lineCap = 'round'; c.stroke() }
    } else if (sim.plan?.fase !== 'framme' && (sim.gir === 'R' || Math.abs(bil.ratt) > .05)) {
        // Dit hjørnene på bilen går med det rattutslaget du har nå
        const baner = videre(bil, sim.gir, 6).map(p => hjorner({ ...p, l: mal.lengde, b: mal.bredde }))
        const deler = sim.gir === 'R' ? [[1, gul], [2, gul], [0, 'rgba(255,255,255,.5)'], [3, 'rgba(255,255,255,.5)']] as const : [[0, '#ffd166'], [3, '#ffd166']] as const
        for (const [i, farge] of deler) { c.beginPath(); baner.forEach((q, n) => n ? c.lineTo(...q[i]) : c.moveTo(...q[i])); c.strokeStyle = farge; c.lineWidth = riktig ? .2 : .12; c.stroke() }
    }
    for (const a of sim.aktorer) if (!a.slutt) {
        if (a.lengde > 1) { const q = { x: a.x, y: a.y, h: a.h, l: a.lengde, b: a.bredde }; boks(q, '#ff8a5c'); ruter(q) }
        else { c.beginPath(); c.arc(a.x, a.y, .38, 0, 7); c.fillStyle = '#ff8a5c'; c.fill(); c.lineWidth = .12; c.strokeStyle = '#fff'; c.stroke() }
    }
    boks(sim.boks(), '#3fd0bd', '#fff', .1); ruter(sim.boks())
}
