import { type RefObject, useEffect } from 'react'

/** À l'ouverture, le clavier passe dans l'application ; à la fermeture, il revient d'où il venait. */
export function useAppFocus(target: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    target.current?.focus({ preventScroll: true })
    return () => opener?.focus({ preventScroll: true })
  }, [target])
}
