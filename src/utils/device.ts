

// Sur écran tactile, glisser doit faire défiler la page : on ne déplace les objets qu'à la souris.
export const canDrag = matchMedia('(pointer: fine)').matches

/** La valeur de 1rem en pixels : elle suit la taille de la fenêtre (voir index.css). */
export const rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize)

/** Sous cette largeur, Notes et Photos passent en version téléphone. */
export const narrow = '(width < 48rem)'
