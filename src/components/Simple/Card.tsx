import type { ReactNode } from 'react'
import { Line, type LineName } from '@/components/Icons/Glyphs'

export const pill = 'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-card-edge/60 bg-chip px-2.5 py-1 text-sm leading-none text-fg-soft'

type CardProps = { label: string; glyph: LineName; title?: string; more?: string; onOpen?: () => void; className?: string; children: ReactNode }

/** Une carte du bento. Avec onOpen, toute la carte s'ouvre au clic ; le bouton du coin sert au clavier et aux lecteurs d'écran. */
export function Card({ label, glyph, title, more, onOpen, className = '', children }: CardProps) {
  return (
    <section onClick={(e) => onOpen && !(e.target as Element).closest('a, button') && onOpen()} className={`group/card relative flex min-w-0 flex-col gap-3 overflow-hidden rounded-[22px] border border-card-edge bg-card p-6 ${onOpen ? 'cursor-pointer transition-colors hover:border-fg-soft' : ''} ${className}`}>
      <div className="flex items-center justify-between">
        <h2 className={`${pill} font-normal normal-case tracking-normal [word-spacing:normal]`}><Line name={glyph} className="size-3.5" />{label}</h2>
        {onOpen && <button onClick={onOpen} aria-label={more} title={more} className="-m-1.5 rounded-lg p-1.5 text-fg-soft hover:bg-chip hover:text-fg"><Line name="expand" className="size-4" /></button>}
      </div>
      {title && <p className="-mt-1.5 text-2xl tracking-tight">{title}</p>}
      {children}
    </section>
  )
}
