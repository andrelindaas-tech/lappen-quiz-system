// Build-time prerendering (SSG).
// Renders every URL from public/sitemap.xml to static HTML in dist/,
// so crawlers (Google, AI bots) get real content without running JS.
// Run AFTER `vite build` and `vite build --ssr` (see package.json "build").
import fs from 'node:fs'
import path from 'node:path'
import { PassThrough } from 'node:stream'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { renderToPipeableStream } from 'react-dom/server'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const DIST = path.join(ROOT, 'dist')
const SERVER_BUNDLE = path.join(ROOT, 'dist-server', 'entry-server.js')
const SITEMAP = path.join(ROOT, 'public', 'sitemap.xml')
const BASE_URL = 'https://teori-test.no'
// Crawlable utility routes that should have route-correct HTML, but must not
// appear in the sitemap because they are intentionally noindex.
const EXTRA_ROUTES = ['/min-fremgang', '/ovelogg-7k4m']
const NOT_FOUND_ROUTE = '/404'

// --- Browser API shims (components read localStorage in state initializers) ---
const memoryStorage = () => {
    const store = new Map()
    return {
        getItem: (k) => (store.has(k) ? store.get(k) : null),
        setItem: (k, v) => store.set(k, String(v)),
        removeItem: (k) => store.delete(k),
        clear: () => store.clear(),
        key: (i) => [...store.keys()][i] ?? null,
        get length() { return store.size },
    }
}
globalThis.localStorage = memoryStorage()
globalThis.sessionStorage = memoryStorage()

// --- Collect routes from the freshly generated sitemap ---
const xml = fs.readFileSync(SITEMAP, 'utf-8')
const sitemapRoutes = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map((m) => m[1].replace(BASE_URL, '') || '/')
    // Sitemap-URL-er har trailing slash (matcher Netlify-redirect); rutene normaliseres uten
    .map((r) => (r === '/' ? r : r.replace(/\/+$/, '')))
const routes = [...new Set([...sitemapRoutes, ...EXTRA_ROUTES])]

// --- Load app + template ---
const { createApp } = await import(pathToFileURL(SERVER_BUNDLE).href)
let template = fs.readFileSync(path.join(DIST, 'index.html'), 'utf-8')

// Hoved-CSS-en legges rett inn i HTML-en, så første opptegning ikke venter på en egen forespørsel
// (PageSpeed: «Forespørsler som blokkerer gjengivelse»). Filen er rundt 18 kB komprimert.
{
    const link = template.match(/<link rel="stylesheet" crossorigin href="(\/assets\/[^"]+\.css)">/)
    if (link) {
        const css = fs.readFileSync(path.join(DIST, link[1].replace(/^\//, '')), 'utf-8')
        if (!css.includes('</style')) {
            template = template.replace(link[0], () => `<style>${css}</style>`)
            fs.writeFileSync(path.join(DIST, 'index.html'), template, 'utf-8')
        }
    } else {
        console.warn('Fant ikke hoved-CSS-lenken i index.html, CSS er ikke lagt inn.')
    }
}

function renderRoute(url) {
    return new Promise((resolve, reject) => {
        const { app, helmetContext } = createApp(url)
        const stream = renderToPipeableStream(app, {
            onAllReady() {
                const sink = new PassThrough()
                let html = ''
                sink.on('data', (c) => (html += c))
                // React kan legge inn en NUL-byte (\u0000) foran æ/ø/å når et tegn havner på en
                // bufferkant i strømmen. Den ble funnet i 12 sider 7. okt 2026. Tegnet etter er
                // intakt, så det er trygt å fjerne NUL-bytene.
                sink.on('end', () => resolve({ html: html.replace(/\u0000/g, ''), helmet: helmetContext.helmet }))
                stream.pipe(sink)
            },
            onError: reject,
        })
        // Safety: never hang the build on a stuck route
        setTimeout(() => reject(new Error('render timeout')), 30000)
    })
}

function escapeHtmlAttribute(value) {
    return value
        .replaceAll('&', '&amp;')
        .replaceAll('"', '&quot;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
}

function buildDocument(appHtml, helmet, route) {
    let doc = template
    let head = helmet
        ? [helmet.title, helmet.meta, helmet.link, helmet.script]
              .map((p) => p.toString())
              .filter(Boolean)
              .join('\n  ')
        : ''
    // Only swap in Helmet's <title> if it actually has content —
    // otherwise keep the static default title from index.html
    const helmetTitle = head.match(/<title[^>]*>([\s\S]*?)<\/title>/)
    if (helmetTitle && helmetTitle[1].trim()) {
        doc = doc.replace(/<title>[\s\S]*?<\/title>/, '')
    } else if (helmetTitle) {
        head = head.replace(/<title[^>]*>[\s\S]*?<\/title>\s*/, '')
    }
    if (head.trim()) {
        doc = doc.replace('</head>', `  ${head}\n</head>`)
    }
    const prerenderPath = escapeHtmlAttribute(route)
    return doc.replace(
        '<div id="root"></div>',
        `<div id="root" data-prerender-path="${prerenderPath}">${appHtml}</div>`,
    )
}

let ok = 0
const failed = []
for (const route of routes) {
    try {
        const { html, helmet } = await renderRoute(route)
        const outDir = route === '/' ? DIST : path.join(DIST, route.replace(/^\//, ''))
        fs.mkdirSync(outDir, { recursive: true })
        fs.writeFileSync(path.join(outDir, 'index.html'), buildDocument(html, helmet, route), 'utf-8')
        ok++
    } catch (err) {
        failed.push(`${route}: ${err?.message ?? err}`)
    }
}

// Netlify serves dist/404.html with a real 404 status when no static route or
// explicit redirect matches. This prevents unknown URLs from receiving the
// homepage HTML and canonical through an SPA catch-all.
try {
    const { html, helmet } = await renderRoute(NOT_FOUND_ROUTE)
    fs.writeFileSync(
        path.join(DIST, '404.html'),
        buildDocument(html, helmet, NOT_FOUND_ROUTE),
        'utf-8',
    )
} catch (err) {
    failed.push(`${NOT_FOUND_ROUTE}: ${err?.message ?? err}`)
}

// Clean up the SSR bundle — only dist/ should be deployed
fs.rmSync(path.join(ROOT, 'dist-server'), { recursive: true, force: true })

console.log(`Prerendered ${ok}/${routes.length} routes.`)
if (failed.length) {
    console.error('Failed routes:\n' + failed.join('\n'))
}
// Every route must exist before Netlify can publish the static site.
if (failed.length > 0) {
    process.exit(1)
}
