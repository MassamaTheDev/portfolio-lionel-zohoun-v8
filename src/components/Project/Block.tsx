import { type ReactNode, useState } from 'react'
import { useLang } from '@/context/LangContext'

export function Todo() {
  const { t } = useLang()
  return <span className="italic text-fg-soft">{t('À compléter', 'To be completed')}</span>
}

/** Une étape du récit, que l'on replie avec sa flèche. */
export function Block({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(true)
  return (
    <section className="grid items-start gap-x-6 gap-y-2 md:grid-cols-[8.5rem_1fr]">
      <h3>
        <button aria-expanded={open} onClick={() => setOpen(!open)} className="group/step -ml-1.5 flex items-center gap-1.5 rounded-md px-1.5 py-1 text-sm text-fg-soft hover:bg-fg/10 hover:text-fg">
          <svg aria-hidden viewBox="0 0 10 10" className="size-2.5 -rotate-90 fill-current transition-transform group-aria-expanded/step:rotate-0"><path d="M0 2h10L5 9Z" /></svg>
          {label}
        </button>
      </h3>
      {open && <div className="flex max-w-xl flex-col gap-3 whitespace-pre-line text-lg leading-relaxed">{children}</div>}
    </section>
  )
}
