// Le serveur du portfolio : il donne les pages du site et reçoit le formulaire de contact.
import { appendFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { fileURLToPath } from 'node:url'
import nodemailer from 'nodemailer'
import sirv from 'sirv'
import { acceptable, createReset, githubReady, isReset, isSession, login, setPassword, toGithub } from './admin.mjs'
import * as medias from './medias.mjs'

// Réglé pour Gmail : il ne manque que SMTP_PASS, un « mot de passe d'application » Google, à écrire seulement dans Coolify.
const { PORT = 3000, MESSAGES_FILE = 'messages.jsonl', SMTP_HOST = 'smtp.gmail.com', SMTP_PORT = 465, SMTP_USER = 'lioneldzohoun@gmail.com', SMTP_PASS, CONTACT_TO = SMTP_USER, ADMIN_EMAIL = CONTACT_TO, SITE_URL } = process.env
// Google affiche ce mot de passe en quatre groupes : les espaces ne comptent pas.
const password = SMTP_HOST === 'smtp.gmail.com' ? SMTP_PASS?.replace(/\s/g, '') : SMTP_PASS

const MAX_BODY = 20_000 // octets : le formulaire le plus long tient largement dedans
const LIMIT = 5 // messages, ou essais de mot de passe, par visiteur...
const WINDOW = 10 * 60_000 // ...toutes les dix minutes

/** Vérifie ce qui arrive : le navigateur peut être contourné, on ne lui fait donc pas confiance. */
export function check(body) {
  if (!body || typeof body !== 'object') return null
  const read = (key, min, max) => {
    const value = typeof body[key] === 'string' ? body[key].trim() : ''
    return value.length >= min && value.length <= max ? value : null
  }
  const name = read('name', 1, 80)
  const email = read('email', 5, 120)
  const message = read('message', 10, 4000)
  if (!name || !email || !message || /[\r\n]/.test(name) || !/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(email)) return null
  return { name, email, message }
}

const seen = new Map() // adresse du visiteur -> heures de ses derniers messages
// shortcut: compteur en mémoire, remis à zéro au redémarrage et propre à une seule instance ; passer à Redis s'il y en a plusieurs.
function tooMany(ip, now = Date.now()) {
  for (const [key, times] of seen) if (now - times.at(-1) > WINDOW) seen.delete(key)
  const recent = (seen.get(ip) ?? []).filter((time) => now - time < WINDOW)
  if (recent.length >= LIMIT) return true
  seen.set(ip, [...recent, now])
  return false
}

const read = async (req) => {
  const parts = []
  let size = 0
  for await (const part of req) {
    size += part.length
    if (size > MAX_BODY) return null
    parts.push(part)
  }
  try {
    return JSON.parse(Buffer.concat(parts).toString('utf8'))
  } catch {
    return null
  }
}

const mailer = password
  ? nodemailer.createTransport({ host: SMTP_HOST, port: Number(SMTP_PORT), secure: Number(SMTP_PORT) === 465, requireTLS: true, auth: { user: SMTP_USER, pass: password }, connectionTimeout: 10_000, socketTimeout: 15_000 })
  : null
if (!mailer) console.warn('SMTP_PASS absent : les messages sont seulement enregistrés dans', MESSAGES_FILE)

/** Vrai si l'opération a réussi ; sinon l'erreur va dans le journal, jamais au visiteur. */
const attempt = (label, work) => work.then(() => true, (error) => { console.error(label, error); return false })

const save = (entry) => attempt('Enregistrement impossible :', appendFile(MESSAGES_FILE, `${JSON.stringify({ date: new Date().toISOString(), ...entry })}\n`, { mode: 0o600 }))
const send = ({ name, email, message }) =>
  mailer
    ? attempt('E-mail non envoyé :', mailer.sendMail({ from: { name: 'Portfolio', address: SMTP_USER }, to: CONTACT_TO, replyTo: { name, address: email }, subject: `Portfolio : message de ${name}`, text: `${message}\n\n${name}\n${email}` }))
    : Promise.resolve(false)

// Derrière Coolify, la dernière adresse de la liste est celle vue par le proxy, donc la seule fiable.
const visitor = (req) => req.headers['x-forwarded-for']?.split(',').at(-1).trim() || req.socket.remoteAddress

const answerTo = (res) => (status, error, data) => {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...(status === 413 && { Connection: 'close' }) })
  res.end(JSON.stringify(error ? { error } : { ok: true, ...data }))
}

// Seules nos pages peuvent écrire : un autre site ne peut pas envoyer de formulaire à la place du visiteur.
const foreign = ({ headers }) => Boolean(headers.origin) && URL.parse(headers.origin)?.host !== headers.host

/** Ce qui rend une demande irrecevable avant même de la lire : [code, raison], ou rien. */
function refused(req) {
  if (req.method !== 'POST') return [405, 'method']
  if (foreign(req)) return [403, 'origin']
  if (!req.headers['content-type']?.startsWith('application/json')) return [415, 'type']
  if (Number(req.headers['content-length']) > MAX_BODY) return [413, 'size']
}

async function contact(req, res) {
  const answer = answerTo(res)
  const refusal = refused(req)
  if (refusal) return answer(...refusal)
  const body = await read(req)
  if (body?.website) return answer(201) // Champ piège rempli : un robot. On répond comme si tout allait bien.
  const entry = check(body)
  if (!entry) return answer(422, 'fields')
  if (tooMany(visitor(req))) return answer(429, 'rate')
  // D'abord enregistrer, ensuite envoyer : si l'e-mail échoue, le message n'est pas perdu.
  if (await save(entry)) {
    answer(201)
    await send(entry)
  } else if (await send(entry)) answer(201)
  else answer(500, 'server')
}

const session = (req) => isSession(req.headers.authorization?.split(' ')[1])

/** Le mot de passe du back-office. Une réussite donne une session, que le CMS présente ensuite à la place d'un jeton GitHub. */
async function admin(req, res, action) {
  const answer = answerTo(res)
  if (action === 'session') return (await session(req)) ? answer(200) : answer(401, 'session')
  const refusal = refused(req)
  if (refusal) return answer(...refusal)
  if (!['connexion', 'changer', 'oubli', 'nouveau'].includes(action)) return answer(404, 'action')
  if (tooMany(`${action} ${visitor(req)}`)) return answer(429, 'rate')
  const body = (await read(req)) ?? {}

  if (action === 'oubli') {
    // L'adresse du lien vient du réglage, jamais de la demande : sinon un tiers pourrait la détourner.
    if (!mailer || !SITE_URL) {
      console.error('Récupération impossible : SMTP_PASS et SITE_URL doivent être disponibles au runtime.')
      return answer(503, 'mail')
    }
    let reset
    try {
      reset = await createReset()
    } catch (error) {
      console.error('Récupération impossible, le dossier /data manque ou refuse l\'écriture :', error)
      return answer(503, 'stockage')
    }
    const link = `${SITE_URL.replace(/\/$/, '')}/admin/compte/#jeton=${reset}`
    const sent = await attempt('Lien de récupération non envoyé :', mailer.sendMail({ from: { name: 'Portfolio', address: SMTP_USER }, to: ADMIN_EMAIL, subject: 'Back-office : choisir un nouveau mot de passe', text: `Pour choisir un nouveau mot de passe, ouvre ce lien dans les 30 minutes :\n\n${link}\n\nTu n'as rien demandé ? Ignore ce message, ton mot de passe ne change pas.` }))
    return sent ? answer(200) : answer(503, 'mail')
  }

  if (action === 'connexion') {
    const token = await login(body.password)
    if (!token) return answer(401, 'password')
    return (await githubReady()) ? answer(200, null, { token }) : answer(503, 'github')
  }

  if (!acceptable(body.next)) return answer(422, 'weak')
  if (action === 'changer' && !(await login(body.password))) return answer(401, 'password')
  if (action === 'nouveau' && !(await isReset(body.reset))) return answer(401, 'link')
  await setPassword(body.next)
  answer(200)
}

/** Les médias du back-office, rangés sur Zipline. */
async function library(req, res, action) {
  const answer = answerTo(res)
  if (!(await session(req))) return answer(401, 'session')
  try {
    if (!action && req.method === 'GET') return answer(200, null, await medias.list())
    if (action === 'envoyer') {
      if (req.method !== 'POST') return answer(405, 'method')
      if (foreign(req)) return answer(403, 'origin')
      if (Number(req.headers['content-length']) > medias.MAX_FILE) return answer(413, 'size')
      const asked = new URL(req.url, 'http://local').searchParams
      return answer(201, null, await medias.upload(req, req.headers['content-type'], asked.get('nom') ?? '', asked.get('flag')))
    }
    const refusal = refused(req)
    if (refusal) return answer(...refusal)
    const { id, flag, files } = (await read(req)) ?? {}
    if (action === 'ranger' && Array.isArray(files)) await medias.tidy(files, flag)
    else if (action === 'corbeille') await medias.discard(id)
    else if (action === 'restaurer') await medias.restore(id, flag)
    else if (action === 'supprimer') await medias.erase(id)
    else return answer(404, 'action')
    answer(200)
  } catch (error) {
    if (!(error instanceof medias.Refusal)) throw error
    console.error('Médias :', error.message)
    answer(...error.answer)
  }
}

/** Le CMS parle à GitHub par ici : sans session valable, rien ne passe. */
async function cms(req, res, path) {
  if (!(await session(req))) return answerTo(res)(401, 'session')
  await toGithub(req, res, path)
}

const pages = sirv(fileURLToPath(new URL('../dist', import.meta.url)), {
  etag: true,
  setHeaders: (res, path) => {
    // Les fichiers d'/assets portent une empreinte dans leur nom : le navigateur peut les garder un an.
    res.setHeader('Cache-Control', path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache')
  },
  onNoMatch: (_, res) => {
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' })
    res.end('<!doctype html><html lang="fr"><title>Page introuvable</title><p>Cette page n\'existe pas. <a href="/">Retour au portfolio</a></p></html>')
  },
})

export const server = createServer((req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('X-Frame-Options', 'SAMEORIGIN')
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
  const path = req.url.split('?')[0]
  const run = (work) => void work.catch((error) => { console.error(error); if (!res.headersSent) res.writeHead(500); res.end() })
  if (path === '/api/contact') return run(contact(req, res))
  if (path === '/api/admin/medias' || path.startsWith('/api/admin/medias/')) return run(library(req, res, path.slice('/api/admin/medias/'.length)))
  if (path.startsWith('/api/admin/')) return run(admin(req, res, path.slice('/api/admin/'.length)))
  if (path === '/api/graphql') return run(cms(req, res, '/graphql'))
  if (path.startsWith('/api/v3/')) return run(cms(req, res, req.url.slice('/api/v3'.length)))
  if (path === '/api/sante') return void res.end('ok')
  // Le CMS croit que GitHub est à notre adresse : ses liens « voir sur GitHub » repartent d'ici.
  if (path.startsWith('/MassamaTheDev/')) return void res.writeHead(302, { Location: `https://github.com${req.url}` }).end()
  pages(req, res)
})
// Une vidéo sur une connexion lente dépasse les cinq minutes que Node accorde par défaut.
server.requestTimeout = 30 * 60_000

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  server.listen(Number(PORT), () => console.log(`Portfolio sur le port ${PORT}`))
  // Au démarrage, on essaie la connexion à la boîte mail : une erreur se voit dans le journal, pas au premier message perdu.
  if (mailer) void attempt('Connexion à la boîte mail refusée :', mailer.verify()).then((ok) => ok && console.log(`E-mails prêts : les messages arrivent sur ${CONTACT_TO}`))
  // Coolify demande l'arrêt à chaque mise à jour : on termine les réponses en cours.
  process.on('SIGTERM', () => server.close(() => process.exit(0)))
}
