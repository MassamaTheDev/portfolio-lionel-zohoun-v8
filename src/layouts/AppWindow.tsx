import { motion, useDragControls, useMotionValue } from 'motion/react'
import { type ReactNode, useRef } from 'react'
import { TitleBar, TrafficLights, WindowControls } from '@/components/Window/Window'
import { type Box, useDesk } from '@/context/DeskContext'
import { type AppId } from '@/data/content'
import { useAppFocus } from '@/hooks/useAppFocus'
import { canDrag, rem } from '@/utils/device'

const spring = { type: 'spring', stiffness: 260, damping: 30, mass: 0.9 } as const

/** Porté de « project window morph » : la fenêtre part exactement de l'icône, à sa taille, puis grandit jusqu'à sa place. */
const morph = (from: Box | undefined, to: Box) => {
  const start = from
    ? { x: from.left - to.left, y: from.top - to.top, scaleX: from.width / to.width, scaleY: from.height / to.height, opacity: 0.2 }
    : { x: to.width * 0.1, y: to.height * 0.1, scaleX: 0.8, scaleY: 0.8, opacity: 0 }
  return {
    initial: start,
    animate: { x: 0, y: 0, scaleX: 1, scaleY: 1, opacity: 1, transition: { ...spring, opacity: { duration: 0.18 } } },
    exit: { ...start, opacity: 0, transition: { duration: 0.26, ease: [0.4, 0, 0.7, 0.2] } },
  } as const
}

const dockIcon = (id: AppId) => document.getElementById(`dock-${id}`)?.getBoundingClientRect()

const useControls = (id: AppId) => {
  const desk = useDesk()
  return { onClose: () => desk.close(id), onMinimize: () => desk.minimize(id) }
}

type FrameProps = { id: AppId; label: string; width: number; height: number; morphing?: boolean; children: ReactNode }

/** Une fenêtre du bureau : elle se déplace, se réduit et passe devant au clic. */
export function AppWindow({ id, label, width, height, morphing, children }: FrameProps) {
  const desk = useDesk()
  const controls = useControls(id)
  const area = useRef<HTMLDivElement>(null)
  const frame = useRef<HTMLDivElement>(null)
  const drag = useDragControls()
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  useAppFocus(frame)

  // width et height sont donnés pour 1rem = 16px, unit les ramène à l'écran du visiteur.
  const unit = rem() / 16
  const w = Math.min(width * unit, innerWidth - 24 * unit)
  const h = Math.min(height * unit, innerHeight - 136 * unit)
  const target = { left: (innerWidth - w) / 2, top: 40 * unit + (innerHeight - 136 * unit - h) / 2, width: w, height: h }
  const from = desk.origins[id] ?? dockIcon(id)
  return (
    <>
      {/* Cliquer à côté ferme une fenêtre issue d'une icône ; à côté d'Apps ou des liens, cela les réduit. */}
      {(morphing || id === 'apps' || id === 'safari') && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={morphing ? controls.onClose : controls.onMinimize} className={`fixed inset-0 ${morphing ? 'bg-black/30' : ''}`} />
      )}
      <div ref={area} className={`pointer-events-none fixed inset-x-0 bottom-0 top-7 grid grid-cols-[minmax(0,1fr)] place-items-center px-3 pb-24 pt-3`}>
        <motion.div
          {...morph(from, target)}
          ref={frame}
          role="dialog"
          aria-label={label}
          tabIndex={-1}
          drag={canDrag}
          dragControls={drag}
          dragListener={false}
          dragMomentum={false}
          dragConstraints={area}
          dragElastic={0.1}
          onPointerDownCapture={() => desk.focus(id)}
          style={{ x, y, originX: 0, originY: 0, maxWidth: `${width / 16}rem`, height: `min(${height / 16}rem, 100svh - 8.5rem)` }}
          className="glass-window pointer-events-auto flex max-h-full w-full flex-col overflow-hidden rounded-[1.375rem] text-fg outline-none *:min-h-0 *:grow"
        >
          <WindowControls value={{ ...controls, onGrab: (e) => drag.start(e) }}>{children}</WindowControls>
        </motion.div>
      </div>
    </>
  )
}

/** Une page en plein écran, sous la barre de menus : À propos. */
export function FullPage({ id, label, className, children }: { id: AppId; label: string; className: string; children: ReactNode }) {
  const desk = useDesk()
  const controls = useControls(id)
  const frame = useRef<HTMLDivElement>(null)
  useAppFocus(frame)
  return (
    <motion.div
      {...morph(desk.origins[id] ?? dockIcon(id), { left: 0, top: 1.75 * rem(), width: innerWidth, height: innerHeight - 1.75 * rem() })}
      ref={frame}
      role="dialog"
      aria-label={label}
      tabIndex={-1}
      onPointerDownCapture={() => desk.focus(id)}
      style={{ originX: 0, originY: 0 }}
      className={`fixed inset-x-0 bottom-0 top-7 flex flex-col overflow-hidden outline-none ${className}`}
    >
      <WindowControls value={controls}>
        <TitleBar className="absolute inset-x-0 top-0 z-20 h-10 px-4"><TrafficLights /></TitleBar>
        <div tabIndex={0} role="group" aria-label={label} className="grow overflow-y-auto overflow-x-clip focus-visible:-outline-offset-4">{children}</div>
      </WindowControls>
    </motion.div>
  )
}
