// Oppgavene i sikkerhetskontrollen før turen. Sensor ber deg om å utføre en kontroll, og spør så hva den betyr.
// Læreplanen for klasse B (tema 2.10) sier at eleven skal kunne utføre kontrollen, og nevner områdene under.
// Utvalget bygger på oppgaver som går igjen hos trafikkskolene, og på hva folk forteller at de fikk. Innholdet følger artikkelen /laeringsressurser/sikkerhetskontroll/.
export type Omrade = 'Bremser' | 'Hjul og dekk' | 'Styring' | 'Lys' | 'Sikt' | 'Sikkerhetsutstyr' | 'Varsellamper' | 'Motor'
export type Kontrolloppgave = {
    omrade: Omrade
    oppgave: string
    /** Det du gjør. Rekkefølgen er fasit når rekkefolge er true. */
    steg: string[]
    rekkefolge: boolean
    /** Et forslag som ikke hører med, og hvorfor. */
    feilsteg: string
    hvorfor: string
    oppfolging: { sporsmal: string, svar: string[], riktig: number, forklaring: string }
}

export const kontrolloppgaver: Kontrolloppgave[] = [
    {
        omrade: 'Bremser', rekkefolge: true,
        oppgave: 'Vis meg hvordan du kontrollerer bremsevæsken.',
        steg: ['Åpner og sikrer panseret', 'Finner beholderen for bremsevæske', 'Leser av nivået utenfra, mellom MIN og MAX'],
        feilsteg: 'Åpner lokket og stikker ned en peilepinne',
        hvorfor: 'Nivået leser du utenfra. Lokket skal være på, så det ikke kommer smuss eller fukt i væsken.',
        oppfolging: {
            sporsmal: 'Nivået står under MIN. Hva gjør du?',
            svar: ['Fyller på til MAX og kjører videre', 'Får bilen undersøkt før jeg kjører', 'Kjører, så lenge pedalen kjennes normal'],
            riktig: 1, forklaring: 'Lavt nivå kan bety slitte bremseklosser eller en lekkasje. Fyller du bare på, er årsaken der fortsatt.',
        },
    },
    {
        omrade: 'Varsellamper', rekkefolge: true,
        oppgave: 'Vis meg hvordan du kontrollerer varsellampen for bremsene.',
        steg: ['Slår på tenningen', 'Ser at den røde bremselampen lyser', 'Starter bilen og løsner parkeringsbremsen med foten på bremsen', 'Ser at lampen slukker'],
        feilsteg: 'Ser etter at lampen lyser mens jeg kjører',
        hvorfor: 'Lampen skal være slukket når du kjører. Lyser den da, må du stanse på et trygt sted.',
        oppfolging: {
            sporsmal: 'Hva betyr det at bilen har tokrets bremsesystem?',
            svar: ['At det er to kretser, så du har noe bremsevirkning hvis den ene svikter', 'At fotbremsen og parkeringsbremsen virker samtidig', 'At bilen har to bremsepedaler'],
            riktig: 0, forklaring: 'Svikter én krets, kan du fortsatt bremse med den andre, men bremselengden blir lengre. Lamper og oppstart varierer mellom biler, så øv på skolebilen.',
        },
    },
    {
        omrade: 'Styring', rekkefolge: true,
        oppgave: 'Vis meg hvordan du kontrollerer servostyringen.',
        steg: ['Lar motoren være av', 'Holder et lett press på rattet til én side', 'Starter motoren', 'Kjenner at rattet blir lettere å dreie'],
        feilsteg: 'Kjører raskt gjennom en sving og kjenner etter',
        hvorfor: 'Du trenger ikke å kjøre. Du kjenner forskjellen når motoren starter.',
        oppfolging: {
            sporsmal: 'Hva merker du hvis servoen slutter å virke mens du kjører?',
            svar: ['Rattet blir tungt å dreie', 'Hjulene slutter å følge rattet', 'Rattet dreier av seg selv'],
            riktig: 0, forklaring: 'Du kan fortsatt styre, men det blir tungt, særlig i lav fart. Stans på et trygt sted og få bilen undersøkt.',
        },
    },
    {
        omrade: 'Lys', rekkefolge: true,
        oppgave: 'Du er alene. Vis meg hvordan du kontrollerer bremselysene.',
        steg: ['Stiller bilen med bakenden mot en vegg eller et vindu', 'Slår på tenningen', 'Trykker inn bremsepedalen', 'Ser i speilene etter rødt gjenskinn fra alle bremselysene'],
        feilsteg: 'Slår på nærlyset og ser at det lyser rødt bak',
        hvorfor: 'Det røde lyset du ser da, er baklysene. Bremselysene tennes først når du trykker på bremsen.',
        oppfolging: {
            sporsmal: 'Hvorfor er det farlig om bremselysene ikke virker?',
            svar: ['Bilen bruker lengre tid på å stoppe', 'Bilen bak ser ikke at du bremser', 'ABS slås av når lysene er borte'],
            riktig: 1, forklaring: 'De som kjører bak deg, får ikke varsel om at du bremser. Du kan bli påkjørt bakfra. Husk å sjekke det øverste bremselyset også.',
        },
    },
    {
        omrade: 'Lys', rekkefolge: false,
        oppgave: 'Vis meg hvordan du kontrollerer nærlyset.',
        steg: ['Vrir lysbryteren fra AUTO til nærlys', 'Stiller bilen på flat vei foran en vegg', 'Ser at begge lyktene lyser like høyt på veggen'],
        feilsteg: 'Slår på fjernlyset, så lyset synes bedre',
        hvorfor: 'Fjernlyset er et annet lys. Du må se på nærlyset for å vite om det er riktig innstilt.',
        oppfolging: {
            sporsmal: 'Hva er problemet hvis nærlyset er stilt for høyt?',
            svar: ['Du ser kortere framover', 'Baklysene slukker', 'Du blender dem som kommer mot deg'],
            riktig: 2, forklaring: 'For høyt lys blender andre, og for lavt lys gir deg kort sikt. Tung last bak kan også få lyset til å peke for høyt.',
        },
    },
    {
        omrade: 'Hjul og dekk', rekkefolge: true,
        oppgave: 'Vis meg hvordan du måler mønsterdybden på et dekk.',
        steg: ['Setter måleren ned i en av hovedrillene', 'Leser av dybden i millimeter', 'Måler flere steder på dekket', 'Sammenligner det laveste tallet med kravet'],
        feilsteg: 'Måler ytterst på siden av dekket',
        hvorfor: 'Du skal måle i hovedrillene. Det er de som leder bort vannet.',
        oppfolging: {
            sporsmal: 'Dekket er mest slitt på begge kantene. Hva er den vanligste årsaken?',
            svar: ['For høyt lufttrykk', 'For lavt lufttrykk', 'For mye spylervæske'],
            riktig: 1, forklaring: 'Med for lite luft bæres bilen av kantene på dekket. Med for mye luft slites midten mest. Kravet til mønster er minst 3 mm i vinterperioden og 1,6 mm ellers.',
        },
    },
    {
        omrade: 'Sikt', rekkefolge: true,
        oppgave: 'Vis meg hvordan du kontrollerer spylervæsken og fyller på.',
        steg: ['Prøver spyleren og ser om væsken treffer ruten', 'Åpner og sikrer panseret', 'Finner lokket med vindusrute og vannstråle på', 'Fyller på spylervæske som tåler kulden'],
        feilsteg: 'Fyller på i beholderen merket MIN og MAX',
        hvorfor: 'Den er til kjølevæske eller bremsevæske. Se etter symbolet med vindusrute og vannstråle.',
        oppfolging: {
            sporsmal: 'Spyleren virker, men viskerne lager striper på ruten. Hva er den vanligste årsaken?',
            svar: ['Viskerbladene er slitte eller skitne', 'Det er for lite kjølevæske', 'Varmeapparatet står på for høyt'],
            riktig: 0, forklaring: 'Tørk av viskerbladene først. Er gummien slitt eller sprukket, må de byttes. Striper gir dårlig sikt, særlig i mørket og mot sola.',
        },
    },
    {
        omrade: 'Sikt', rekkefolge: false,
        oppgave: 'Frontruten dugger. Vis meg hva du gjør.',
        steg: ['Retter varm luft mot frontruten', 'Skrur opp viften', 'Slår på varmen i bakruten og speilene'],
        feilsteg: 'Slår på resirkulering av luften i bilen',
        hvorfor: 'Da holder du den fuktige luften inne i bilen, og det kan bli mer dugg.',
        oppfolging: {
            sporsmal: 'Når er det nyttig å bruke resirkulering?',
            svar: ['En kort stund, for eksempel i en tunnel med dårlig luft', 'Hele tiden om vinteren', 'Når det er mange i bilen'],
            riktig: 0, forklaring: 'Resirkulering holder eksos og dårlig luft ute. Slå det av etterpå, ellers kan rutene dugge og luften bli dårlig.',
        },
    },
    {
        omrade: 'Sikkerhetsutstyr', rekkefolge: true,
        oppgave: 'Du har fått motorstopp på landeveien. Vis meg hvordan du varsler andre.',
        steg: ['Slår på nødblinklyset', 'Tar på refleksvesten før jeg går ut', 'Setter sammen varseltrekanten', 'Går langs kanten og setter den i god avstand fra bilen'],
        feilsteg: 'Går ut og henter vesten i bagasjerommet',
        hvorfor: 'Vesten skal ligge der du når den fra førersetet, så du har den på før du går ut i trafikken.',
        oppfolging: {
            sporsmal: 'Bilen står rett etter en bakketopp. Hvor setter du trekanten?',
            svar: ['Rett bak bilen, så alle ser hva den gjelder', 'På taket av bilen', 'Før bakketoppen, så andre får varsel i tide'],
            riktig: 2, forklaring: 'De som kommer, må se trekanten tidsnok til å senke farten. Derfor må den stå lenger unna ved høy fart, i sving og ved bakketopp.',
        },
    },
    {
        omrade: 'Sikkerhetsutstyr', rekkefolge: false,
        oppgave: 'Vis meg hvordan du kontrollerer et bilbelte.',
        steg: ['Trekker det helt ut og ser etter rifter', 'Rykker raskt i det og kjenner at det låser seg', 'Fester det, løsner det og ser at det trekkes inn igjen'],
        feilsteg: 'Smører båndet, så det glir lettere',
        hvorfor: 'Beltet skal ikke smøres. Glir det dårlig, må det undersøkes.',
        oppfolging: {
            sporsmal: 'Beltet henger slakt og trekkes ikke inn. Hvorfor er det farlig?',
            svar: ['Du kastes lenger fram før beltet holder deg igjen', 'Airbagen slås automatisk av', 'Bilen får ikke startet'],
            riktig: 0, forklaring: 'Et slakt belte holder deg ikke på plass tidsnok i en kollisjon. Beltet må virke før noen sitter på den plassen.',
        },
    },
    {
        omrade: 'Lys', rekkefolge: true,
        oppgave: 'Vis meg hvordan du kontrollerer nødblinken.',
        steg: ['Trykker på knappen med rød trekant', 'Går rundt hele bilen', 'Ser at alle blinklysene blinker samtidig', 'Slår nødblinken av igjen'],
        feilsteg: 'Ser bare etter at pilene blinker i dashbordet',
        hvorfor: 'Pilene viser ikke sikkert at alle lampene utenpå bilen virker.',
        oppfolging: {
            sporsmal: 'Når bruker du nødblink?',
            svar: ['Når bilen har stanset og kan være til fare for andre', 'Når du vil stå kort der det er forbudt å stanse', 'Når du vil takke bilen bak'],
            riktig: 0, forklaring: 'Nødblink varsler om fare, for eksempel ved motorstopp eller en ulykke. Det gir deg ikke lov til å stanse der det er forbudt.',
        },
    },
    {
        omrade: 'Motor', rekkefolge: true,
        oppgave: 'Vis meg hvordan du kontrollerer motoroljen.',
        steg: ['Står flatt og venter litt etter at motoren er slått av', 'Trekker opp peilepinnen og tørker av den', 'Setter den helt ned og trekker den opp igjen', 'Ser at oljen står mellom MIN og MAX'],
        feilsteg: 'Leser av pinnen første gang jeg trekker den opp',
        hvorfor: 'Olje har skvettet oppover pinnen. Den må tørkes av før du kan stole på nivået.',
        oppfolging: {
            sporsmal: 'Den røde oljelampen lyser mens du kjører. Hva gjør du?',
            svar: ['Kjører rolig til nærmeste verksted', 'Stanser på et trygt sted og slår av motoren med en gang', 'Fyller olje neste gang jeg tanker'],
            riktig: 1, forklaring: 'Motoren kan bli ødelagt på kort tid. Noen biler viser oljenivået på skjermen. En elbil har ikke motorolje, så der forklarer du kontrollen muntlig.',
        },
    },
    {
        omrade: 'Varsellamper', rekkefolge: true,
        oppgave: 'Vis meg hvordan du kontrollerer airbaglampen.',
        steg: ['Slår på tenningen', 'Ser at airbaglampen lyser', 'Ser at den slukker etter noen sekunder'],
        feilsteg: 'Trykker på rattet der airbagen sitter',
        hvorfor: 'Airbagen skal ikke prøves. Lampen sier fra hvis systemet har en feil.',
        oppfolging: {
            sporsmal: 'Lampen lyser mens du kjører. Hva betyr det?',
            svar: ['Airbagen er klar til bruk', 'En passasjer har ikke på seg bilbelte', 'Det er feil i systemet, og airbagen løses kanskje ikke ut'],
            riktig: 2, forklaring: 'Få bilen undersøkt så snart som mulig. Bilbeltene kan også virke dårligere, fordi beltestrammerne er en del av det samme systemet.',
        },
    },
    {
        omrade: 'Lys', rekkefolge: true,
        oppgave: 'Vis meg hvordan du kontrollerer tåkelysene.',
        steg: ['Finner bryterne for tåkelys foran og bak', 'Slår dem på og ser etter kontrollampene', 'Går ut og ser at de lyser', 'Slår dem av igjen'],
        feilsteg: 'Lar tåkelyset bak stå på, så andre ser meg bedre',
        hvorfor: 'Tåkelyset bak er sterkt og blender dem som kjører bak deg når sikten er god.',
        oppfolging: {
            sporsmal: 'Kan du bruke tåkelys foran sammen med nærlys?',
            svar: ['Ja, når det er mørkt', 'Nei, ikke på bil', 'Ja, hele året'],
            riktig: 1, forklaring: 'Trafikkreglene sier at kurve- og tåkelys ikke kan brukes sammen med nærlys. Ikke alle biler har tåkelys foran.',
        },
    },
]

// Trekker fra en bunke, så alle oppgavene kommer én gang før noen gjentas.
export function trekkSporsmal(brukt: number[], tilfeldig = Math.random) {
    const alle = kontrolloppgaver.map((_, i) => i), siste = brukt[brukt.length - 1]
    let igjen = alle.filter(i => !brukt.includes(i)), ny = brukt
    if (!igjen.length) { igjen = alle.filter(i => i !== siste); ny = [] }
    const valgt = igjen[Math.floor(tilfeldig() * igjen.length)]
    return { valgt, brukt: [...ny, valgt] }
}

/** Er stegene riktige? Rekkefølgen teller bare når oppgaven krever det. */
export function riktigUtfort(o: Kontrolloppgave, valgt: string[]) {
    return valgt.length === o.steg.length && o.steg.every((s, i) => o.rekkefolge ? valgt[i] === s : valgt.includes(s))
}

export function stokk<T>(liste: T[], tilfeldig = Math.random): T[] {
    const ut = [...liste]
    for (let i = ut.length - 1; i > 0; i--) { const j = Math.floor(tilfeldig() * (i + 1)); [ut[i], ut[j]] = [ut[j], ut[i]] }
    return ut
}
