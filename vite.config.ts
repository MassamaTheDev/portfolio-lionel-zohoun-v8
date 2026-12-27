import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { imagetools } from 'vite-imagetools'
import { viteSingleFile } from 'vite-plugin-singlefile'

// `npm run build` : le site en ligne, quatre pages. `npm run build:apercu` : le bureau dans un seul fichier HTML.
export default defineConfig(({ mode, isSsrBuild }) => ({
  plugins: [react(), tailwindcss(), mode === 'apercu' ? viteSingleFile() : imagetools()],
  // « @/ » veut dire « depuis src/ » : les imports ne changent pas quand un fichier change de dossier.
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  build: {
    // Les petites icônes restent des fichiers : glissées dans le code, elles alourdiraient chaque page.
    assetsInlineLimit: mode === 'apercu' ? Infinity : 0,
    rolldownOptions: isSsrBuild ? {} : { input: mode === 'apercu' ? 'index.html' : ['index.html', 'simple/index.html', 'admin/index.html', 'admin/compte/index.html'] },
  },
  // En développement, le formulaire parle au service lancé par `npm start` dans server/.
  server: { proxy: { '/api': 'http://localhost:3000' } },
}))
