import { useEffect, useRef, useState } from 'react'
import { ToneSwitch } from '@/components/Buttons/ToneSwitch'
import { Battery, Line, MenuLogo, Network } from '@/components/Icons/Glyphs'
import { useDesk } from '@/context/DeskContext'
import { useLang } from '@/context/LangContext'
import { appName, contact, links, simpleLink, tracks } from '@/data/content'
import { useBattery } from '@/hooks/useBattery'
import { useNow } from '@/hooks/useNow'

/** Porté de « live date time » : l'heure se met à jour toute seule. */
function LiveDateTime() {
  const { lang } = useLang()
  const now = useNow()
  const day = now.toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-US', { weekday: 'short', day: 'numeric', month: 'short' })
  const time = now.toLocaleTimeString(lang === 'fr' ? 'fr-FR' : 'en-US', { hour: '2-digit', minute: '2-digit' })
  return <time dateTime={now.toISOString()} className="whitespace-nowrap font-medium tabular-nums">{day} {time}</time>
}

type Item = { label: string; checked?: boolean; disabled?: boolean } & ({ onSelect: () => void } | { href: string })

type Menu = { name: string; items?: Item[] }

function MenuItem({ item, onDone }: { item: Item; onDone: () => void }) {
  const className = 'flex w-full items-center gap-2 whitespace-nowrap rounded-md px-2 py-1 text-left hover:bg-action hover:text-window focus-visible:bg-action focus-visible:text-window focus-visible:outline-none disabled:pointer-events-none disabled:opacity-40'
  const content = <><span aria-hidden className="w-3">{item.checked && '✓'}</span>{item.label}</>
  if ('href' in item) return <a role="menuitem" href={item.href} target="_blank" rel="noreferrer" onClick={onDone} className={className}>{content}</a>
  return (
    <button role={item.checked === undefined ? 'menuitem' : 'menuitemradio'} aria-checked={item.checked} disabled={item.disabled} onClick={() => { item.onSelect(); onDone() }} className={className}>
      {content}
    </button>
  )
}

function Menus({ menus }: { menus: Menu[] }) {
  const [opened, setOpened] = useState<string | null>(null)
  const bar = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!opened) return
    const outside = (e: PointerEvent) => !bar.current?.contains(e.target as Node) && setOpened(null)
    addEventListener('pointerdown', outside)
    return () => removeEventListener('pointerdown', outside)
  }, [opened])
  return (
    <div ref={bar} onKeyDown={(e) => { if (e.key === 'Escape' && opened) { e.stopPropagation(); setOpened(null) } }} className="hidden h-full items-center lg:flex">
      {menus.map(({ name, items }) =>
        items ? (
          <div key={name} className="relative h-full" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && opened === name && setOpened(null)}>
            <button
              aria-haspopup="menu"
              aria-expanded={opened === name}
              onClick={() => setOpened(opened === name ? null : name)}
              onPointerEnter={() => opened && setOpened(name)}
              className="h-full rounded px-2.5 hover:bg-fg/12 focus-visible:-outline-offset-3 aria-expanded:bg-fg/18"
            >
              {name}
            </button>
            {opened === name && (
              <div role="menu" aria-label={name} className="absolute left-0 top-full mt-1 min-w-52 rounded-lg border border-line bg-solid/92 p-1 shadow-window backdrop-blur-2xl">
                {items.map((item) => <MenuItem key={item.label} item={item} onDone={() => setOpened(null)} />)}
              </div>
            )}
          </div>
        ) : (
          <span key={name} className="px-2.5 max-[1280px]:hidden">{name}</span>
        ),
      )}
    </div>
  )
}

export function MenuBar() {
  const { lang, setLang, t } = useLang()
  const desk = useDesk()
  const { front } = desk
  const power = useBattery()
  const see = (view: 'icons' | 'list') => () => { desk.setView(view); desk.focus('finder') }
  const menus: Menu[] = [
    { name: t('Fichier', 'File') },
    { name: t('Édition', 'Edit') },
    {
      name: t('Présentation', 'View'),
      items: [
        { label: t('Par icônes', 'As icons'), checked: desk.view === 'icons', onSelect: see('icons') },
        { label: t('Par liste', 'As list'), checked: desk.view === 'list', onSelect: see('list') },
        ...(tracks.length ? [{ label: t('Lecteur Spotify', 'Spotify player'), checked: desk.music, onSelect: () => desk.setMusic(!desk.music) }] : []),
      ],
    },
    { name: t('Aller', 'Go'), items: [{ label: t('Voir mon CV', 'Resume'), href: contact.cv }, { label: t('Télécharger le portfolio', 'Download portfolio'), href: contact.portfolio }] },
    {
      name: t('Fenêtre', 'Window'),
      items: [
        { label: t('Réduire', 'Minimize'), disabled: !front, onSelect: () => front && desk.minimize(front) },
        { label: t('Fermer', 'Close'), disabled: !front, onSelect: () => front && desk.close(front) },
      ],
    },
    {
      name: t('Historique', 'History'),
      items: desk.history.length
        ? desk.history.map(({ app, project, folder }) => ({ label: (project ?? folder)?.title ?? t(appName(app)), onSelect: () => (project ? desk.openProject(project) : folder ? desk.openFolder(folder) : desk.focus(app)) }))
        : [{ label: t('Rien pour le moment', 'Nothing yet'), disabled: true, onSelect: () => {} }],
    },
    {
      name: t('Aide', 'Help'),
      items: [
        { label: t('Résoudre un problème', 'Troubleshooting'), onSelect: () => desk.focus('help') },
        { label: t('Ranger le bureau', 'Clean up desktop'), onSelect: desk.tidy },
        { label: t('Me contacter', 'Contact me'), onSelect: () => desk.focus('contact') },
      ],
    },
  ]
  return (
    <header className="fixed inset-x-0 top-0 z-50 flex h-7 items-center justify-between border-b border-line bg-wall/45 px-3 text-[0.8125rem] text-fg backdrop-blur-2xl backdrop-saturate-150">
      <nav aria-label={t('Menu principal', 'Main menu')} className="flex h-full items-center">
        <button onClick={() => desk.launch('site')} aria-label={t('À propos de ce site', 'About this site')} title={t('À propos de ce site', 'About this site')} className="grid h-full place-items-center px-2"><MenuLogo /></button>
        <button onClick={() => desk.open.forEach(desk.close)} className="h-full whitespace-nowrap px-2.5 font-bold">Lionel Zohoun</button>
        <Menus menus={menus} />
        <a {...simpleLink} aria-label={t('Version simple, nouvel onglet', 'Simple version, new tab')} title={t('Version simple, nouvel onglet', 'Simple version, new tab')} className="group/simple mx-1.5 flex h-5 items-center whitespace-nowrap rounded-full bg-fg/14 px-2.5 font-semibold hover:bg-window hover:text-ink focus-visible:bg-window focus-visible:text-ink motion-safe:not-hover:not-focus-visible:animate-beep">
          {/* Le fond clignote en blanc et le texte frétille ; tout s'arrête sous la souris et au clavier. */}
          <span className="hidden md:block motion-safe:animate-jiggle group-hover/simple:animate-none group-focus-visible/simple:animate-none">{t('Version simple', 'Simple version')}</span>
          <Line name="documents" className="size-3.5 md:hidden" />
        </a>
        <a href={contact.phoneHref} className="hidden whitespace-nowrap px-2.5 font-semibold underline underline-offset-2 min-[1100px]:block">{t('Dis bonjour !', 'Say Hi !')}</a>
      </nav>
      <div className="flex h-full items-center gap-3 sm:gap-4">
        <div role="group" aria-label={t('Langue', 'Language')} className="flex rounded-full bg-fg/14 p-0.5 text-[0.6875rem] font-semibold leading-4">
          {(['fr', 'en'] as const).map((code) => (
            <button key={code} aria-pressed={lang === code} onClick={() => setLang(code)} className="rounded-full px-2 uppercase aria-pressed:bg-fg aria-pressed:text-solid">{code}</button>
          ))}
        </div>
        <ToneSwitch />
        <ul className="hidden items-center gap-3 min-[880px]:flex">
          {links.map((link) => (
            <li key={link.name}><a href={link.href} target="_blank" rel="noreferrer" aria-label={link.name} title={link.name} className="block opacity-85 hover:opacity-100"><Network name={link.icon} /></a></li>
          ))}
        </ul>
        <span role="img" aria-label={power ? `${t('Batterie', 'Battery')} : ${power.percent} %` : t('Batterie', 'Battery')} className="hidden items-center gap-1 text-[0.75rem] tabular-nums sm:flex lg:max-[1280px]:hidden">{power && `${power.percent}%`}<Battery {...power} /></span>
        <button onClick={() => { desk.focus('finder'); setTimeout(() => document.getElementById('finder-search')?.focus(), 80) }} aria-label={t('Rechercher un projet', 'Search projects')} className="grid h-full place-items-center"><Line name="search" className="size-4" /></button>
        <span className="hidden sm:block"><LiveDateTime /></span>
      </div>
    </header>
  )
}
