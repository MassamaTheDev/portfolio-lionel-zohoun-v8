import { type HTMLMotionProps, motion } from 'motion/react'
import type { ReactNode } from 'react'
import { icon } from '@/data/content'
import { canDrag } from '@/utils/device'

/** Objet posé de travers sur le bureau, que l'on peut attraper et déplacer. */
export function Draggable({ tilt = 0, className, ...props }: HTMLMotionProps<'div'> & { tilt?: number }) {
  return (
    <motion.div
      drag={canDrag}
      dragMomentum={false}
      initial={{ opacity: 0, scale: 0.92, rotate: tilt }}
      whileInView={{ opacity: 1, scale: 1 }}
      viewport={{ once: true, amount: 0.2 }}
      whileHover={canDrag ? { rotate: 0 } : undefined}
      whileDrag={{ scale: 1.03, zIndex: 20 }}
      transition={{ type: 'spring', stiffness: 260, damping: 24 }}
      className={`${canDrag ? 'cursor-grab active:cursor-grabbing' : ''} ${className}`}
      {...props}
    />
  )
}

/** Titre de section : un post-it avec l'icône du dock, posé sur un grand titre. */
export function SectionTitle({ label, iconName, children }: { label: string; iconName: string; children: ReactNode }) {
  return (
    <div className="flex flex-col items-start">
      <Draggable tilt={-7} className="relative z-10 mb-1.5 flex items-center gap-2 bg-note px-3 py-2 font-semibold text-ink shadow-card sm:px-4 sm:text-lg">
        <img src={icon(iconName)} alt="" className="size-6" draggable={false} />
        {label}
      </Draggable>
      <h2 className="text-[clamp(1.75rem,min(7.4vw,6.5svh),3.1rem)]">{children}</h2>
    </div>
  )
}

export function Pin() {
  return <span aria-hidden className="absolute left-4 top-3 size-4 rounded-full bg-pin shadow-[inset_-2px_-3px_4px_rgb(0_0_0/0.3),3px_5px_4px_rgb(0_0_0/0.25)]" />
}
