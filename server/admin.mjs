// Le mot de passe du back-office : connexion, changement, récupération, et passage vers GitHub avec le jeton gardé ici.
import { createHmac, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { readFile, rename, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { promisify } from 'node:util'

const { MESSAGES_FILE = 'messages.jsonl', ADMIN_FILE = join(dirname(MESSAGES_FILE), 'admin.json'), GITHUB_TOKEN, GITHUB_API = 'https://api.github.com' } = process.env
const SESSION = 7 * 24 * 60 * 60_000 // sept jours
const RESET = 30 * 60_000 // trente minutes

const derive = promisify(scrypt)
const hash = async (password, salt) => (await derive(password, salt, 64)).toString('hex')
const same = (a, b) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b))

/** Longueur acceptée pour un nouveau mot de passe. */
export const acceptable = (password) => typeof password === 'string' && password.length >= 12 && password.length <= 200

// Relu à chaque fois : pendant une mise à jour, deux serveurs partagent ce fichier.
const load = async () => {
  try {
    return JSON.parse(await readFile(ADMIN_FILE, 'utf8'))
  } catch (error) {
    if (error.code === 'ENOENT') return null
    throw error
  }
}
// D'abord à côté, puis à la place : une coupure ne laisse jamais un fichier à moitié écrit.
const store = async (state) => {
  const draft = `${ADMIN_FILE}.${randomBytes(4).toString('hex')}`
  await writeFile(draft, JSON.stringify(state), { mode: 0o600 })
  await rename(draft, ADMIN_FILE)
  return state
}

const sign = (key, kind, end) => `${kind}.${end}.${createHmac('sha256', key).update(`${kind}.${end}`).digest('hex')}`
const signed = (state, kind, token) => {
  const end = typeof token === 'string' ? Number(token.split('.')[1]) : 0
  return Boolean(state) && end > Date.now() && same(token, sign(state.key, kind, end))
}
const open = (state) => sign(state.key, 'session', Date.now() + SESSION)

/** Une session si le mot de passe est bon, sinon null. */
export async function login(password) {
  const state = await load()
  if (!state?.hash || typeof password !== 'string' || password.length > 200) return null
  return same(await hash(password, state.salt), state.hash) ? open(state) : null
}

/** La clé change avec le mot de passe : toutes les sessions et tous les liens de récupération tombent. */
export async function setPassword(password) {
  const salt = randomBytes(16).toString('hex')
  return open(await store({ key: randomBytes(32).toString('hex'), salt, hash: await hash(password, salt) }))
}

export const isSession = async (token) => signed(await load(), 'session', token)
export const isReset = async (token) => signed(await load(), 'reset', token)
/** Sert aussi à choisir le tout premier mot de passe. */
export const createReset = async () => sign(((await load()) ?? (await store({ key: randomBytes(32).toString('hex') }))).key, 'reset', Date.now() + RESET)

const github = (path, init = {}) => fetch(GITHUB_API + path, { ...init, headers: { 'User-Agent': 'portfolio', ...init.headers, Authorization: `Bearer ${GITHUB_TOKEN}` } })

/** Vrai si GitHub accepte encore notre jeton : ces jetons expirent. */
export const githubReady = async () => Boolean(GITHUB_TOKEN) && (await github('/user')).ok

/** Les flags, les projets et les photos tels qu'ils sont sur GitHub : à jour même avant la reconstruction du site. */
export async function savedContent() {
  const answer = await github('/graphql', {
    method: 'POST',
    signal: AbortSignal.timeout(20_000),
    body: JSON.stringify({ query: `{ repository(owner: "MassamaTheDev", name: "portfolio-lionel-zohoun-v8") {
      sorting: object(expression: "main:src/data/classement.json") { ... on Blob { text } }
      photos: object(expression: "main:src/data/photos.json") { ... on Blob { text } }
      projects: object(expression: "main:src/data/projets") { ... on Tree { entries { object { ... on Blob { text } } } } }
    } }` }),
  })
  if (!answer.ok) throw new Error(`GitHub a répondu ${answer.status}`)
  const { sorting, photos, projects } = (await answer.json()).data.repository
  return { flags: JSON.parse(sorting.text).flags ?? [], photos: JSON.parse(photos.text).photos ?? [], projects: projects.entries.map(({ object }) => JSON.parse(object.text)) }
}

/** Transmet une demande du back-office à GitHub, en remplaçant la session par le vrai jeton. */
export async function toGithub(req, res, path) {
  const headers = {}
  for (const name of ['accept', 'content-type']) if (req.headers[name]) headers[name] = req.headers[name]
  const answer = await github(path, { method: req.method, headers, ...(!['GET', 'HEAD'].includes(req.method) && { body: req, duplex: 'half' }) })
  const kept = { 'Cache-Control': 'no-store' }
  for (const name of ['content-type', 'link', 'retry-after', 'x-ratelimit-remaining']) if (answer.headers.has(name)) kept[name] = answer.headers.get(name)
  // 401 veut dire « session finie » pour le back-office : un jeton GitHub refusé est une autre panne.
  res.writeHead(answer.status === 401 ? 502 : answer.status, kept)
  if (answer.body) await pipeline(Readable.fromWeb(answer.body), res)
  else res.end()
}
