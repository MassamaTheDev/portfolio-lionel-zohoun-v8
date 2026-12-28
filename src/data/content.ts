import home from './accueil.json'
import me from './apropos.json'
import sorting from './classement.json'
import reach from './contact.json'
import { clean } from '@/utils/clean'
import { isVideo } from '@/utils/media'
import bin from './corbeille.json'
import tunes from './musique.json'
import noteData from './notes.json'
import toolData from './outils.json'
import photoData from './photos.json'
import siteData from './site.json'
import type { Text } from '@/context/LangContext'

// Tous les textes et les images viennent de src/data/, que le back-office (/admin) écrit. Ici, on les met seulement en forme.
const l = (fr: string, en: string): Text => ({ fr, en })

const iconFiles = import.meta.glob<string>('/src/assets/icons/*', { eager: true, import: 'default' })

export const icon = (name: string) => iconFiles[`/src/assets/icons/${name}.webp`]

const photoFiles = import.meta.glob<string>('/src/assets/photos/**/*', { eager: true, import: 'default' })

// L'aperçu en un seul fichier n'embarque pas de miniatures : il réutilise les grands visuels. Une vidéo n'a pas de miniature non plus.
const miniFiles = import.meta.glob<string>(['/src/assets/photos/**/*', '!**/*.{mp4,webm,mov}'], { eager: true, import: 'default', query: { w: '640', withoutEnlargement: '', format: 'webp' } })

// Les images Zipline, copiées avant le build par scripts/medias.mjs. Aussi larges que celles du dépôt : 2000 px au plus.
const copiedFiles = import.meta.glob<string>('/src/assets/zipline/*', { eager: true, import: 'default', query: { w: '2000', withoutEnlargement: '', format: 'webp' } })
const copiedMinis = import.meta.glob<string>('/src/assets/zipline/*', { eager: true, import: 'default', query: { w: '640', withoutEnlargement: '', format: 'webp' } })

const media = (path = '') => photoFiles[path] ?? iconFiles[path]

/** L'aperçu en un seul fichier, celui que l'on valide avant la mise en ligne. */
export const isPreview = import.meta.env.MODE === 'apercu'

/** La version simple a sa propre page, ouverte dans un nouvel onglet. L'aperçu, lui, tient dans un seul fichier. */
export const simpleLink = isPreview ? { href: '#simple' } : { href: '/simple/', target: '_blank' }

const thumbFiles = isPreview ? photoFiles : miniFiles

/** focus : le point à garder visible quand le visuel est recadré, par exemple '42% 50%'. */
type Saved = { image: string; alt: Text; focus?: string }

const toShot = ({ image = '', alt, focus }: Saved) => {
  const copied = `/src/assets/zipline/${image.split('/').at(-1)}`
  const remote = image.startsWith('http')
  // Une vidéo Zipline se lit à son adresse ; une image Zipline disparue n'a pas de copie, et son visuel est écarté.
  const src = !remote ? photoFiles[image] : isVideo(image) ? image : copiedFiles[copied]
  const thumb = remote ? copiedMinis[copied] : thumbFiles[image]
  return { src, thumb: thumb ?? src, alt: alt ?? '', focus }
}

export type Shot = ReturnType<typeof toShot>

const reached = clean<{ email: string; phone: string; city: string; cv: string; portfolio: string; drive: string; projects: string; links?: { name: string; label?: Text; href: string; image?: string }[] }>(reach)

export const contact = { ...reached, phoneHref: `tel:${reached.phone.replace(/[^+\d]/g, '')}` }

/** icon : le nom du logo dessiné au trait, s'il existe ; image : le logo en couleurs. */
export const links = (reached.links ?? []).map((x) => ({ ...x, label: x.label ?? x.name, url: x.href.replace(/^https?:\/\/(www\.)?|\/(_profile\/)?$/g, ''), icon: x.name.toLowerCase(), image: media(x.image) }))

/** 'about' s'ouvre en plein écran, 'projet' depuis un dossier, les autres dans une fenêtre. */
export type AppId = 'about' | 'contact' | 'finder' | 'projet' | 'notes' | 'apps' | 'photos' | 'safari' | 'trash' | 'readme' | 'site' | 'help'

export const dock: { app: AppId; label: Text; icon: string }[][] = [
  [
    { app: 'about', label: l('À propos', 'About me'), icon: 'about' },
    { app: 'notes', label: 'Notes', icon: 'notes' },
    { app: 'apps', label: 'Apps', icon: 'apps' },
    { app: 'finder', label: 'Finder', icon: 'finder' },
    { app: 'photos', label: 'Photos', icon: 'photos' },
  ],
  [
    { app: 'contact', label: 'Contact', icon: 'contacts' },
    { app: 'safari', label: l('Liens', 'Links'), icon: 'safari' },
    { app: 'trash', label: l('Corbeille', 'Trash'), icon: 'trash' },
  ],
]

/** Le nom d'une application, pour l'historique. */
export const appName = (id: AppId): Text =>
  dock.flat().find((item) => item.app === id)?.label ?? { readme: 'read me.txt', site: l('À propos de ce site', 'About this site'), help: l('Dépannage', 'Troubleshooting') }[id as string] ?? id

type Listed = { visible?: boolean; order?: number }

/** Les fiches d'un dossier de src/data/, dans l'ordre du back-office et sans celles que l'on a masquées. */
const shown = <T extends Listed>(files: Record<string, unknown>) =>
  Object.values(files).map((file) => clean<T>(file)).filter((x) => x.visible !== false).sort((a, b) => (a.order ?? Infinity) - (b.order ?? Infinity))

const folderFiles = import.meta.glob<Listed & { title: string }>('./dossiers/*.json', { eager: true, import: 'default' })

// Masquer un dossier masque aussi les projets qu'il contient.
const hidden = Object.values(folderFiles).filter((f) => f.visible === false).map((f) => f.title)

type Flag = { id: string; label: Text }

type SavedProject = Listed & {
  title: string
  /** Le dossier du client ; aucun : c'est un fichier seul. */
  folder?: string
  desk?: boolean
  /** Ses flags disent ce qu'il est (Logo design...) et le rangent dans Documents ; ses tags disent comment il a été fait. Voir classement.json. */
  flags?: string[]
  tags?: string[]
  link?: string
  sentence?: Text
  client?: Text
  role?: Text
  year?: string
  stack?: string[]
  message?: Text
  /** Un croquis ou un wireframe, montré dans « L'approche ». */
  draft?: Saved
  challenge?: Text
  solution?: Text
  outcome?: Text
  figures?: { figure: string; label: Text }[]
  credits?: Text
  previews?: Saved[]
}

export type Project = Omit<SavedProject, 'previews' | 'link' | 'draft' | 'flags'> & { previews: Shot[]; link: string; draft?: Shot; flags: Flag[] }

/** flags : ce qu'est un projet. types : les sous-dossiers de Documents, chacun réunit les projets qui portent ses flags. tags : le contexte (freelance...). */
export const { flags = [], types = [], tags = [] } = clean<{ flags?: Flag[]; types?: (Flag & { flags?: string[] })[]; tags?: Flag[] }>(sorting)

// Un visuel supprimé de la médiathèque, ou un projet resté sans visuel, ne doit pas casser le site.
export const projects: Project[] = shown<SavedProject>(import.meta.glob('./projets/*.json', { eager: true, import: 'default' }))
  .map((p) => ({
    ...p,
    link: p.link ?? contact.projects,
    // Dans l'ordre où ils sont cochés : le premier s'affiche en jaune.
    flags: (p.flags ?? []).flatMap((id) => flags.find((flag) => flag.id === id) ?? []),
    draft: p.draft?.image ? toShot(p.draft) : undefined,
    previews: (p.previews ?? []).map(toShot).filter((shot) => shot.src),
  }))
  .filter((p) => p.previews.length && !hidden.includes(p.folder ?? ''))

type SavedFolder = Listed & { title: string; desk?: boolean; year?: string }

export type Folder = SavedFolder & { projects: Project[]; previews: Shot[] }

/** Ce que l'on trouve sur le bureau et dans Documents : le dossier d'un client, ou un projet seul. */
export type Item = Folder | Project

export const isFolder = (item: Item): item is Folder => 'projects' in item

const filled: Folder[] = shown<SavedFolder>(folderFiles).map((f) => {
  const inside = projects.filter((p) => p.folder === f.title)
  return { ...f, projects: inside, previews: inside.map((p) => p.previews[0]) }
})

export const folders = filled.filter((f) => f.projects.length > 1)

export const items: Item[] = [
  ...folders,
  // Un client avec un seul projet n'a pas besoin de dossier : le fichier prend sa place, y compris sur le bureau.
  ...filled.filter((f) => f.projects.length === 1).map(({ desk, projects: [only] }) => ({ ...only, desk: only.desk || desk })),
  ...projects.filter((p) => !filled.some((f) => f.title === p.folder)),
]

/** Les projets entre lesquels les flèches d'un aperçu circulent : ceux du même dossier, ou les projets seuls. */
export const siblings = (project: Project) =>
  folders.find((f) => f.projects.includes(project))?.projects ?? items.filter((item): item is Project => !isFolder(item))

// L'ordre et les filtres de la maquette des Applications.
export const kinds = [
  { id: 'creative', label: 'Creativity' },
  { id: 'motion', label: 'Motion & Video' },
  { id: 'ai', label: 'AI' },
  { id: 'dev', label: 'Developer Tools' },
  { id: 'nocode', label: 'No-Code' },
  { id: 'work', label: 'Productivity' },
  { id: 'social', label: 'Social' },
] as const

/** href : l'icône d'un réseau ouvre le profil. main : la première rangée. */
export type Tool = { name: string; image: string; kind: (typeof kinds)[number]['id']; main?: boolean; href?: string }

const allTools = (clean<{ tools?: Tool[] }>(toolData).tools ?? []).map((x) => ({ ...x, image: media(x.image) })).filter((x) => x.image)

export const tools = { main: allTools.filter((x) => x.main), others: allTools.filter((x) => !x.main) }

/** Icône d'un outil d'après son nom, s'il est dans Apps. */
export const toolIcon = (name: string) => allTools.find((x) => x.name === name)?.image

const start = clean<{
  portrait: Saved; avatar: string; job: string; falling?: Text[]
  status: { visible?: boolean; label: string; text: Text; button: Text }
  notifications?: { icon: string; title: Text; text: Text; action: Text; link: string }[]
}>(home)

export const portrait = toShot(start.portrait)

export const avatar = media(start.avatar)

/** Ce qui tombe sur l'écran verrouillé : des étiquettes de métier. */
export const falling = start.falling ?? []

export const status = { ...start.status, title: start.job }

/** link : « contact », « cv », « portfolio » ou une adresse complète. */
export const notifications = (start.notifications ?? []).map(({ link, ...x }) => ({ ...x, href: link === 'contact' ? undefined : link === 'cv' ? contact.cv : link === 'portfolio' ? contact.portfolio : link }))

type Now = { icon: string; title: Text; text: Text }

const mine = clean<{
  title: Text; roles?: Text[]; postit: Text; photo: Saved
  facts?: { figure: string; label: Text }[]; now?: Now[]
  readme: { intro: Text; body?: Text[]; chips?: Text[] }
}>(me)

export const about = { title: mine.title, roles: (mine.roles ?? []).map((text) => ({ text })), postit: mine.postit, photo: toShot(mine.photo), facts: mine.facts ?? [], now: mine.now ?? [] }

export const readme = { intro: mine.readme.intro, body: mine.readme.body ?? [], chips: mine.readme.chips ?? [] }

type Entry = { text: Text; detail?: Text; items?: Text[]; ongoing?: boolean }

/** use : la carte de la version simple qui reprend cette note. */
export type Note = Listed & { title: Text; excerpt?: Text; use?: 'services' | 'studies' | 'jobs' | 'skills'; body?: Text[]; groups?: { title?: Text; entries?: Entry[] }[] }

export const notes = (clean<{ notes?: Note[] }>(noteData).notes ?? []).filter((n) => n.visible !== false)

/** « À propos de ce site » : comment il est fabriqué. */
export const site = clean<{ rows?: { label: Text; value: string }[]; text: Text }>(siteData)

// whole : montrer l'image entière dans la grille plutôt que recadrée.
export const photos = (clean<{ photos?: (Saved & Listed & { whole?: boolean })[] }>(photoData).photos ?? []).filter((p) => p.visible !== false).map((p) => ({ ...toShot(p), whole: p.whole })).filter((p) => p.src)

// Où tombe chaque papier froissé, en pourcentage de la fenêtre ; au-delà de six, on recommence en décalant un peu.
const spots = [[4, 50], [18, 68], [27, 40], [40, 66], [10, 22], [42, 18]]

export const trash = (clean<{ ideas?: { name: Text; reason: Text }[] }>(bin).ideas ?? []).map((idea, i) => ({ ...idea, x: spots[i % 6][0] + Math.floor(i / 6) * 7, y: spots[i % 6][1] }))

/** Le lecteur Spotify du bureau : cinq titres au plus. */
export const music = clean<{ visible?: boolean; tracks?: { title: string; artist: string; link: string }[] }>(tunes)

export const tracks = music.visible === false ? [] : (music.tracks ?? []).slice(0, 5)
