import { type ReactNode, useEffect, useRef, useState } from 'react'
import { Line } from '@/components/Icons/Glyphs'
import { Genie } from '@/components/Media/Genie'
import { Visual } from '@/components/Media/Visual'
import { Block, Todo } from '@/components/Project/Block'
import { DraftMedia } from '@/components/Project/DraftMedia'
import { SlideVideo } from '@/components/Project/SlideVideo'
import { Window } from '@/components/Window/Window'
import { useDesk } from '@/context/DeskContext'
import { type Text, useLang } from '@/context/LangContext'
import { isPreview, type Shot, toolIcon } from '@/data/content'
import { isVideo } from '@/utils/media'

type Viewing = { shot: Shot; thumb: HTMLImageElement | HTMLVideoElement; place: string }

/** Un projet ouvert : à gauche le diaporama, fixe ; à droite l'histoire du projet. */
export function ProjectWindow() {
  const { t } = useLang()
  const { project, group, openProject } = useDesk()
  const { previews } = project
  const [slide, setSlide] = useState(0)
  const [playing, setPlaying] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [viewing, setViewing] = useState<Viewing | null>(null)
  const stage = useRef<HTMLButtonElement>(null)
  const enlarge = async (shot: Shot, thumb: Viewing['thumb'], place: string) => {
    // Sa taille n'est connue qu'une fois chargée.
    if (thumb instanceof HTMLImageElement) await thumb.decode().catch(() => {})
    else if (!thumb.videoWidth) return // vidéo illisible, ou pas encore arrivée
    setViewing({ shot, thumb, place })
  }
  const enlargeSlide = () => stage.current && void enlarge(shot, stage.current.children[slide] as HTMLImageElement, 'cover')
  const running = playing && !viewing && previews.length > 1
  useEffect(() => {
    if (!running || isVideo(previews[slide].src)) return // une vidéo passe la main quand elle se termine
    const timer = setTimeout(() => setSlide((s) => (s + 1) % previews.length), 3000)
    return () => clearTimeout(timer)
  }, [running, slide, previews])

  const step = (by: number) => group[(group.indexOf(project) + by + group.length) % group.length]
  const next = step(1)
  const shot = previews[slide]
  const text = (value?: Text) => (value ? t(value) : <Todo />)
  const info: [string, ReactNode][] = [
    [t('Client', 'Client'), text(project.client)],
    [t('Rôle', 'Role'), text(project.role)],
    [t('Année', 'Year'), text(project.year)],
    [t('Type', 'Kind'), project.flags.length ? project.flags.map((flag) => t(flag.label)).join(', ') : <Todo />],
    [
      'Stack',
      project.stack ? (
        <ul className="flex flex-wrap gap-x-4 gap-y-1.5">
          {project.stack.map((tool) => <li key={tool} className="flex items-center gap-1.5">{toolIcon(tool) && <img src={toolIcon(tool)} alt="" className="size-5 rounded object-contain" />}{tool}</li>)}
        </ul>
      ) : <Todo />,
    ],
  ]
  const arrow = 'rounded-md px-2 py-1 text-base hover:bg-fg/12'

  return (
    <Window
      title={project.title}
      subtitle={t('Aperçu', 'Preview')}
      className="h-full"
      tools={
        <span onPointerDown={(e) => e.stopPropagation()} className="flex">
          <button onClick={() => openProject(step(-1), null, group)} aria-label={`${t('Projet précédent', 'Previous project')} : ${step(-1).title}`} className={arrow}>←</button>
          <button onClick={() => openProject(next, null, group)} aria-label={`${t('Projet suivant', 'Next project')} : ${next.title}`} className={arrow}>→</button>
        </span>
      }
    >
      <div className="grid min-h-0 grow grid-rows-[38svh_1fr] lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:grid-rows-1">
        <div className="relative min-h-0 overflow-hidden bg-black">
          {/* Tous les visuels restent empilés, seul le courant est visible : chacun peut s'ouvrir en grand. */}
          <button ref={stage} onClick={enlargeSlide} aria-label={`${t('Agrandir', 'Enlarge')} : ${t(shot.alt)}`} className={`absolute inset-0 size-full cursor-zoom-in focus-visible:-outline-offset-4 ${viewing?.place === 'cover' ? 'opacity-0' : ''}`}>
            {previews.map((p, i) => {
              const fill = `absolute inset-0 size-full object-cover transition-opacity duration-700 ${i === slide ? '' : 'opacity-0'}`
              return isVideo(p.src) ? <SlideVideo key={p.src} src={p.src} shown={i === slide} playing={playing && !viewing} loop={previews.length === 1} onEnded={() => setSlide((slide + 1) % previews.length)} className={fill} /> : <img key={p.src} src={p.src} alt="" style={{ objectPosition: p.focus }} className={fill} />
            })}
          </button>
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-linear-to-b from-black/85 via-transparent via-40% to-black/60" />
          <a href={project.link} target="_blank" rel="noreferrer" className="absolute right-4 top-4 z-10 flex items-center gap-1.5 rounded-lg bg-action px-3 py-1.5 text-sm font-semibold text-window hover:brightness-115">{t('Voir le projet', 'Look it up')}<Line name="external" className="size-4" /></a>
          {/* Le titre s'arrête avant le bouton ; un titre long pousse les miniatures vers le bas. */}
          <div className="pointer-events-none absolute inset-x-3 bottom-[3.9rem] top-4 flex flex-col items-start justify-between gap-3 lg:justify-start">
            <h2 className="pl-2 pr-38 text-[clamp(1.4rem,2.3vw,2.2rem)] text-window">{project.title}</h2>
            {/* Les miniatures : à la verticale sur ordinateur, à l'horizontale sur téléphone. */}
          {previews.length > 1 && (
            <ul className="no-bar pointer-events-auto flex min-h-0 max-w-full gap-2 overflow-auto p-1 lg:w-16 lg:flex-col">
              {previews.map((p, i) => (
                <li key={p.src} className="shrink-0">
                  <button onClick={() => setSlide(i)} aria-label={`${t('Visuel', 'Image')} ${i + 1} : ${t(p.alt)}`} aria-current={i === slide} className="block size-10 overflow-hidden rounded-lg border-2 border-window/45 opacity-75 shadow-card transition hover:opacity-100 aria-current:border-window aria-current:opacity-100 lg:size-14 lg:rounded-xl">
                    <Visual shot={p} thumb style={{ objectPosition: p.focus }} className="size-full object-cover" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          </div>
          <div className="absolute inset-x-4 bottom-4 flex items-center gap-3 lg:inset-x-3">
            <button onClick={enlargeSlide} className="flex items-center gap-2 rounded-lg bg-window px-3 py-2 text-sm font-semibold text-ink"><Line name="expand" className="size-4" />{t('Voir en grand', 'View large')}</button>
            {(previews.length > 1 || isVideo(shot.src)) && <button onClick={() => setPlaying(!playing)} aria-label={playing ? t('Mettre le diaporama en pause', 'Pause slideshow') : t('Lancer le diaporama', 'Play slideshow')} className="rounded-lg bg-black/60 p-2 text-window"><Line name={playing ? 'pause' : 'play'} className="size-5" /></button>}
          </div>
        </div>

        {/* tabIndex : la zone défile aussi avec les flèches du clavier. */}
        <div tabIndex={0} role="group" aria-label={`${t('Informations', 'Information')}, ${project.title}`} className="min-h-0 overflow-y-auto focus-visible:-outline-offset-4">
          <div className="flex flex-col gap-9 p-6 sm:p-9">
            <header>
              {(project.flags[0] ?? project.credits) && <p className="flex flex-wrap items-center gap-2 text-sm">{project.flags[0] && <b className="rounded bg-sun px-2 py-0.5 font-semibold text-ink">{t(project.flags[0].label)}</b>}{project.credits && <span className="text-fg-soft">{t('Crédits', 'Credits')} : {t(project.credits)}</span>}</p>}
              <h3 className="mt-6 text-sm text-fg-soft first:mt-0">Overview</h3>
              <p className="mt-1.5 text-[clamp(1.4rem,2.2vw,2rem)] font-medium leading-snug tracking-tight text-balance">{text(project.sentence)}</p>
            </header>
            <Block label={t("Plus d'infos", 'More info')}>
              <dl className="grid gap-x-8 gap-y-3 rounded-xl border border-line bg-fg/5 p-5 text-base leading-normal sm:grid-cols-2">
                {info.map(([term, value]) => <div key={term} className="border-t border-line pt-2 sm:last:col-span-2"><dt className="text-xs text-fg-soft">{term}</dt><dd>{value}</dd></div>)}
              </dl>
            </Block>
            {(project.challenge ?? project.solution ?? project.message ?? project.outcome) ? (
              <>
                <Block label={t('Le défi', 'The challenge')}>{text(project.challenge)}</Block>
                <Block label={t("L'approche", 'The approach')}>
                  {project.message && <p className="text-2xl font-semibold leading-snug tracking-tight">{t(project.message)}</p>}
                  {(project.solution || !project.message) && <p>{text(project.solution)}</p>}
                  {project.draft ? (
                    <DraftMedia shot={project.draft} hidden={viewing?.place === 'draft'} onEnlarge={(thumb) => void enlarge(project.draft!, thumb, 'draft')} className="mt-2 aspect-[16/10]" />
                  ) : (
                    isPreview && <p className="mt-2 grid aspect-[16/7] place-items-center rounded-lg border-2 border-dashed border-line px-6 text-center text-sm text-fg-soft">{t('Emplacement du croquis ou du wireframe. Visible seulement dans cet aperçu : en ligne, sans image, il disparaît.', 'Spot for a sketch or wireframe. Only shown in this preview: online, without an image, it disappears.')}</p>
                  )}
                </Block>
                <Block label={t('Le résultat', 'The outcome')}>{text(project.outcome)}</Block>
              </>
            ) : (
              <Block label={t("L'étude de cas", 'The case study')}><Todo /></Block>
            )}
            {project.figures && (
              <ul className="grid grid-cols-[repeat(auto-fit,minmax(8rem,1fr))] gap-3">
                {project.figures.map((f) => <li key={f.figure + t(f.label)} className="rounded-xl bg-fg/7 p-4"><b className="block text-3xl font-bold tracking-tight">{f.figure}</b><span className="text-sm text-fg-soft">{t(f.label)}</span></li>)}
              </ul>
            )}
          </div>
          <button onClick={() => openProject(next, null, group)} className="group/next relative block h-56 w-full overflow-hidden bg-black text-center text-window focus-visible:-outline-offset-4">
            <Visual shot={next.previews[0]} thumb className="absolute inset-0 size-full scale-110 object-cover opacity-35 blur-md transition-all duration-500 group-hover/next:opacity-60 group-hover/next:blur-0" />
            <span className="relative block text-sm text-sun">{t('Projet suivant', 'Next project')}</span>
            <span className="relative block text-4xl font-black uppercase tracking-tighter">{next.title}</span>
          </button>
        </div>
      </div>
      {viewing && <Genie src={viewing.shot.src} alt={t(viewing.shot.alt)} thumb={viewing.thumb} onClosed={() => setViewing(null)} />}
    </Window>
  )
}
