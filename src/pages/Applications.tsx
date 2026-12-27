import { useState } from 'react'
import { Line } from '@/components/Icons/Glyphs'
import { TitleBar } from '@/components/Window/Window'
import { useDesk } from '@/context/DeskContext'
import { useLang } from '@/context/LangContext'
import { kinds, type Tool, tools } from '@/data/content'

const appIcon = (tool: Tool) => <img src={tool.image} alt="" className="size-14 object-contain transition-transform hover:scale-110 sm:size-15" />

/** Apps : le panneau de la maquette, avec ses filtres, posé sur du verre. */
export function Applications() {
  const { t } = useLang()
  const { minimize } = useDesk()
  const [kind, setKind] = useState<Tool['kind'] | null>(null)
  const [searching, setSearching] = useState(false)
  const [query, setQuery] = useState('')
  const keep = (tool: Tool) => (!kind || tool.kind === kind) && tool.name.toLowerCase().includes(query.trim().toLowerCase())
  const rows = [tools.main.filter(keep), tools.others.filter(keep)].filter((row) => row.length)
  return (
    <div className="flex h-full flex-col overflow-hidden">
      <TitleBar className="mx-4 gap-3 border-b border-line py-3.5">
        <button onPointerDown={(e) => e.stopPropagation()} onClick={() => minimize('apps')} aria-label={t('Réduire Applications', 'Minimize Applications')} title={t('Réduire', 'Minimize')} className="-m-1 rounded-lg p-1 hover:bg-fg/14"><Line name="apps" className="size-6" /></button>
        <b className="grow text-xl font-normal">Applications</b>
        {searching && <input autoFocus type="search" value={query} onChange={(e) => setQuery(e.target.value)} onPointerDown={(e) => e.stopPropagation()} aria-label={t('Rechercher un outil', 'Search tools')} placeholder={t('Rechercher', 'Search')} className="w-32 rounded-lg bg-fg/10 px-3 py-1.5 text-sm outline-none placeholder:text-fg-soft focus:bg-fg/16 sm:w-44" />}
        <button onPointerDown={(e) => e.stopPropagation()} onClick={() => { setSearching(!searching); setQuery('') }} aria-pressed={searching} aria-label={t('Rechercher un outil', 'Search tools')} title={t('Rechercher un outil', 'Search tools')} className="grid size-8 place-items-center rounded-full border-2 border-fg aria-pressed:bg-fg aria-pressed:text-solid"><Line name="more" className="size-5 stroke-[3]" /></button>
      </TitleBar>
      <div className="mx-4 flex shrink-0 flex-wrap gap-1.5 border-b border-line py-3">
        {kinds.map((k) => (
          <button key={k.id} aria-pressed={kind === k.id} onClick={() => setKind(kind === k.id ? null : k.id)} className="rounded-lg bg-fg/12 px-2.5 py-0.5 text-sm hover:bg-fg/20 aria-pressed:bg-fg aria-pressed:text-solid">{k.label}</button>
        ))}
      </div>
      <div tabIndex={0} role="group" aria-label="Applications" className="no-bar min-h-0 grow overflow-y-auto px-4 focus-visible:-outline-offset-4">
        {rows.map((row, i) => (
          <ul key={i} className="grid grid-cols-4 gap-y-5 border-b border-line py-5 last:border-0 sm:grid-cols-7">
            {row.map((tool) => (
              <li key={tool.name} className="flex flex-col items-center gap-1.5 text-center text-[0.8125rem] font-medium leading-tight">
                {tool.href ? <a href={tool.href} target="_blank" rel="noreferrer" className="group flex flex-col items-center gap-1.5 rounded-xl">{appIcon(tool)}{tool.name}</a> : <>{appIcon(tool)}{tool.name}</>}
              </li>
            ))}
          </ul>
        ))}
        {!rows.length && <p className="py-16 text-center text-lg">{t('Aucun outil trouvé.', 'No tool found.')}</p>}
      </div>
    </div>
  )
}
