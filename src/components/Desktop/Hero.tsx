import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react'
import { useState } from 'react'
import { DeskFolders } from '@/components/Desktop/DeskFolders'
import { Music } from '@/components/Desktop/Music'
import { Notifications } from '@/components/Desktop/Notifications'
import { OpenToWork } from '@/components/Desktop/OpenToWork'
import { Typer } from '@/components/Desktop/Typer'
import { useLang } from '@/context/LangContext'
import { portrait } from '@/data/content'

/** Le bureau : le dégradé noir, le portrait, le nom qui s'écrit de part et d'autre, et les dossiers éparpillés. */
export function Hero() {
  const { t } = useLang()
  const still = useReducedMotion()
  const [first, setFirst] = useState(false)
  // Le portrait suit la souris de quelques pixels, le nom part dans l'autre sens : cela creuse la profondeur.
  const mouse = useMotionValue(0)
  const drift = useSpring(mouse, { stiffness: 60, damping: 18 })
  const near = useTransform(drift, [-1, 1], [14, -14])
  const far = useTransform(drift, [-1, 1], [-10, 10])
  const name = 'text-[10.2vw] leading-none lg:text-[clamp(4rem,min(8.2vw,14.5svh),12rem)]'
  return (
    <main onPointerMove={(e) => !still && e.pointerType === 'mouse' && mouse.set((e.clientX / innerWidth) * 2 - 1)} className="absolute inset-0 overflow-hidden text-fg">
      <motion.h1 aria-label="Lionel Zohoun" style={{ x: far }} className="absolute inset-x-0 top-[9.2rem] flex justify-center gap-[2.6vw] lg:top-[25.5svh] lg:gap-[23svh]">
        <span aria-hidden className={`lg:flex-1 lg:text-right ${name}`}><Typer texts={[{ text: 'Lionel' }]} reserve delay={500} typingSpeed={95} onDone={() => setFirst(true)} /></span>
        <span aria-hidden className={`lg:flex-1 ${name}`}>{first ? <Typer texts={[{ text: 'Zohoun' }]} reserve stay typingSpeed={95} /> : <span className="invisible">Zohoun</span>}</span>
      </motion.h1>
      <motion.div style={{ x: near }} className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center">
        <motion.img
          src={portrait.src}
          alt={t(portrait.alt)}
          fetchPriority="high"
          initial={{ y: '35%', opacity: 0, scale: 1.06 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          transition={{ type: 'spring', stiffness: 55, damping: 17, delay: 0.1 }}
          className="h-[62svh] max-w-none translate-y-0 object-contain object-bottom [mask-image:linear-gradient(black_70%,transparent)] lg:h-[86svh]"
        />
      </motion.div>
      <DeskFolders />
      <OpenToWork />
      <Music />
      <Notifications />
    </main>
  )
}
