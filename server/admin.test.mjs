import assert from 'node:assert/strict'
import { mkdtemp, readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, test } from 'node:test'

const file = join(await mkdtemp(join(tmpdir(), 'portfolio-')), 'admin.json')
const seen = []
let accepts = true
// Un faux GitHub : il note ce qu'il reçoit.
const github = createServer(async (req, res) => {
  let body = ''
  for await (const part of req) body += part
  seen.push({ method: req.method, url: req.url, token: req.headers.authorization, body })
  res.writeHead(accepts ? 200 : 401, { 'Content-Type': 'application/json' }).end('{"login":"test"}')
})
await new Promise((ok) => github.listen(0, ok))
Object.assign(process.env, { ADMIN_FILE: file, GITHUB_TOKEN: 'vrai-jeton', GITHUB_API: `http://localhost:${github.address().port}` })
delete process.env.SMTP_PASS
const { createReset } = await import('./admin.mjs')
const { server } = await import('./index.mjs')

let url
before(() => new Promise((ok) => server.listen(0, () => { url = `http://localhost:${server.address().port}`; ok() })))
after(() => { server.close(); github.close() })

let visitor = 0
const post = async (action, body, ip = `10.1.0.${++visitor}`) => {
  const answer = await fetch(`${url}/api/admin/${action}`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': ip }, body: JSON.stringify(body) })
  return { status: answer.status, ...(await answer.json()) }
}
const cms = (path, token, init) => fetch(url + path, { ...init, headers: { Authorization: `token ${token}` } })
const first = 'premier mot de passe'
const second = 'second mot de passe'

test('sans mot de passe choisi, personne n\'entre', async () => {
  assert.equal((await post('connexion', { password: '' })).status, 401)
  assert.equal((await post('connexion', {})).status, 401)
  for (const token of ['', 'undefined', 'session.9999999999999.', 'session.9999999999999.00']) assert.equal((await cms('/api/v3/user', token)).status, 401)
  assert.equal(seen.length, 0)
})

test('un lien de récupération choisit le mot de passe, une seule fois', async () => {
  const reset = await createReset()
  assert.equal((await post('nouveau', { reset: `${reset}0`, next: first })).status, 401)
  assert.equal((await post('nouveau', { reset, next: 'court' })).status, 422)
  assert.equal((await cms('/api/v3/user', reset)).status, 401, 'un lien n\'est pas une session')
  assert.equal((await post('nouveau', { reset, next: first })).status, 200)
  assert.equal((await post('nouveau', { reset, next: second })).status, 401)
  assert.equal((await readFile(file, 'utf8')).includes(first), false)
})

test('la session ouvre GitHub sans jamais montrer le vrai jeton', async () => {
  assert.equal((await post('connexion', { password: 'mauvais mot de passe' })).status, 401)
  const { token } = await post('connexion', { password: first })
  assert.equal(token.includes('vrai-jeton'), false)
  assert.equal((await cms('/api/graphql', token, { method: 'POST', body: '{"query":"x"}' })).status, 200)
  assert.deepEqual(seen.at(-1), { method: 'POST', url: '/graphql', token: 'Bearer vrai-jeton', body: '{"query":"x"}' })
  await cms('/api/v3/repos/a/b/branches?page=2', token)
  assert.equal(seen.at(-1).url, '/repos/a/b/branches?page=2')
})

test('changer de mot de passe demande l\'ancien et ferme les sessions ouvertes', async () => {
  const { token } = await post('connexion', { password: first })
  assert.equal((await post('changer', { password: second, next: second })).status, 401)
  assert.equal((await post('changer', { password: first, next: second })).status, 200)
  assert.equal((await cms('/api/admin/session', token)).status, 401)
  assert.equal((await post('connexion', { password: first })).status, 401)
  assert.equal((await post('connexion', { password: second })).status, 200)
})

test('un jeton GitHub expiré est signalé, sans fermer la session', async () => {
  const { token } = await post('connexion', { password: second })
  accepts = false
  assert.equal((await post('connexion', { password: second })).error, 'github')
  assert.equal((await cms('/api/v3/user', token)).status, 502)
  accepts = true
})

test('les essais sont limités, et la récupération sans mail le dit', async () => {
  for (let i = 0; i < 5; i++) assert.equal((await post('connexion', { password: 'x' }, '7.7.7.7')).status, 401)
  assert.equal((await post('connexion', { password: second }, '7.7.7.7')).status, 429)
  assert.equal((await post('oubli', {})).error, 'mail')
})
