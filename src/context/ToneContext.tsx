import { createContext, type ReactNode, useContext, useLayoutEffect, useState } from 'react'

type Tone = 'dark' | 'light'

const ToneContext = createContext<{ tone: Tone; flip: () => void }>({ tone: 'dark', flip: () => {} })

const remembered = (): Tone | null => {
  try {
    const saved = localStorage.getItem('tone')
    return saved === 'light' || saved === 'dark' ? saved : null
  } catch {
    return null
  }
}

/** Le thème clair ou sombre. fallback : celui que l'on montre tant que le visiteur n'a rien choisi. */
export function ToneProvider({ fallback, children }: { fallback: Tone; children: ReactNode }) {
  const [chosen, setChosen] = useState(remembered)
  const tone = chosen ?? fallback
  // useLayoutEffect passe avant l'affichage : la page n'apparaît jamais dans le mauvais thème.
  useLayoutEffect(() => { document.documentElement.dataset.tone = tone }, [tone])
  const flip = () => {
    const next = tone === 'dark' ? 'light' : 'dark'
    setChosen(next)
    try {
      localStorage.setItem('tone', next)
    } catch {
      // Le choix ne sera pas retenu à la prochaine visite, le site marche quand même.
    }
  }
  return <ToneContext value={{ tone, flip }}>{children}</ToneContext>
}

export const useTone = () => useContext(ToneContext)
