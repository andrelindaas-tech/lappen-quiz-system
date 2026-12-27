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
