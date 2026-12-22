// Lyst eller mørkt tema.
// Rekkefølge: brukerens eget valg med knappen → innstillingen på telefonen/PC-en → lyst.
// Samme regel står i det lille skriptet i index.html, så riktig tema er satt før siden tegnes.

export type Tema = 'lys' | 'mork'

/** Lagres bare når brukeren selv trykker på temaknappen. */
export const TEMA_KEY = 'tema'

/**
 * Den gamle nøkkelen ble lagret ved hvert besøk, også uten at brukeren valgte noe (standard var mørk).
 * Bare «false» betyr et ekte valg (brukeren byttet til lyst), så bare det tas hensyn til.
 */
const GAMMEL_KEY = 'darkMode'

export function lagretTema(): Tema | null {
    try {
        const tema = localStorage.getItem(TEMA_KEY)
        if (tema === 'lys' || tema === 'mork') return tema
        if (localStorage.getItem(GAMMEL_KEY) === 'false') return 'lys'
    } catch {
        // Uten lagring følger vi systemet.
    }
    return null
}

export function systemetErMorkt(): boolean {
    try {
        return window.matchMedia('(prefers-color-scheme: dark)').matches
    } catch {
        return false
    }
}

export function startTema(): Tema {
    return lagretTema() ?? (systemetErMorkt() ? 'mork' : 'lys')
}

export function lagreTema(tema: Tema) {
    try {
        localStorage.setItem(TEMA_KEY, tema)
        localStorage.removeItem(GAMMEL_KEY)
    } catch {
        // Valget gjelder bare dette besøket.
    }
}
