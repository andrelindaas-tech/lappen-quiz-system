// Teori-emne detaljvisning
import React from 'react'
import TopicGuide from './TopicGuide'
import { Helmet } from 'react-helmet-async'
import { Link } from 'react-router-dom'
import type { TheoryTopic as TopicType } from '../data/theoryData'
import { theoryUtilityPages } from '../data/theoryData'
import { 
    Shield, 
    Gauge, 
    Layers, 
    Route, 
    BookOpen, 
    Zap,
    Wrench,
    Car,
    RefreshCcw,
    UserCheck,
    GraduationCap,
    HeartPulse,
    AlertTriangle,
    Snowflake,
    Timer,
    ChevronDown
} from 'lucide-react'
import BrakeCalculator from './BrakeCalculator'
import BremselengdeFirdobling from './BremselengdeFirdobling'
import TrailerWeightSimulator from './TrailerWeightSimulator'
import DashboardWarningSimulator from './DashboardWarningSimulator'
import { parseInlineLinks, addTableCellLabels } from '../utils/textUtils'
import NesteSteg from './NesteSteg'
import BeforeTheoryTest, { beforeTheoryTestTopics } from './BeforeTheoryTest'
import { markArticleRead } from '../utils/progressStore'
import { SignIllustration } from './SignIllustration'
import AuthorityPyramid from './AuthorityPyramid'
import ReaksjonstidTest from './ReaksjonstidTest'
import VeimerkingInteraktiv from './VeimerkingInteraktiv'
import MotorromInteraktiv from './MotorromInteraktiv'
import RundkjoringAnimasjon from './RundkjoringAnimasjon'
import RundkjoringDemo from './RundkjoringDemo'
import MiniQuiz from './MiniQuiz'
import AutomatVsManuellSammenligning from './AutomatVsManuellSammenligning'
import VognkortEksempel from './VognkortEksempel'
import { TilhengerKalkulator } from './TilhengerKalkulator'
import VikepliktSituasjonerIllustrasjon from './VikepliktSituasjonerIllustrasjon'
import VikepliktAnimasjon from './VikepliktAnimasjon'
import RyggingVendingDemo from './RyggingVendingDemo'
import ArticlePractice from './ArticlePractice'
import MintCarLights from './MintCarLights'
import ForklaringsFilm from './ForklaringsFilm'
import MorkekjoringSjekk from './MorkekjoringSjekk'
import OvelseskjoringSjekk from './OvelseskjoringSjekk'
import LangkjoringKart from './LangkjoringKart'
import { Feiloversikt, FeilSitat, FeilFraProvene } from './VanligeFeil'
import Kontaktskjema from './Kontaktskjema'

// Stabil anker-id fra seksjonstittel (gir Google mulighet til «Hopp til»-lenker i søkeresultatet)
function sectionAnchorId(title: string): string {
    return title
        .toLowerCase()
        .replace(/æ/g, 'ae').replace(/ø/g, 'o').replace(/å/g, 'a')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
}

// Renders content string with support for paragraphs, bullet lists (- ), numbered lists (1. ), code blocks (```) and markdown tables (| a | b |)
function renderContent(text: string) {
    const lines = text.split('\n')
    const output: React.ReactNode[] = []
    let ulItems: string[] = []
    let olItems: string[] = []
    let codeLines: string[] = []
    let tableLines: string[] = []
    let inCodeBlock = false
    let key = 0

    const flushUl = () => {
        if (ulItems.length > 0) {
            output.push(
                <ul key={key++} className="theory-list">
                    {ulItems.map((item, i) => <li key={i}>{parseInlineLinks(item)}</li>)}
                </ul>
            )
            ulItems = []
        }
    }
    const flushOl = () => {
        if (olItems.length > 0) {
            output.push(
                <ol key={key++} className="theory-list theory-list-ol">
                    {olItems.map((item, i) => <li key={i}>{parseInlineLinks(item)}</li>)}
                </ol>
            )
            olItems = []
        }
    }
    const flushTable = () => {
        if (tableLines.length === 0) return
        const cells = (row: string) => row.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim())
        const rows = tableLines.filter(row => !/^\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/.test(row.trim()))
        const [head, ...body] = rows.map(cells)
        output.push(
            <div key={key++} className="responsive-theory-table-wrapper">
                <table className="responsive-theory-table">
                    <thead><tr>{head.map((c, i) => <th key={i} scope="col">{parseInlineLinks(c)}</th>)}</tr></thead>
                    <tbody>{body.map((r, ri) => <tr key={ri}>{r.map((c, ci) => <td key={ci} data-label={head[ci] || ''}>{parseInlineLinks(c)}</td>)}</tr>)}</tbody>
                </table>
            </div>
        )
        tableLines = []
    }
    const flushCode = () => {
        if (codeLines.length > 0) {
            output.push(
                <pre key={key++} className="theory-code-block">
                    <code>{codeLines.join('\n')}</code>
                </pre>
            )
            codeLines = []
        }
    }

    for (const line of lines) {
        if (tableLines.length > 0 && !line.trim().startsWith('|')) flushTable()
        if (line.trim().startsWith('```')) {
            if (inCodeBlock) {
                flushCode()
                inCodeBlock = false
            } else {
                flushUl()
                flushOl()
                inCodeBlock = true
            }
        } else if (inCodeBlock) {
            codeLines.push(line)
        } else if (line.trim().startsWith('|')) {
            flushUl()
            flushOl()
            tableLines.push(line)
        } else if (line.startsWith('- ')) {
            flushOl()
            ulItems.push(line.slice(2))
        } else if (/^\d+\.\s/.test(line)) {
            flushUl()
            olItems.push(line.replace(/^\d+\.\s/, ''))
        } else if (line.trim().startsWith('### ')) {
            flushUl()
            flushOl()
            output.push(<h3 key={key++} className="theory-section-subtitle-inner">{parseInlineLinks(line.trim().slice(4))}</h3>)
        } else {
            flushUl()
            flushOl()
            if (line.trim() !== '') {
                output.push(<p key={key++}>{parseInlineLinks(line)}</p>)
            }
        }
    }
    flushUl()
    flushOl()
    flushCode()
    flushTable()

    return output
}

function ArticleImage({ image, hero = false }: { image: NonNullable<TopicType['heroImage']>; hero?: boolean }) {
    const picture = <img src={image.src} srcSet={image.srcSet} sizes={image.sizes} width={image.width} height={image.height} alt={image.alt} loading={hero ? 'eager' : 'lazy'}
        style={image.panel ? { aspectRatio: `${image.width} / ${image.height}`, objectFit: 'cover', objectPosition: image.panel } : undefined} />
    return (
        <figure
            className={`theory-article-image${hero ? ' theory-article-image-hero' : ''}`}
            style={image.maxWidth ? { maxWidth: image.maxWidth, marginLeft: 'auto', marginRight: 'auto' } : undefined}
        >
            {image.legend ? <>
                <div style={{ position: 'relative' }}>
                    {picture}
                    {image.legend.map((item, index) => item.positions.map(([x, y]) => (
                        <span key={`${x}-${y}`} aria-hidden="true" className="theory-marker" style={{ backgroundColor: item.color, position: 'absolute', left: x + '%', top: y + '%', transform: 'translate(-50%, -50%)' }}>{index + 1}</span>
                    )))}
                </div>
                <figcaption className="theory-legend">
                    {image.legend.map((item, index) => (
                        <div key={item.title}>
                            <span className="theory-marker" style={{ backgroundColor: item.color }}>{index + 1}</span>
                            <span><strong>{item.title}</strong> {item.description}</span>
                        </div>
                    ))}
                    {image.caption}
                </figcaption>
            </> : <>
                {picture}
                {image.caption && <figcaption>{image.caption}</figcaption>}
            </>}
        </figure>
    )
}

const getTopicIcon = (id: string, iconFromData: string) => {
    if (iconFromData && (iconFromData.startsWith('data:image') || iconFromData.startsWith('/'))) {
        const imageClassName = id === 'vikeplikt'
            ? 'theory-topic-image-icon theory-topic-image-icon--yield'
            : 'theory-topic-image-icon'

        return <img src={iconFromData} alt="" className={imageClassName} />
    }

    const iconProps = {
        size: 48,
        strokeWidth: 1.5,
        color: 'var(--color-primary)'
    }

    switch (id) {
        case 'vikeplikt':
            return <Shield {...iconProps} />
        case 'bremselengde':
            return <Gauge {...iconProps} />
        case 'myndighetspyramiden':
            return <Layers {...iconProps} />
        case 'veimerking':
        case 'sikkerhetskurs-pa-vei':
        case 'feltvalg-fletting-kollektivfelt':
            return <Route {...iconProps} />
        case 'reaksjonstid':
            return <Timer {...iconProps} />
        case 'automatlappen':
            return <Zap {...iconProps} />
        case 'sikkerhetskontroll':
            return <Wrench {...iconProps} />
        case 'oppkjoring':
        case 'forerstottesystemer':
            return <Car {...iconProps} />
        case 'stroket-teoriproven':
            return <RefreshCcw {...iconProps} />
        case 'ovingskjoring':
            return <UserCheck {...iconProps} />
        case 'tips-eksamen':
            return <GraduationCap {...iconProps} />
        case 'trafikkuhell-forstehjelp':
            return <HeartPulse {...iconProps} />
        case 'vanlige-feil-teoriproven':
            return <AlertTriangle {...iconProps} />
        case 'glatt-fore':
            return <Snowflake {...iconProps} />
        default:
            return <BookOpen {...iconProps} />
    }
}

interface TheoryTopicProps {
    topic: TopicType
    onBack: () => void
}

export default function TheoryTopic({ topic, onBack }: TheoryTopicProps) {
    const isUtilityPage = theoryUtilityPages.some(page => page.id === topic.id)
    // «Min fremgang»: registrer at artikkelen er lest (lokalt)
    React.useEffect(() => {
        if (!isUtilityPage) markArticleRead(topic.id)
    }, [topic.id, isUtilityPage])

    // Generate JSON-LD for this specific topic
    const structuredData = {
        "@context": "https://schema.org",
        "@type": "Article",
        "headline": topic.title,
        "description": topic.seoDescription || topic.shortDescription,
        "inLanguage": "nb",
        ...(topic.publishedDate ? { "datePublished": topic.publishedDate } : {}),
        "dateModified": topic.lastUpdated || topic.publishedDate || "2026-02-21",
        "image": topic.heroImage
            ? `https://teori-test.no${topic.heroImage.src}`
            : topic.icon.startsWith('http') ? topic.icon : "https://teori-test.no/og-image.png",
        "author": {
            "@type": "Organization",
            "name": "Teori-test.no",
            "url": "https://teori-test.no/"
        },
        "publisher": {
            "@type": "Organization",
            "name": "Teori-test.no",
            "url": "https://teori-test.no/"
        },
        "mainEntityOfPage": {
            "@type": "WebPage",
            "@id": `https://teori-test.no/laeringsressurser/${topic.id}/`
        }
    }

    const faqData = topic.faq ? {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": topic.faq.map(item => ({
            "@type": "Question",
            "name": item.question,
            "acceptedAnswer": {
                "@type": "Answer",
                "text": item.answer
            }
        }))
    } : null

    return (
        <article className={`theory-topic-detail theory-topic-${topic.id}`}>
            {/* Dynamic SEO Header Tags */}
            <Helmet>
                <title>{topic.seoTitle || `${topic.title} | Teori-test.no`}</title>
                <meta name="description" content={topic.seoDescription || topic.shortDescription} />
                <meta property="og:title" content={topic.seoTitle || `${topic.title} | Teori-test.no`} />
                <meta property="og:description" content={topic.seoDescription || topic.shortDescription} />
                <meta name="twitter:title" content={topic.seoTitle || `${topic.title} | Teori-test.no`} />
                <meta name="twitter:description" content={topic.seoDescription || topic.shortDescription} />
                {topic.ogImage && <meta property="og:image" content={`https://teori-test.no${topic.ogImage}`} />}
                {topic.ogImage && <meta name="twitter:image" content={`https://teori-test.no${topic.ogImage}`} />}
                <script type="application/ld+json">
                    {JSON.stringify(structuredData)}
                </script>
                {faqData && (
                    <script type="application/ld+json">
                        {JSON.stringify(faqData)}
                    </script>
                )}
            </Helmet>

            <button className="theory-back-btn" onClick={onBack}>
                ← Tilbake til emner
            </button>

            <header className="theory-topic-header">
                <span className="theory-topic-icon-lg">
                    {getTopicIcon(topic.id, topic.icon)}
                </span>
                <div className="theory-topic-header-text">
                    <h1 className="theory-topic-title">{topic.title}</h1>
                    <p className="theory-topic-desc">{parseInlineLinks(topic.shortDescription)}</p>
                    {(topic.author || topic.reviewedBy || topic.lastUpdated) && (
                        <div className="theory-article-meta" aria-label="Artikkelinformasjon">
                            {topic.author && <span><strong>Av:</strong> {topic.author}</span>}
                            {topic.reviewedBy && <span><strong>Faglig gjennomgang:</strong> {topic.reviewedBy}</span>}
                            {topic.reviewedAgainst && <span><strong>Kontrollert mot:</strong> {topic.reviewedAgainst}</span>}
                            {topic.lastUpdated && <span><strong>Sist oppdatert:</strong> {new Intl.DateTimeFormat('nb-NO', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(`${topic.lastUpdated}T12:00:00`))}</span>}
                        </div>
                    )}
                </div>
            </header>

            {topic.heroImage && <ArticleImage image={topic.heroImage} hero />}

            <div className="theory-sections">
                {topic.sections.map((section, index) => (
                    <React.Fragment key={index}>
                    {section.collapsible ? (
                        <details className="theory-question-group" id={sectionAnchorId(section.title)} open={section.open}>
                            <summary><h2>{section.title}</h2><span className="theory-question-chevron" aria-hidden="true"><ChevronDown size={18} /></span></summary>
                            <div className="theory-section-content">
                                {section.image && <ArticleImage image={section.image} />}
                                {section.content && renderContent(section.content)}
                            </div>
                        </details>
                    ) : (
                    <section className={`theory-section theory-section-${section.type}`}>
                        {section.title && <h2 className="theory-section-title" id={sectionAnchorId(section.title)}>{section.title}</h2>}

                        {section.type === 'pyramid' ? (
                            <div className="theory-section-content">
                                {section.content && renderContent(section.content)}
                                <AuthorityPyramid />
                                {section.image && <ArticleImage image={section.image} />}
                            </div>
                        ) : section.type === 'signs' && section.signs ? (
                            <div className="theory-section-content">
                                {section.content && renderContent(section.content)}
                                <div className="theory-signs-grid">
                                    {section.signs.map((sign, i) => {
                                        const signContent = <>
                                            <div className="theory-sign-visual">
                                                {sign.signId ? (
                                                    <SignIllustration signId={sign.signId} className="theory-sign-svg" />
                                                ) : (
                                                    <img
                                                        src={sign.imageUrl}
                                                        alt={sign.alt || sign.name}
                                                        className="theory-sign-img"
                                                    />
                                                )}
                                            </div>
                                            <div className="theory-sign-text">
                                                <strong>{sign.name}</strong>
                                                <p>{sign.description}</p>
                                            </div>
                                        </>

                                        return sign.href ? (
                                            <Link
                                                key={i}
                                                to={sign.href}
                                                className="theory-sign-item theory-sign-item-link"
                                                aria-label={`Les mer om ${sign.name} i skiltguiden`}
                                            >
                                                {signContent}
                                            </Link>
                                        ) : (
                                            <div key={i} className="theory-sign-item">
                                                {signContent}
                                            </div>
                                        )
                                    })}
                                </div>
                                {section.image && <ArticleImage image={section.image} />}
                            </div>
                        ) : section.type === 'calculator' ? (
                            <div className="theory-section-content">
                                {section.content && renderContent(section.content)}
                                <div style={{ marginTop: '1.5rem' }}>
                                    {topic.id === 'bremselengde' && <BrakeCalculator />}
                                    {topic.id === 'vognkort-vekter' && <TrailerWeightSimulator />}
                                    {section.componentId === 'motorrom' && <MotorromInteraktiv />}
                                    {section.componentId === 'dashboard' && <DashboardWarningSimulator />}
                                    {topic.id === 'sikkerhetskontroll' && !section.componentId && <DashboardWarningSimulator />}
                                    {topic.id === 'reaksjonstid' && <ReaksjonstidTest />}
                                    {topic.id === 'veimerking' && <VeimerkingInteraktiv />}
                                    {topic.id === 'tilhenger' && <TilhengerKalkulator />}
                                </div>
                                {section.image && <ArticleImage image={section.image} />}
                            </div>
                        ) : section.type === 'component' ? (
                            <div className="theory-section-content">
                                {section.content && renderContent(section.content)}
                                {section.componentId === 'dashboard' && <DashboardWarningSimulator />}
                                {section.component === 'RundkjoringAnimasjon' && <RundkjoringAnimasjon />}
                                {section.component === 'BremselengdeFirdobling' && <BremselengdeFirdobling poster={section.image} />}
                                {section.component === 'RyggingVendingDemo' && <RyggingVendingDemo />}
                                {section.component === 'TopicGuide' && <TopicGuide />}
                                {section.component === 'RundkjoringDemo' && <RundkjoringDemo />}
                                {section.component === 'AutomatVsManuellSammenligning' && <AutomatVsManuellSammenligning />}
                                {section.component === 'VognkortEksempel' && <VognkortEksempel />}
                                {section.component === 'LangkjoringKart' && <LangkjoringKart />}
                                {section.component === 'Feiloversikt' && (
                                    <Feiloversikt ankre={topic.sections
                                        .filter(s => /^\d+\. /.test(s.title))
                                        .map(s => sectionAnchorId(s.title))} />
                                )}
                                {section.component === 'FeilSitat' && <FeilSitat />}
                                {section.component === 'FeilFraProvene' && <FeilFraProvene />}
                                {section.component === 'TilhengerKalkulator' && <TilhengerKalkulator />}
                                {section.component === 'Kontaktskjema' && <Kontaktskjema />}
                                {section.component === 'ArticlePractice:bus' && <ArticlePractice topic="bus" />}
                                {section.component === 'ArticlePractice:child' && <ArticlePractice topic="child" />}
                                {section.component === 'ArticlePractice:parking' && <ArticlePractice topic="parking" />}
                                {section.component === 'OvelseskjoringSjekk' && <OvelseskjoringSjekk />}
                                {section.image && section.component !== 'BremselengdeFirdobling' && <ArticleImage image={section.image} />}
                            </div>
                        ) : section.type === 'table' ? (
                            <div className="theory-section-content">
                                <div dangerouslySetInnerHTML={{ __html: addTableCellLabels(section.content || '') }} />
                                {section.image && <ArticleImage image={section.image} />}
                            </div>
                        ) : (
                            <div className="theory-section-content">
                                {section.content && renderContent(section.content)}
                                {section.component === 'VikepliktSituasjonerIllustrasjon' && <VikepliktSituasjonerIllustrasjon />}
                                {section.component === 'VikepliktAnimasjon' && <VikepliktAnimasjon />}
                                {section.component === 'ForklaringsFilm' && section.componentId && <ForklaringsFilm id={section.componentId} />}
                                {section.component === 'MorkekjoringSjekk' && <MorkekjoringSjekk />}
                                {section.component === 'OvelseskjoringSjekk' && <OvelseskjoringSjekk />}
                                {section.image && <ArticleImage image={section.image} />}
                                {section.images?.map(image => <ArticleImage key={image.src + image.panel} image={image} />)}
                            </div>
                        )}
                    </section>
                    )}
                    {topic.id === 'bilens-lys' && index === 0 && <MintCarLights />}
                    </React.Fragment>
                ))}
                
                {beforeTheoryTestTopics.has(topic.id) && <BeforeTheoryTest currentTopic={topic.id} />}
                {topic.faq && (
                    <div className="theory-faq-section">
                        <h2 className="theory-section-title">Ofte stilte spørsmål</h2>
                        <div className="theory-faq-list">
                            {topic.faq.map((item, i) => (
                                <div key={i} className="theory-faq-item">
                                    <h3 className="theory-faq-question">{item.question}</h3>
                                    <div className="theory-faq-answer">
                                        {parseInlineLinks(item.answer)}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
                
                {topic.miniQuiz && topic.miniQuiz.length > 0 && (
                    <div className="theory-section theory-section-info" style={{ marginTop: '0' }}>
                        <h2 className="theory-section-title">Test deg selv</h2>
                        <div className="theory-section-content">
                            <MiniQuiz questions={topic.miniQuiz} />
                        </div>
                    </div>
                )}

                {!isUtilityPage && <NesteSteg articleId={topic.id} />}

                {topic.closingNote && (
                    <section className={`theory-section theory-section-${topic.closingNote.type}`}>
                        <h2 className="theory-section-title" id={sectionAnchorId(topic.closingNote.title)}>{topic.closingNote.title}</h2>
                        <div className="theory-section-content">
                            {topic.closingNote.content && renderContent(topic.closingNote.content)}
                        </div>
                    </section>
                )}

                {topic.sources && (
                    <div className="theory-sources-section" style={{ marginTop: '2rem', borderTop: '1px solid var(--color-border)', paddingTop: '1.5rem' }}>
                        <h3 className="theory-section-title" style={{ fontSize: '1.1rem', marginBottom: '0.75rem' }}>{topic.sources.title}</h3>
                        <div className="theory-section-content" style={{ fontSize: '0.95rem', color: 'var(--color-text-light)' }}>
                            {topic.sources.content && renderContent(topic.sources.content)}
                        </div>
                    </div>
                )}
            </div>
        </article>
    )
}
