import { motion, type MotionValue, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react'
import { useRef, useSyncExternalStore } from 'react'
import { useDesk } from '@/context/DeskContext'
import { useLang } from '@/context/LangContext'
import { dock, icon } from '@/data/content'
import { rem } from '@/utils/device'

// Huit icônes doivent tenir sur la largeur d'un téléphone ; au-delà, elles suivent la taille de l'écran.
const iconSize = () => (innerWidth < 640 ? innerWidth * 0.09 : 3.125 * rem())

const onResize = (update: () => void) => {
  addEventListener('resize', update)
  return () => removeEventListener('resize', update)
}

function DockIcon({ mouseX, item }: { mouseX: MotionValue<number>; item: (typeof dock)[number][number] }) {
  const { t } = useLang()
  const desk = useDesk()
  const still = useReducedMotion()
  const ref = useRef<HTMLLIElement>(null)
  const base = useSyncExternalStore(onResize, iconSize) // relit la taille à chaque changement de fenêtre
  // Plus la souris est proche de l'icône, plus l'icône grandit.
  const distance = useTransform(mouseX, (x) => {
    const box = ref.current?.getBoundingClientRect()
    return box ? x - box.left - box.width / 2 : Infinity
  })
  const size = useSpring(useTransform(distance, [-2.8 * base, 0, 2.8 * base], [base, base * (still ? 1 : 1.6), base]), { mass: 0.1, stiffness: 150, damping: 12 })
  const running = desk.open.includes(item.app) || desk.minimized.includes(item.app) || (item.app === 'finder' && desk.minimized.includes('projet'))
  return (
    <motion.li ref={ref} style={{ width: size, height: size }} className="group relative">
      <motion.button
        id={`dock-${item.app}`}
        aria-label={t(item.label)}
        aria-expanded={desk.open.includes(item.app)}
        whileTap={{ scale: 0.85 }}
        onClick={(e) => desk.launch(item.app, e.currentTarget)}
        className="relative block size-full rounded-xl"
      >
        <img src={icon(item.icon)} alt="" draggable={false} className="absolute inset-x-0 bottom-0 w-full" />
      </motion.button>
      {running && <i aria-hidden className="absolute -bottom-1.5 left-1/2 size-1 -translate-x-1/2 rounded-full bg-fg" />}
      <span aria-hidden className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md border border-line bg-solid px-2.5 py-1 text-sm text-fg opacity-0 shadow-card transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
        {t(item.label)}
      </span>
    </motion.li>
  )
}

/** Porté de « dock navigation » : effet de loupe et plateau en verre, dont la hauteur ne bouge pas. */
export function Dock() {
  const mouseX = useMotionValue(Infinity)
  const separator = <li aria-hidden className="mx-0.5 h-9 w-px self-center bg-fg/35 sm:h-11" />
  return (
    <nav aria-label="Dock" onPointerMove={(e) => e.pointerType === 'mouse' && mouseX.set(e.clientX)} onPointerLeave={() => mouseX.set(Infinity)} className="glass fixed bottom-3 left-1/2 z-40 -translate-x-1/2 rounded-2xl sm:rounded-3xl">
      <ul className="flex h-14 items-end gap-1.5 px-2.5 pb-2.5 sm:h-[4.4rem] sm:gap-3 sm:px-3.5">
        {dock[0].map((item) => <DockIcon key={item.app} mouseX={mouseX} item={item} />)}
        {separator}
        {dock[1].map((item) => <DockIcon key={item.app} mouseX={mouseX} item={item} />)}
      </ul>
    </nav>
  )
}
