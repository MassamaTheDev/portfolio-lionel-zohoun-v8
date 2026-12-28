import type { CSSProperties } from 'react'
import type { Shot } from '@/data/content'
import { isVideo } from '@/utils/media'

type VisualProps = { shot: Shot; thumb?: boolean; controls?: boolean; alt?: string; draggable?: boolean; style?: CSSProperties; className?: string; 'data-icon'?: boolean }

/** Un visuel de projet, image ou vidéo. thumb : sa miniature ; une vidéo montre alors sa première image. */
export function Visual({ shot, thumb, controls, alt = '', ...rest }: VisualProps) {
  // #t=0.1 : sans lui, Safari sur iPhone laisse la vidéo noire tant qu'on ne la lance pas.
  if (isVideo(shot.src)) return <video src={shot.src.startsWith('data:') ? shot.src : `${shot.src}#t=0.1`} crossOrigin="anonymous" muted playsInline controls={controls} preload="metadata" aria-label={alt || undefined} aria-hidden={!alt || undefined} {...rest} />
  return <img src={thumb ? shot.thumb : shot.src} alt={alt} loading="lazy" {...rest} />
}
