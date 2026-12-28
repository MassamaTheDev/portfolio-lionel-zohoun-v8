import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readdir, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { copy } from './medias.mjs'

const zipline = createServer((req, res) => {
  if (req.url === '/raw/panne.webp') return res.writeHead(500).end()
  if (req.url !== '/raw/ici.webp') return res.writeHead(404).end()
  res.writeHead(200, { 'Content-Type': 'image/webp' }).end('image')
})
await new Promise((ok) => zipline.listen(0, ok))
after(() => zipline.close())
const home = `http://localhost:${zipline.address().port}`

const run = async (names, base = home) => {
  const root = await mkdtemp(join(tmpdir(), 'medias-'))
  const [data, target] = [join(root, 'data'), join(root, 'zipline')]
  await mkdir(join(data, 'projets'), { recursive: true })
  await mkdir(target)
  await writeFile(join(target, 'vieille.webp'), '')
  await writeFile(join(data, 'projets/a.json'), JSON.stringify({ previews: names.map((image) => ({ image })) }))
  await copy({ data, target, home: base, pause: 1 })
  return readdir(target)
}

test('les images citées sont copiées, le reste est ignoré', async () => {
  assert.deepEqual(await run([`${home}/raw/ici.webp`, `${home}/raw/partie.webp`, `${home}/raw/film.mp4`, `${home}/raw/../x`, 'https://ailleurs.fr/raw/ici.webp', '/src/assets/photos/a.webp']), ['ici.webp'])
})

test('une panne, ou une adresse manquante, arrête le build', async () => {
  await assert.rejects(run([`${home}/raw/panne.webp`]), /impossible à copier/)
  await assert.rejects(run([`${home}/raw/ici.webp`], ''), /ZIPLINE_URL/)
  assert.deepEqual(await run(['/src/assets/photos/a.webp'], ''), [])
})
