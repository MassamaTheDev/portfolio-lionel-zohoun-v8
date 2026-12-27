import { Line } from '@/components/Icons/Glyphs'
import { TitleBar } from '@/components/Window/Window'
import { useDesk } from '@/context/DeskContext'
import { useLang } from '@/context/LangContext'
import { contact, icon, links } from '@/data/content'

/** Le widget Safari de la maquette : la liste des liens, avec les logos en couleurs. */
export function Links() {
  const { t } = useLang()
  const { minimize } = useDesk()
  const list = [
    { label: t('Me contacter', 'Contact me'), url: contact.email, href: `mailto:${contact.email}`, image: icon('mail') },
    ...links,
    { label: t('Dossier Drive', 'Drive folder'), url: 'drive.google.com/drive/lionelzohoun', href: contact.drive, image: icon('drive') },
  ]
  return (
    <div className="flex h-full flex-col overflow-hidden">
      <TitleBar className="px-5 pb-1 pt-4">
        <button onPointerDown={(e) => e.stopPropagation()} onClick={() => minimize('safari')} aria-label={t('Réduire les liens', 'Minimize links')} title={t('Réduire', 'Minimize')} className="-m-1 rounded-lg p-1 text-fg-soft hover:bg-fg/14"><Line name="compass" className="size-5" /></button>
        <b className="ml-2 text-base font-medium text-fg-soft">Contact List</b>
      </TitleBar>
      <ul className="min-h-0 grow overflow-y-auto px-5 pb-4 focus-visible:-outline-offset-4">
        {list.map((x) => (
          <li key={x.href}>
            <a href={x.href} target="_blank" rel="noreferrer" className="group -mx-2 flex items-center gap-4 rounded-xl px-2 py-1.5 hover:bg-fg/10">
              <span className="min-w-0 grow leading-snug">
                <span className="block truncate text-[0.9375rem] font-semibold underline decoration-1 underline-offset-3">{t(x.label)}</span>
                <span className="mt-0.5 block truncate text-sm text-fg-soft underline decoration-1 underline-offset-3">{x.url}</span>
              </span>
              {x.image && <img src={x.image} alt="" className="size-13 shrink-0 rounded-xl object-contain transition-transform group-hover:scale-108" />}
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}
