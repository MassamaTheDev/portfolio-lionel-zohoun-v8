import { useEffect, useRef } from 'react'

/**
 * Un carrousel fait avec le défilement natif : on le glisse au doigt, il se cale sur l'élément le plus proche.
 * index : l'élément à centrer. onIndex : appelé quand le visiteur en choisit un autre en glissant ;
 * sans lui, la bande suit seulement.
 */
export function useCarousel<T extends HTMLElement>(index: number, onIndex?: (index: number) => void) {
  const track = useRef<T>(null)
  const heading = useRef<number | null>(null) // l'élément visé par un défilement que nous avons lancé
  const ready = useRef(false)
  const center = (item: HTMLElement) => item.offsetLeft + item.offsetWidth / 2 - track.current!.clientWidth / 2
  const nearest = () => {
    const gaps = [...track.current!.children].map((item) => Math.abs(center(item as HTMLElement) - track.current!.scrollLeft))
    return gaps.indexOf(Math.min(...gaps))
  }
  useEffect(() => {
    const box = track.current
    const item = box?.children[index] as HTMLElement | undefined
    if (!box || !item) return
    const calm = !ready.current || matchMedia('(prefers-reduced-motion: reduce)').matches
    ready.current = true
    if (onIndex && nearest() === index && heading.current === null) return // le doigt y est déjà
    heading.current = index
    box.scrollTo({ left: center(item), behavior: calm ? 'auto' : 'smooth' })
    // Filet de sécurité : si la cible est hors d'atteinte, on rend la main au visiteur.
    const timer = setTimeout(() => (heading.current = null), 700)
    return () => clearTimeout(timer)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index])
  const release = () => (heading.current = null)
  return {
    ref: track,
    onScroll: () => {
      const now = nearest()
      // Pendant notre propre défilement, les éléments traversés ne comptent pas.
      if (heading.current !== null) { if (now === heading.current) heading.current = null; return }
      if (now !== index) onIndex?.(now)
    },
    onTouchStart: release,
    onWheel: release,
  }
}
