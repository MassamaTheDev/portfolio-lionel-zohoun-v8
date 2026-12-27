/** Ce que le back-office laisse vide compte comme absent ; un anglais vide reprend le français. */
export function clean<T>(value: unknown): T {
  const tidy = (x: unknown): unknown => {
    if (x === null || x === '') return undefined
    if (Array.isArray(x)) return x.map(tidy).filter((y) => y !== undefined)
    if (typeof x !== 'object') return x
    const entries = Object.entries(x as object).map(([key, y]) => [key, tidy(y)] as const).filter(([, y]) => y !== undefined)
    if (!entries.length) return undefined
    const done = Object.fromEntries(entries)
    if (Object.keys(x as object).every((key) => key === 'fr' || key === 'en')) return { fr: done.fr ?? done.en, en: done.en ?? done.fr }
    return done
  }
  return (tidy(value) ?? {}) as T // un fichier entièrement vidé reste lisible
}
