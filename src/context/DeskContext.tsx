import { createContext, type ReactNode, useContext, useState } from 'react'
import { type AppId, type Folder, isFolder, type Item, type Project, projects, siblings } from '@/data/content'
import { narrow } from '@/utils/device'

type Visit = { app: AppId; project?: Project; folder?: Folder }

/** L'emplacement d'une icône à l'écran : la fenêtre part de là. */
export type Box = { left: number; top: number; width: number; height: number }

/** L'adresse d'un dossier dans le Finder. */
export const folderPlace = (folder: Folder) => `folder:${folder.title}`

function useDeskState() {
  const [open, setOpen] = useState<AppId[]>([]) // de l'arrière vers l'avant
  const [minimized, setMinimized] = useState<AppId[]>([])
  const [origins, setOrigins] = useState<Partial<Record<AppId, Box>>>({})
  const [project, setProject] = useState<Project>(projects[0])
  const [group, setGroup] = useState<Project[]>([]) // les projets que parcourent les flèches de l'aperçu
  const [view, setView] = useState<'icons' | 'list'>('icons')
  const [note, setNote] = useState(0)
  const [music, setMusic] = useState(() => !matchMedia(narrow).matches) // le lecteur Spotify : sur téléphone, il attend dans son bouton
  const [history, setHistory] = useState<Visit[]>([]) // la visite la plus récente en premier
  const [tidied, setTidied] = useState(0)
  // Où le Finder s'ouvre ; n change à chaque demande, pour qu'un Finder déjà ouvert s'y rende aussi.
  const [finderStart, setFinderStart] = useState({ place: 'recents', n: 0 })

  const front = open.at(-1)
  const remember = (visit: Visit) => setHistory((h) => [visit, ...h.filter((v) => v.app !== visit.app || v.project !== visit.project || v.folder !== visit.folder)].slice(0, 8))
  const close = (id: AppId) => setOpen((apps) => apps.filter((a) => a !== id))
  const focus = (id: AppId, from?: Element | null, visit?: Partial<Visit>) => {
    // Cliquer dans la fenêtre déjà devant n'est pas une nouvelle visite.
    if (visit || front !== id) remember({ app: id, ...(visit ?? (id === 'projet' ? { project } : {})) })
    if (from) setOrigins((o) => ({ ...o, [id]: from.getBoundingClientRect() }))
    setMinimized((apps) => apps.filter((a) => a !== id))
    setOpen((apps) => (apps.at(-1) === id ? apps : [...apps.filter((a) => a !== id), id]))
  }
  const openProject = (next: Project, from?: Element | null, among = siblings(next)) => {
    setProject(next)
    setGroup(among)
    focus('projet', from, { project: next })
  }
  const openFolder = (folder: Folder, from?: Element | null) => {
    setFinderStart((s) => ({ place: folderPlace(folder), n: s.n + 1 }))
    focus('finder', from, { folder })
  }
  return {
    open, minimized, origins, project, group, view, note, front, history, tidied, finderStart, music,
    setMusic, setView, setNote, close, focus, remember, openProject, openFolder,
    /** Un dossier s'ouvre dans le Finder, un projet seul ouvre directement son aperçu. */
    openItem: (item: Item, from?: Element | null) => (isFolder(item) ? openFolder(item, from) : openProject(item, from)),
    /** Range les dossiers éparpillés à leur place de départ. */
    tidy: () => {
      open.forEach(close)
      setTidied((n) => n + 1)
    },
    /** Cliquer sur l'icône de l'application déjà au premier plan la range, comme un interrupteur. */
    launch: (id: AppId, from?: Element | null) => {
      // Un projet n'a pas d'icône dans le dock : réduit, il revient par le Finder.
      if (id === 'finder' && minimized.includes('projet')) return focus('projet', from)
      if (id === 'finder' && !open.includes(id) && !minimized.includes(id)) setFinderStart((s) => ({ place: 'recents', n: s.n + 1 }))
      if (front === id) close(id)
      else focus(id, from)
    },
    minimize: (id: AppId) => {
      const icon = document.getElementById(`dock-${id === 'projet' ? 'finder' : id}`)
      if (icon) setOrigins((o) => ({ ...o, [id]: icon.getBoundingClientRect() }))
      close(id)
      setMinimized((apps) => [...apps, id])
    },
  }
}

const DeskContext = createContext<ReturnType<typeof useDeskState> | null>(null)

export function DeskProvider({ children }: { children: ReactNode }) {
  return <DeskContext value={useDeskState()}>{children}</DeskContext>
}

export function useDesk() {
  const desk = useContext(DeskContext)
  if (!desk) throw new Error('useDesk doit être appelé dans <DeskProvider>')
  return desk
}
