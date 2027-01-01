import type { Bane } from './bane'
import { byen, veibane, type Kart } from './kart'
import { svingen } from './loype'
import { rundkjoring } from './rundkjoring'
import { mal } from './bilmaal'
import { tilBoks, type Rygging } from './rygging'

// Tegner de to skjermene i bilen: instrumentene bak rattet og kartet i midten.
export type Instrumentdata = { rute: Bane, v: number, x: number, y: number, h: number, s: number, blink: 'v' | 'h' | null, blinkPaa: boolean, grense: number | null, tid: number, gir: 'D' | 'R' }
const skrift = '"IBM Plex Sans Variable", system-ui, sans-serif'
const lys = '#eef4f3', dempet = '#8ea3a6', teal = '#3fd0bd'
const lagLerret = (b: number, h: number) => { const l = document.createElement('canvas'); l.width = b; l.height = h; return l }

export function lagInstrumenter({ veier }: Kart = byen) {
    const panel = lagLerret(1024, 256), midt = lagLerret(384, 616), p = panel.getContext('2d')!, m = midt.getContext('2d')!
    const tekst = (c: CanvasRenderingContext2D, t: string, x: number, y: number, px: number, farge: string, hvor: CanvasTextAlign = 'center', vekt = 600) => { c.fillStyle = farge; c.font = `${vekt} ${px}px ${skrift}`; c.textAlign = hvor; c.fillText(t, x, y) }
    let sistPanel = '', sistKart = -1

    function tegnPanel(d: Instrumentdata) {
        const fart = Math.round(Math.abs(d.v) * 3.6), km = (d.s / 1000).toFixed(1).replace('.', ','), nokkel = [fart, d.blink, d.blink && d.blinkPaa, d.grense, km, d.gir].join()
        if (nokkel === sistPanel) return false
        sistPanel = nokkel
        const bak = p.createLinearGradient(0, 0, 0, 256); bak.addColorStop(0, '#0a1317'); bak.addColorStop(1, '#05090c')
        p.fillStyle = bak; p.fillRect(0, 0, 1024, 256)
        tekst(p, String(fart), 548, 186, 168, lys, 'right'); tekst(p, 'km/t', 572, 186, 40, dempet, 'left', 500)
        tekst(p, d.gir, 296, 112, 58, d.gir === 'R' ? '#ffb347' : lys)
        // Fartsbue under tallet. Den blir rød når farten er over grensen.
        const over = d.grense !== null && fart > d.grense + 3
        p.fillStyle = '#1c2a2f'; p.fillRect(322, 214, 380, 7); p.fillStyle = over ? '#ff5a45' : teal; p.fillRect(322, 214, 380 * Math.min(1, fart / 110), 7)
        for (const [s, x, r] of [['v', 176, -1], ['h', 848, 1]] as const) {
            p.fillStyle = d.blink === s && d.blinkPaa ? '#35e07d' : '#17262b'; p.beginPath()
            p.moveTo(x + r * 38, 72); p.lineTo(x, 36); p.lineTo(x, 57); p.lineTo(x - r * 34, 57); p.lineTo(x - r * 34, 87); p.lineTo(x, 87); p.lineTo(x, 108); p.fill()
        }
        tekst(p, km, 176, 190, 44, lys); tekst(p, 'km kjørt', 176, 222, 25, dempet, 'center', 500)
        if (d.grense !== null) {
            p.beginPath(); p.arc(822, 180, 66, 0, 7); p.fillStyle = '#d92b1b'; p.fill(); p.beginPath(); p.arc(822, 180, 52, 0, 7); p.fillStyle = '#fff'; p.fill()
            tekst(p, String(d.grense), 822, 205, 70, '#111', 'center', 700)
        }
        return true
    }

    // Kart med kjøreretningen opp. Tegnes noen få ganger i sekundet.
    function tegnKart(d: Instrumentdata) {
        if (sistKart >= 0 && d.tid - sistKart < .2 && d.tid >= sistKart) return false
        sistKart = d.tid
        const B = 384, H = 616, skala = 1.25
        m.setTransform(1, 0, 0, 1, 0, 0); m.fillStyle = '#0d1c20'; m.fillRect(0, 0, B, H)
        m.translate(B / 2, H * .66); m.rotate(d.h - Math.PI / 2); m.scale(skala, -skala); m.translate(-d.x, -d.y)
        m.lineCap = m.lineJoin = 'round'
        const veinett = () => {
            m.beginPath()
            for (const v of veier) if (v.slag !== 'bane') { m.moveTo(...v.a); if (v.bue) { const b = veibane(v); for (let s = 8; s < b.lengde; s += 8) { const p = b.ved(s); m.lineTo(p.x, p.y) } } m.lineTo(...v.b) }
            m.moveTo(svingen.x + svingen.r, svingen.y); m.arc(svingen.x, svingen.y, svingen.r, 0, Math.PI / 2)
            for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { m.moveTo(rundkjoring.x + x * rundkjoring.felt, rundkjoring.y + y * rundkjoring.felt); m.lineTo(rundkjoring.x + x * rundkjoring.arm, rundkjoring.y + y * rundkjoring.arm) }
            m.moveTo(rundkjoring.x + rundkjoring.felt, rundkjoring.y); m.arc(rundkjoring.x, rundkjoring.y, rundkjoring.felt, 0, 7); m.stroke()
        }
        m.strokeStyle = '#26393e'; m.lineWidth = 15; veinett(); m.strokeStyle = '#54686d'; m.lineWidth = 11; veinett()
        m.strokeStyle = teal; m.lineWidth = 6; m.beginPath()
        for (let s = d.s, i = 0; s < Math.min(d.rute.lengde, d.s + 480); s += 4, i++) { const q = d.rute.ved(s); if (i) m.lineTo(q.x, q.y); else m.moveTo(q.x, q.y) }
        m.stroke()
        m.setTransform(1, 0, 0, 1, B / 2, H * .66)
        m.beginPath(); m.moveTo(0, -25); m.lineTo(18, 19); m.lineTo(0, 9); m.lineTo(-18, 19); m.closePath(); m.lineWidth = 6; m.strokeStyle = '#0d1c20'; m.stroke(); m.fillStyle = '#fff'; m.fill()
        m.setTransform(1, 0, 0, 1, 0, 0)
        m.fillStyle = '#071014'; m.fillRect(0, 0, B, 116)
        tekst(m, 'teori-test.no', B / 2, 46, 33, lys)
        const igjen = Math.max(0, d.rute.lengde - d.s)
        tekst(m, igjen > 950 ? `${(igjen / 1000).toFixed(1).replace('.', ',')} km igjen` : `${Math.round(igjen / 50) * 50} m igjen`, B / 2, 92, 30, dempet, 'center', 500)
        return true
    }
    // Avstandssensorer rundt bilen. Streker som blir røde når noe er nær, slik mange biler viser det.
    function tegnSensorer(o: Rygging, tid: number) {
        if (sistKart >= 0 && tid - sistKart < .1 && tid >= sistKart) return false
        sistKart = tid
        const B = 384, H = 616, { bil } = o, c = Math.cos(bil.h), s = Math.sin(bil.h)
        m.setTransform(1, 0, 0, 1, 0, 0); m.fillStyle = '#0d1c20'; m.fillRect(0, 0, B, H)
        m.fillStyle = '#071014'; m.fillRect(0, 0, B, 92); tekst(m, o.gir === 'R' ? 'Revers' : 'Parkering', B / 2, 60, 38, lys)
        m.fillStyle = '#d9e2e3'; m.beginPath(); m.roundRect(B / 2 - 58, 208, 116, 260, 30); m.fill()
        m.fillStyle = '#2b3d43'; m.beginPath(); m.roundRect(B / 2 - 44, 270, 88, 44, 10); m.roundRect(B / 2 - 42, 408, 84, 30, 10); m.fill()
        const avstand = (u: number, w: number) => {
            const x = bil.x + c * u - s * w, y = bil.y + s * u + c * w
            const kanter = o.ovelse.kanter.map(k => Math.hypot(Math.max(k.x0 - x, 0, x - k.x1), Math.max(k.y0 - y, 0, y - k.y1)))
            return Math.min(...o.ovelse.parkerte.map(p => tilBoks(p, [x, y])), ...kanter, ...o.aktorer.filter(a => !a.slutt).map(a => Math.max(0, tilBoks({ x: a.x, y: a.y, h: a.h, l: a.lengde, b: a.bredde }, [x, y]))))
        }
        m.lineCap = 'round'; m.lineWidth = 13
        for (const ende of [1, -1]) for (const i of [-1, 0, 1]) {
            const d = avstand(ende * mal.lengde / 2, -i * mal.bredde / 2 * .8), trinn = d < .3 ? 3 : d < .6 ? 2 : d < 1.2 ? 1 : 0, midt = ende > 0 ? -Math.PI / 2 : Math.PI / 2, a = midt + i * .62 * ende
            for (let n = 0; n < 3; n++) { m.beginPath(); m.arc(B / 2, ende > 0 ? 268 : 408, 86 + n * 23, a - .26, a + .26); m.strokeStyle = trinn >= 3 - n ? ['#ff5a45', '#ffb347', '#3fd0bd'][n] : '#1d2f34'; m.stroke() }
        }
        return true
    }
    return { panel, midt, tegnPanel, tegnKart, tegnSensorer }
}
