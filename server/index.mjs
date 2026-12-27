// Le serveur du portfolio : il donne les pages du site et reçoit le formulaire de contact.
import { appendFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { fileURLToPath } from 'node:url'
import nodemailer from 'nodemailer'
import sirv from 'sirv'

// Réglé pour Gmail : il ne manque que SMTP_PASS, un « mot de passe d'application » Google, à écrire seulement dans Coolify.
const { PORT = 3000, MESSAGES_FILE = 'messages.jsonl', SMTP_HOST = 'smtp.gmail.com', SMTP_PORT = 465, SMTP_USER = 'lioneldzohoun@gmail.com', SMTP_PASS, CONTACT_TO = SMTP_USER } = process.env
// Google affiche ce mot de passe en quatre groupes : les espaces ne comptent pas.
const password = SMTP_HOST === 'smtp.gmail.com' ? SMTP_PASS?.replace(/\s/g, '') : SMTP_PASS

const MAX_BODY = 20_000 // octets : le formulaire le plus long tient largement dedans
const LIMIT = 5 // messages par visiteur...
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

async function contact(req, res) {
  const answer = (status, error) => {
    res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...(status === 413 && { Connection: 'close' }) })
    res.end(JSON.stringify(error ? { error } : { ok: true }))
  }
  if (req.method !== 'POST') return answer(405, 'method')
  // Seules nos pages peuvent écrire : un autre site ne peut pas envoyer de formulaire à la place du visiteur.
  const origin = req.headers.origin
  if (origin && URL.parse(origin)?.host !== req.headers.host) return answer(403, 'origin')
  if (!req.headers['content-type']?.startsWith('application/json')) return answer(415, 'type')
  if (Number(req.headers['content-length']) > MAX_BODY) return answer(413, 'size')
  const body = await read(req)
  if (body?.website) return answer(201) // Champ piège rempli : un robot. On répond comme si tout allait bien.
  const entry = check(body)
  if (!entry) return answer(422, 'fields')
  // Derrière Coolify, la dernière adresse de la liste est celle vue par le proxy, donc la seule fiable.
  if (tooMany(req.headers['x-forwarded-for']?.split(',').at(-1).trim() || req.socket.remoteAddress)) return answer(429, 'rate')
  // D'abord enregistrer, ensuite envoyer : si l'e-mail échoue, le message n'est pas perdu.
  if (await save(entry)) {
    answer(201)
    await send(entry)
  } else if (await send(entry)) answer(201)
  else answer(500, 'server')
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
  if (path === '/api/contact') return void contact(req, res).catch((error) => { console.error(error); if (!res.headersSent) res.writeHead(500); res.end() })
  if (path === '/api/sante') return void res.end('ok')
  pages(req, res)
})

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  server.listen(Number(PORT), () => console.log(`Portfolio sur le port ${PORT}`))
  // Au démarrage, on essaie la connexion à la boîte mail : une erreur se voit dans le journal, pas au premier message perdu.
  if (mailer) void attempt('Connexion à la boîte mail refusée :', mailer.verify()).then((ok) => ok && console.log(`E-mails prêts : les messages arrivent sur ${CONTACT_TO}`))
  // Coolify demande l'arrêt à chaque mise à jour : on termine les réponses en cours.
  process.on('SIGTERM', () => server.close(() => process.exit(0)))
}
