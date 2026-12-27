// Lancé à la fin de `npm run build` : écrit le contenu de la version simple dans sa page, et les balises de partage.
import { readFile, rm, writeFile } from 'node:fs/promises'
import { html } from '../.prerender/prerender.js'

const site = (process.env.SITE_URL ?? '').replace(/\/$/, '')
const name = 'Lionel Zohoun'
const data = async (file) => JSON.parse(await readFile(`src/data/${file}.json`, 'utf8'))
const [{ seo }, { links }, { job }] = await Promise.all(['site', 'contact', 'accueil'].map(data))
const safe = (text) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

/** Les balises qui demandent une adresse complète : sans SITE_URL, on les laisse de côté plutôt que d'en inventer une. */
const share = (path, page) => {
  if (!site) return ''
  const person = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name,
    jobTitle: job,
    url: `${site}/`,
    address: { '@type': 'PostalAddress', addressLocality: 'Paris', addressCountry: 'FR' },
    sameAs: (links ?? []).map((link) => link.href),
  }
  return [
    `<link rel="canonical" href="${site}${path}" />`,
    '<meta property="og:type" content="website" />',
    `<meta property="og:site_name" content="${name}" />`,
    `<meta property="og:title" content="${safe(page.title)}" />`,
    `<meta property="og:description" content="${safe(page.description)}" />`,
    `<meta property="og:url" content="${site}${path}" />`,
    `<meta property="og:image" content="${site}${seo.image || '/partage.jpg'}" />`,
    '<meta name="twitter:card" content="summary_large_image" />',
    `<script type="application/ld+json">${JSON.stringify(person).replace(/</g, '\\u003c')}</script>`,
  ].join('\n    ')
}

const pages = { '/': ['dist/index.html', seo.desktop], '/simple/': ['dist/simple/index.html', seo.simple] }
for (const [path, [file, about]] of Object.entries(pages)) {
  const page = await readFile(file, 'utf8')
  // Une fonction en second argument : le contenu peut ainsi contenir des « $ » sans être interprété.
  const done = page
    .replace(/<title>[^<]*<\/title>/, () => `<title>${safe(about.title)}</title>`)
    .replace(/(<meta name="description" content=")[^"]*/, (_, start) => start + safe(about.description))
    .replace('<!--partage-->', () => share(path, about))
    .replace('<!--contenu-->', html)
  if (path === '/simple/' && !done.includes('<h1')) throw new Error('La version simple n\'a pas été écrite dans sa page.')
  await writeFile(file, done)
}
await writeFile('dist/robots.txt', `User-agent: *\nDisallow: /admin/\nDisallow: /api/\n${site && `\nSitemap: ${site}/sitemap.xml\n`}`)
if (site) await writeFile('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${Object.keys(pages).map((path) => `  <url><loc>${site}${path}</loc></url>`).join('\n')}\n</urlset>\n`)
await rm('.prerender', { recursive: true })
console.log(`version simple écrite${site ? `, balises pour ${site}` : ', sans balises de partage (SITE_URL absente)'}`)
