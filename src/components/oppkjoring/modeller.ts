// Henter 3D-modellene. Ligger for seg selv, så filen kan hentes før resten av 3D-koden er på plass.
const modellfil = '/models/oppkjoring/modeller.bin'
let hentet: Promise<ArrayBuffer> | undefined

// Filen er en gzippet GLB. Tjeneren kan også ha pakket den ut allerede (Content-Encoding).
async function hent() {
    const svar = await fetch(modellfil)
    if (!svar.ok) throw new Error(`Fant ikke modellene (${svar.status})`)
    const data = await svar.arrayBuffer(), start = new Uint8Array(data, 0, 2)
    if (start[0] !== 0x1f || start[1] !== 0x8b) return data
    return new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
}

/** Modellene hentes én gang. Går det galt, prøver vi på nytt neste gang noen spør. */
export function hentModeller() {
    return hentet ??= hent().catch(feil => { hentet = undefined; throw feil })
}
