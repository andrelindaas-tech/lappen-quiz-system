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
            svar: ['At du fortsatt kan bremse hvis den ene kretsen svikter', 'At fotbremsen har én krets og parkeringsbremsen en annen', 'At den andre kretsen kobles inn når ABS slår til'],
            riktig: 0, forklaring: 'Fotbremsen har to kretser. Svikter den ene, bremser du med den andre, men bremselengden blir lengre. Lamper og oppstart varierer mellom biler, så øv på skolebilen.',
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
            svar: ['Rattet blir tungt å dreie', 'Rattet får mer slark', 'Bilen trekker til den ene siden'],
            riktig: 0, forklaring: 'Du kan fortsatt styre, men det blir tungt, særlig i lav fart. Stans på et trygt sted og få bilen undersøkt. Slark i rattet eller en bil som trekker til siden, tyder på andre feil.',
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
            svar: ['Bremsene virker dårligere', 'Bilen bak ser ikke at du bremser', 'Baklysene slukker når du bremser'],
            riktig: 1, forklaring: 'Bremsene og baklysene virker som før, men de som kjører bak deg, får ikke varsel om at du bremser. Du kan bli påkjørt bakfra. Husk å sjekke det øverste bremselyset også.',
        },
    },
    {
        omrade: 'Lys', rekkefolge: false,
        oppgave: 'Vis meg hvordan du kontrollerer nærlyset.',
        steg: ['Vrir lysbryteren fra AUTO til nærlys', 'Stiller bilen på flat vei foran en vegg', 'Ser at begge lyktene lyser like høyt på veggen'],
        feilsteg: 'Slår på fjernlyset, så lyset synes bedre',
        hvorfor: 'Fjernlyset er et annet lys. Du må se på nærlyset for å vite om det er riktig innstilt.',
        oppfolging: {
            sporsmal: 'Du får tung last bak i bilen. Hva kan skje med nærlyset?',
            svar: ['Det peker for lavt, så du ser kortere', 'Det blir svakere, så du synes dårligere', 'Det peker for høyt, så du blender andre'],
            riktig: 2, forklaring: 'Tung last bak løfter fronten på bilen, og da peker lyset høyere. Mange biler har en bryter for lyshøyden, og noen stiller den inn selv.',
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
            svar: ['For høyt lufttrykk', 'For lavt lufttrykk', 'Feil hjulstilling'],
            riktig: 1, forklaring: 'Med for lite luft bæres bilen av kantene på dekket. Med for mye luft slites midten mest. Feil hjulstilling sliter oftest bare den ene kanten. Kravet til mønster er minst 3 mm i vinterperioden og 1,6 mm ellers.',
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
            svar: ['Viskerbladene er slitte eller skitne', 'Viskerne går for sakte', 'Viskermotoren er slitt'],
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
            svar: ['En kort stund i en tunnel med mye eksos', 'På langtur om vinteren, for å holde på varmen', 'Når det er mange i bilen og lufta blir tung'],
            riktig: 0, forklaring: 'Resirkulering stenger lufta utenfra ute, også eksos. Slå det av etterpå, ellers kan rutene dugge og luften bli dårlig.',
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
            svar: ['Like bak bilen, så alle ser hvilken bil det gjelder', 'Mellom toppen og bilen, så den ikke blir påkjørt', 'Før bakketoppen, så de som kommer, får varsel i tide'],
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
            svar: ['Du kastes lenger fram før beltet holder igjen', 'Airbagen løses ikke ut når beltet er slakt', 'Beltevarsleren slutter å virke'],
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
            svar: ['Når bilen har stanset og kan være til fare for andre', 'Når du må stå et øyeblikk der det er forbudt å stanse', 'Når du kjører sakte og leter etter en parkeringsplass'],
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
            svar: ['Kjører rolig til nærmeste verksted', 'Stanser på et trygt sted og slår av motoren', 'Kjører hjem og sjekker oljenivået der'],
            riktig: 1, forklaring: 'Stans med en gang det er trygt. Motoren kan bli ødelagt på kort tid. Noen biler viser oljenivået på skjermen. En elbil har ikke motorolje, så der forklarer du kontrollen muntlig.',
        },
    },
    {
        omrade: 'Varsellamper', rekkefolge: true,
        oppgave: 'Vis meg hvordan du kontrollerer airbaglampen.',
        steg: ['Slår på tenningen', 'Ser at airbaglampen lyser', 'Ser at den slukker etter noen sekunder'],
        feilsteg: 'Trykker på rattet der airbagen sitter',
        hvorfor: 'Airbagen skal ikke prøves. Lampen sier fra hvis systemet har en feil.',
        oppfolging: {
            sporsmal: 'Airbaglampen lyser mens du kjører. Hva betyr det?',
            svar: ['Airbagen er slått på og klar til bruk', 'Airbagen på passasjersiden er slått av', 'Airbagen virker kanskje ikke i en kollisjon'],
            riktig: 2, forklaring: 'Det er en feil i systemet. Få bilen undersøkt så snart som mulig. Avslått airbag på passasjersiden har en egen lampe. Bilbeltene kan også virke dårligere, fordi beltestrammerne er en del av det samme systemet.',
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
            svar: ['Ja, når det er tåke eller tett snøvær', 'Nei, ikke på bil', 'Ja, når vegen er mørk og svingete'],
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

/** Stokker, men lar det merkede forslaget aldri stå på samme plass to ganger på rad. */
export function stokkUlikt<T>(liste: T[], merket: T, forrige: number, tilfeldig = Math.random): T[] {
    const ut = stokk(liste, tilfeldig), i = ut.indexOf(merket)
    if (i !== forrige) return ut
    const j = (i + 1 + Math.floor(tilfeldig() * (ut.length - 1))) % ut.length;
    [ut[i], ut[j]] = [ut[j], ut[i]]
    return ut
}

export function stokk<T>(liste: T[], tilfeldig = Math.random): T[] {
    const ut = [...liste]
    for (let i = ut.length - 1; i > 0; i--) { const j = Math.floor(tilfeldig() * (i + 1)); [ut[i], ut[j]] = [ut[j], ut[i]] }
    return ut
}
