// Henter 3D-modellene. Ligger for seg selv, så filen kan hentes før resten av 3D-koden er på plass.
// Noen modeller brukes bare på én tur og ligger i en egen fil.
export type Modellfil = 'modeller' | 'vest'
const hentet = new Map<Modellfil, Promise<ArrayBuffer>>()

// Filen er en gzippet GLB. Tjeneren kan også ha pakket den ut allerede (Content-Encoding).
async function hent(fil: Modellfil) {
    const svar = await fetch(`/models/oppkjoring/${fil}.bin`)
    if (!svar.ok) throw new Error(`Fant ikke modellene (${svar.status})`)
    const data = await svar.arrayBuffer(), start = new Uint8Array(data, 0, 2)
    if (start[0] !== 0x1f || start[1] !== 0x8b) return data
    return new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
}

/** Modellene hentes én gang. Går det galt, prøver vi på nytt neste gang noen spør. */
export function hentModeller(fil: Modellfil = 'modeller') {
    let svar = hentet.get(fil)
    if (!svar) hentet.set(fil, svar = hent(fil).catch(feil => { hentet.delete(fil); throw feil }))
    return svar
}
