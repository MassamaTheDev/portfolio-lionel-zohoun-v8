import { AnimatePresence, motion } from 'motion/react'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { Line } from '@/components/Icons/Glyphs'
import { useDesk } from '@/context/DeskContext'
import { useLang } from '@/context/LangContext'
import { icon, notifications } from '@/data/content'

const shell = 'glass group/card relative block h-[4.75rem] w-full overflow-hidden rounded-[1.25rem] text-left'

/** Porté de « card notification » : au survol, la carte glisse et découvre son action. */
function Card({ title, text, time, action, art, href, onSelect }: { title: string; text: string; time: string; action: string; art: ReactNode; href?: string; onSelect?: () => void }) {
  const inside = (
    <>
      <span aria-hidden className="absolute inset-y-0 right-0 grid w-[5.5rem] place-items-center bg-action text-sm font-semibold text-window opacity-0 transition-opacity group-hover/card:opacity-100 group-focus-visible/card:opacity-100">{action}</span>
      <span className="absolute inset-0 flex items-center gap-3 rounded-[1.25rem] bg-solid/72 pl-3 pr-4 text-fg transition-transform duration-300 ease-[cubic-bezier(.25,.46,.45,.94)] group-hover/card:-translate-x-20 group-focus-visible/card:-translate-x-20">
        {art}
        <span className="min-w-0 grow leading-snug">
          <span className="flex items-baseline gap-2"><b className="grow truncate text-[0.9375rem] font-semibold tracking-tight">{title}</b><small className="text-xs text-fg-soft">{time}</small></span>
          <span className="block truncate text-sm text-fg-soft">{text}</span>
        </span>
      </span>
    </>
  )
  if (href) return <a href={href} target="_blank" rel="noreferrer" draggable={false} className={shell}>{inside}</a>
  return <button onClick={onSelect} className={shell}>{inside}</button>
}

const art = (name: string) => <img src={icon(name)} alt="" draggable={false} className="size-11 shrink-0 rounded-[0.6875rem] shadow-card" />

const STAY = 9000 // durée d'affichage de la pile

const AWAY = 40_000 // absence entre deux passages

/** Les trois notifications : elles arrivent de temps en temps, se déplient au clic, et se chassent d'un balayage vers la droite. */
export function Notifications() {
  const { t } = useLang()
  const desk = useDesk()
  const [shown, setShown] = useState<boolean | null>(null) // null : elles ne sont encore jamais venues
  const [away, setAway] = useState(false) // chassées par le visiteur : elles ne reviennent plus
  const swiped = useRef(false)
  const [held, setHeld] = useState(false) // la souris ou le clavier est dessus
  const [unfolded, setUnfolded] = useState(false)
  const box = useRef<HTMLElement>(null)
  useEffect(() => {
    if (held || unfolded || away) return
    const timer = setTimeout(() => setShown(!shown), shown === null ? 2600 : shown ? STAY : AWAY)
    return () => clearTimeout(timer)
  }, [shown, held, unfolded, away])
  const dismiss = () => {
    setAway(true)
    setUnfolded(false)
    setShown(false)
  }
  // Un clic ailleurs replie la pile.
  useEffect(() => {
    if (!unfolded) return
    box.current?.querySelector<HTMLElement>('li > *')?.focus() // le clavier continue dans la première carte
    const outside = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setUnfolded(false)
    addEventListener('pointerdown', outside)
    return () => removeEventListener('pointerdown', outside)
  }, [unfolded])
  const count = notifications.length
  if (!count) return null
  return (
    <AnimatePresence onExitComplete={() => setHeld(false)}>
      {shown && (
        <motion.section
          ref={box}
          aria-label="Notifications"
          initial={{ x: '110%', opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: '110%', opacity: 0 }}
          transition={{ type: 'spring', stiffness: 170, damping: 24 }}
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={{ left: 0.04, right: 0.9 }}
          onPointerDownCapture={() => (swiped.current = false)}
          onDragStart={() => (swiped.current = true)}
          onDragEnd={(_, info) => (info.offset.x > 90 || info.velocity.x > 500) && dismiss()}
          onClickCapture={(e) => { if (swiped.current) { e.preventDefault(); e.stopPropagation() } }}
          onWheel={(e) => e.deltaX < -25 && Math.abs(e.deltaX) > Math.abs(e.deltaY) && dismiss()} // deux doigts sur un trackpad
          onPointerEnter={() => setHeld(true)}
          onPointerLeave={() => setHeld(false)}
          onFocus={() => setHeld(true)}
          onBlur={() => setHeld(false)}
          onKeyDown={(e) => { if (e.key === 'Escape' && unfolded) { e.stopPropagation(); setUnfolded(false) } }}
          className="group absolute right-3 top-10 z-10 w-[min(21rem,calc(100%-1.5rem))] touch-pan-y"
        >
          <motion.ul inert={!unfolded} initial={false} animate={{ height: `${unfolded ? count * 5.25 - 0.5 : 4.75 + (count - 1) * 0.625}rem` }} className="relative">
            {notifications.map((x, i) => (
              <motion.li key={t(x.title)} initial={false} animate={unfolded ? { y: `${i * 5.25}rem`, scale: 1, opacity: 1 } : { y: `${i * 0.625}rem`, scale: 1 - i * 0.055, opacity: 1 - i * 0.2 }} transition={{ type: 'spring', stiffness: 330, damping: 30 }} style={{ zIndex: count - i }} className="absolute inset-x-0 top-0 origin-bottom">
                <Card title={t(x.title)} text={t(x.text)} time={i ? t('maint.', 'now') : t('1 min', '1m ago')} action={t(x.action)} href={x.href} onSelect={() => desk.focus('contact')} art={art(x.icon)} />
              </motion.li>
            ))}
          </motion.ul>
          {!unfolded && (
            <>
              <button onClick={() => setUnfolded(true)} aria-label={t('Déplier les notifications', 'Unfold notifications')} className="absolute inset-0 z-10 rounded-[1.25rem]" />
              <span aria-hidden className="absolute -top-1.5 -left-1.5 z-10 grid size-5 place-items-center rounded-full bg-pin text-xs font-bold text-window">{count}</span>
            </>
          )}
          <button onClick={dismiss} aria-label={t('Chasser les notifications', 'Dismiss notifications')} title={t('Chasser (ou glisser à droite)', 'Dismiss (or swipe right)')} className="absolute -left-2 -top-2 z-20 grid size-6 place-items-center rounded-full border border-line bg-solid text-fg opacity-0 shadow-card transition-opacity focus-visible:opacity-100 group-hover:opacity-100"><Line name="close" className="size-3.5" /></button>
        </motion.section>
      )}
    </AnimatePresence>
  )
}
