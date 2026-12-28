import assert from 'node:assert/strict'
import { mkdtemp } from 'node:fs/promises'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, test } from 'node:test'

const TOKEN = 'vrai-token-zipline'
let folders, files, uploads, down
const reset = () => {
  folders = [{ id: 'racine', name: 'nekketsu-portfolio', parentId: null }, { id: 'prive', name: 'Privé', parentId: null }, { id: 'web', name: 'Web design', parentId: 'racine' }]
  files = [{ id: 'f1', name: 'un.webp', folderId: 'racine' }, { id: 'secret', name: 'secret.webp', folderId: 'prive' }, { id: 'f2', name: 'deux.webp', folderId: 'web' }]
  uploads = []
  down = false
}
reset()
const body = async (req) => { const parts = []; for await (const part of req) parts.push(part); return Buffer.concat(parts) }

// Un faux Zipline, avec ses dossiers et ses fichiers.
const zipline = createServer(async (req, res) => {
  const say = (data, status = 200) => res.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(data))
  const { pathname: path, searchParams } = new URL(req.url, 'http://x')
  const sent = await body(req)
  if (down) return say({ error: TOKEN }, 500)
  if (req.headers.authorization !== TOKEN) return say({}, 401)
  const full = (folder) => ({ ...folder, files: files.filter((file) => file.folderId === folder.id) })
  if (path === '/api/user/folders' && req.method === 'GET') {
    const parent = searchParams.get('parentId')
    return say(folders.filter((folder) => !parent || folder.parentId === parent).map((folder) => (searchParams.get('noincl') ? folder : full(folder))))
  }
  if (path === '/api/user/folders') {
    const folder = { id: `d${folders.length}`, ...JSON.parse(sent) }
    folders.push(folder)
    return say(folder)
  }
  if (path.startsWith('/api/user/folders/')) return say(full(folders.find((folder) => folder.id === path.split('/').at(-1))))
  if (path === '/api/upload') {
    uploads.push({ headers: req.headers, text: sent.toString() })
    const file = { id: `f${files.length + 10}`, name: `n${files.length}.webp`, folderId: req.headers['x-zipline-folder'] }
    files.push(file)
    return say({ files: [file] })
  }
  if (path === '/api/user/files/transaction') {
    const { files: ids, folder } = JSON.parse(sent)
    for (const file of files) if (ids.includes(file.id)) file.folderId = folder
    return say({ count: ids.length })
  }
  if (req.method === 'DELETE') files = files.filter((file) => file.id !== path.split('/').at(-1))
  say({})
})
await new Promise((ok) => zipline.listen(0, ok))
const home = `http://localhost:${zipline.address().port}`

const flags = [['web', 'Web design'], ['branding', 'Branding'], ['piege', 'Corbeille']].map(([id, fr]) => ({ id, label: { fr } }))
const text = (data) => ({ text: JSON.stringify(data) })
const github = createServer(async (req, res) => {
  await body(req)
  const projects = [{ title: 'WinKRT', flags: ['web'], previews: [{ image: `${home}/raw/deux.webp` }] }]
  res.end(JSON.stringify({ data: { repository: { sorting: text({ flags }), photos: text({ photos: [{ image: `${home}/raw/un.webp` }] }), projects: { entries: projects.map((p) => ({ object: text(p) })) } } } }))
})
await new Promise((ok) => github.listen(0, ok))

Object.assign(process.env, { ADMIN_FILE: join(await mkdtemp(join(tmpdir(), 'portfolio-')), 'admin.json'), GITHUB_TOKEN: 'jeton', GITHUB_API: `http://localhost:${github.address().port}`, ZIPLINE_URL: `${home}/`, ZIPLINE_TOKEN: TOKEN })
delete process.env.SMTP_PASS
const { setPassword } = await import('./admin.mjs')
const { server } = await import('./index.mjs')
const session = await setPassword('un mot de passe de test')

let url
before(() => new Promise((ok) => server.listen(0, () => { url = `http://localhost:${server.address().port}/api/admin/medias`; ok() })))
after(() => { server.close(); zipline.close(); github.close() })

const ask = async (path = '', { data, token = session, ...init } = {}) => {
  const answer = await fetch(url + path, { ...init, ...(data && { method: 'POST', body: JSON.stringify(data) }), headers: { ...(data && { 'Content-Type': 'application/json' }), ...init.headers, Authorization: `token ${token}` } })
  const said = await answer.text()
  assert(!said.includes(TOKEN), 'le token ne sort jamais')
  return { status: answer.status, ...JSON.parse(said) }
}
const send = (query, type = 'image/png', body = 'contenu') => ask(`/envoyer?${query}`, { method: 'POST', body, headers: { 'Content-Type': type } })
const where = (id) => folders.find((folder) => folder.id === files.find((file) => file.id === id)?.folderId)?.name

test('sans session, ou depuis un autre site, rien ne passe', async () => {
  reset()
  assert.equal((await ask('', { token: 'faux' })).status, 401)
  for (const action of ['envoyer', 'ranger', 'corbeille', 'restaurer', 'supprimer']) assert.equal((await ask(`/${action}`, { data: { id: 'f1' }, token: 'faux' })).status, 401)
  for (const action of ['envoyer', 'corbeille']) assert.equal((await ask(`/${action}`, { data: { id: 'f1' }, headers: { Origin: 'https://ailleurs.fr' } })).status, 403)
  assert.equal(where('f1'), 'nekketsu-portfolio')
})

test('la liste montre le dossier du portfolio, et où sert chaque fichier', async () => {
  reset()
  const { files: seen } = await ask()
  assert.deepEqual(seen.map((file) => file.id).sort(), ['f1', 'f2'])
  assert.deepEqual(seen.find((file) => file.id === 'f2').uses, [{ title: 'WinKRT', flag: 'web' }])
  assert.deepEqual(seen.find((file) => file.id === 'f1').uses, [{ title: 'Application Photos' }])
})

test('un envoi va dans le dossier du flag, créé une seule fois', async () => {
  reset()
  const sent = await Promise.all([send('nom=%C3%89t%C3%A9%22.png&flag=branding'), send('nom=b.png&flag=branding')])
  assert(sent.every(({ status, url: link }) => status === 201 && link.startsWith(`${home}/raw/`)))
  assert.equal(folders.filter((folder) => folder.name === 'Branding' && folder.parentId === 'racine').length, 1)
  assert(uploads.some(({ text: sentText }) => sentText.includes('filename="Ete.png"') && sentText.includes('contenu')))
  assert.equal(uploads[0].headers['x-zipline-deletes-at'], 'never')
  await send('nom=c.mp4', 'video/mp4')
  assert.equal(files.at(-1).folderId, 'racine')
  assert.equal(uploads.at(-1).headers['x-zipline-image-compression-type'], undefined)
})

test('un type, un flag ou un nom de dossier interdit est refusé', async () => {
  reset()
  assert.equal((await send('nom=a.svg', 'image/svg+xml')).status, 415)
  assert.equal((await send('nom=a.png&flag=inconnu')).status, 422)
  assert.equal((await send('nom=a.png&flag=piege')).status, 422)
  assert.equal(uploads.length, 0)
})

test('ranger suit le premier flag, sans toucher au reste de Zipline ni à la corbeille', async () => {
  reset()
  await ask('/corbeille', { data: { id: 'f1' } })
  assert.equal((await ask('/ranger', { data: { files: ['un.webp', 'deux.webp', 'secret.webp'], flag: 'branding' } })).status, 200)
  assert.deepEqual([where('f1'), where('f2'), where('secret')], ['Corbeille', 'Branding', 'Privé'])
})

test('la corbeille se restaure, et seule la corbeille se supprime', async () => {
  reset()
  assert.equal((await ask('/supprimer', { data: { id: 'f1' } })).status, 404)
  for (const action of ['corbeille', 'supprimer']) assert.equal((await ask(`/${action}`, { data: { id: 'secret' } })).status, 404)
  await ask('/corbeille', { data: { id: 'f1' } })
  await ask('/restaurer', { data: { id: 'f1', flag: 'web' } })
  assert.equal(where('f1'), 'Web design')
  await ask('/corbeille', { data: { id: 'f1' } })
  assert.equal((await ask('/supprimer', { data: { id: 'f1' } })).status, 200)
  assert.deepEqual(files.map((file) => file.id), ['secret', 'f2'])
})

test('une panne ou un dossier manquant est expliqué, sans montrer le token', async () => {
  reset()
  folders = folders.filter((folder) => folder.id !== 'racine')
  assert.equal((await ask()).error, 'dossier')
  down = true
  assert.deepEqual(await ask(), { status: 502, error: 'zipline' })
})
