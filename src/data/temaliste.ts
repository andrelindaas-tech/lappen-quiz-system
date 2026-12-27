// De ti hovedtemaene i temalisten (/laeringsressurser/temaliste-teoriproven-klasse-b/).
// Brukes både av temalisten og av «Min fremgang», så fremgangen regnes likt begge steder.
// The grouping is an editorial guide, not the official curriculum taxonomy.
export interface TemaGruppe {
    title: string
    goal: string
    /** [artikkel-id, visningsnavn, kort mål] */
    items: [string, string, string][]
    practice?: [string, string]
}

export const temaGrupper: TemaGruppe[] = [
    { title: 'Vikeplikt og kryss', goal: 'Avgjør hvem som skal kjøre først.', items: [
        ['vikeplikt', 'Vikeplikt', 'Finn riktig regel, også når du møter gående og syklister.'],
        ['rundkjoring', 'Rundkjøring', 'Vurder vikeplikt, plassering og blinklys.'],
        ['trafikklys-signaler', 'Trafikklys og signaler', 'Forstå lysene og hvilke anvisninger som går foran andre.'],
        ['buss-fra-holdeplass', 'Buss fra holdeplass', 'Vit når du skal slippe bussen ut.'],
        ['trikk-og-vikeplikt', 'Trikk og vikeplikt', 'Forstå særreglene når du møter trikken.'],
        ['rygging-og-vending', 'Rygging og vending', 'Kontroller sikt, plass og vikeplikt før du flytter bilen.']
    ], practice: ['/quiz/vikeplikt/', 'Øv på vikeplikt'] },
    { title: 'Trafikkskilt', goal: 'Les skiltene og forstå hva de betyr for deg.', items: [
        ['skilt', 'Skiltgrupper og betydning', 'Skill mellom fare, forbud, påbud og informasjon.'],
        ['planovergang-regler', 'Planovergang', 'Vurder lys, bommer og kryssing av jernbane.']
    ], practice: ['/quiz/skilt/', 'Ta skiltquizen'] },
    { title: 'Fart og plassering', goal: 'Tilpass farten og velg riktig plass på veien.', items: [
        ['fartsgrenser', 'Fartsgrenser', 'Skill mellom tillatt fart og forsvarlig fart.'],
        ['kjorebane-kjorefelt-veiskulder', 'Kjørebane, kjørefelt og veiskulder', 'Se forskjellen, så blir reglene lettere å forstå.'],
        ['feltvalg-fletting-kollektivfelt', 'Feltvalg og fletting', 'Lær feltskifte, fletting, enveiskjøring og kontroll av blindsoner.'],
        ['blindsone', 'Blindsone', 'Vit hvor blindsonene er, og hvordan du sjekker dem.'],
        ['forbikjoring', 'Forbikjøring', 'Vurder sikt og sikkerhetsmarginer, også når du passerer syklister.'],
        ['kollektivfelt-og-elbil', 'Kollektivfelt', 'Les vilkårene for hvem som kan bruke feltet.'],
        ['motorvei-regler', 'Motorvei', 'Planlegg påkjøring og avkjøring, og hold avstand til bilen foran.'],
        ['lysbruk-morkekjoring', 'Kjøring i mørket', 'Tilpass farten til sikten, blend ned i tide og se etter refleks.'],
        ['morkekjoring', 'Mørkekjøring', 'Vit når kurset tas, og når du kan øvelseskjøre.']
    ], practice: ['/quiz/fartsregler/', 'Øv på fartsregler'] },
    { title: 'Bremselengde og reaksjonstid', goal: 'Forstå hvor langt bilen beveger seg før den stanser.', items: [
        ['bremselengde', 'Reaksjonslengde, bremselengde og stopplengde', 'Se hvordan fart og føre påvirker strekningen.'],
        ['reaksjonstid', 'Reaksjonstid', 'Se hvordan uoppmerksomhet påvirker tiden før du bremser.'],
        ['glatt-fore', 'Glatt føre og veigrep', 'Tilpass fart, avstand og kjøring til underlaget.']
    ], practice: ['/quiz/', 'Test deg med en full øvingsprøve'] },
    { title: 'Parkering og stans', goal: 'Vurder hvor du kan stoppe og sette fra deg bilen.', items: [
        ['stans-og-parkering', 'Stans og parkering', 'Skill mellom stans og parkering, og lær avstandsreglene.'],
        ['rygging-og-vending', 'Inn og ut av parkeringsplassen', 'Kontroller området rundt bilen og frontens utsving.'],
        ['tunnelsikkerhet', 'Stans i tunnel', 'Vit hva du gjør ved kø, motorstopp og brann.']
    ], practice: ['/laeringsspill/parkering/', 'Øv på stans og parkering'] },
    { title: 'Veimerking', goal: 'Bruk linjer og symboler til å forstå veien.', items: [
        ['veimerking', 'Linjer, piler og symboler', 'Skill mellom sperrelinje, varsellinje og annen oppmerking.'],
        ['feltvalg-fletting-kollektivfelt', 'Oppmerking ved feltskifte og fletting', 'Se hvordan oppmerkingen påvirker plassering og vikeplikt.']
    ], practice: ['/quiz/veimerking/', 'Ta veimerking-quizen'] },
    { title: 'Kjøretøy og teknisk', goal: 'Kjenn bilen og kontroller at den er trygg å bruke.', items: [
        ['dekk-bremser-styring', 'Dekk, bremser og styring', 'Forstå veigrep og tegn på feil.'],
        ['abs-og-esp', 'ABS og ESP', 'Forstå hva systemene gjør, og hva varsellampene betyr.'],
        ['vinterdekk-og-piggdekk', 'Vinterdekk og piggdekk', 'Kjenn datoene og kravet til mønsterdybde.'],
        ['sikkerhetskontroll', 'Sikkerhetskontroll', 'Vit hva du skal kontrollere før kjøring.'],
        ['bilens-lys', 'Bilens lys', 'Prøv lysene på en 3D-bil og lær når du bruker dem.'],
        ['varsellamper-i-bilen', 'Varsellamper', 'Vurder når du må stanse og undersøke bilen.'],
        ['vognkort-vekter', 'Vognkort og vekter', 'Finn tillatte vekter og opplysninger om kjøretøyet.'],
        ['tilhenger', 'Tilhenger', 'Vurder førerrett, vekt og sikker kjøring.'],
        ['forerstottesystemer', 'Førerstøttesystemer', 'Forstå hjelpen fra bilen og ansvaret du beholder.']
    ], practice: ['/quiz/', 'Test deg med en full øvingsprøve'] },
    { title: 'Trafikanter og samspill', goal: 'Forstå deg selv og ta hensyn til andre.', items: [
        ['kjoreprosessen-og-risiko', 'Kjøreprosessen og risiko', 'Oppdag, vurder og håndter situasjoner i trafikken.'],
        ['syn-og-fartsblindhet', 'Syn og fartsblindhet', 'Forstå hvordan sansene påvirker vurderingene dine.'],
        ['trotthet-og-mikrosovn', 'Trøtthet og mikrosøvn', 'Kjenn igjen tegn på at du bør stanse.'],
        ['medisiner-og-bilkjoring', 'Medisiner og bilkjøring', 'Vurder om du er i stand til å kjøre trygt.'],
        ['miljo', 'Miljøvennlig kjøring', 'Planlegg kjøringen og reduser unødvendig energibruk.'],
        ['ovingskjoring', 'Øvelseskjøring', 'Forstå rollene og kravene ved privat øving.']
    ], practice: ['/quiz/', 'Test deg med en full øvingsprøve'] },
    { title: 'Sikkerhet og førstehjelp', goal: 'Forebygg skader og vit hva du gjør når noe skjer.', items: [
        ['sikkerhetsutstyr', 'Sikkerhetsutstyr', 'Lær om bilbelter og sikring av passasjerer og last.'],
        ['barn-i-bil-og-sikring', 'Barn i bil', 'Velg og bruk riktig sikring.'],
        ['trafikkuhell-forstehjelp', 'Trafikkuhell og førstehjelp', 'Sikre, varsle og hjelpe ved en ulykke.'],
        ['promille', 'Promille og rus', 'Forstå hvordan rus påvirker kjøreevnen og ansvaret.'],
        ['tunnelsikkerhet', 'Sikkerhet i tunnel', 'Velg riktig handling ved nødsituasjoner.']
    ], practice: ['/quiz/', 'Test deg med en full øvingsprøve'] },
    { title: 'Lover og ansvar', goal: 'Forstå pliktene dine som fører og eier.', items: [
        ['vegtrafikkloven-paragraf-3', 'Grunnregelen i trafikken', 'Kjør hensynsfullt, aktpågivende og varsomt.'],
        ['myndighetspyramiden', 'Hva gjelder foran hva?', 'Prioriter anvisninger, lys, skilt og regler riktig.'],
        ['plikter-ved-ulykke', 'Plikter ved ulykke', 'Vit når og hvordan du skal stanse og hjelpe.'],
        ['forsikring-og-ansvar', 'Forsikring og ansvar', 'Skill mellom forsikringsdekning og føreransvar.'],
        ['prikker-pa-forerkortet', 'Prikker på førerkortet', 'Forstå prikkbelastning og prøveperiode.'],
        ['boter-og-forelegg', 'Bøter og forelegg', 'Skill mellom ulike reaksjoner på overtredelser.'],
        ['forerkortbeslag', 'Førerkortbeslag', 'Forstå forskjellen på beslag og tap av førerrett.']
    ], practice: ['/quiz/', 'Test deg med en full øvingsprøve'] }
]

/** Alle artikler som hører til de ti temaene (pensum), uten duplikater. */
export const pensumArtikkelIds: string[] = [...new Set(temaGrupper.flatMap(g => g.items.map(([id]) => id)))]

/** Hvor mange artikler i hvert tema leseren har åpnet. */
export function temaFremgang(lest: ReadonlySet<string>) {
    return temaGrupper.map(g => {
        const lestAntall = g.items.filter(([id]) => lest.has(id)).length
        return { title: g.title, lest: lestAntall, totalt: g.items.length, ferdig: lestAntall === g.items.length }
    })
}
