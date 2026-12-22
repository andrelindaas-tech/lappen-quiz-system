// Konfetti uten web worker. Standardutgaven av canvas-confetti lager en worker fra en blob-adresse,
// og det blokkeres av Content-Security-Policy i index.html (worker-src faller tilbake til script-src).
import confetti from 'canvas-confetti'

let instans: confetti.CreateTypes | null = null

export function konfetti(options?: confetti.Options): void {
    if (typeof window === 'undefined') return
    try {
        instans ??= confetti.create(undefined, { resize: true, useWorker: false })
        void instans(options)
    } catch {
        // Konfetti er pynt. Feil her skal aldri stoppe spillet.
    }
}
