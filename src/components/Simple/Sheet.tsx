import { type ReactNode, useEffect, useRef } from 'react'
import { Line } from '@/components/Icons/Glyphs'
import { useLang } from '@/context/LangContext'

/** Ce qui s'agrandit : un vrai <dialog>, dont le navigateur gère lui-même la touche Échap et le clavier. */
export function Sheet({ title, open, onClose, narrow, children }: { title: string; open: boolean; onClose: () => void; narrow?: boolean; children: ReactNode }) {
  const { t } = useLang()
  const box = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (open) box.current?.showModal()
    else box.current?.close()
  }, [open])
  return (
    <dialog ref={box} aria-label={title} onClose={onClose} onClick={(e) => e.target === e.currentTarget && onClose()} className={`m-auto max-h-[88svh] w-[calc(100%-2rem)] overflow-hidden rounded-[22px] border border-card-edge bg-card text-fg backdrop:bg-black/55 open:flex open:flex-col motion-safe:open:animate-sheet ${narrow ? 'max-w-md' : 'max-w-4xl'}`}>
      <div className="flex shrink-0 items-center justify-between gap-4 px-6 pb-3 pt-5">
        <h2 className="text-2xl font-semibold normal-case tracking-tight [word-spacing:normal]">{title}</h2>
        <button onClick={onClose} aria-label={t('Fermer', 'Close')} className="grid size-9 place-items-center rounded-full bg-chip hover:bg-fg/14"><Line name="close" className="size-4" /></button>
      </div>
      <div className="flex min-h-0 grow flex-col overflow-y-auto">{children}</div>
    </dialog>
  )
}
