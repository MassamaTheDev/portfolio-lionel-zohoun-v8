import { AnimatePresence, motion } from 'motion/react'
import { useRef, useState } from 'react'
import paper1 from '@/assets/images/papier-1.webp'
import paper2 from '@/assets/images/papier-2.webp'
import paper3 from '@/assets/images/papier-3.webp'
import { Lounger } from '@/components/Trash/Lounger'
import { Window } from '@/components/Window/Window'
import { useLang } from '@/context/LangContext'
import { trash } from '@/data/content'

const papers = [paper1, paper2, paper3]

/** Des idées froissées : on les lance à la souris, on clique pour les défroisser, on vide pour tout faire disparaître. */
export function Trash() {
  const { t } = useLang()
  const box = useRef<HTMLDivElement>(null)
  const dragged = useRef(false)
  const [emptied, setEmptied] = useState(false)
  const [reading, setReading] = useState<number | null>(null)
  const idea = reading === null ? null : trash[reading]
  return (
    <Window title={t('Corbeille', 'Trash')} className="h-full">
      <div ref={box} className="relative min-h-0 grow overflow-hidden border-t border-line">
        <p className="p-4 text-center text-fg-soft">
          {emptied ? t('La corbeille est vide. Lui refuse de partir.', 'The trash is empty. He refuses to leave.') : t('Lancez les boules de papier, défroissez-les d\'un clic, ou attrapez le fauteuil.', 'Throw the paper balls, click to unfold them, or grab the armchair.')}
        </p>
        <AnimatePresence>
          {!emptied && trash.map((x, i) => (
            <motion.button
              key={i}
              aria-label={`${t('Défroisser', 'Unfold')} ${t(x.name)}`}
              drag
              dragConstraints={box}
              dragElastic={0.3}
              dragTransition={{ bounceStiffness: 400, bounceDamping: 12, power: 0.5 }}
              onPointerDownCapture={() => (dragged.current = false)}
              onDragStart={() => (dragged.current = true)}
              onClick={() => !dragged.current && setReading(i)}
              initial={{ y: -260, rotate: 0 }}
              animate={{ y: 0, rotate: i * 67 }}
              exit={{ top: '110%', scale: 0.2, rotate: i * 67 + 400, transition: { duration: 0.5, delay: i * 0.07, ease: 'easeIn' } }}
              transition={{ type: 'spring', stiffness: 160, damping: 11, delay: i * 0.06 }}
              whileHover={{ scale: 1.08 }}
              style={{ left: `${x.x}%`, top: `${x.y}%` }}
              className="absolute size-20 cursor-grab touch-none rounded-full active:cursor-grabbing sm:size-24"
            >
              <img src={papers[i % 3]} alt="" draggable={false} className="size-full drop-shadow-lg" />
            </motion.button>
          ))}
        </AnimatePresence>
        <Lounger />
        <AnimatePresence>
          {idea && (
            <motion.div
              key={reading}
              initial={{ scale: 0.15, rotate: -200, opacity: 0 }}
              animate={{ scale: 1, rotate: -2, opacity: 1 }}
              exit={{ scale: 0.15, rotate: 160, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 220, damping: 20 }}
              className="absolute inset-0 z-30 m-auto flex h-fit w-[min(22rem,88%)] flex-col gap-3 bg-window text-ink bg-[linear-gradient(115deg,transparent_48%,rgb(0_0_0/0.05)_49%,transparent_62%),linear-gradient(20deg,transparent_40%,rgb(0_0_0/0.05)_41%,transparent_58%)] p-6 shadow-window"
            >
              <p className="font-mono font-bold [overflow-wrap:anywhere]">{t(idea.name)}</p>
              <p aria-live="polite" className="text-lg leading-snug">{t(idea.reason)}</p>
              <button autoFocus onClick={() => setReading(null)} className="w-fit rounded-lg bg-ink px-4 py-2 font-medium text-window">{t('Refroisser', 'Crumple again')}</button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <div className="flex shrink-0 items-center justify-between gap-3 border-t border-line p-3 pl-4">
        <span className="text-sm text-fg-soft">{emptied ? t('Aucun élément', 'No items') : `${trash.length} ${t('éléments', 'items')}`}</span>
        <button onClick={() => { setReading(null); setEmptied(!emptied) }} className="rounded-lg bg-fg/7 px-4 py-2 font-medium hover:bg-fg/14">
          {emptied ? t('Tout récupérer', 'Put it all back') : t('Vider la corbeille', 'Empty trash')}
        </button>
      </div>
    </Window>
  )
}
