import { animate, motion, useMotionValue, useReducedMotion, useSpring, useTransform, useVelocity } from 'motion/react'
import { useEffect, useState } from 'react'
import armchair from '@/assets/images/fauteuil.webp'
import { useLang } from '@/context/LangContext'
import { canDrag } from '@/utils/device'

// Une vraie chute accélère vers le sol et ralentit vers le haut : ce sont les deux moitiés d'une parabole.
const down = [1 / 3, 0, 2 / 3, 1 / 3] as const

const up = [1 / 3, 2 / 3, 2 / 3, 1] as const

// Seule la silhouette réagit à la souris, pas les coins vides de l'image.
const outline = 'polygon(66% 0, 86% 0, 100% 18%, 100% 60%, 90% 76%, 66% 84%, 53% 86%, 45% 100%, 25% 100%, 32% 72%, 18% 74%, 0 62%, 0 52%, 32% 27%, 52% 22%)'

/** Lionel dans son fauteuil : il tombe dans la corbeille, rebondit, flotte, et se laisse attraper ou lancer. */
export function Lounger() {
  const { t } = useLang()
  const still = useReducedMotion()
  const [landed, setLanded] = useState(!!still)
  const x = useMotionValue(0)
  const y = useMotionValue(still ? 0 : -innerHeight * 0.9)
  // Plus on le déplace vite, plus il penche ; plus il est haut, plus son ombre s'efface.
  const rotate = useSpring(useTransform(useVelocity(x), [-1800, 1800], [-20, 20]), { stiffness: 200, damping: 14 })
  const shade = useTransform(y, [-500, 0], [0.12, 1])

  useEffect(() => {
    if (still) return
    const h = innerHeight * 0.9
    const fall = animate(y, [-h, 0, -h * 0.1, 0, -h * 0.025, 0], { delay: 0.35, duration: 1.7, times: [0, 0.48, 0.65, 0.82, 0.91, 1], ease: [down, up, down, up, down] })
    void fall.then(() => setLanded(true))
    return () => fall.stop()
  }, [still, y])

  /** Lâché, il garde son élan, puis revient à sa place en rebondissant. */
  const release = (vx: number, vy: number) => {
    void animate(x, 0, { type: 'spring', stiffness: 60, damping: 7, velocity: vx })
    void animate(y, 0, { type: 'spring', stiffness: 120, damping: 8, velocity: vy })
  }

  return (
    <div className="absolute bottom-7 right-[4%] w-fit">
      <motion.div aria-hidden style={{ x, opacity: shade, scale: shade }} className="absolute inset-x-[16%] -bottom-[9%] h-[12%]">
        <div className={`size-full rounded-[50%] bg-black/70 blur-xl ${landed ? 'motion-safe:animate-shade' : ''}`} />
      </motion.div>
      <motion.div
        drag={canDrag}
        dragMomentum={false}
        onDragEnd={(_, info) => release(info.velocity.x, info.velocity.y)}
        onTap={() => landed && !still && release(0, -800)}
        whileDrag={{ scale: 1.04 }}
        style={{ x, y, rotate }}
        className="pointer-events-none relative z-20"
      >
        <img src={armchair} alt={t('Lionel assis dans un fauteuil, une tasse à la main', 'Lionel sitting in an armchair, a mug in hand')} draggable={false} style={{ clipPath: outline }} className={`pointer-events-auto max-h-[11rem] select-none ${canDrag ? 'cursor-grab active:cursor-grabbing' : ''} sm:max-h-[19rem] ${landed ? 'motion-safe:animate-hover' : ''}`} />
      </motion.div>
    </div>
  )
}
