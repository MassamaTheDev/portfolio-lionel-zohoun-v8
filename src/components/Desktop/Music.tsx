import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { Line } from '@/components/Icons/Glyphs'
import { useDesk } from '@/context/DeskContext'
import { useLang } from '@/context/LangContext'
import { icon, tracks } from '@/data/content'
import { useNarrow } from '@/hooks/useNarrow'
import { loadSpotify, type Player } from '@/services/spotify'
import { canDrag } from '@/utils/device'

/** Le lecteur Spotify du bureau. On le déplace, on le ferme avec sa croix ou en le jetant hors de l'écran. */
export function Music() {
  const { t } = useLang()
  const { music, setMusic } = useDesk()
  const narrow = useNarrow()
  if (!tracks.length) return null
  return (
    <AnimatePresence>
      {music ? <Deck key="lecteur" onClose={() => setMusic(false)} /> : narrow && (
        <button key="bouton" onClick={() => setMusic(true)} aria-label={t('Ouvrir le lecteur Spotify', 'Open the Spotify player')} className="glass-window absolute right-2 top-12 z-[8] grid size-11 place-items-center rounded-full lg:hidden"><img src={icon('spotify')} alt="" className="size-6 rounded-full" /></button>
      )}
    </AnimatePresence>
  )
}

function Deck({ onClose }: { onClose: () => void }) {
  const { t } = useLang()
  const slot = useRef<HTMLDivElement>(null)
  const player = useRef<Player | null>(null)
  const [at, setAt] = useState(0)
  const [state, setState] = useState<'off' | 'loading' | 'ready' | 'failed'>('off')
  const [playing, setPlaying] = useState(false)
  const track = tracks[at]
  const gone = useRef(false)
  // Fermer le widget coupe la musique.
  useEffect(() => {
    gone.current = false
    return () => {
      gone.current = true
      player.current?.destroy()
      player.current = null
    }
  }, [])

  const begin = async (index: number) => {
    setState('loading')
    try {
      const api = await loadSpotify()
      if (gone.current || !slot.current) return
      // Spotify remplace l'élément qu'on lui donne : on lui en crée un, hors de React.
      const seat = slot.current.appendChild(document.createElement('div'))
      api.createController(seat, { url: tracks[index].link, width: '100%', height: 80 }, (made) => {
        if (gone.current) return made.destroy()
        player.current = made
        made.addListener('playback_update', (e) => setPlaying(!e.data.isPaused))
        made.addListener('ready', () => made.play())
        setState('ready')
      })
    } catch {
      if (!gone.current) setState('failed')
    }
  }
  const go = (by: number) => {
    const next = (at + by + tracks.length) % tracks.length
    setAt(next)
    player.current?.loadEntity(tracks[next].link)
    player.current?.play()
  }
  const toggle = () => {
    if (!player.current) return state !== 'loading' && void begin(at)
    if (playing) player.current.pause()
    else player.current.resume()
    setPlaying(!playing) // Spotify confirme ensuite avec « playback_update »
  }
  const button = 'grid size-8 shrink-0 place-items-center rounded-full hover:bg-fg/14'
  return (
    <motion.aside
      aria-label={t('Lecteur Spotify', 'Spotify player')}
      drag={canDrag}
      dragMomentum={false}
      onDragEnd={(_, { point, velocity }) => {
        const out = point.x < 24 || point.x > innerWidth - 24 || point.y < 24 || point.y > innerHeight - 24
        if (out || Math.hypot(velocity.x, velocity.y) > 1800) onClose()
      }}
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.8 }}
      className={`glass-window group/deck absolute right-3 bottom-24 z-[8] rounded-[1.375rem] p-2.5 max-sm:left-3 xl:bottom-3 ${state === 'ready' ? 'sm:w-[max(20.5rem,302px)]' : 'sm:w-72'} ${canDrag ? 'cursor-grab active:cursor-grabbing' : ''}`}
    >
      <div className="flex items-center gap-2.5">
        <img src={icon('spotify')} alt="" draggable={false} className="size-10 shrink-0 rounded-xl" />
        <span className="min-w-0 grow leading-tight">
          <span aria-live="polite" className="block truncate text-sm font-semibold">{track.title}</span>
          <span className="block truncate text-xs text-fg-soft">{track.artist}</span>
        </span>
        <span className="-mr-1 flex">
          {tracks.length > 1 && <button onClick={() => go(-1)} aria-label={t('Titre précédent', 'Previous track')} className={`${button} -scale-x-100`}><Line name="skip" className="size-4 fill-current" /></button>}
          <button onClick={toggle} aria-label={playing ? 'Pause' : t('Lecture', 'Play')} aria-busy={state === 'loading'} className={`${button} ${state === 'loading' ? 'animate-pulse' : ''}`}><Line name={playing ? 'pause' : 'play'} className="size-5 fill-current" /></button>
          {tracks.length > 1 && <button onClick={() => go(1)} aria-label={t('Titre suivant', 'Next track')} className={button}><Line name="skip" className="size-4 fill-current" /></button>}
        </span>
      </div>
      {/* 302px au minimum : en dessous de 280px, Spotify coupe son lecteur. */}
      {/* Spotify pose ici son propre lecteur, avec la pochette et la barre de lecture. */}
      <div ref={slot} className={state === 'ready' ? 'mt-2.5 h-20 overflow-hidden rounded-xl' : 'hidden'} />
      {state === 'failed' && <p role="status" className="px-1 pt-2 text-xs leading-snug text-fg-soft">{t('Spotify est bloqué ici.', 'Spotify is blocked here.')} <a href={track.link} target="_blank" rel="noreferrer" className="font-semibold text-link underline underline-offset-2">{t('Ouvrir le titre dans Spotify', 'Open the track in Spotify')}</a></p>}
      <button onClick={onClose} aria-label={t('Retirer le lecteur', 'Remove the player')} title={t('Retirer (ou jeter hors de l\'écran)', 'Remove (or throw it off screen)')} className="absolute -right-1.5 -top-1.5 grid size-6 place-items-center rounded-full border border-line bg-solid shadow-card transition-opacity focus-visible:opacity-100 lg:opacity-0 lg:group-hover/deck:opacity-100"><Line name="close" className="size-3.5" /></button>
    </motion.aside>
  )
}
