import { useReducedMotion } from 'motion/react'
import { Camera, Mesh, Plane, Program, Renderer, Texture, Transform } from 'ogl'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLang } from '@/context/LangContext'
import { isVideo } from '@/utils/media'

// Shader porté de « genie opener » : l'image est une grille de points que l'on étire vers sa vignette.
// uFlip : le goulot du génie part toujours du côté de la vignette, au-dessus ou en dessous.
const vertex = /* glsl */ `
  attribute vec3 position; attribute vec2 uv;
  uniform mat4 modelViewMatrix; uniform mat4 projectionMatrix;
  uniform float uProgress; uniform vec2 uStartPos; uniform vec2 uStartScale; uniform vec2 uEndScale;
  uniform vec2 uRadius; uniform float uPixelsPerUnit; uniform float uFlip;
  varying vec2 vUv; varying vec2 vSize; varying float vRadius;
  void main() {
    vUv = uv;
    vSize = mix(uStartScale, uEndScale, uProgress) * uPixelsPerUnit;
    vRadius = mix(uRadius.x, uRadius.y, uProgress);
    float v = uFlip > 0.0 ? uv.y : 1.0 - uv.y;
    vec2 start = vec2(uStartPos.x, uStartPos.y * uFlip);
    float prog = 1.0 - clamp(uProgress, 0.0, 1.0);
    float slideT = clamp(prog / 0.5, 0.0, 1.0);
    float slide = slideT * slideT * (3.0 - 2.0 * slideT);
    float transT = clamp((prog - 0.3) / 0.7, 0.0, 1.0);
    float travel = transT * transT * (3.0 - 2.0 * transT);
    float fullTop = uEndScale.y * 0.5;
    float dockTop = start.y + uStartScale.y * 0.5;
    float dockBottom = start.y - uStartScale.y * 0.5;
    float shift = travel * (dockTop - fullTop);
    float top = fullTop + shift;
    float bottom = max(-fullTop + shift, mix(-fullTop, dockBottom, slide));
    float y = mix(bottom, top, v);
    float fullLeft = -uEndScale.x * 0.5; float fullRight = uEndScale.x * 0.5;
    float neckLeft = mix(fullLeft, start.x - uStartScale.x * 0.5, slide);
    float neckRight = mix(fullRight, start.x + uStartScale.x * 0.5, slide);
    float xMin = fullLeft; float xMax = fullRight;
    if (y <= dockTop) { xMin = neckLeft; xMax = neckRight; }
    else if (y < fullTop) {
      float n = (y - dockTop) / (fullTop - dockTop);
      float eased = n < 0.5 ? 4.0 * n * n * n : 1.0 - pow(-2.0 * n + 2.0, 3.0) / 2.0;
      xMin = mix(neckLeft, fullLeft, eased); xMax = mix(neckRight, fullRight, eased);
    }
    gl_Position = projectionMatrix * modelViewMatrix * vec4(mix(xMin, xMax, uv.x), y * uFlip, 0.0, 1.0);
  }`

const fragment = /* glsl */ `
  precision highp float;
  uniform sampler2D tMap; uniform vec2 uImageRes;
  varying vec2 vUv; varying vec2 vSize; varying float vRadius;
  void main() {
    float imageAspect = uImageRes.x / uImageRes.y; float meshAspect = vSize.x / vSize.y;
    vec2 scale = vec2(1.0);
    if (meshAspect > imageAspect) scale.y = imageAspect / meshAspect; else scale.x = meshAspect / imageAspect;
    vec2 p = (vUv - 0.5) * vSize;
    float d = length(max(abs(p) - vSize * 0.5 + vRadius, 0.0)) - vRadius;
    vec4 tex = texture2D(tMap, (vUv - 0.5) * scale + 0.5);
    gl_FragColor = vec4(tex.rgb, tex.a * (1.0 - smoothstep(-0.75, 0.75, d)));
  }`

type Media = HTMLImageElement | HTMLVideoElement

const naturalSize = (m: Media) => (m instanceof HTMLVideoElement ? [m.videoWidth, m.videoHeight] : [m.naturalWidth, m.naturalHeight])

/** Un visuel de projet en grand : il sort de sa vignette comme un génie, et y retourne. */
export function Genie({ src, alt, thumb, onClosed }: { src: string; alt: string; thumb: Media; onClosed: () => void }) {
  const { t } = useLang()
  const still = useReducedMotion()
  const stage = useRef<HTMLDivElement>(null)
  const veil = useRef<HTMLDivElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)
  const goal = useRef(1)
  const wake = useRef(() => {})
  const [arrived, setArrived] = useState(false)
  const [size] = useState(() => {
    const [w, h] = naturalSize(thumb)
    const fit = Math.min((innerWidth * 0.9) / w, (innerHeight * 0.8) / h, 2)
    return { width: w * fit, height: h * fit }
  })
  const closed = useRef(onClosed)
  useEffect(() => { closed.current = onClosed })

  const close = () => {
    goal.current = 0
    setArrived(false)
    wake.current()
  }

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    closeButton.current?.focus()
    return () => opener?.focus({ preventScroll: true })
  }, [])

  useEffect(() => {
    const host = stage.current
    if (!host) return
    const paintVeil = (p: number) => {
      if (!veil.current) return
      veil.current.style.opacity = String(p)
      veil.current.style.backdropFilter = `blur(${p * 12}px)`
    }
    let renderer: Renderer | undefined
    try {
      if (!still) renderer = new Renderer({ alpha: true, dpr: Math.min(devicePixelRatio, 2) })
    } catch {
      renderer = undefined
    }
    // Sans WebGL, ou si le visiteur limite les animations : ouverture et fermeture directes.
    if (!renderer?.gl) {
      wake.current = () => {
        if (goal.current) { paintVeil(1); setArrived(true) } else closed.current()
      }
      wake.current()
      return
    }
    const { gl } = renderer
    gl.clearColor(0, 0, 0, 0)
    host.appendChild(gl.canvas)
    renderer.setSize(innerWidth, innerHeight)
    const camera = new Camera(gl, { fov: 45, aspect: innerWidth / innerHeight })
    camera.position.z = 5
    const scene = new Transform()
    const unit = (2 * Math.tan(Math.PI / 8) * 5) / innerHeight // un pixel, en unités de la scène
    const uniforms = {
      tMap: { value: new Texture(gl, { image: thumb, generateMipmaps: false }) },
      uImageRes: { value: naturalSize(thumb) },
      uProgress: { value: 0 },
      uStartPos: { value: [0, 0] },
      uStartScale: { value: [1, 1] },
      uEndScale: { value: [size.width * unit, size.height * unit] },
      uRadius: { value: [8, 14] },
      uPixelsPerUnit: { value: 1 / unit },
      uFlip: { value: 1 },
    }
    const place = () => {
      const r = thumb.getBoundingClientRect()
      uniforms.uStartPos.value = [(r.left + r.width / 2 - innerWidth / 2) * unit, (innerHeight / 2 - r.top - r.height / 2) * unit]
      uniforms.uStartScale.value = [r.width * unit, r.height * unit]
      uniforms.uFlip.value = uniforms.uStartPos.value[1] > 0 ? -1 : 1
    }
    place()
    new Mesh(gl, { geometry: new Plane(gl, { widthSegments: 60, heightSegments: 60 }), program: new Program(gl, { vertex, fragment, uniforms, transparent: true, cullFace: false }) }).setParent(scene)
    let frame = 0
    let last = 0
    const tick = (now: number) => {
      const steps = last ? Math.min((now - last) / 16.7, 4) : 1
      last = now
      const p = uniforms.uProgress
      p.value += (goal.current - p.value) * (1 - (goal.current ? 0.92 : 0.9) ** steps)
      if (Math.abs(goal.current - p.value) < 0.004) p.value = goal.current
      paintVeil(p.value)
      renderer.render({ scene, camera })
      if (p.value !== goal.current) frame = requestAnimationFrame(tick)
      else if (goal.current) setArrived(true)
      else closed.current()
    }
    wake.current = () => {
      place()
      last = 0
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(tick)
    }
    wake.current()
    return () => {
      cancelAnimationFrame(frame)
      gl.canvas.remove()
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    }
  }, [still, thumb, size])

  // Un portail affiche le visuel par-dessus tout le site, hors de la fenêtre qui l'a ouvert.
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={alt}
      onKeyDown={(e) => {
        e.stopPropagation() // Échap ferme le visuel, pas la fenêtre du projet derrière.
        if (e.key === 'Escape') close()
        if (e.key === 'Tab' && !isVideo(src)) e.preventDefault()
      }}
      onPointerDown={(e) => e.stopPropagation()}
      className="fixed inset-0 z-[55] grid place-items-center"
    >
      <div ref={veil} onClick={close} className="absolute inset-0 bg-black/60 opacity-0" />
      <div ref={stage} aria-hidden className={`pointer-events-none absolute inset-0 ${arrived ? 'opacity-0' : ''}`} />
      {isVideo(src) ? (
        arrived && <video src={src} crossOrigin="anonymous" controls autoPlay playsInline style={size} className="relative rounded-[0.875rem]" />
      ) : (
        <img src={src} alt={alt} onClick={close} style={size} className={`relative cursor-zoom-out rounded-[0.875rem] ${arrived ? '' : 'invisible'}`} />
      )}
      <button ref={closeButton} onClick={close} className="absolute right-4 top-10 rounded-full bg-window px-4 py-2 font-medium text-ink shadow-card">{t('Fermer', 'Close')}</button>
    </div>,
    document.body,
  )
}
