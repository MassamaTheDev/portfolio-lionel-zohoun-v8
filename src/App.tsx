import { MotionConfig } from 'motion/react'
import { useState, useSyncExternalStore } from 'react'
import { Apps } from '@/layouts/Apps'
import { isPreview } from '@/data/content'
import { DeskProvider } from '@/context/DeskContext'
import { Dock } from '@/components/Desktop/Dock'
import { MenuBar } from '@/components/Desktop/MenuBar'
import { Hero } from '@/components/Desktop/Hero'
import { LangProvider } from '@/context/LangContext'
import { LockScreen } from '@/pages/LockScreen'
import { Simple } from '@/pages/Simple'
import { ToneProvider } from '@/context/ToneContext'

const onHash = (update: () => void) => {
  addEventListener('hashchange', update)
  return () => removeEventListener('hashchange', update)
}

export default function App() {
  // En ligne, la version simple est une page à part (SimplePage). Dans l'aperçu en un seul fichier, « #simple » la remplace.
  const simple = useSyncExternalStore(onHash, () => isPreview && location.hash === '#simple')
  // « verrou » : l'écran verrouillé attend un clic. « ouvre » : le sol se dérobe. « pret » : il ne reste que le bureau.
  const [stage, setStage] = useState<'verrou' | 'ouvre' | 'pret'>('verrou')
  return (
    <MotionConfig reducedMotion="user">
      <LangProvider>
        <ToneProvider fallback={simple ? 'light' : 'dark'}>
          {simple ? (
            <Simple />
          ) : (
            <DeskProvider>
              <div className="wallpaper fixed inset-0">
                {stage !== 'verrou' && (
                  <>
                    <MenuBar />
                    <Hero />
                    <Apps />
                    <Dock />
                  </>
                )}
              </div>
              {stage !== 'pret' && <LockScreen onOpen={() => setStage('ouvre')} onDone={() => setStage('pret')} />}
            </DeskProvider>
          )}
        </ToneProvider>
      </LangProvider>
    </MotionConfig>
  )
}
