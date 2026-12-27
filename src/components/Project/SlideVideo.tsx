import { useEffect, useRef } from 'react'

/** Une vidéo du diaporama : elle repart du début quand son tour vient, et s'arrête avec le diaporama. */
export function SlideVideo({ src, shown, playing, loop, onEnded, className }: { src: string; shown: boolean; playing: boolean; loop: boolean; onEnded: () => void; className: string }) {
  const video = useRef<HTMLVideoElement>(null)
  useEffect(() => { if (shown && video.current) video.current.currentTime = 0 }, [shown])
  useEffect(() => {
    if (shown && playing) void video.current?.play().catch(() => {}) // Lecture refusée par le navigateur : la première image reste.
    else video.current?.pause()
  }, [shown, playing])
  return <video ref={video} src={src} muted playsInline loop={loop} preload="metadata" onEnded={onEnded} className={className} />
}
