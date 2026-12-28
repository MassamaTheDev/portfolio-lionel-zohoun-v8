import { Line } from '@/components/Icons/Glyphs'
import { useLang } from '@/context/LangContext'
import type { Shot } from '@/data/content'
import { isVideo } from '@/utils/media'

export function DraftMedia({ shot, hidden, onEnlarge, className = '' }: { shot: Shot; hidden: boolean; onEnlarge: (media: HTMLImageElement | HTMLVideoElement) => void; className?: string }) {
  const { t } = useLang()
  const fill = `size-full object-cover ${hidden ? 'opacity-0' : ''}`
  return (
    <button onClick={(e) => onEnlarge(e.currentTarget.firstElementChild as HTMLImageElement)} aria-label={`${t('Agrandir', 'Enlarge')} : ${t(shot.alt)}`} className={`group/media relative block w-full cursor-zoom-in overflow-hidden rounded-lg ${hidden ? '' : 'bg-window/5'} ${className}`}>
      {isVideo(shot.src) ? <video src={shot.src} crossOrigin="anonymous" muted loop autoPlay playsInline className={fill} /> : <img src={shot.src} alt="" className={fill} />}
      {!hidden && <span aria-hidden className="absolute right-2 top-2 rounded-md bg-black/60 p-1.5 opacity-0 transition-opacity group-hover/media:opacity-100 group-focus-visible/media:opacity-100"><Line name="expand" className="size-4" /></span>}
    </button>
  )
}
