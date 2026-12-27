import { createContext, type ReactNode, useContext, useEffect, useState } from 'react'

/** Un texte : soit identique dans les deux langues, soit une version française et une version anglaise. */
export type Text = string | { fr: string; en: string }

export type Lang = 'fr' | 'en'

// Un contexte React rend une valeur disponible partout, sans la passer de composant en composant.
const LangContext = createContext<{ lang: Lang; setLang: (lang: Lang) => void }>({ lang: 'fr', setLang: () => {} })

const remembered = (): Lang => {
  try {
    return localStorage.getItem('lang') === 'en' ? 'en' : 'fr'
  } catch {
    return 'fr' // Stockage bloqué par le navigateur : on repart du français.
  }
}

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState(remembered)
  useEffect(() => {
    document.documentElement.lang = lang
    try {
      localStorage.setItem('lang', lang)
    } catch {
      // Le choix ne sera pas retenu à la prochaine visite, le site marche quand même.
    }
  }, [lang])
  return <LangContext value={{ lang, setLang }}>{children}</LangContext>
}

/** t(texte) donne la bonne version ; t('Bonjour', 'Hello') évite d'écrire l'objet. */
export function useLang() {
  const { lang, setLang } = useContext(LangContext)
  const t = (text: Text, en?: string) => {
    const value = typeof text !== 'string' ? text[lang] || text.fr : lang === 'en' && en !== undefined ? en : text
    // En français, « : », « ? » ou « ! » ne doivent jamais se retrouver seuls en début de ligne.
    return lang === 'fr' ? value.replace(/ ([:;?!»])/g, '\u00a0$1').replace(/« /g, '«\u00a0') : value
  }
  return { lang, setLang, t }
}
