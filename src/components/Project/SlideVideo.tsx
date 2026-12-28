import { useEffect, useRef, useState } from 'react'

/** Une vidéo du diaporama : elle repart du début quand son tour vient, et s'arrête avec le diaporama. */
export function SlideVideo({ src, shown, playing, loop, onEnded, className }: { src: string; shown: boolean; playing: boolean; loop: boolean; onEnded: () => void; className: string }) {
  const video = useRef<HTMLVideoElement>(null)
  const [broken, setBroken] = useState(false)
  useEffect(() => { if (shown && video.current) video.current.currentTime = 0 }, [shown])
  useEffect(() => {
    if (shown && playing) void video.current?.play().catch(() => {}) // Lecture refusée par le navigateur : la première image reste.
    else video.current?.pause()
  }, [shown, playing])
  // Vidéo injoignable : le diaporama continue, au rythme des images.
  useEffect(() => {
    if (!broken || !shown || !playing) return
    const timer = setTimeout(onEnded, 3000)
    return () => clearTimeout(timer)
  }, [broken, shown, playing, onEnded])
  // crossOrigin : sans lui, une vidéo Zipline ne peut pas être dessinée à l'ouverture en grand.
  return <video ref={video} src={src} crossOrigin="anonymous" onError={() => setBroken(true)} muted playsInline loop={loop} preload="metadata" onEnded={onEnded} className={className} />
}
