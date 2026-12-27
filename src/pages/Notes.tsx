import { useState } from 'react'
import { NoteBody } from '@/components/Notes/NoteBody'
import { Window } from '@/components/Window/Window'
import { useDesk } from '@/context/DeskContext'
import { useLang } from '@/context/LangContext'
import { notes } from '@/data/content'
import { useCarousel } from '@/hooks/useCarousel'
import { useNarrow } from '@/hooks/useNarrow'

export function Notes() {
  const { t, lang } = useLang()
  const { note: current, setNote } = useDesk()
  const narrow = useNarrow()
  const [now] = useState(() => new Date())
  const today = now.toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-US', { day: 'numeric', month: 'long', year: 'numeric' })
  const at = Math.min(current, notes.length - 1)
  const note = notes[at]
  if (!note) return <Window title="Notes" className="h-full"><p className="p-8 text-center text-fg-soft">{t('Aucune note.', 'No notes.')}</p></Window>
  if (narrow) return <NotesCarousel at={at} today={today} />
  return (
    <Window title="Notes" className="h-full">
      <div className="flex min-h-0 grow border-t border-line">
        <div className="no-bar flex w-64 shrink-0 flex-col gap-1.5 overflow-y-auto border-r border-line p-4">
          {notes.map((n, i) => (
            <button key={i} aria-pressed={i === at} onClick={() => setNote(i)} className={`shrink-0 rounded-xl px-4 py-3 text-left ${i === at ? 'bg-note text-ink' : 'hover:bg-fg/7'}`}>
              <span className="block font-semibold">{t(n.title)}</span>
              {n.excerpt && <span className="block truncate text-sm opacity-75">{t(n.excerpt)}</span>}
            </button>
          ))}
        </div>
        {/* tabIndex : la zone défile aussi avec les flèches du clavier. */}
        <div key={at} tabIndex={0} role="group" aria-label={t(note.title)} className="min-h-0 grow overflow-y-auto px-9 py-6 focus-visible:-outline-offset-4">
          <p className="text-center text-sm text-fg-soft">{today}</p>
          <h3 className="mt-3 text-3xl font-bold tracking-tight">{t(note.title)}</h3>
          <NoteBody note={note} wide={note.use === 'services'} />
        </div>
      </div>
    </Window>
  )
}

/** Notes sur téléphone : le titre actif au centre, ses voisins en retrait. On glisse les titres ou la page. */
function NotesCarousel({ at, today }: { at: number; today: string }) {
  const { t } = useLang()
  const { setNote } = useDesk()
  const heads = useCarousel<HTMLDivElement>(at, setNote)
  const pages = useCarousel<HTMLDivElement>(at, setNote)
  return (
    <Window title="Notes" className="h-full">
      <div {...heads} className="no-bar relative flex shrink-0 snap-x snap-mandatory overflow-x-auto border-y border-line py-2.5 [&>:first-child]:ml-[22%] [&>:last-child]:mr-[22%]">
        {notes.map((n, i) => (
          // Le bouton garde sa taille (le défilement se cale dessus), seule la carte à l'intérieur rétrécit, du côté de la note active.
          <button key={i} aria-pressed={i === at} onClick={() => setNote(i)} className="w-[56%] shrink-0 snap-center">
            <span className={`block rounded-2xl px-3 py-2.5 transition duration-300 ${i === at ? 'bg-note text-ink' : `scale-80 bg-fg/7 opacity-50 ${i < at ? 'origin-right text-right' : 'origin-left text-left'}`}`}>
              <span className="block truncate font-semibold">{t(n.title)}</span>
              {n.excerpt && <span className="block truncate text-sm opacity-75">{t(n.excerpt)}</span>}
            </span>
          </button>
        ))}
      </div>
      <div {...pages} className="no-bar relative flex min-h-0 grow snap-x snap-mandatory overflow-x-auto">
        {notes.map((n, i) => (
          <div key={i} inert={i !== at} role="group" aria-label={t(n.title)} className="no-bar h-full w-full shrink-0 snap-center overflow-y-auto px-5 pb-8 pt-4">
            <p className="text-center text-sm text-fg-soft">{today}</p>
            <NoteBody note={n} />
          </div>
        ))}
      </div>
    </Window>
  )
}
