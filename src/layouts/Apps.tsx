import { AnimatePresence } from 'motion/react'
import { type ReactNode, useEffect } from 'react'
import { useDesk } from '@/context/DeskContext'
import { useLang } from '@/context/LangContext'
import { type AppId } from '@/data/content'
import { AppWindow, FullPage } from '@/layouts/AppWindow'
import { About } from '@/pages/About'
import { AboutSite } from '@/pages/AboutSite'
import { Applications } from '@/pages/Applications'
import { Contact } from '@/pages/Contact'
import { Finder } from '@/pages/Finder'
import { Help } from '@/pages/Help'
import { Links } from '@/pages/Links'
import { Notes } from '@/pages/Notes'
import { Photos } from '@/pages/Photos'
import { ProjectWindow } from '@/pages/Project'
import { ReadMe } from '@/pages/ReadMe'
import { Trash } from '@/pages/Trash'

/** Chaque application et le cadre qui l'accueille. */
function App({ id }: { id: AppId }) {
  const { t } = useLang()
  const { project, finderStart } = useDesk()
  const windowed = (label: string, width: number, height: number, content: ReactNode, morphing?: boolean) => <AppWindow id={id} label={label} width={width} height={height} morphing={morphing}>{content}</AppWindow>
  switch (id) {
    case 'about': return <FullPage id={id} label={t('À propos', 'About me')} className="glass-page text-fg"><About /></FullPage>
    case 'contact': return windowed('Contact', 420, 520, <Contact />)
    // key : changer de projet repart du haut de la fenêtre.
    case 'projet': return windowed(project.title, 1280, 860, <ProjectWindow key={project.title} />, true)
    case 'finder': return windowed('Finder', 970, 670, <Finder key={finderStart.n} start={finderStart.place} />)
    case 'notes': return windowed('Notes', 980, 620, <Notes />)
    case 'apps': return windowed('Applications', 700, 764, <Applications />)
    case 'photos': return windowed('Photos', 1020, 680, <Photos />)
    case 'safari': return windowed(t('Mes liens', 'My links'), 400, 512, <Links />)
    case 'trash': return windowed(t('Corbeille', 'Trash'), 780, 540, <Trash />)
    case 'readme': return windowed('read me.txt', 660, 640, <ReadMe />)
    case 'site': return windowed(t('À propos de ce site', 'About this site'), 440, 620, <AboutSite />)
    case 'help': return windowed(t('Dépannage', 'Troubleshooting'), 520, 580, <Help />)
  }
}

const order: AppId[] = ['about', 'contact', 'finder', 'projet', 'notes', 'apps', 'photos', 'safari', 'trash', 'readme', 'site', 'help']

/** Les applications ouvertes, de l'arrière vers l'avant, entre le bureau et le dock (z-40). */
export function Apps() {
  const { open, front, close } = useDesk()
  // Échap ferme la fenêtre de devant, où que soit le clavier.
  useEffect(() => {
    const escape = (e: KeyboardEvent) => e.key === 'Escape' && front && close(front)
    addEventListener('keydown', escape)
    return () => removeEventListener('keydown', escape)
  })
  return (
    <AnimatePresence>
      {order.filter((id) => open.includes(id)).map((id) => <div key={id} style={{ zIndex: 20 + open.indexOf(id) }} className="relative"><App id={id} /></div>)}
    </AnimatePresence>
  )
}
