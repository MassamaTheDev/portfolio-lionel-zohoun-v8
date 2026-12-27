import { useRef } from 'react'
import { Typer } from '@/components/Desktop/Typer'
import { Line } from '@/components/Icons/Glyphs'
import { Draggable, Pin, SectionTitle } from '@/components/Window/Draggable'
import { Window, WindowControls } from '@/components/Window/Window'
import { useDesk } from '@/context/DeskContext'
import { useLang } from '@/context/LangContext'
import { about, contact } from '@/data/content'

export function About() {
  const { t, lang } = useLang()
  const desk = useDesk()
  const dragged = useRef(false)
  return (
    // Sur ordinateur, tout tient dans la hauteur de l'écran : les tailles suivent la fenêtre, rien ne défile.
    <div className="desk-grid min-h-full px-5 pb-28 pt-14 sm:px-8 lg:flex lg:h-full lg:items-center lg:pb-22 lg:pt-9">
      <div className="mx-auto grid w-full max-w-[80rem] gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-10">
        <div className="flex flex-col items-start justify-center gap-5">
          <SectionTitle label={t('À propos', 'About me')} iconName="about">
            {t(about.title)}
            {/* Deux lignes réservées : la page ne bouge pas quand le rôle change. */}
            <span className="block min-h-[2.04em] text-link"><Typer key={lang} texts={about.roles} loop /></span>
          </SectionTitle>
          <Draggable tilt={-1.5} className="relative max-w-lg bg-note px-6 pb-5 pt-9 text-[1.0625rem] font-medium leading-snug text-ink shadow-card">
            <Pin />
            <p>{t(about.postit)}</p>
          </Draggable>
          <dl className="grid w-full max-w-lg grid-cols-3 gap-2.5">
            {about.facts.map((f) => (
              <div key={f.figure} className="flex flex-col-reverse justify-end rounded-2xl border border-line bg-fg/7 px-4 py-3">
                <dt className="text-sm leading-tight text-fg-soft">{t(f.label)}</dt>
                <dd className="text-3xl font-black tracking-tighter">{f.figure}</dd>
              </div>
            ))}
          </dl>
          <a href={contact.cv} target="_blank" rel="noreferrer" className="rounded-xl bg-fg px-5 py-2.5 font-medium text-solid transition-transform hover:-translate-y-0.5">{t('Voir mon CV', 'View my resume')}</a>
        </div>

        <div className="relative flex flex-col items-center gap-8 lg:block lg:h-[34rem]">
          <Draggable tilt={-3} className="glass-window w-[min(19rem,100%)] overflow-hidden rounded-2xl lg:absolute lg:left-[4%] lg:top-[4%] lg:w-[19rem]">
            {/* null : ces pastilles sont un décor, elles ne ferment pas la page. */}
            <WindowControls value={null}>
              <Window title="lionel.jpg">
                <img src={about.photo.src} alt={t(about.photo.alt)} draggable={false} className="aspect-[5/6] w-full object-cover object-top" />
              </Window>
            </WindowControls>
          </Draggable>
          {/* Il se déplace comme les post-it ; relâcher après un déplacement n'ouvre pas le fichier. */}
          <Draggable onPointerDownCapture={() => (dragged.current = false)} onDragStart={() => (dragged.current = true)} className="z-10 lg:absolute lg:right-[5%] lg:top-[9%]">
            <button onClick={(e) => !dragged.current && desk.focus('readme', e.currentTarget)} className="group flex w-32 cursor-[inherit] flex-col items-center gap-2 rounded-xl">
              {/* Le fichier s'agite de temps en temps, et s'arrête dès qu'on l'approche. */}
              <span className="relative motion-safe:animate-call group-hover:[animation-play-state:paused]">
                <svg aria-hidden viewBox="0 0 72 90" className="h-27 drop-shadow-xl transition-transform group-hover:scale-108">
                  <path d="M6 0h42l24 24v60a6 6 0 0 1-6 6H6a6 6 0 0 1-6-6V6a6 6 0 0 1 6-6Z" className="fill-window" />
                  <path d="M48 0v18a6 6 0 0 0 6 6h18Z" fill="#dcdce0" />
                  <path d="M12 36h48M12 45h48M12 54h40M12 63h48M12 72h28" className="stroke-ink-soft/50" strokeWidth="2.5" strokeLinecap="round" />
                </svg>
                <span aria-hidden className="absolute -right-2 -top-2 grid size-6 place-items-center rounded-full bg-pin text-sm font-bold text-window shadow-card">1</span>
              </span>
              <span className="rounded-md px-2 font-semibold leading-tight group-hover:bg-select group-hover:text-window group-focus-visible:bg-select group-focus-visible:text-window">read me.txt</span>
            </button>
          </Draggable>
          <Draggable tilt={2.5} className="relative w-[min(19rem,100%)] bg-tint-blue px-5 pb-5 pt-9 text-ink shadow-card lg:absolute lg:bottom-0 lg:right-0">
            <Pin />
            <h3 className="text-lg font-bold tracking-tight">{t('En ce moment', 'Currently')}</h3>
            <ul className="mt-2.5 flex flex-col gap-2.5 text-[0.9375rem] leading-snug">
              {about.now.map((n) => <li key={t(n.title)} className="flex gap-2.5"><Line name={n.icon as 'work'} className="mt-0.5 size-5" /><span><b className="block font-semibold">{t(n.title)}</b>{t(n.text)}</span></li>)}
            </ul>
          </Draggable>
        </div>
      </div>
    </div>
  )
}
