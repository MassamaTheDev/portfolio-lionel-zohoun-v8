// Lancé avant le site : copie les images Zipline citées par les fiches, pour qu'elles restent visibles si Zipline tombe. Les vidéos, elles, se lisent sur Zipline.
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

/** Toutes les valeurs « image » d'une fiche, à n'importe quelle profondeur. */
const images = (data) => (data && typeof data === 'object' ? Object.entries(data).flatMap(([key, value]) => (key === 'image' && typeof value === 'string' ? [value] : images(value))) : [])

const wait = (ms) => new Promise((ok) => setTimeout(ok, ms))

/** Le fichier, null s'il n'existe plus, ou une erreur après trois essais. */
async function download(url, pause, tries = 3) {
  try {
    const answer = await fetch(url, { signal: AbortSignal.timeout(60_000) })
    if (answer.status === 404) return null
    if (!answer.ok) throw new Error(`réponse ${answer.status}`)
    if (!answer.headers.get('content-type')?.startsWith('image/')) throw new Error("ce n'est pas une image")
    return Buffer.from(await answer.arrayBuffer())
  } catch (error) {
    if (tries === 1) throw new Error(`Image Zipline impossible à copier : ${url} (${error.message})`)
    await wait(pause)
    return download(url, pause, tries - 1)
  }
}

export async function copy({ data, target, home, pause = 3000 }) {
  const saved = (await readdir(data, { recursive: true })).filter((file) => file.endsWith('.json'))
  const found = await Promise.all(saved.map(async (file) => images(JSON.parse(await readFile(join(data, file), 'utf8')))))
  const links = [...new Set(found.flat())].filter((link) => /^https?:/.test(link) && !/\.(mp4|webm|mov)$/.test(link))
  if (links.length && !home) throw new Error('ZIPLINE_URL est absente, alors que des fiches utilisent des images Zipline.')
  await mkdir(target, { recursive: true })
  const start = `${home?.replace(/\/+$/, '')}/raw/`
  const kept = new Set()
  for (const link of links) {
    const name = link.slice(start.length)
    if (!link.startsWith(start) || !/^\w[\w.-]*$/.test(name)) {
      console.warn(`Image ignorée, elle ne vient pas de Zipline : ${link}`)
      continue
    }
    if (!(await readdir(target)).includes(name)) {
      const file = await download(link, pause)
      if (!file) {
        console.warn(`Image ignorée, elle n'existe plus sur Zipline : ${link}`)
        continue
      }
      await writeFile(join(target, name), file)
    }
    kept.add(name)
  }
  // Une image qui n'est plus citée ne part pas avec le site.
  for (const name of await readdir(target)) if (!kept.has(name)) await rm(join(target, name))
  return kept.size
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const count = await copy({ data: 'src/data', target: 'src/assets/zipline', home: process.env.ZIPLINE_URL })
  console.log(`images Zipline : ${count}`)
}
