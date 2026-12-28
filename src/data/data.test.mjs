// Vérifie que les contenus se répondent : flags, tags, dossiers et visuels. Lancé par `npm test`.
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import test from 'node:test'

const here = new URL('./', import.meta.url)
const read = (path) => JSON.parse(readFileSync(new URL(path, here), 'utf8'))
const all = (folder) => readdirSync(new URL(folder, here)).map((file) => read(`${folder}${file}`))
const { flags, types, tags } = read('classement.json')
const projects = all('projets/')
const known = (list, id) => list.some((x) => x.id === id)

test('chaque flag et chaque tag coché existe', () => {
  for (const p of projects) {
    for (const id of p.flags ?? []) assert(known(flags, id), `${p.title} : flag « ${id} » inconnu`)
    for (const id of p.tags ?? []) assert(known(tags, id), `${p.title} : tag « ${id} » inconnu`)
  }
})

test('chaque flag range ses projets dans un sous-dossier de Documents', () => {
  for (const { flags: ids = [] } of types) for (const id of ids) assert(known(flags, id), `flag « ${id} » inconnu`)
  for (const { id } of flags) assert(types.some((type) => type.flags?.includes(id)), `« ${id} » n'est dans aucun sous-dossier`)
})

test('chaque projet a un dossier et des visuels qui existent', () => {
  const folders = all('dossiers/').map((folder) => folder.title)
  for (const p of projects) {
    if (p.folder) assert(folders.includes(p.folder), `${p.title} : dossier « ${p.folder} » inconnu`)
    for (const { image } of p.previews) assert(/^https?:/.test(image) || existsSync(new URL(`../..${image}`, here)), `${p.title} : ${image} manque`)
  }
})
