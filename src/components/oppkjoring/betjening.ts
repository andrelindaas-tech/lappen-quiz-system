import { useEffect, useState, type MouseEvent, type PointerEvent } from 'react'

// En nettleser gir ikke «click» for finger nummer to. Knappene må virke mens du holder gassen,
// så de reagerer når fingeren treffer. Tastatur og skjermleser bruker fortsatt «click».
let traff = false
export const trykk = (gjor: () => void) => ({
    onPointerDown: (e: PointerEvent) => { if (e.button) return; traff = true; gjor() },
    onClick: (e: MouseEvent) => { if (!e.detail || !traff) gjor(); traff = false },
})

// Tab holder seg i simulatoren, og i vinduet som er åpent, så du ikke havner på lenker som ligger bak.
export function holdTab(e: KeyboardEvent) {
    const rom = document.querySelector('.ok-dekke') ?? document.querySelector('.ok-kjoring')
    const knapper = [...rom?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? []].filter(k => k.checkVisibility?.({ visibilityProperty: true }) ?? true)
    if (!knapper.length) return
    e.preventDefault()
    const naa = knapper.indexOf(document.activeElement as HTMLButtonElement), neste = naa < 0 ? 0 : naa + (e.shiftKey ? -1 : 1)
    knapper[(neste + knapper.length) % knapper.length].focus()
}

// Holder du inne en knapp på iPhone, tror Safari at du vil markere tekst, og viser «Kopier» og «Slå opp».
// Knappene du holder inne, bruker pekeren direkte. Knapper med vanlig klikk må få være i fred.
export function useUtenMarkering() {
    useEffect(() => {
        const roer = (e: TouchEvent) => {
            const m = e.target as Element, holdes = m.closest('.ok-knapper, .gass, .brems, .ok-ratt')
            if (e.cancelable && m.closest('.ok-kjoring') && (holdes || !m.closest('button, a, .ok-dekke'))) e.preventDefault()
        }
        const nei = (e: Event) => e.preventDefault(), tom = () => { const s = getSelection(); if (s && !s.isCollapsed) s.removeAllRanges() }
        document.addEventListener('touchstart', roer, { passive: false }); document.addEventListener('selectstart', nei); document.addEventListener('contextmenu', nei); document.addEventListener('selectionchange', tom)
        return () => { document.removeEventListener('touchstart', roer); document.removeEventListener('selectstart', nei); document.removeEventListener('contextmenu', nei); document.removeEventListener('selectionchange', tom) }
    }, [])
}

// Safari på iPhone kan beholde forstørrelsen fra liggende når du snur telefonen. Da ser du bare et hjørne av bildet.
// Mens du kjører, ber vi om at siden ikke forstørres. Skjer det likevel, krymper vi bildet like mye, så det fyller skjermen.
export function useHeltBilde() {
    useEffect(() => {
        const meta = document.querySelector<HTMLMetaElement>('meta[name="viewport"]'), forrige = meta?.content, v = window.visualViewport
        if (meta) meta.content = forrige + ', maximum-scale=1'
        const ramme = document.querySelector<HTMLElement>('.ok-kjoring')
        const tilpass = () => {
            if (!v || !ramme) return
            const k = v.width / ramme.offsetWidth
            ramme.style.transformOrigin = '0 0'
            ramme.style.transform = k < .98 ? `translate(${v.offsetLeft}px, ${v.offsetTop}px) scale(${k})` : ''
        }
        // Målene kan komme litt etter at telefonen er snudd.
        let senere: number[] = []
        const snudd = () => { senere.forEach(clearTimeout); tilpass(); senere = [150, 500, 1200].map(ms => window.setTimeout(tilpass, ms)) }
        const mobil = matchMedia('(pointer: coarse)').matches
        if (mobil) { snudd(); v?.addEventListener('resize', snudd); v?.addEventListener('scroll', tilpass); addEventListener('orientationchange', snudd) }
        return () => {
            if (meta && forrige !== undefined) meta.content = forrige
            senere.forEach(clearTimeout); v?.removeEventListener('resize', snudd); v?.removeEventListener('scroll', tilpass); removeEventListener('orientationchange', snudd)
        }
    }, [])
}

// På mobil er det færre knapper: lyd og kamera ligger i pausemenyen, og innvendig speil har ingen egen knapp og blir ikke vurdert.
const mobilskjerm = '(hover: none), (max-width: 760px)'
export function useMobil() {
    const [mobil, setMobil] = useState(() => matchMedia(mobilskjerm).matches)
    useEffect(() => {
        const m = matchMedia(mobilskjerm), endret = () => setMobil(m.matches)
        endret(); m.addEventListener('change', endret)
        return () => m.removeEventListener('change', endret)
    }, [])
    return mobil
}
