import { useSyncExternalStore } from 'react'
import { narrow } from '@/utils/device'

/** Vrai tant que l'écran est étroit ; suit le redimensionnement. */
export const useNarrow = () =>
  useSyncExternalStore((update) => {
    const screen = matchMedia(narrow)
    screen.addEventListener('change', update)
    return () => screen.removeEventListener('change', update)
  }, () => matchMedia(narrow).matches)
