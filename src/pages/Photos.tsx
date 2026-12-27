import { useState } from 'react'
import { Line } from '@/components/Icons/Glyphs'
import { Window } from '@/components/Window/Window'
import { useLang } from '@/context/LangContext'
import { photos } from '@/data/content'
import { useCarousel } from '@/hooks/useCarousel'
import { useNarrow } from '@/hooks/useNarrow'

export function Photos() {
  const { t } = useLang()
  const narrow = useNarrow()
  const [index, setIndex] = useState<number | null>(null)
  if (!photos.length) return <Window title="Photos" className="h-full"><p className="p-8 text-center text-fg-soft">{t('Aucune photo.', 'No photos.')}</p></Window>
  if (narrow) return <PhotosCarousel />
  if (index === null) {
    return (
      <Window title="Photos" className="h-full">
        <ul className="grid grid-cols-3 gap-1 overflow-y-auto p-1 sm:grid-cols-4 lg:grid-cols-5">
          {photos.map((p, i) => (
            <li key={p.src}>
              <button onClick={() => setIndex(i)} aria-label={t(p.alt)} className="block aspect-square w-full overflow-hidden focus-visible:-outline-offset-4">
                <img src={p.thumb} alt="" loading="lazy" className={`size-full transition-transform duration-300 hover:scale-105 ${p.whole ? 'object-contain p-3' : 'object-cover'}`} />
              </button>
            </li>
          ))}
        </ul>
      </Window>
    )
  }
  const step = (by: number) => setIndex((index + by + photos.length) % photos.length)
  const button = 'rounded-lg px-3 py-2 font-medium hover:bg-fg/7'
  return (
    <Window title="Photos" className="h-full">
      <div onKeyDown={(e) => { if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1) }} className="flex min-h-0 grow flex-col">
        <img src={photos[index].src} alt={t(photos[index].alt)} className="min-h-0 w-full grow bg-fg/7 object-contain" />
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-2 border-t border-line p-2">
          <button autoFocus onClick={() => setIndex(null)} className={button}>{t('Toutes les photos', 'All photos')}</button>
          <p aria-live="polite" className="order-last w-full px-3 pb-1 text-sm text-fg-soft sm:order-none sm:w-auto sm:pb-0">{t(photos[index].alt)}</p>
          <span>
            <button onClick={() => step(-1)} aria-label={t('Photo précédente', 'Previous photo')} className={button}>←</button>
            <button onClick={() => step(1)} aria-label={t('Photo suivante', 'Next photo')} className={button}>→</button>
          </span>
        </div>
      </div>
    </Window>
  )
}

/** Photos sur téléphone : une photo en grand, les autres en miniatures. On glisse, on touche une miniature ou les flèches. */
function PhotosCarousel() {
  const { t } = useLang()
  const [index, setIndex] = useState(0)
  const stage = useCarousel<HTMLDivElement>(index, setIndex)
  const strip = useCarousel<HTMLUListElement>(index)
  const arrow = 'absolute top-1/2 z-10 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-black/45 text-window backdrop-blur-md disabled:opacity-0'
  return (
    <Window title="Photos" subtitle={`${index + 1} / ${photos.length}`} className="h-full">
      <div className="relative min-h-0 grow border-t border-line">
        <div {...stage} className="no-bar relative flex h-full snap-x snap-mandatory overflow-x-auto">
          {photos.map((p, i) => (
            // Seules la photo affichée et ses voisines sont chargées en grand.
            <img key={p.src} src={Math.abs(i - index) < 2 ? p.src : p.thumb} alt={t(p.alt)} aria-hidden={i !== index} draggable={false} className="h-full w-full shrink-0 snap-center object-contain p-2" />
          ))}
        </div>
        <button onClick={() => setIndex(index - 1)} disabled={!index} aria-label={t('Photo précédente', 'Previous photo')} className={`${arrow} left-2.5`}><Line name="back" /></button>
        <button onClick={() => setIndex(index + 1)} disabled={index === photos.length - 1} aria-label={t('Photo suivante', 'Next photo')} className={`${arrow} right-2.5`}><Line name="next" /></button>
      </div>
      <p aria-live="polite" className="shrink-0 truncate px-4 pt-2 text-center text-sm text-fg-soft">{t(photos[index].alt)}</p>
      <ul {...strip} className="no-bar relative flex shrink-0 items-center gap-1.5 overflow-x-auto px-3 py-3">
        {photos.map((p, i) => (
          <li key={p.src} className="shrink-0">
            <button onClick={() => setIndex(i)} aria-current={i === index} aria-label={t(p.alt)} className="block h-14 w-10 overflow-hidden rounded-lg opacity-60 transition-all duration-300 aria-current:w-14 aria-current:opacity-100 aria-current:ring-2 aria-current:ring-fg"><img src={p.thumb} alt="" loading="lazy" className="size-full object-cover" /></button>
          </li>
        ))}
      </ul>
    </Window>
  )
}
