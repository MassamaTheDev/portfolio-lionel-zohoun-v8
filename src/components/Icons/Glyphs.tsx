import networks from '@/data/reseaux.json'

type GlyphProps = { className?: string }

const stroke = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

const lines = {
  search: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13ZM15.5 15.5 21 21',
  sidebar: 'M4 5h16v14H4ZM9.5 5v14M6 8h1.5M6 11h1.5',
  back: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  icons: 'M4 4h6.5v6.5H4ZM13.5 4H20v6.5h-6.5ZM4 13.5h6.5V20H4ZM13.5 13.5H20V20h-6.5Z',
  list: 'M9 6h12M9 12h12M9 18h12M4 6h.5M4 12h.5M4 18h.5',
  sort: 'M4 6h16M4 12h11M4 18h7',
  share: 'M18 8a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM6 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM18 21a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM8.2 10.8l7.6-4M8.2 13.2l7.6 4',
  more: 'M5 12h.5M12 12h.5M19 12h.5',
  plus: 'M12 5v14M5 12h14',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7v5H8.5',
  apps: 'M13 4 7.5 14M11 4l7.5 14M4 14h9M16 14h4M6 17l-1 2',
  desktop: 'M3 5h18v14H3ZM6 16h12',
  documents: 'M8 7V4h8l4 4v10h-5M4 7h7l4 4v10H4Z',
  download: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7.5V16M8.5 12.5 12 16l3.5-3.5',
  file: 'M6 3h8l4 4v14H6ZM14 3v4h4',
  cloud: 'M7 18.5a4.5 4.5 0 0 1-.4-9 6 6 0 0 1 11.6 1.6A3.8 3.8 0 0 1 17.5 18.5Z',
  drive: 'M6 6h12l3 8v5H3v-5ZM3 14h18M17 16.5h.5',
  globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM3 12h18M12 3c3 3 3.5 6 3.5 9S15 18 12 21c-3-3-3.5-6-3.5-9S9 6 12 3Z',
  hash: 'M9 4 7 20M17 4l-2 16M4 9h17M3 15h17',
  chevron: 'M6 9l6 6 6-6',
  work: 'M4 8h16v11H4ZM9 8V5h6v3M9 8v11M15 8v11',
  spark: 'M12 3c.8 4.5 2.500 6.500 8 8-5.500 1.500-7.200 3.500-8 8-.8-4.500-2.500-6.500-8-8 5.500-1.500 7.200-3.500 8-8Z',
  pin: 'M12 21c4.500-5 7-8.200 7-11.500a7 7 0 1 0-14 0C5 12.800 7.500 16 12 21ZM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5Z',
  mail: 'M3 6h18v12H3ZM3 7l9 7 9-7',
  phone: 'M6 3h3l2 5-2.500 1.700a12 12 0 0 0 5.800 5.800L16 13l5 2v3a3 3 0 0 1-3 3C10 21 3 14 3 6a3 3 0 0 1 3-3Z',
  expand: 'M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7',
  compass: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM16 8l-2.4 5.600L8 16l2.400-5.600Z',
  external: 'M13 4h7v7M20 4l-9 9M18 14v6H4V6h6',
  pause: 'M9 6v12M15 6v12',
  play: 'M8 5v14l11-7Z',
  sun: 'M12 16.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9ZM12 2.5v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400',
  moon: 'M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500Z',
  close: 'M6 6l12 12M18 6 6 18',
  copy: 'M9 9h11v11H9ZM5 15H4V4h11v1',
  left: 'M4 6h16M4 12h10M4 18h13',
  center: 'M4 6h16M7 12h10M5.500 18h13',
  right: 'M4 6h16M10 12h10M7 18h13',
  music: 'M9 18V6l11-2v12M9 18a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0ZM20 16a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0Z',
  skip: 'M6 5v14l9-7ZM18 5v14',
  up: 'M7 17 17 7M8 7h9v9',
} as const

export type LineName = keyof typeof lines

export function Line({ name, className = 'size-5' }: GlyphProps & { name: LineName }) {
  return <svg aria-hidden viewBox="0 0 24 24" className={`shrink-0 ${className}`} {...stroke}><path d={lines[name]} /></svg>
}

/** Les logos des réseaux, tirés de simple-icons. */
export function Network({ name, className = 'size-3.5' }: GlyphProps & { name: string }) {
  const path = networks[name as keyof typeof networks]
  // Un réseau ajouté depuis le back-office n'a pas encore son logo au trait : une flèche le remplace.
  return path ? <svg aria-hidden viewBox="0 0 24 24" className={`shrink-0 fill-current ${className}`}><path d={path} /></svg> : <Line name="external" className={className} />
}

// Le tracé vient de la barre de menus de la maquette Figma.
export function MenuLogo() {
  return (
    <svg aria-hidden viewBox="0 0 11 12" className="h-3.5 w-3 fill-current">
      <path d="M8.42472 11.52C7.77139 12.1533 7.05805 12.0533 6.37139 11.7533C5.64472 11.4467 4.97805 11.4333 4.21139 11.7533C3.25139 12.1667 2.74472 12.0467 2.17139 11.52C-1.08195 8.16667 -0.601948 3.06 3.09139 2.87333C3.99139 2.92 4.61805 3.36667 5.14472 3.40667C5.93139 3.24667 6.68472 2.78667 7.52472 2.84667C8.53139 2.92667 9.29139 3.32667 9.79139 4.04667C7.71139 5.29333 8.20472 8.03333 10.1114 8.8C9.73139 9.8 9.23805 10.7933 8.41805 11.5267L8.42472 11.52ZM5.07805 2.83333C4.97805 1.34667 6.18472 0.12 7.57139 0C7.76472 1.72 6.01139 3 5.07805 2.83333Z" />
    </svg>
  )
}

/** percent et charging viennent de la vraie batterie du visiteur ; sans eux, le dessin reste neutre. */
export function Battery({ percent = 100, charging = false }: { percent?: number; charging?: boolean }) {
  return (
    <svg aria-hidden viewBox="0 0 26 12" className="h-3 w-6.5">
      <rect x=".6" y=".6" width="21.8" height="10.8" rx="3" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <rect x="2.5" y="2.5" width={Math.max(1.5, (percent / 100) * 18)} height="7" rx="1.5" className={charging ? 'fill-online' : percent <= 20 ? 'fill-close' : 'fill-current'} />
      <rect x="23.6" y="4" width="1.8" height="4" rx=".9" fill="currentColor" />
    </svg>
  )
}
