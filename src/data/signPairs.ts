// Skilt som lett forveksles, med én huskeregel per par.
// Vises under «Forveksles ofte med» på begge skiltsidene i paret.
// Betydningen er kontrollert mot skiltforskriften § 4–§ 11 (Lovdata, 9.11.2026).
// Reglene om parkering/stans og gatetun følger trafikkreglene.

export interface SignPair {
    /** Skilt-id-ene i paret (samme som skiltnummeret). */
    signs: [string, string]
    /** Kort huskeregel – én setning eleven kan ta med seg på prøven. */
    rule: string
    /** Forklaring i 1–2 setninger. */
    explanation: string
}

export const signPairs: SignPair[] = [
    {
        signs: ['202', '204'],
        rule: 'Trekanten: stopp ved behov. Åttekanten: stopp alltid.',
        explanation: 'Begge gir deg vikeplikt for trafikk i begge retninger på vegen du skal inn på. Ved stoppskiltet skal du i tillegg stanse helt ved stopplinjen, eller så nær kryssende veg som mulig, selv om vegen er fri.',
    },
    {
        signs: ['370', '372'],
        rule: 'Kryss betyr: ikke stå stille. Én strek betyr: ikke parker.',
        explanation: 'Der det er stans forbudt, kan du ikke stanse for å slippe av eller på passasjerer. Der det er parkering forbudt, kan du stanse kort for av- og påstigning eller av- og pålessing. Begge gjelder fram til nærmeste vegkryss.',
    },
    {
        signs: ['206', '208'],
        rule: 'Gul rute: du har forkjørsrett. Gul rute med strek over: den er slutt.',
        explanation: 'Forkjørsvegen gjelder til skilt 208, eller til du selv får vikeplikt med skilt 202 eller 204. Etter skilt 208 gjelder høyreregelen i neste kryss som ikke er regulert på annen måte.',
    },
    {
        signs: ['124', '210'],
        rule: 'Kryss i trekanten: høyreregelen. Bred strek i trekanten: du har forkjørsrett.',
        explanation: 'Skilt 124 varsler om et farlig kryss der vanlig vikeplikt for trafikk fra høyre gjelder. Skilt 210 varsler om et kryss der de som kommer fra sidevegen, har vikeplikt.',
    },
    {
        signs: ['212', '214'],
        rule: 'Rundt skilt med rød kant: du venter. Blått firkantet skilt: de møtende venter.',
        explanation: 'Ved skilt 212 skal du ikke kjøre inn på den smale strekningen hvis du da hindrer møtende. Skilt 214 viser at de møtende har vikeplikt, men du kan ikke presse deg fram hvis noen allerede er inne på strekningen.',
    },
    {
        signs: ['140', '516'],
        rule: 'Trekanten varsler at gangfeltet kommer. Det blå skiltet står ved selve gangfeltet.',
        explanation: 'Skilt 140 «Avstand til gangfelt» er et fareskilt som varsler om et gangfelt lenger fram, så du rekker å senke farten. Skilt 516 viser stedet der reglene om gangfelt gjelder.',
    },
    {
        signs: ['134', '135'],
        rule: 'Gjerde på skiltet: planovergang med bom. Lokomotiv: ingen bom.',
        explanation: 'Begge varsler om planovergang. Er det ingen bom, må du selv se og lytte etter tog før du krysser.',
    },
    {
        signs: ['126', '406'],
        rule: 'Trekanten varsler at rundkjøringen kommer. Det blå runde skiltet viser veien rundt.',
        explanation: 'Skilt 126 er et fareskilt og gir deg ingen vikeplikt i seg selv. Skilt 406 er et påbudsskilt: du skal kjøre i den retningen pilene viser.',
    },
    {
        signs: ['302', '306.0'],
        rule: 'Hvit strek: ikke kjør inn herfra. Helt hvitt: ingen kjøretøy, uansett retning.',
        explanation: 'Skilt 302 forbyr deg å kjøre forbi skiltet, men vegen kan ha trafikk som kommer mot deg. Skilt 306.0 stenger vegen for alle kjøretøy i begge retninger, også sykkel. Gående kan bruke vegen.',
    },
    {
        signs: ['334', '335'],
        rule: 'Lastebil i skiltet: forbudet gjelder bare lastebiler over 3500 kg.',
        explanation: 'Skilt 334 forbyr alle å kjøre forbi motorvogn med flere enn to hjul. Skilt 335 gjelder bare lastebil med tillatt totalvekt over 3500 kg. Ingen av dem forbyr forbikjøring som lovlig kan skje til høyre.',
    },
    {
        signs: ['362', '366'],
        rule: 'Fartsgrense gjelder til nytt skilt. Fartsgrensesone gjelder til «Slutt på fartsgrensesone».',
        explanation: 'Skilt 362 gjelder til en ny fartsgrense, en fartsgrensesone, skilt 364, gatetun eller gågate. Skilt 366 gjelder i hele området, også etter kryss, til skilt 368, gatetun eller gågate.',
    },
    {
        signs: ['502', '503'],
        rule: 'Bru over vegen: motorveg. Bil: motortrafikkveg.',
        explanation: 'Begge skiltene viser at særlige trafikkregler gjelder fra skiltet. Hver av dem gjelder til sitt eget slutt-skilt (504 eller 505), til den andre vegtypen begynner, eller til avkjøringsvegen møter en vanlig veg.',
    },
    {
        signs: ['520', '521'],
        rule: 'Sykkelveg er en egen veg. Sykkelfelt er et felt i kjørebanen.',
        explanation: 'Skilt 520 viser en veg som er anlagt for syklende. Skilt 521 viser at kjørebanen har et eget kjørefelt for syklende, der trafikkreglene om sykkelfelt gjelder.',
    },
    {
        signs: ['540', '548'],
        rule: 'Gatetun: du kan kjøre, men i gangfart. Gågate: motorvogn er forbudt.',
        explanation: 'I gatetun gjelder egne regler, og du kjører i gangfart. I gågate er det forbudt å kjøre motorvogn, med unntak av liten elektrisk motorvogn og det som er tillatt med underskilt.',
    },
]

/**
 * Paret skiltet inngår i, med det andre skiltet i paret.
 * Bare ett par vises per skiltside (det første i listen), selv om skiltet skulle stå i flere.
 */
export function pairsForSign(signId: string): { other: string; pair: SignPair }[] {
    return signPairs
        .filter(p => p.signs.includes(signId))
        .slice(0, 1)
        .map(p => ({ other: p.signs[0] === signId ? p.signs[1] : p.signs[0], pair: p }))
}
