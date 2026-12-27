// Korte tips om ting på siden, vist ett om gangen på forsiden, i Min fremgang og etter en test.
// Bare innhold som er publisert skal stå her.
export interface Tips {
    id: string
    sporsmal: string
    tekst: string
    lenke: string
    to: string
    /** Tipset hoppes over når artikkelen er lest. */
    artikkel?: string
}

export const tips: Tips[] = [
    { id: 'spill-vikeplikt', sporsmal: 'Har du prøvd Vikepliktspillet?', tekst: 'Velg hvem som skal kjøre først, og se bilene kjøre etterpå.', lenke: 'Prøv spillet', to: '/laeringsspill/vikeplikt/' },
    { id: 'rundkjoring', artikkel: 'rundkjoring', sporsmal: 'Usikker på rundkjøringer?', tekst: 'Artikkelen har en interaktiv demo som viser plassering og blinklys.', lenke: 'Se demoen', to: '/laeringsressurser/rundkjoring/' },
    { id: 'skiltsok', sporsmal: 'Lurer du på et skilt?', tekst: 'I skiltguiden finner du 250 skilt med bilde og forklaring.', lenke: 'Åpne skiltguiden', to: '/trafikkskilt/' },
    { id: 'spill-oppkjoring', sporsmal: 'Gruer du deg til oppkjøringen?', tekst: 'Kjør en tur med sensor i simulatoren, eller øv på å rygge på plass.', lenke: 'Prøv simulatoren', to: '/laeringsspill/oppkjoring/' },
    { id: 'spill-stopplengde', sporsmal: 'Hvor fort reagerer du?', tekst: 'Test reaksjonstiden din i stopplengdespillet.', lenke: 'Test deg selv', to: '/laeringsspill/stopplengde/' },
    { id: 'veimerking', artikkel: 'veimerking', sporsmal: 'Blander du linjene i veien?', tekst: 'En kort film forklarer varsellinje, sperrelinje og de andre linjene.', lenke: 'Se filmen', to: '/laeringsressurser/veimerking/' },
    { id: 'bilens-lys', artikkel: 'bilens-lys', sporsmal: 'Vet du når du skal bruke de ulike lysene?', tekst: 'Slå dem av og på selv på en 3D-bil.', lenke: 'Prøv lysene', to: '/laeringsressurser/bilens-lys/' },
    { id: 'spill-parkering', sporsmal: 'Vet du hvor du kan parkere?', tekst: 'Prøv ti situasjoner i Parkeringsspillet. Fasiten vises i bildet.', lenke: 'Prøv spillet', to: '/laeringsspill/parkering/' },
    { id: 'forbikjoring', artikkel: 'forbikjoring', sporsmal: 'Hvor mye vei trenger du for å kjøre forbi?', tekst: 'Se det forklart i en film på under to minutter.', lenke: 'Se filmen', to: '/laeringsressurser/forbikjoring/' },
    { id: 'spill-skilt', sporsmal: 'Kjenner du igjen skiltene raskt nok?', tekst: 'I Skiltduellen velger du riktig skilt før tiden går ut.', lenke: 'Prøv spillet', to: '/laeringsspill/skiltduellen/' },
    { id: 'rygging', artikkel: 'rygging-og-vending', sporsmal: 'Hva må du sjekke før du rygger?', tekst: 'Finn farene selv i den interaktive øvelsen i artikkelen.', lenke: 'Prøv øvelsen', to: '/laeringsressurser/rygging-og-vending/' },
]

/** Neste tips etter det som ble vist sist. Hopper over tips som er åpnet, og artikler som er lest. */
export function nesteTips(sist: string | undefined, apnet: string[], lest: string[]): Tips | null {
    const start = tips.findIndex(t => t.id === sist) + 1
    const rekke = [...tips.slice(start), ...tips.slice(0, start)]
    return rekke.find(t => !apnet.includes(t.id) && !(t.artikkel && lest.includes(t.artikkel))) ?? null
}
