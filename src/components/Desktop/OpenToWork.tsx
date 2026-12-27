import { motion } from 'motion/react'
import { useState } from 'react'
import { useDesk } from '@/context/DeskContext'
import { useLang } from '@/context/LangContext'
import { avatar, status } from '@/data/content'

const dot = <i aria-hidden className="relative flex size-2.5"><i className="absolute size-full rounded-full bg-online motion-safe:animate-ping" /><i className="relative size-2.5 rounded-full bg-online" /></i>

/** Le widget « Open to work » du bureau, dans le coin que ni les dossiers ni le dock n'utilisent. Au survol, il invite à écrire. */
export function OpenToWork() {
  const { t } = useLang()
  const desk = useDesk()
  const [open, setOpen] = useState(false)
  if (status.visible === false) return null
  const spring = { type: 'spring', stiffness: 300, damping: 30 } as const
  return (
    <motion.aside
      layout
      transition={spring}
      aria-label={status.label}
      onPointerEnter={(e) => e.pointerType === 'mouse' && setOpen(true)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && setOpen(false)}
      style={{ borderRadius: 22 }}
      className="glass-window absolute inset-x-0 top-10 z-[8] mx-auto w-62 overflow-hidden p-2.5 lg:inset-x-auto lg:bottom-3 lg:left-3 lg:top-auto lg:w-60"
    >
      <motion.button layout="position" transition={spring} aria-expanded={open} onClick={() => setOpen(!open)} className="flex w-full items-center gap-3 rounded-xl text-left">
        <img src={avatar} alt="" className="size-12 shrink-0 rounded-full bg-night object-cover" />
        <span className="min-w-0">
          <span className="flex items-center gap-2 text-sm text-fg-soft">{dot}{status.label}</span>
          <span className="block truncate font-semibold tracking-tight">{status.title}</span>
        </span>
      </motion.button>
      {open && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.08 }} className="px-1 pt-2.5">
          <p className="text-sm leading-snug">{t(status.text)}</p>
          <button onClick={(e) => desk.focus('contact', e.currentTarget)} className="mt-3 w-full rounded-xl bg-fg py-2 text-sm font-semibold text-solid">{t(status.button)}</button>
        </motion.div>
      )}
    </motion.aside>
  )
}
