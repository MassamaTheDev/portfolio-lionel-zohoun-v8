import { useState } from 'react'
import { ToneSwitch } from '@/components/Buttons/ToneSwitch'
import { ContactForm } from '@/components/Form/ContactForm'
import { Line, type LineName } from '@/components/Icons/Glyphs'
import { Visual } from '@/components/Media/Visual'
import { NoteBody } from '@/components/Notes/NoteBody'
import { Band } from '@/components/Simple/Band'
import { Card, pill } from '@/components/Simple/Card'
import { ProjectEntry } from '@/components/Simple/ProjectEntry'
import { Sheet } from '@/components/Simple/Sheet'
import { useLang } from '@/context/LangContext'
import { about, avatar, contact, icon, isPreview, links, type Note, notes, type Project, projects, readme, status, tools } from '@/data/content'

const button = 'flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-[10px] border border-card-edge/60 bg-chip px-3 py-2.5 text-sm hover:border-card-edge'

const chip = 'flex items-center gap-2.5 whitespace-nowrap rounded-xl border border-card-edge/60 bg-chip p-2.5 pr-4 text-sm text-fg-soft'

const clients = [...new Set(projects.flatMap((p) => (p.client ? [(typeof p.client === 'string' ? p.client : p.client.fr).split(',')[0]] : [])))]

// Une note masquée ou supprimée dans le back-office laisse simplement sa carte vide.
const none: Note = { title: '' }
const [services, studies, jobs, softSkills] = (['services', 'studies', 'jobs', 'skills'] as const).map((use) => notes.find((n) => n.use === use) ?? none)

type Panel = 'about' | 'projects' | 'stack' | 'services' | 'jobs' | 'studies' | 'contact'

/** La version simple : tout le portfolio sur une page, d'après la maquette bento. Même contenu que le bureau, sans fenêtres ni physique. */
export function Simple() {
  const { t, lang, setLang } = useLang()
  const [panel, setPanel] = useState<Panel | null>(null)
  const [chosen, setChosen] = useState<Project | null>(null)
  const [copied, setCopied] = useState(false)
  const show = (next: Panel) => () => setPanel(next)
  const hide = () => { setPanel(null); setChosen(null) }
  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(contact.email)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false) // Presse-papiers refusé : l'adresse reste lisible sur le bouton.
    }
  }
  const column = 'flex min-h-0 min-w-0 flex-col gap-3'
  const allTools = [...tools.main, ...tools.others]
  return (
    <div className="fixed inset-0 overflow-y-auto bg-page text-fg">
      <main className="mx-auto grid min-h-full max-w-[96rem] gap-3 p-3 sm:p-7.5 md:grid-cols-2 xl:h-full xl:min-h-[45.5rem] xl:grid-cols-[1fr_1.16fr_1fr_5rem] xl:grid-rows-[minmax(0,1fr)]">
        <div className={column}>
          <section className="flex flex-col gap-4 rounded-[22px] border border-card-edge bg-card p-6">
            <div className="flex gap-3">
              <img src={avatar} alt={t('Portrait de Lionel Zohoun', 'Portrait of Lionel Zohoun')} className="size-20 rounded-[10px] bg-night object-cover" />
              <div>
                <p className={pill}><Line name="spark" className="size-3.5" />{t('Bienvenue', 'Welcome')}</p>
                <h1 className="mt-1.5 text-2xl font-normal normal-case leading-tight tracking-tight [word-spacing:normal]">Lionel Zohoun</h1>
                <p className="text-[1.0625rem] leading-tight">{status.title}</p>
              </div>
            </div>
            <p className="text-sm text-fg-soft">{t(status.text)}</p>
            <button onClick={copyEmail} className={button}><Line name="copy" className="size-4.5" /><span aria-live="polite">{copied ? t('Adresse copiée', 'Address copied') : contact.email}</span></button>
          </section>

          <Card label={t('À propos', 'About')} glyph="work" more={t('Lire la présentation', 'Read the introduction')} onOpen={show('about')}>
            <ul className="flex flex-wrap gap-2.5">
              {[[contact.city, 'pin'], ['GOBELINS Paris', 'documents'], [t('Français, anglais', 'French, English'), 'globe'], [status.label, 'clock']].map(([text, glyph]) => <li key={text} className={pill}><Line name={glyph as LineName} className="size-3.5" />{text}</li>)}
            </ul>
            <div className="mt-1 flex gap-2.5">
              <button onClick={show('contact')} className={button}><Line name="mail" className="size-4.5" />{t("M'écrire", 'Write to me')}</button>
              <a href={contact.phoneHref} className={button}><Line name="phone" className="size-4.5" />{t('Appeler', 'Call')}</a>
            </div>
          </Card>

          <Card label={t('Mon travail', 'My work')} glyph="desktop" title={t('Projets choisis', 'Selected projects')} more={t('Voir tous les projets', 'See all projects')} onOpen={show('projects')} className="xl:min-h-0 xl:grow">
            <ul className="no-bar -mx-6 flex min-h-35 grow gap-3.5 overflow-x-auto px-6 [mask-image:linear-gradient(90deg,transparent,black_6%,black_90%,transparent)]">
              {projects.map((p) => (
                <li key={p.title} className="w-45 shrink-0">
                  <button onClick={() => { setChosen(p); setPanel('projects') }} className="group relative block size-full min-h-35 overflow-hidden rounded-lg border border-card-edge/60 focus-visible:-outline-offset-3">
                    <Visual shot={p.previews[0]} thumb className="absolute inset-0 size-full object-cover transition-transform duration-300 group-hover:scale-105" />
                    <span className="absolute bottom-3 left-3 max-w-[85%] truncate rounded bg-window/85 px-2.5 py-1 text-sm text-ink">{p.title}</span>
                  </button>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <div className={column}>
          <div className="grid h-43 shrink-0 grid-cols-2 gap-3">
            <Card label={t('Mes outils', 'My stack')} glyph="apps" more={t('Voir tous les outils', 'See all tools')} onOpen={show('stack')}>
              <Band>{tools.main.map((x) => <li key={x.name} className={chip}><img src={x.image} alt="" className="size-8 max-w-none" />{x.name}</li>)}</Band>
            </Card>
            <Card label="Clients" glyph="spark">
              <Band>{clients.map((name) => <li key={name} className={`${chip} px-4 py-4`}>{name}</li>)}</Band>
            </Card>
          </div>
          <div className="grid gap-3 sm:grid-cols-[1.5fr_1fr] md:grid-cols-1 xl:min-h-0 xl:grid-cols-[1.5fr_1fr] xl:grow">
            <Card label="Services" glyph="work" title={t('Je m\'occupe de', 'Book me for')} more={t('Voir tous les services', 'See all services')} onOpen={show('services')} className="xl:min-h-0">
              <ul tabIndex={0} aria-label="Services" className="no-bar flex min-h-0 flex-col gap-3 overflow-y-auto pb-6 focus-visible:-outline-offset-3 xl:[mask-image:linear-gradient(black_85%,transparent)]">
                {services.groups?.map((g) => (
                  <li key={t(g.title ?? '')} className="rounded-lg border border-card-edge/60 bg-chip p-4 text-sm">
                    <b className="font-medium">{t(g.title ?? '')}</b>
                    <p className="mt-1.5 leading-snug text-fg-soft">{g.entries?.map((e) => t(e.text)).join(', ')}</p>
                  </li>
                ))}
              </ul>
            </Card>
            <Card label={t('Compétences', 'Skills')} glyph="spark" className="xl:min-h-0">
              <ul className="flex flex-wrap gap-2.5">
                {[...readme.chips, ...(softSkills.groups?.[0].entries?.map((e) => e.text) ?? [])].map((x) => <li key={t(x)} className={`${pill} max-w-full whitespace-normal! rounded-[10px] bg-card leading-tight`}>{t(x)}</li>)}
              </ul>
            </Card>
          </div>
          <dl className="grid h-36 shrink-0 grid-cols-3 gap-3">
            {about.facts.map((f) => (
              <div key={f.figure} className="flex flex-col justify-between overflow-hidden rounded-[22px] border border-card-edge bg-card p-4 sm:p-5">
                <dt className="text-sm leading-tight text-fg-soft">{t(f.label)}</dt>
                <dd className="text-[clamp(2.5rem,5vw,4rem)] leading-none tracking-tighter">{f.figure}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className={`${column} md:col-span-2 md:grid md:grid-cols-2 xl:col-span-1 xl:flex`}>
          <Card label={t('Parcours', 'Experience')} glyph="clock" title={t('Là où je suis passé', 'Where I have worked')} more={t('Voir tout le parcours', 'See full experience')} onOpen={show('jobs')} className="xl:min-h-0 xl:flex-[3]">
            <ul tabIndex={0} aria-label={t('Parcours', 'Experience')} className="no-bar flex min-h-0 flex-col gap-3 overflow-y-auto pb-6 focus-visible:-outline-offset-3 xl:[mask-image:linear-gradient(black_80%,transparent)]">
              {jobs.groups?.[0].entries?.map((e) => <li key={t(e.text)} className="rounded-[14px] border border-card-edge/60 bg-chip px-4 py-3 text-sm"><b className="block font-medium leading-snug">{t(e.text)}</b><span className="text-fg-soft">{e.detail && t(e.detail)}</span></li>)}
            </ul>
          </Card>
          <Card label="CV" glyph="documents" title={t('Ma formation', 'My education')} more={t('Voir formation et certifications', 'See education and certifications')} onOpen={show('studies')} className="xl:min-h-0 xl:flex-[4]">
            <ul tabIndex={0} aria-label={t('Formation', 'Education')} className="no-bar flex min-h-0 grow flex-col gap-4 overflow-y-auto text-sm focus-visible:-outline-offset-3 xl:pb-6 xl:[mask-image:linear-gradient(black_85%,transparent)]">
              {studies.groups?.[0].entries?.map((e) => <li key={t(e.text)}><b className="block font-medium leading-snug">{t(e.text)}</b><span className="text-fg-soft">{e.detail && t(e.detail)}</span></li>)}
            </ul>
            <a href={contact.cv} target="_blank" rel="noreferrer" className={`${button} flex-none`}><Line name="download" className="size-4.5" />{t('Voir mon CV', 'View my resume')}</a>
          </Card>
        </div>

        <aside aria-label={t('Réglages et réseaux', 'Settings and social links')} className="flex flex-wrap gap-3 md:col-span-2 xl:col-span-1 xl:flex-col xl:flex-nowrap">
          <div className="flex grow items-center justify-center gap-3 rounded-[22px] border border-card-edge bg-card p-4 xl:grow-0 xl:flex-col">
            <ToneSwitch />
            <button onClick={() => setLang(lang === 'fr' ? 'en' : 'fr')} lang={lang === 'fr' ? 'en' : 'fr'} aria-label={lang === 'fr' ? 'Switch to English' : 'Passer en français'} className="rounded-full bg-fg/14 px-3 py-0.5 text-xs font-semibold uppercase">{lang === 'fr' ? 'en' : 'fr'}</button>
          </div>
          <ul className="flex grow flex-wrap items-center justify-center gap-3 rounded-[22px] border border-card-edge bg-card p-4 xl:flex-col xl:flex-nowrap xl:justify-start xl:py-5">
            {links.map((x) => (
              <li key={x.name}>
                {/* En gris au repos, en couleurs au survol et au clavier. */}
                <a href={x.href} target="_blank" rel="noreferrer" aria-label={x.name} title={x.name} className="block rounded-[10px] ring-1 ring-fg/15 grayscale transition hover:scale-108 hover:grayscale-0 focus-visible:grayscale-0">{x.image ? <img src={x.image} alt="" className="size-10 object-contain" /> : <span className="grid size-10 place-items-center"><Line name="external" /></span>}</a>
              </li>
            ))}
          </ul>
          <a href={isPreview ? '#bureau' : '/'} className="flex grow flex-col items-center justify-center gap-1 rounded-[22px] border border-card-edge bg-card p-3 text-center text-xs font-medium leading-tight hover:border-fg-soft xl:grow-0"><img src={icon('finder')} alt="" className="size-10" />{t('Version bureau', 'Desktop version')}</a>
        </aside>
      </main>

      <Sheet title={t('À propos', 'About')} open={panel === 'about'} onClose={hide}>
        <div className="flex max-w-2xl flex-col gap-4 px-6 pb-8 text-lg leading-relaxed">
          <p>{t(about.postit)}</p>
          {readme.body.map((p) => <p key={t(p)}>{t(p)}</p>)}
        </div>
      </Sheet>
      <Sheet title={t('Projets', 'Projects')} open={panel === 'projects'} onClose={hide}>
        {projects.map((p) => <ProjectEntry key={p.title} project={p} chosen={chosen === p} />)}
      </Sheet>
      <Sheet title={t('Mes outils', 'My stack')} open={panel === 'stack'} onClose={hide}>
        <ul className="grid grid-cols-3 gap-y-6 px-6 pb-8 pt-2 sm:grid-cols-6">
          {allTools.map((x) => <li key={x.name} className="flex flex-col items-center gap-1.5 text-center text-sm leading-tight"><img src={x.image} alt="" loading="lazy" className="size-12 object-contain" />{x.name}</li>)}
        </ul>
      </Sheet>
      {([['services', t('Ce que je fais', 'What I do'), services], ['jobs', t('Parcours', 'Experience'), jobs], ['studies', t(studies.title), studies]] as const).map(([id, title, note]) => (
        <Sheet key={id} title={title} open={panel === id} onClose={hide}>
          <div className="px-6 pb-8"><NoteBody note={note} wide={id !== 'jobs'} /></div>
        </Sheet>
      ))}
      <Sheet title="Contact" open={panel === 'contact'} onClose={hide} narrow><ContactForm onCancel={hide} /></Sheet>
    </div>
  )
}
