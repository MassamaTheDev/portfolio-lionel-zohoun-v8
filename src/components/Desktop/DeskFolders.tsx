import { motion } from 'motion/react'
import { useRef } from 'react'
import { ItemIcon } from '@/components/Project/ItemIcon'
import { useDesk } from '@/context/DeskContext'
import { useLang } from '@/context/LangContext'
import { items } from '@/data/content'
import { canDrag } from '@/utils/device'

// Places sur le bureau, en % : [x, y] sur ordinateur, autour du portrait, puis sur téléphone.
const slots: { desk: [number, number]; phone: [number, number] }[] = [
  { desk: [5, 9], phone: [5, 29] },
  { desk: [23, 6], phone: [76, 28] },
  { desk: [11, 66], phone: [5, 51] },
  { desk: [64, 7], phone: [78, 52] },
  { desk: [88, 62], phone: [5, 71] },
  { desk: [27, 75], phone: [39, 84] },
  { desk: [73, 74], phone: [76, 70] },
]

/** Les dossiers éparpillés : ils flottent, se lancent à la souris et s'ouvrent au clic. */
export function DeskFolders() {
  const { t } = useLang()
  const { openItem, tidied } = useDesk()
  const area = useRef<HTMLUListElement>(null)
  const dragged = useRef(false)
  return (
    <ul ref={area} aria-label={t('Projets', 'Projects')} className="absolute inset-x-2 bottom-24 top-10 lg:inset-x-6">
      {items.filter((item) => item.desk).slice(0, slots.length).map((p, i) => (
        <motion.li
          key={`${p.title}${tidied}`} // changer de clé remet le dossier à sa place
          drag={canDrag}
          dragConstraints={area}
          dragElastic={0.25}
          dragTransition={{ power: 0.2, timeConstant: 260, bounceStiffness: 300, bounceDamping: 18 }}
          onPointerDownCapture={() => (dragged.current = false)}
          onDragStart={() => (dragged.current = true)}
          initial={{ opacity: 0, scale: 0.4 }}
          animate={{ opacity: 1, scale: 1 }}
          whileHover={{ zIndex: 5 }}
          whileDrag={{ scale: 1.08, zIndex: 10 }}
          transition={{ type: 'spring', stiffness: 240, damping: 18, delay: 0.5 + i * 0.09 }}
          style={{ '--x': `${slots[i].desk[0]}%`, '--y': `${slots[i].desk[1]}%`, '--mx': `${slots[i].phone[0]}%`, '--my': `${slots[i].phone[1]}%` } as never}
          className={`absolute left-(--mx) top-(--my) w-[clamp(3.4rem,15.5vw,5.25rem)] lg:left-(--x) lg:top-(--y) lg:w-[clamp(3.5rem,min(5vw,8.2svh),6rem)] ${canDrag ? 'cursor-grab active:cursor-grabbing' : ''}`}
        >
          {/* Chaque dossier flotte à son rythme, et s'arrête sous la souris pour rester facile à attraper. */}
          <div className="hover:[animation-play-state:paused] motion-safe:animate-float" style={{ animationDuration: `${6 + i * 0.9}s`, animationDelay: `${i * -2.3}s` }}>
            {/* Un déplacement se termine aussi par un clic : on ne l'interprète pas comme une ouverture. */}
            <ItemIcon item={p} onOpen={(icon) => !dragged.current && openItem(p, icon)} label="text-fg [text-shadow:0_0_3px_var(--color-wall),0_0_6px_var(--color-wall),0_0_12px_var(--color-wall)]" />
          </div>
        </motion.li>
      ))}
    </ul>
  )
}
