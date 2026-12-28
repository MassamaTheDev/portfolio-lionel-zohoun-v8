// Les médias du portfolio sur Zipline : liste, envoi, rangement et corbeille. Le token reste ici, le navigateur ne le voit jamais.
import { savedContent } from './admin.mjs'

const { ZIPLINE_TOKEN, ZIPLINE_URL = '' } = process.env
const home = ZIPLINE_URL.replace(/\/+$/, '')
const ROOT = 'nekketsu-portfolio'
const TRASH = 'Corbeille'
export const MAX_FILE = 95_000_000 // octets : Zipline est réglé par défaut sur 100 Mo
const EXTENSIONS = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'video/mp4': 'mp4', 'video/webm': 'webm' }

/** Une panne à expliquer au back-office : [code, raison]. */
export class Refusal extends Error {
  constructor(status, reason, detail = reason) {
    super(detail)
    this.answer = [status, reason]
  }
}

const wait = (ms) => new Promise((ok) => setTimeout(ok, ms))

async function zipline(path, { method = 'GET', headers, body, json, tries = 3 } = {}) {
  if (!home || !ZIPLINE_TOKEN) throw new Refusal(503, 'reglages')
  let answer
  try {
    answer = await fetch(`${home}/api${path}`, {
      method,
      headers: { ...headers, ...(json && { 'Content-Type': 'application/json' }), Authorization: ZIPLINE_TOKEN },
      body: json ? JSON.stringify(json) : body,
      ...(body ? { duplex: 'half' } : { signal: AbortSignal.timeout(20_000) }),
    })
  } catch (error) {
    throw new Refusal(502, 'zipline', `Zipline injoignable : ${error.cause?.code ?? error.name}`)
  }
  if (answer.ok) return answer.json()
  // Zipline n'accepte qu'un rangement ou un nouveau dossier toutes les deux secondes. Un envoi, lui, ne se rejoue pas.
  if (answer.status === 429 && !body && tries > 1) {
    await wait(2100)
    return zipline(path, { method, headers, json, tries: tries - 1 })
  }
  const detail = `Zipline a répondu ${answer.status} à ${method} ${path} : ${(await answer.text()).slice(0, 300)}`.replaceAll(ZIPLINE_TOKEN, '***')
  // 401 veut dire « session finie » pour le back-office : un token refusé est une autre panne.
  if (answer.status === 401 || answer.status === 403) throw new Refusal(502, 'token', detail)
  if (answer.status === 413) throw new Refusal(413, 'size', detail)
  if (answer.status === 429) throw new Refusal(429, 'rate', detail)
  throw new Refusal(502, 'zipline', detail)
}

/** Le dossier du portfolio et ses sous-dossiers directs. Rien d'autre sur Zipline n'est touché, car le token ouvre tout le compte. */
async function folders() {
  const all = await zipline('/user/folders?noincl=true')
  const root = all.find((folder) => folder.name === ROOT && !folder.parentId)
  if (!root) throw new Refusal(502, 'dossier')
  return { root, inside: all.filter((folder) => folder.parentId === root.id) }
}

async function library() {
  const { root, inside } = await folders()
  const [{ files = [] }, children] = await Promise.all([
    zipline(`/user/folders/${root.id}`),
    inside.length ? zipline(`/user/folders?parentId=${root.id}`) : [],
  ])
  const list = (folder, name) => (folder.files ?? []).map((file) => ({
    id: file.id, name: file.name, label: file.originalName || file.name, type: file.type, size: file.size, date: file.createdAt,
    folder: name, folderId: folder.id, trash: name === TRASH, url: `${home}/raw/${encodeURIComponent(file.name)}`,
  }))
  return [...list({ id: root.id, files }, ''), ...children.flatMap((child) => list(child, child.name))].sort((a, b) => (a.date < b.date ? 1 : -1))
}

let queue = Promise.resolve()
/** Le numéro d'un sous-dossier, créé s'il manque. L'un après l'autre : Zipline accepte deux dossiers du même nom. */
const folderNamed = (name) => {
  const job = queue.then(async () => {
    const { root, inside } = await folders()
    if (!name) return root.id
    return (inside.find((folder) => folder.name === name) ?? (await zipline('/user/folders', { method: 'POST', json: { name, parentId: root.id } }))).id
  })
  queue = job.catch(() => {})
  return job
}

/** Le dossier d'un flag, d'après la liste à jour sur GitHub ; sans flag, le dossier du portfolio. */
async function folderOf(flag) {
  if (!flag) return folderNamed('')
  const { flags } = await savedContent().catch((error) => { throw new Refusal(502, 'github', error.message) })
  const name = flags.find((item) => item.id === flag)?.label?.fr?.trim()
  if (!name || name.toLowerCase() === TRASH.toLowerCase()) throw new Refusal(422, 'flag')
  return folderNamed(name)
}

const move = (files, folder) => zipline('/user/files/transaction', { method: 'PATCH', json: { files: files.map((file) => file.id), folder } })

async function find(id, trash) {
  const file = (await library()).find((item) => item.id === id)
  if (!file || (trash && !file.trash)) throw new Refusal(404, 'fichier')
  return file
}

/** Les fichiers, les flags, et où chaque fichier sert. uses vaut null quand GitHub ne répond pas : on ne sait pas, on ne dit pas « nulle part ». */
export async function list() {
  const [files, saved] = await Promise.all([library(), savedContent().catch((error) => { console.error('Usages inconnus :', error.message); return null })])
  const uses = ({ url }) => saved && [
    ...saved.projects.filter((p) => [p.draft, ...(p.previews ?? [])].some((shot) => shot?.image === url)).map((p) => ({ title: p.title, flag: p.flags?.[0] })),
    ...(saved.photos.some((photo) => photo.image === url) ? [{ title: 'Application Photos' }] : []),
  ]
  return { flags: saved?.flags ?? [], files: files.map(({ folderId, ...file }) => ({ ...file, uses: uses(file) })) }
}

/** Envoie un fichier sans le garder en mémoire : il traverse le serveur morceau par morceau. */
export async function upload(stream, type, name, flag) {
  const extension = Object.hasOwn(EXTENSIONS, type) && EXTENSIONS[type]
  if (!extension) throw new Refusal(415, 'type')
  const folder = await folderOf(flag)
  const label = `${name.replace(/\.[^.]*$/, '').normalize('NFD').replace(/[^\w -]/g, '').trim().slice(0, 80) || 'media'}.${extension}`
  const edge = `portfolio-${crypto.randomUUID()}`
  async function* parts() {
    yield Buffer.from(`--${edge}\r\nContent-Disposition: form-data; name="file"; filename="${label}"\r\nContent-Type: ${type}\r\n\r\n`)
    let size = 0
    for await (const part of stream) {
      size += part.length
      if (size > MAX_FILE) throw new Error('size')
      yield part
    }
    yield Buffer.from(`\r\n--${edge}--\r\n`)
  }
  const { files } = await zipline('/upload', {
    method: 'POST',
    body: parts(),
    headers: {
      'Content-Type': `multipart/form-data; boundary=${edge}`,
      'x-zipline-folder': folder,
      'x-zipline-format': 'random',
      'x-zipline-original-name': 'true',
      'x-zipline-deletes-at': 'never', // un média du site ne doit jamais expirer
      ...(['image/jpeg', 'image/png'].includes(type) && { 'x-zipline-image-compression-type': 'webp', 'x-zipline-image-compression-percent': '85' }),
    },
  })
  return { id: files[0].id, url: `${home}/raw/${encodeURIComponent(files[0].name)}` }
}

/** Après l'enregistrement d'un projet : ses fichiers rejoignent le dossier de son premier flag. Ceux de la corbeille y restent. */
export async function tidy(names, flag) {
  const files = (await library()).filter((file) => names.includes(file.name) && !file.trash)
  if (!files.length) return
  const folder = await folderOf(flag)
  const moving = files.filter((file) => file.folderId !== folder)
  if (moving.length) await move(moving, folder)
}

export const discard = async (id) => {
  const file = await find(id)
  if (!file.trash) await move([file], await folderNamed(TRASH))
}

export const restore = async (id, flag) => {
  const file = await find(id, true)
  await move([file], await folderOf(flag))
}

/** Sans retour, et seulement depuis la corbeille. */
export const erase = async (id) => {
  const file = await find(id, true)
  await zipline(`/user/files/${encodeURIComponent(file.id)}`, { method: 'DELETE' })
}
