import { type ReactNode, useRef, useState } from 'react'
import { Line, type LineName, Network } from '@/components/Icons/Glyphs'
import { Visual } from '@/components/Media/Visual'
import { ItemIcon } from '@/components/Project/ItemIcon'
import { TitleBar, TrafficLights } from '@/components/Window/Window'
import { folderPlace, useDesk } from '@/context/DeskContext'
import { type Text, useLang } from '@/context/LangContext'
import { contact, folders, isFolder, type Item, items, links, type Project, projects, tags, types } from '@/data/content'

const l = (fr: string, en: string): Text => ({ fr, en })

type Row = { id: string; label: Text; glyph?: LineName; child?: boolean }

const groups: { title?: Text; rows: Row[] }[] = [
  { rows: [{ id: 'recents', label: l('Récents', 'Recents'), glyph: 'clock' }] },
  {
    title: l('Favoris', 'Favorites'),
    rows: [
      { id: 'apps', label: 'Applications', glyph: 'apps' },
      { id: 'desktop', label: l('Bureau', 'Desktop'), glyph: 'desktop' },
      { id: 'documents', label: 'Documents', glyph: 'documents' },
      ...types.map((x) => ({ id: `type:${x.id}`, label: x.label, child: true })),
      { id: 'downloads', label: l('Téléchargements', 'Downloads'), glyph: 'download' },
    ],
  },
  { title: l('Emplacements', 'Locations'), rows: [{ id: 'stored', label: l('Projets stockés', 'Stored projects'), glyph: 'drive' }, { id: 'network', label: l('Réseau', 'Network'), glyph: 'globe' }] },
  { title: 'Tags', rows: tags.map((x) => ({ id: `#${x.id}`, label: x.label, glyph: 'hash' })) },
]

const allRows = groups.flatMap((g) => g.rows)

const folderAt = (id: string) => folders.find((f) => folderPlace(f) === id)

const nameOf = (id: string) => allRows.find((r) => r.id === id)?.label ?? folderAt(id)?.title ?? id

const files = [
  { name: 'Curriculum Vitae.pdf', href: contact.cv },
  { name: 'Portfolio_2026.pdf', href: contact.portfolio },
]

const inside = (id: string): Item[] => {
  const folder = folderAt(id)
  if (folder) return folder.projects
  if (id === 'recents' || id === 'desktop') return items.filter((item) => item.desk)
  if (id === 'documents' || id === 'stored') return items
  // Un sous-dossier de Documents ou un tag filtre les projets eux-mêmes, jamais les dossiers des clients.
  return projects.filter((p) => (id.startsWith('#') ? p.tags?.includes(id.slice(1)) : p.flags.some((flag) => types.find((x) => `type:${x.id}` === id)?.flags?.includes(flag.id))))
}

const smallFolder = <svg data-icon aria-hidden viewBox="0 0 36 24" className="h-6 w-9 shrink-0"><path d="M5 5a2 2 0 0 1 2-2h7l3 3h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2Z" className="fill-folder" /></svg>

/** Le Finder de la maquette « module/Finder » : barre latérale réductible, onglets, deux vues. */
export function Finder({ start }: { start: string }) {
  const { t } = useLang()
  const { view, setView, openProject, focus, remember } = useDesk()
  const [sidebar, setSidebar] = useState(() => innerWidth >= 768)
  const [tabs, setTabs] = useState([start, 'downloads'])
  const [tab, setTab] = useState(0)
  const [trail, setTrail] = useState(start === 'recents' ? { places: ['recents'], at: 0 } : { places: ['recents', start], at: 1 })
  const [query, setQuery] = useState('')
  const [sorted, setSorted] = useState(false)
  const [unfolded, setUnfolded] = useState(true) // les sous-dossiers de Documents
  const [size, setSize] = useState(72)
  const [copied, setCopied] = useState(false)
  const search = useRef<HTMLInputElement>(null)
  const place = tabs[tab]

  const show = (id: string) => setTabs(tabs.map((x, i) => (i === tab ? id : x)))
  const visit = (id: string) => {
    if (id === 'apps') return focus('apps')
    setQuery('')
    show(id)
    setTrail({ places: [...trail.places.slice(0, trail.at + 1), id], at: trail.at + 1 })
    if (innerWidth < 768) setSidebar(false)
  }
  const closeTab = (i: number) => {
    setTabs(tabs.filter((_, k) => k !== i))
    if (i < tab || tab === tabs.length - 1) setTab(Math.max(0, tab - 1))
  }
  const openItem = (item: Item, from: Element) => {
    if (!isFolder(item)) {
      // Dans un dossier, les flèches de l'aperçu suivent ce qui est affiché.
      const shown = inside(place).filter((x): x is Project => !isFolder(x))
      return openProject(item, from, !needle && shown.includes(item) && shown.length === list.length ? shown : undefined)
    }
    visit(folderPlace(item))
    remember({ app: 'finder', folder: item })
  }
  const travel = (by: number) => {
    const at = trail.at + by
    if (!trail.places[at]) return
    show(trail.places[at])
    setTrail({ ...trail, at })
  }
  const share = async () => {
    try {
      await navigator.clipboard.writeText(location.href)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false) // Presse-papiers refusé : rien à annoncer.
    }
  }

  const needle = query.trim().toLowerCase()
  const isProjects = !['downloads', 'network'].includes(place)
  // Une recherche porte sur tous les projets, quel que soit le dossier affiché.
  let list = needle ? [...folders.filter((f) => f.title.toLowerCase().includes(needle)), ...projects.filter((p) => `${p.title} ${p.flags.map((flag) => t(flag.label)).join(' ')}`.toLowerCase().includes(needle))] : isProjects ? inside(place) : []
  if (sorted) list = [...list].sort((a, b) => a.title.localeCompare(b.title))
  const extra = needle ? 0 : place === 'downloads' ? files.length : place === 'network' ? links.length : 0
  const total = list.length + extra

  const round = 'grid size-9 place-items-center rounded-full bg-fg/7 hover:bg-fg/14 disabled:opacity-35 disabled:hover:bg-fg/7'
  const tool = 'grid size-8 place-items-center rounded-lg hover:bg-fg/14 aria-pressed:bg-fg/14'
  const cells = { gridTemplateColumns: `repeat(auto-fill, minmax(${(size + 46) / 16}rem, 1fr))` }
  const fileCell = 'group flex flex-col items-center gap-2 rounded-xl text-center text-[0.8125rem] font-semibold'

  const rows: ReactNode = (
    <div role="table" aria-label={t('Projets', 'Projects')} className="text-sm">
      <div role="row" className="sticky top-0 grid grid-cols-[1.4fr_1fr_5rem] gap-3 border-b border-line bg-solid/85 px-3 py-1.5 text-xs text-fg-soft max-sm:grid-cols-[1fr_5rem]">
        <span role="columnheader">{t('Nom', 'Name')}</span><span role="columnheader" className="max-sm:hidden">{t('Type', 'Kind')}</span><span role="columnheader">{t('Année', 'Year')}</span>
      </div>
      {list.map((p, i) => (
        <div role="row" key={p.title} className="contents">
          <button onClick={(e) => openItem(p, e.currentTarget.querySelector('[data-icon]') ?? e.currentTarget)} className={`grid w-full grid-cols-[1.4fr_1fr_5rem] items-center gap-3 px-3 py-1.5 text-left hover:bg-select hover:text-window max-sm:grid-cols-[1fr_5rem] ${i % 2 ? '' : 'bg-fg/7'}`}>
            <span role="cell" className="flex min-w-0 items-center gap-2.5">{isFolder(p) ? smallFolder : <Visual data-icon shot={p.previews[0]} thumb className="h-6 w-9 shrink-0 rounded object-cover" />}<b className="truncate font-medium">{p.title}</b></span>
            <span role="cell" className="truncate opacity-75 max-sm:hidden">{isFolder(p) ? `${t('Dossier', 'Folder')}, ${p.projects.length} ${t('projets', 'projects')}` : p.flags.map((flag) => t(flag.label)).join(', ') || '--'}</span><span role="cell" className="opacity-75">{p.year ?? '--'}</span>
          </button>
        </div>
      ))}
    </div>
  )

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <TitleBar className="gap-3 px-3 pb-2 pt-3">
        <span className="max-md:self-start max-md:pt-1.5"><TrafficLights /></span>
        {/* Les commandes ne doivent pas déplacer la fenêtre. */}
        <span onPointerDown={(e) => e.stopPropagation()} onDoubleClick={(e) => e.stopPropagation()} className="flex min-w-0 grow flex-wrap items-center gap-2">
          <button onClick={() => setSidebar(!sidebar)} aria-pressed={sidebar} aria-label={t('Afficher la barre latérale', 'Toggle sidebar')} className={`${tool} aria-pressed:bg-transparent`}><Line name="sidebar" /></button>
          <span className={`flex gap-1.5 transition-[margin] duration-300 ${sidebar ? 'md:ml-24' : ''}`}>
            <button onClick={() => travel(-1)} disabled={!trail.at} aria-label={t('Précédent', 'Back')} className={round}><Line name="back" /></button>
            <button onClick={() => travel(1)} disabled={trail.at === trail.places.length - 1} aria-label={t('Suivant', 'Forward')} className={round}><Line name="next" /></button>
          </span>
          <b className="min-w-0 grow truncate px-1 text-[0.9375rem] font-semibold text-fg-soft">{needle ? t('Recherche', 'Search') : t(nameOf(place))}</b>
          <span role="group" aria-label={t('Présentation', 'View')} className="flex rounded-full bg-fg/7 p-0.5">
            <button onClick={() => setView('icons')} aria-pressed={view === 'icons'} aria-label={t('Par icônes', 'As icons')} className={tool}><Line name="icons" /></button>
            <button onClick={() => setView('list')} aria-pressed={view === 'list'} aria-label={t('Par liste', 'As list')} className={tool}><Line name="list" /></button>
          </span>
          <span className="hidden rounded-full bg-fg/7 p-0.5 sm:flex">
            <button onClick={() => setSorted(!sorted)} aria-pressed={sorted} aria-label={t('Trier de A à Z', 'Sort A to Z')} title={t('Trier de A à Z', 'Sort A to Z')} className={tool}><Line name="sort" /></button>
            <button onClick={share} aria-label={t('Copier le lien du site', 'Copy site link')} title={t('Copier le lien du site', 'Copy site link')} className={tool}><Line name="share" /></button>
          </span>
          <label className="flex h-9 w-36 items-center gap-1.5 rounded-xl border border-line px-2.5 focus-within:border-action">
            <Line name="search" className="size-4 text-fg-soft" />
            <span className="sr-only">{t('Rechercher un projet', 'Search projects')}</span>
            <input id="finder-search" ref={search} type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('Rechercher', 'Search')} className="w-full min-w-0 text-sm outline-none placeholder:text-fg-soft" />
          </label>
        </span>
      </TitleBar>

      <div className="relative flex min-h-0 grow">
        <aside inert={!sidebar} className={`min-h-0 shrink-0 overflow-hidden transition-[width] duration-300 max-md:absolute max-md:inset-y-0 max-md:left-0 max-md:z-10 ${sidebar ? 'w-62' : 'w-0'}`}>
          <nav aria-label={t('Emplacements', 'Locations')} className="mb-2 ml-1.5 h-[calc(100%-.5rem)] w-60 overflow-y-auto rounded-3xl border border-line bg-fg/6 px-3 max-md:bg-solid/95 py-4 text-sm">
            {groups.map((group, g) => (
              <div key={g}>
                {group.title && <p className="px-2.5 pb-1 pt-3 text-xs font-semibold text-fg-soft">{t(group.title)}</p>}
                {group.rows.filter((row) => unfolded || !row.child).map((row) => (
                  <div key={row.id} className="relative">
                    <button onClick={() => visit(row.id)} aria-current={!needle && place === row.id ? 'page' : undefined} className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-1 text-left hover:bg-fg/10 aria-[current]:bg-fg/14 aria-[current]:font-semibold ${row.child ? 'pl-8' : ''}`}>
                      {row.glyph ? <Line name={row.glyph} className="size-4.5" /> : <svg aria-hidden viewBox="0 0 20 16" className="h-3.5 w-4.5 shrink-0 fill-folder"><path d="M1 3a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2Z" /></svg>}
                      <span className="grow">{t(row.label)}</span>
                      {row.id === 'downloads' && <small className="grid size-5 place-items-center rounded-full bg-fg/14">{files.length}</small>}
                    </button>
                    {row.id === 'documents' && !!types.length && (
                      <button onClick={() => setUnfolded(!unfolded)} aria-expanded={unfolded} aria-label={t('Sous-dossiers de Documents', 'Documents subfolders')} className="group/fold absolute inset-y-0 right-1 grid w-7 place-items-center rounded-lg text-fg-soft hover:bg-fg/14 hover:text-fg"><Line name="chevron" className="size-4 -rotate-90 transition-transform group-aria-expanded/fold:rotate-0" /></button>
                    )}
                    {row.id === 'downloads' && files.map((f) => (
                      <a key={f.name} href={f.href} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 py-1 pl-8 font-semibold text-link underline underline-offset-3"><Line name="file" className="size-4" />{f.name}</a>
                    ))}
                  </div>
                ))}
              </div>
            ))}
          </nav>
        </aside>

        <div className="flex min-w-0 grow flex-col">
          <div role="tablist" aria-label={t('Onglets', 'Tabs')} className="flex shrink-0 gap-1 px-2 pb-1">
            {tabs.map((id, i) => (
              <span key={i} role="presentation" className="group/tab relative min-w-0 flex-1">
                <button role="tab" aria-selected={i === tab} onClick={() => setTab(i)} className="w-full truncate rounded-full bg-fg/7 px-8 py-1.5 text-sm font-medium hover:bg-fg/14 aria-selected:bg-fg/18">{t(nameOf(id))}</button>
                {tabs.length > 1 && <button onClick={() => closeTab(i)} aria-label={`${t('Fermer l\'onglet', 'Close tab')} ${t(nameOf(id))}`} title={t('Fermer l\'onglet', 'Close tab')} className="absolute left-1.5 top-1/2 grid size-5 -translate-y-1/2 place-items-center rounded-full text-fg-soft hover:bg-fg/18 hover:text-fg"><Line name="close" className="size-3" /></button>}
              </span>
            ))}
            {tabs.length < 4 && <button onClick={() => { setTabs([...tabs, 'documents']); setTab(tabs.length) }} aria-label={t('Nouvel onglet', 'New tab')} className="grid size-8 place-items-center rounded-full border border-line hover:bg-fg/14"><Line name="plus" /></button>}
          </div>
          <div tabIndex={0} role="group" aria-label={t('Contenu', 'Content')} className="min-h-0 grow overflow-y-auto focus-visible:-outline-offset-4">
            {!!list.length && (view === 'list' ? rows : (
              <ul style={cells} className="grid items-start gap-x-3 gap-y-9 px-4 pb-6 pt-10">
                {list.map((p) => (
                  <li key={p.title} className="mx-auto flex w-full justify-center">
                    <ItemIcon item={p} size={size} onOpen={(icon) => openItem(p, icon)} />
                  </li>
                ))}
              </ul>
            ))}
            {!needle && place === 'downloads' && (
              <ul style={cells} className="grid gap-x-3 gap-y-8 px-4 pt-8">
                {files.map((f) => (
                  <li key={f.name}>
                    <a href={f.href} target="_blank" rel="noreferrer" className={fileCell}>
                      <span aria-hidden style={{ width: `${(size * 0.78) / 16}rem`, height: `${size / 16}rem` }} className="grid place-items-end rounded-md border border-line bg-window pb-2 text-ink shadow-card"><b className="mx-auto rounded bg-pin px-1.5 text-[0.6875rem] text-window">PDF</b></span>
                      <span className="rounded-md px-2 [overflow-wrap:anywhere] group-hover:bg-select group-hover:text-window">{f.name}</span>
                    </a>
                  </li>
                ))}
              </ul>
            )}
            {!needle && place === 'network' && (
              <ul style={cells} className="grid gap-x-3 gap-y-8 px-4 pt-8">
                {links.map((x) => (
                  <li key={x.name}><a href={x.href} target="_blank" rel="noreferrer" className={fileCell}><span style={{ width: `${size / 16}rem`, height: `${size / 16}rem` }} className="grid place-items-center rounded-2xl bg-fg/7 shadow-card"><Network name={x.icon} className="size-1/2" /></span><span className="rounded-md px-2 group-hover:bg-select group-hover:text-window">{x.name}</span></a></li>
                ))}
              </ul>
            )}
            {!total && <p className="px-6 py-16 text-center text-fg-soft">{needle ? <>{t('Aucun projet pour', 'No project for')} « {query} ».</> : t('Rien ici pour le moment.', 'Nothing here yet.')}</p>}
          </div>
          <div className="flex h-10 shrink-0 items-center justify-between gap-4 px-5 text-[0.8125rem] text-fg-soft">
            <span aria-live="polite">{copied ? t('Lien copié', 'Link copied') : <>{total} {t(total > 1 ? 'éléments' : 'élément', total > 1 ? 'items' : 'item')}, 13{t(',', '.')}07 {t('Go disponibles', 'GB available')}</>}</span>
            {view === 'icons' && <input type="range" min={56} max={112} value={size} onChange={(e) => setSize(Number(e.target.value))} aria-label={t('Taille des icônes', 'Icon size')} className="w-24 accent-action" />}
          </div>
        </div>
      </div>
    </div>
  )
}
