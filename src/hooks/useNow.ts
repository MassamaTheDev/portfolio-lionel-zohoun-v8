import { useEffect, useState } from 'react'

/** La date et l'heure, relues toutes les dix secondes. */
export function useNow() {
  const [now, setNow] = useState(() => new Date())
  // useEffect lance le minuteur à l'affichage, et le return l'arrête quand le composant disparaît.
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 10_000)
    return () => clearInterval(timer)
  }, [])
  return now
}
