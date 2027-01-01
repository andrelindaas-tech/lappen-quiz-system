import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { expect, it } from 'vitest'
import ResultScreen from './ResultScreen'

type Props = Parameters<typeof ResultScreen>[0]
const vis = (navn: string, total: number, feil: number, ubesvart = 0, igjen?: number) => renderToStaticMarkup(<MemoryRouter><ResultScreen
    result={{ correctCount: total - feil, totalCount: total, errors: feil, unanswered: ubesvart, maxErrors: 7, passed: feil <= 7, percentage: 80, categoryBreakdown: {} } as unknown as Props['result']}
    mode={{ name: navn, questionCount: total, maxErrors: 7, isFokusMode: navn === 'Feilsvar', isExamMode: navn === 'Full prøve' } as unknown as Props['mode']}
    fokusIgjen={igjen} onRestart={() => {}} onReview={() => {}} onReturnHome={() => {}} /></MemoryRouter>)

it('oppfordrer til å prøve feilsvarene igjen i morgen bare når noen er lagret', () => {
    expect(vis('Full prøve', 45, 9)).toContain('Prøv dem igjen i morgen')
    expect(vis('Feilsvar', 9, 3)).toContain('Prøv dem igjen i morgen')
    expect(vis('Full prøve', 45, 0)).not.toContain('i morgen')
    expect(vis('Full prøve', 45, 5, 5)).not.toContain('i morgen')
})
it('sender deg videre til en full prøve når alle feilsvar er rettet', () => {
    const ferdig = vis('Feilsvar', 9, 0)
    expect(ferdig).toContain('href="/quiz/?mode=eksamen"'); expect(ferdig).not.toContain('Ta testen på nytt')
    expect(vis('Feilsvar', 9, 3)).toContain('Fortsett med feilsvarene')
    const flere = vis('Feilsvar', 10, 0, 0, 23)
    expect(flere).toContain('Du har 23 feilsvar igjen'); expect(flere).toContain('Fortsett med feilsvarene'); expect(flere).not.toContain('mode=eksamen')
})
it('viser hva eleven husket etter en øvingsøkt, uten bestått eller ikke bestått', () => {
    const side = renderToStaticMarkup(<MemoryRouter><ResultScreen
        result={{ correctCount: 7, totalCount: 10, errors: 3, unanswered: 0, maxErrors: 2, passed: false, percentage: 70, categoryBreakdown: {} } as unknown as Props['result']}
        mode={{ name: 'Øvingsøkt', questionCount: 10, maxErrors: 2, isDagensOkt: true } as unknown as Props['mode']}
        okt={{ rettet: 2, husket: 3 }} onRestart={() => {}} onReview={() => {}} onReturnHome={() => {}} /></MemoryRouter>)
    expect(side).toContain('Du husket 3 du har rettet tidligere.'); expect(side).toContain('Du rettet 2 feilsvar.'); expect(side).toContain('kommer igjen i en senere økt')
    expect(side).toContain('Ta en økt til'); expect(side).not.toMatch(/estått|Maks 2 feil/)
})
it('viser knappene før alt det andre, og grensen bare én gang', () => {
    const side = vis('Full prøve', 45, 9)
    expect(side.indexOf('Ta en ny prøve')).toBeLessThan(side.indexOf('Er du klar for prøven'))
    expect(side.match(/Se feilsvarene \(9\)/g)).toHaveLength(1)
    expect(side).toContain('9 feil · Maks 7 feil'); expect(side).not.toContain('Krav i denne testen')
    expect(side.match(/garanti/g)).toHaveLength(1); expect(vis('Ekspresstest', 10, 1).match(/garanti/g)).toHaveLength(1)
})
