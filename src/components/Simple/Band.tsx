import type { ReactNode } from 'react'

/** Une bande qui défile toute seule et s'arrête sous la souris ; la copie sert à boucler sans saut. */
export function Band({ children }: { children: ReactNode }) {
  return (
    <div className="group/band -mx-6 flex grow items-center overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_18%,black_82%,transparent)]">
      <div className="flex w-max motion-safe:animate-marquee group-hover/band:[animation-play-state:paused]">
        <ul className="flex gap-3 pr-3">{children}</ul>
        <ul aria-hidden className="flex gap-3 pr-3">{children}</ul>
      </div>
    </div>
  )
}
