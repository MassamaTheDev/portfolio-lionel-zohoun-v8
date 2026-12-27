import { useLang } from '@/context/LangContext'
import type { Note } from '@/data/content'

/** Le contenu d'une note : lu dans Notes, et repris tel quel dans la version simple. */
export function NoteBody({ note, wide }: { note: Note; wide?: boolean }) {
  const { t } = useLang()
  return (
    <>
      {note.body?.map((p, i) => <p key={i} className="mt-4 max-w-xl text-lg leading-relaxed">{t(p)}</p>)}
      <div className={wide ? 'grid gap-x-10 lg:grid-cols-2' : ''}>
        {note.groups?.map((g, i) => (
          <div key={i} className="mt-6">
            {g.title && <h4 className="mb-3 text-xl font-bold tracking-tight">{t(g.title)}</h4>}
            <ul className="flex flex-col gap-3.5">
              {g.entries?.map((e, j) => (
                <li key={j} className="flex gap-3">
                  <span aria-hidden className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-2 border-sun text-xs font-bold ${e.ongoing ? '' : 'bg-sun'}`}>{!e.ongoing && '✓'}</span>
                  <span>
                    <span className="block font-medium leading-snug">{t(e.text)}</span>
                    {e.detail && <span className="text-fg-soft">{t(e.detail)}</span>}
                    {e.items && <ul className="mt-1.5 flex max-w-xl list-disc flex-col gap-1 pl-5 leading-snug">{e.items.map((x, k) => <li key={k}>{t(x)}</li>)}</ul>}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </>
  )
}
