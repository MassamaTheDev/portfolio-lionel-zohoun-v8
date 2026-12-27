import { renderToStaticMarkup } from 'react-dom/server'
import { SimplePage } from '@/pages/SimplePage'

/** Le HTML de la version simple, écrit dans la page au moment du build pour Google et les lecteurs d'écran. */
export const html = () => renderToStaticMarkup(<SimplePage />)
