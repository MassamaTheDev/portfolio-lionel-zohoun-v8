import { Line } from '@/components/Icons/Glyphs'
import { useLang } from '@/context/LangContext'
import { useTone } from '@/context/ToneContext'

/** L'interrupteur clair / sombre, à côté de celui des langues. */
export function ToneSwitch() {
  const { t } = useLang()
  const { tone, flip } = useTone()
  const label = tone === 'dark' ? t('Passer en clair', 'Switch to light') : t('Passer en sombre', 'Switch to dark')
  return (
    <button onClick={flip} aria-label={label} title={label} className="relative flex h-5 w-9.5 shrink-0 items-center justify-between rounded-full bg-fg/14 px-1">
      <Line name="moon" className="size-3" />
      <Line name="sun" className="size-3" />
      <span aria-hidden className={`absolute left-0.5 top-0.5 grid size-4 place-items-center rounded-full bg-fg text-solid transition-transform duration-300 ${tone === 'dark' ? '' : 'translate-x-4.5'}`}><Line name={tone === 'dark' ? 'moon' : 'sun'} className="size-3" /></span>
    </button>
  )
}
