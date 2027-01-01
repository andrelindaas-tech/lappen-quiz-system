// Vær, lys og føre. På våt vei er bremselengden omtrent dobbelt så lang, som i artiklene på siden. På snø er den
// omtrent tre ganger så lang. Artiklene regner med fire, men det ble for tregt å kjøre med (Andre, 27. des. 2026).
export type ForeId = 'sol' | 'regn' | 'skumring' | 'vinter'
export type Fore = {
    id: ForeId, navn: string, tekst: string
    grep: number                 // andel av veigrepet på tørr asfalt
    trygg: number                // andel av fartsgrensen en trygg fører holder fra 50-sonen og oppover
    avstand: number              // hvor mye større avstanden bør være enn på tørr vei
    meter: number                // så mye tidligere ting begynner å skje der farten er høy
    tips?: string
}
export const forer: Record<ForeId, Fore> = {
    sol: { id: 'sol', navn: 'Sol og tørr vei', tekst: 'God sikt og godt veigrep.', grep: 1, trygg: 1, avstand: 1, meter: 0 },
    regn: { id: 'regn', navn: 'Regn', tekst: 'Våt vei og dårligere sikt. Bremselengden blir omtrent dobbelt så lang.', grep: .48, trygg: .94, avstand: 1.3, meter: 12, tips: 'Veien er våt. Bremselengden er omtrent dobbelt så lang, så brems tidligere enn du pleier.' },
    skumring: { id: 'skumring', navn: 'Skumring', tekst: 'Veigrepet er godt, men folk og dyr er vanskeligere å se.', grep: 1, trygg: 1, avstand: 1, meter: 0, tips: 'Det mørkner. Nærlyset er på, men mørke klær er vanskelige å se. Se godt etter gående ved veien.' },
    vinter: { id: 'vinter', navn: 'Vinterføre', tekst: 'Snø på veien. Bremselengden blir mye lengre.', grep: .32, trygg: .8, avstand: 1.7, meter: 34, tips: 'Det er snø på veien, og bremselengden er mye lengre enn på tørr vei. Kjør saktere, og brems ferdig før svingene.' },
}
export const forerekke: ForeId[] = ['sol', 'regn', 'skumring', 'vinter']
export const maksBrems = 7.6     // m/s² på tørr asfalt
// Et annet føre enn sist, når du lar tilfeldighetene velge.
export const trekkFore = (forrige?: ForeId, r: () => number = Math.random): ForeId => { const v = forerekke.filter(f => f !== forrige); return v[Math.floor(r() * v.length)] }
// Farten en trygg fører holder i en sone
export const tryggFart = (f: Fore, grense: number) => grense * (grense >= 50 ? f.trygg : (1 + f.trygg) / 2)
export const avstandsrad = (f: Fore) => f.grep === 1 ? 'Hold minst tre sekunders avstand på tørr vei.' : 'Tre sekunder er minst på tørr vei. Når veien er glatt, må avstanden være større.'
