import Matter from 'matter-js'
import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { useLang } from '@/context/LangContext'
import { falling, simpleLink, status } from '@/data/content'
import { useNow } from '@/hooks/useNow'
import { canDrag } from '@/utils/device'

/** L'écran verrouillé : l'heure, et des étiquettes de verre qui tombent une fois, puis restent là jusqu'au clic. */
export function LockScreen({ onOpen, onDone }: { onOpen: () => void; onDone: () => void }) {
  const { lang, t } = useLang()
  const still = useReducedMotion()
  const now = useNow()
  const box = useRef<HTMLDivElement>(null)
  const [opened, setOpened] = useState(false)
  const floor = useRef<() => void>(() => {}) // retire le sol, une fois la physique lancée
  const pressed = useRef({ x: 0, y: 0 })

  const enter = () => {
    if (opened) return
    setOpened(true)
    floor.current()
    onOpen()
    setTimeout(onDone, still ? 300 : 1300)
  }

  useEffect(() => {
    const area = box.current
    if (!area || still) return
    let stop = () => {}
    let gone = false
    const start = () => {
      const { Bodies, Body, Composite, Engine, Mouse, MouseConstraint } = Matter
      const w = area.clientWidth
      const h = area.clientHeight
      const engine = Engine.create({ gravity: { x: 0, y: 1.3 } })
      const wall = { isStatic: true }
      const ground = Bodies.rectangle(w / 2, h + 50, w * 3, 100, wall)
      const pieces = [...area.querySelectorAll<HTMLElement>('[data-piece]')].map((element, i) => {
        const { offsetWidth: pw, offsetHeight: ph } = element
        const body = Bodies.rectangle(pw / 2 + (w - pw) * Math.random(), -ph - i * ph * 2.4, pw, ph, { chamfer: { radius: ph * 0.45 }, restitution: 0.32, friction: 0.01, frictionStatic: 0.05, frictionAir: 0.008, density: 0.001 })
        Body.setInertia(body, body.inertia * 3) // plus lentes à tourner : elles se posent rarement à l'envers
        Body.setAngularVelocity(body, (Math.random() - 0.5) * 0.02)
        return { element, body, pw, ph }
      })
      Composite.add(engine.world, [ground, Bodies.rectangle(-50, 0, 100, h * 8, wall), Bodies.rectangle(w + 50, 0, 100, h * 8, wall), ...pieces.map((p) => p.body)])
      // À la souris, on peut attraper et lancer les étiquettes. Au doigt, toucher l'écran sert à entrer.
      const mouse = canDrag ? Mouse.create(area) : null
      if (mouse) Composite.add(engine.world, MouseConstraint.create(engine, { mouse, constraint: { stiffness: 0.2 } }))
      let frame = 0
      let last = performance.now()
      const draw = (time: number) => {
        // Des pas courts et réguliers : la chute garde la même vitesse à 60 ou 120 images par seconde.
        for (last = Math.max(last, time - 50); last + 8 <= time; last += 8) Engine.update(engine, 8)
        for (const { element, body, pw, ph } of pieces) element.style.transform = `translate(${body.position.x - pw / 2}px, ${body.position.y - ph / 2}px) rotate(${body.angle}rad)`
        frame = requestAnimationFrame(draw)
      }
      frame = requestAnimationFrame(draw)
      floor.current = () => {
        Composite.remove(engine.world, ground)
        engine.gravity.y = 3
      }
      stop = () => {
        cancelAnimationFrame(frame)
        floor.current = () => {}
        Engine.clear(engine)
        if (mouse) Mouse.clearSourceEvents(mouse)
      }
    }
    // La taille des étiquettes n'est juste qu'une fois la police chargée.
    void document.fonts.ready.then(() => !gone && start())
    return () => {
      gone = true
      stop()
    }
  }, [still])

  // Au clavier, Entrée ou Espace ouvrent la session.
  useEffect(() => {
    const press = (e: KeyboardEvent) => ['Enter', ' '].includes(e.key) && !(e.target as Element).closest('a, button') && enter()
    addEventListener('keydown', press)
    return () => removeEventListener('keydown', press)
  })

  const locale = lang === 'fr' ? 'fr-FR' : 'en-US'
  return (
    <div
      ref={box}
      onPointerDown={(e) => (pressed.current = { x: e.clientX, y: e.clientY })}
      // Un clic sur place ouvre la session ; un glissé ne fait que lancer une étiquette.
      onClick={(e) => !(e.target as Element).closest('a') && Math.hypot(e.clientX - pressed.current.x, e.clientY - pressed.current.y) < 6 && enter()}
      className={`fixed inset-0 z-[60] cursor-pointer touch-none select-none overflow-hidden text-fg ${opened ? 'pointer-events-none' : ''}`}
    >
      <motion.div animate={opened ? { opacity: 0, y: -40 } : { opacity: 1, y: 0 }} transition={{ duration: 0.35 }} className="absolute inset-x-6 top-[8svh] text-center">
        <p className="text-lg font-medium text-fg-soft first-letter:uppercase">{now.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        <p className="text-[clamp(5.5rem,min(13vw,21svh),12rem)] font-semibold leading-[0.95] tracking-[-0.04em] tabular-nums">{now.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', hour12: false })}</p>
      </motion.div>
      {!still && (
        <div aria-hidden>
          {falling.map((label) => (
            <span key={t(label)} data-piece style={{ transform: 'translateY(-400%)' }} className={`glass absolute left-0 top-0 whitespace-nowrap rounded-full px-[0.75em] py-[0.35em] text-[6vw] font-semibold leading-tight tracking-tight lg:text-[clamp(1.5rem,min(3vw,5.4svh),4rem)] ${canDrag ? 'cursor-grab active:cursor-grabbing' : ''}`}>{t(label)}</span>
          ))}
        </div>
      )}
      {/* Lien d'évitement : invisible, il n'apparaît qu'à la touche Tab. Les lecteurs d'écran et Google le suivent. */}
      <a {...simpleLink} className="glass sr-only z-10 rounded-full focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:px-4 focus:py-1.5">{t('Aller à la version simple', 'Go to the simple version')}</a>
      {/* Le nom et l'invitation à entrer, au centre exact de l'écran. */}
      <motion.div animate={{ opacity: opened ? 0 : 1 }} className="absolute inset-x-6 top-1/2 flex -translate-y-1/2 flex-col items-center text-center">
        <h1 className="text-2xl font-medium normal-case tracking-tight [word-spacing:normal]">{t('Portfolio de Lionel Zohoun', 'Portfolio of Lionel Zohoun')}</h1>
        <p className="mt-1 text-fg-soft">{status.title}</p>
        <button className="glass mt-6 rounded-full px-5 py-2.5 font-medium">{canDrag ? t('Cliquez n\'importe où pour entrer', 'Click anywhere to enter') : t('Touchez l\'écran pour entrer', 'Tap anywhere to enter')}</button>
      </motion.div>
    </div>
  )
}
