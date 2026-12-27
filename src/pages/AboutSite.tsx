import { Window } from '@/components/Window/Window'
import { useLang } from '@/context/LangContext'
import { simpleLink, site } from '@/data/content'

/** « À propos de ce site », ouvert par le logo de la barre de menus. */
export function AboutSite() {
  const { t } = useLang()
  return (
    <Window title={t('À propos de ce site', 'About this site')} className="h-full">
      <div tabIndex={0} role="group" aria-label={t('À propos de ce site', 'About this site')} className="min-h-0 overflow-y-auto px-8 pb-8 pt-5 text-center focus-visible:-outline-offset-4">
        <svg aria-hidden viewBox="0 0 160 112" className="mx-auto h-28">
          <defs><linearGradient id="ecran" x1="1" y1="0" x2="0" y2="1"><stop className="[stop-color:var(--color-surface)]" /><stop offset=".62" stopColor="black" /></linearGradient></defs>
          <rect x="18" y="4" width="124" height="82" rx="8" fill="url(#ecran)" stroke="currentColor" strokeOpacity=".5" strokeWidth="2.500" />
          <path d="M4 92h152l-6 10a6 6 0 0 1-5 3H15a6 6 0 0 1-5-3Z" className="fill-fg/35" />
          <rect x="58" y="72" width="44" height="7" rx="3.500" className="fill-fg/45" />
          <rect x="30" y="18" width="16" height="13" rx="3" className="fill-folder" /><rect x="114" y="26" width="16" height="13" rx="3" className="fill-folder" /><rect x="34" y="50" width="16" height="13" rx="3" className="fill-folder" />
          <circle cx="80" cy="34" r="9" className="fill-fg/75" /><path d="M62 66c0-14 8-20 18-20s18 6 18 20Z" className="fill-fg/75" />
        </svg>
        <h2 className="mt-4 text-2xl font-bold normal-case tracking-tight">{t('Bureau de Lionel', "Lionel's desk")}</h2>
        <p className="text-sm text-fg-soft">Version 8, {t('décembre', 'December')} 2026</p>
        <dl className="mx-auto mt-5 grid w-fit grid-cols-[auto_auto] gap-x-4 gap-y-1.5 text-left text-[0.9375rem]">
          {site.rows?.map(({ label, value }) => <div key={value} className="contents"><dt className="text-right font-semibold">{t(label)}</dt><dd className="text-fg-soft">{value}</dd></div>)}
        </dl>
        <p className="mx-auto mt-6 max-w-sm text-[0.9375rem] leading-relaxed text-fg-soft">
          {t(site.text)}
        </p>
        <a {...simpleLink} className="mt-5 inline-block rounded-xl bg-fg/12 px-4 py-2 text-sm font-semibold hover:bg-fg/20">{t('Ouvrir la version simple', 'Open the simple version')}</a>
      </div>
    </Window>
  )
}
