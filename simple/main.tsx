import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@/styles/index.css'
import { SimplePage } from '@/pages/SimplePage'

// createRoot remplace le HTML déjà présent (voir scripts/prerender.mjs) par la page interactive.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SimplePage />
  </StrictMode>,
)
