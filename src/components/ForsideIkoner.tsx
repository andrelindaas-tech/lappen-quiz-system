// Strekikoner fra forsideutkastet (Claude Design, desember 2026), brukt i temalisten. Tegnes i 24 × 24 og arver farge fra CSS.
import type { ReactNode } from 'react'

function Tegning({ size, children }: { size: number; children: ReactNode }) {
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.6}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            focusable="false"
        >
            {children}
        </svg>
    )
}

export type IkonNavn =
    | 'skilt' | 'rundkjoring' | 'bremselengde' | 'pyramide' | 'veimerking' | 'fart' | 'promille' | 'tilhenger' | 'sikkerhet' | 'vinter'

const TEGNINGER: Record<IkonNavn, ReactNode> = {
    skilt: <><path d="M6.5 3 10.5 10h-8z" /><circle cx="17.5" cy="6.8" r="3.9" /><path d="M6.5 13 10.5 17 6.5 21 2.5 17z" /><rect x="13.5" y="13" width="8" height="8" rx="1.2" /></>,
    rundkjoring: <><circle cx="12" cy="12" r="3" /><path d="M19.5 12A7.5 7.5 0 1 1 12 4.5" /><path d="M12 1.5l3 3-3 3" /></>,
    bremselengde: <><path d="M4 17a8 8 0 1 1 16 0" /><path d="M12 17l4-5" /><path d="M3 21h18" /></>,
    pyramide: <><path d="M12 3 21.5 20h-19z" /><path d="M7.3 14.5h9.4" /><path d="M9.6 9.5h4.8" /></>,
    veimerking: <><path d="M7 3 4 21" /><path d="M17 3l3 18" /><path d="M12 4v3" /><path d="M12 10.5v3" /><path d="M12 17v3" /></>,
    fart: <><path d="M3 8h7" /><path d="M2 12h9" /><path d="M3 16h7" /><path d="M14 6l6 6-6 6" /></>,
    promille: <><path d="M7 3h10l-1.2 9a3.8 3.8 0 0 1-7.6 0z" /><path d="M12 15.8V21" /><path d="M8.5 21h7" /><path d="M7.6 8h8.8" /></>,
    tilhenger: <><path d="M2.5 15.5V11l2-4h7l2 4v4.5z" /><circle cx="6" cy="16.5" r="1.8" /><circle cx="11" cy="16.5" r="1.8" /><path d="M13.5 14h2" /><rect x="15.5" y="10" width="6" height="5.5" rx="1" /><circle cx="18.5" cy="16.5" r="1.8" /></>,
    sikkerhet: <><path d="M12 3 19.5 6v5.5c0 4.5-3.2 8.2-7.5 9.5-4.3-1.3-7.5-5-7.5-9.5V6z" /><path d="m8.8 12 2.2 2.2 4.2-4.4" /></>,
    vinter: <><path d="M12 2.5v19" /><path d="M3.8 7.2l16.4 9.6" /><path d="M3.8 16.8l16.4-9.6" /><path d="M9.5 4.5 12 7l2.5-2.5" /><path d="M9.5 19.5 12 17l2.5 2.5" /></>,
}

/** Bare tegningen, uten sirkel. Brukes i temalisten. */
export function Ikon({ navn, size, className = '' }: { navn: IkonNavn; size: number; className?: string }) {
    return <span className={`tt-v2-ikon ${className}`}><Tegning size={size}>{TEGNINGER[navn]}</Tegning></span>
}
