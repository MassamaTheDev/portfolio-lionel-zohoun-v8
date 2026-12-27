import { LangProvider } from '@/context/LangContext'
import { ToneProvider } from '@/context/ToneContext'
import { Simple } from '@/pages/Simple'

/** La page /simple : la version simple seule, sans le bureau ni ses animations. */
export function SimplePage() {
  return (
    <LangProvider>
      <ToneProvider fallback="light">
        <Simple />
      </ToneProvider>
    </LangProvider>
  )
}
