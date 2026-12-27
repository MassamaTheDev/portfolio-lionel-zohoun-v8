import assert from 'node:assert/strict'
import { mkdtemp, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, test } from 'node:test'

const file = join(await mkdtemp(join(tmpdir(), 'portfolio-')), 'messages.jsonl')
process.env.MESSAGES_FILE = file
delete process.env.SMTP_PASS
const { check, server } = await import('./index.mjs')

let url
before(() => new Promise((ok) => server.listen(0, () => { url = `http://localhost:${server.address().port}/api/contact`; ok() })))
after(() => server.close())

const good = { name: 'Awa Dossou', email: 'awa@studio.fr', message: 'Bonjour, un projet à vous confier.', website: '' }
let visitor = 0
const post = (body, headers = {}) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': `10.0.0.${++visitor}`, ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) })
const lines = async () => (await readFile(file, 'utf8').catch(() => '')).split('\n').filter(Boolean).map((x) => JSON.parse(x))

test('un message correct est enregistré, sans le champ piège', async () => {
  assert.equal((await post(good)).status, 201)
  const [entry] = await lines()
  assert.equal(entry.email, good.email)
  assert.equal('website' in entry, false)
})

test('les champs invalides sont refusés', async () => {
  for (const wrong of [{ name: '' }, { email: 'pas-un-email' }, { email: 'a@b.fr, autre@b.fr' }, { message: 'court' }, { message: 'x'.repeat(4001) }, { name: 'A\r\nBcc: autre@b.fr' }, { message: ['tableau'] }]) assert.equal(check({ ...good, ...wrong }), null, JSON.stringify(wrong).slice(0, 60))
  assert.equal((await post({ ...good, email: 'x' })).status, 422)
  assert.equal((await post('pas du json')).status, 422)
  assert.equal((await post('null')).status, 422)
})

test('un robot qui remplit le champ piège croit avoir réussi, rien n\'est enregistré', async () => {
  const count = (await lines()).length
  assert.equal((await post({ ...good, website: 'spam' })).status, 201)
  assert.equal((await lines()).length, count)
})

test('un autre site, un autre format, un envoi énorme et une lecture sont refusés', async () => {
  assert.equal((await post(good, { Origin: 'https://ailleurs.example' })).status, 403)
  assert.equal((await post(good, { 'Content-Type': 'text/plain' })).status, 415)
  assert.equal((await post({ ...good, message: 'x'.repeat(30_000) })).status, 413)
  assert.equal((await fetch(url)).status, 405)
})

test('le sixième message en dix minutes est refusé, sans bloquer les autres visiteurs', async () => {
  // Le visiteur écrit ce qu'il veut au début de la liste ; seule la dernière adresse compte.
  for (let i = 0; i < 5; i++) assert.equal((await post(good, { 'X-Forwarded-For': `faux-${i}, 9.9.9.9` })).status, 201)
  assert.equal((await post(good, { 'X-Forwarded-For': 'encore-faux, 9.9.9.9' })).status, 429)
  assert.equal((await post(good, { 'X-Forwarded-For': '8.8.8.8' })).status, 201)
})
