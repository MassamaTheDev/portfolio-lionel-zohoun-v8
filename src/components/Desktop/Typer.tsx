import { useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { type Text, useLang } from '@/context/LangContext'

type TyperProps = {
  texts: { text: Text }[]
  typingSpeed?: number
  deletingSpeed?: number
  pause?: number
  delay?: number
  loop?: boolean
  /** Garde dès le départ la place du texte complet, pour que la ligne ne bouge pas. */
  reserve?: boolean
  /** Le curseur continue de clignoter une fois le texte écrit, comme dans un terminal. */
  stay?: boolean
  onDone?: () => void
}

/** Porté de « animated text typer » : écrit chaque texte lettre à lettre, l'efface, puis passe au suivant. */
export function Typer({ texts, typingSpeed = 75, deletingSpeed = 30, pause = 1500, delay = 0, loop = false, reserve, stay, onDone }: TyperProps) {
  const { t } = useLang()
  const still = useReducedMotion()
  const [{ index, count, deleting }, setStep] = useState({ index: 0, count: 0, deleting: false })
  const full = t(texts[index].text)
  const shown = still ? full.length : Math.min(count, full.length)
  const over = !loop && shown === full.length

  useEffect(() => {
    if (still || over) return
    const first = index === 0 && count === 0 && !deleting
    const wait = first ? delay + typingSpeed : count >= full.length && !deleting ? pause : deleting ? deletingSpeed : typingSpeed
    const timer = setTimeout(() => {
      setStep((s) => {
        if (s.deleting) return s.count > 0 ? { ...s, count: s.count - 1 } : { index: (s.index + 1) % texts.length, count: 0, deleting: false }
        return s.count >= full.length ? { ...s, count: full.length, deleting: true } : { ...s, count: s.count + 1 }
      })
    }, wait)
    return () => clearTimeout(timer)
  }, [still, over, index, count, deleting, full.length, delay, pause, typingSpeed, deletingSpeed, texts.length])

  // La référence garde la dernière version de onDone sans relancer l'effet.
  const done = useRef(onDone)
  useEffect(() => { done.current = onDone })
  useEffect(() => { if (over) done.current?.() }, [over])

  return (
    <span className="relative inline-block">
      <span className="sr-only">{texts.map((x) => t(x.text)).join(', ')}</span>
      {reserve && <span aria-hidden className="invisible">{full}</span>}
      <span aria-hidden className={reserve ? 'absolute left-0 top-0 whitespace-nowrap' : undefined}>
        {full.slice(0, shown)}
        {stay ? <i className="ml-[0.05em] inline-block h-[0.1em] w-[0.42em] bg-current motion-safe:animate-cursor" /> : !over && !still && <i className="animate-cursor not-italic">_</i>}
        {!reserve && '\u200b'}
      </span>
    </span>
  )
}
