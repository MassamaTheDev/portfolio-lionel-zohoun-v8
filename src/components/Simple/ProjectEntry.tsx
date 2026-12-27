import { useEffect, useRef } from 'react'
import { Line } from '@/components/Icons/Glyphs'
import { Visual } from '@/components/Media/Visual'
import { useLang } from '@/context/LangContext'
import { type Project } from '@/data/content'

export function ProjectEntry({ project, chosen }: { project: Project; chosen: boolean }) {
  const { t } = useLang()
  const box = useRef<HTMLElement>(null)
  // À l'image suivante : le dialogue doit d'abord être ouvert pour pouvoir défiler.
  useEffect(() => { if (chosen) requestAnimationFrame(() => box.current?.scrollIntoView({ block: 'start' })) }, [chosen])
  const story = [
    [t('Le défi', 'The challenge'), project.challenge],
    [t("L'approche", 'The approach'), project.solution ?? project.message],
    [t('Le résultat', 'The outcome'), project.outcome],
  ] as const
  const meta = [...project.flags.map((flag) => t(flag.label)), project.client && t(project.client), project.year].filter(Boolean).join(', ')
  return (
    <article ref={box} className="grid gap-x-6 gap-y-3 border-t border-line px-6 py-6 sm:grid-cols-[14rem_1fr]">
      <Visual shot={project.previews[0]} thumb alt={t(project.previews[0].alt)} className="aspect-[8/5] w-full rounded-xl object-cover" />
      <div>
        <h3 className="text-xl font-semibold tracking-tight">{project.title}</h3>
        {meta && <p className="text-sm text-fg-soft">{meta}</p>}
        {project.sentence && <p className="mt-2 leading-snug">{t(project.sentence)}</p>}
        <a href={project.link} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-link underline underline-offset-4">{t('Voir le projet', 'Look it up')}<span className="sr-only">{project.title}</span><Line name="external" className="size-4" /></a>
      </div>
      <details open={chosen} className="group/more sm:col-span-2">
        <summary className="flex w-fit cursor-pointer list-none items-center gap-1.5 rounded-lg bg-chip px-3 py-1.5 text-sm font-medium [&::-webkit-details-marker]:hidden"><Line name="chevron" className="size-4 transition-transform group-open/more:rotate-180" />{t('Détails et visuels', 'Details and images')}</summary>
        {story.some(([, text]) => text) && (
          <dl className="mt-4 grid gap-4 md:grid-cols-3">
            {story.map(([term, text]) => text && <div key={term}><dt className="text-sm text-fg-soft">{term}</dt><dd className="mt-1 whitespace-pre-line leading-snug">{t(text)}</dd></div>)}
          </dl>
        )}
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {project.previews.map((p) => <li key={p.src}><Visual shot={p} controls alt={t(p.alt)} className="w-full rounded-xl" /></li>)}
        </ul>
      </details>
    </article>
  )
}
