import { Line } from '@/components/Icons/Glyphs'
import { Window } from '@/components/Window/Window'
import { useDesk } from '@/context/DeskContext'
import { useLang } from '@/context/LangContext'
import { contact, simpleLink } from '@/data/content'

/** Le menu Aide : un problème, une explication, et le bouton qui le règle. */
export function Help() {
  const { t, lang, setLang } = useLang()
  const desk = useDesk()
  const button = 'mt-3 inline-block rounded-lg bg-action px-3.5 py-2 text-sm font-semibold text-window'
  const problems = [
    { title: t('Une fenêtre a disparu', 'A window is gone'), text: t('Elle est réduite. Un point sous une icône du dock signale une application ouverte : cliquez dessus. Un projet réduit revient par le Finder.', 'It is minimized. A dot under a dock icon marks a running app: click it. A minimized project comes back through the Finder.') },
    { title: t('Les dossiers sont en désordre', 'The folders are a mess'), text: t('Remettez-les à leur place de départ.', 'Put them back where they started.'), action: <button onClick={desk.tidy} className={button}>{t('Ranger le bureau', 'Clean up desktop')}</button> },
    { title: t('Un PDF ne s\'ouvre pas', 'A PDF does not open'), text: t('Votre navigateur bloque peut-être les nouveaux onglets. Essayez ces liens directs.', 'Your browser may be blocking new tabs. Try these direct links.'), action: <span className="flex gap-2"><a href={contact.cv} target="_blank" rel="noreferrer" className={button}>CV</a><a href={contact.portfolio} target="_blank" rel="noreferrer" className={button}>Portfolio</a></span> },
    { title: t('Le site n\'est pas dans ma langue', 'The site is in the wrong language'), text: t('Il existe en français et en anglais.', 'It comes in French and English.'), action: <button onClick={() => setLang(lang === 'fr' ? 'en' : 'fr')} className={button}>{t('Switch to English', 'Passer en français')}</button> },
    { title: t('Je veux aller à l\'essentiel', 'I just want the essentials'), text: t('La version simple réunit tout sur une page : projets, parcours, services et contact. Elle se lit aussi mieux avec un lecteur d\'écran.', 'The simple version puts everything on one page: projects, experience, services and contact. It also works better with a screen reader.'), action: <a {...simpleLink} className={button}>{t('Ouvrir la version simple', 'Open the simple version')}</a> },
    { title: t('Tout bouge trop', 'Too much is moving'), text: t('Activez « Réduire les animations » dans les réglages d\'accessibilité de votre appareil : le site suit ce choix. La version simple bouge aussi beaucoup moins.', 'Turn on "Reduce motion" in your device accessibility settings: the site follows it. The simple version also moves much less.') },
    { title: t('Rien de tout ça', 'None of these'), text: t('Rechargez la page. Si le problème reste, écrivez-moi.', 'Reload the page. If the problem stays, write to me.'), action: <span className="flex gap-2"><button onClick={() => location.reload()} className={button}>{t('Recharger', 'Reload')}</button><button onClick={() => desk.focus('contact')} className={button}>{t('M\'écrire', 'Write to me')}</button></span> },
  ]
  return (
    <Window title={t('Dépannage', 'Troubleshooting')} className="h-full">
      <div tabIndex={0} role="group" aria-label={t('Dépannage', 'Troubleshooting')} className="min-h-0 grow overflow-y-auto border-t border-line px-6 pb-6 pt-5 focus-visible:-outline-offset-4">
        <h2 className="text-2xl font-bold normal-case tracking-tight">{t('Qu\'est-ce qui coince ?', 'What is wrong?')}</h2>
        {/* Le même "name" sur chaque <details> : le navigateur n'en laisse qu'un ouvert à la fois. */}
        <div className="mt-3">
          {problems.map((p) => (
            <details key={p.title} name="aide" className="group border-b border-line">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-3 font-semibold [&::-webkit-details-marker]:hidden">{p.title}<Line name="chevron" className="size-4 transition-transform group-open:rotate-180" /></summary>
              <div className="pb-4 leading-snug text-fg-soft">{p.text}{p.action && <div>{p.action}</div>}</div>
            </details>
          ))}
        </div>
      </div>
    </Window>
  )
}
