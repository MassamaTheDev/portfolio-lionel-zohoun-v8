import { Visual } from '@/components/Media/Visual'
import { isFolder, type Item } from '@/data/content'

// Au survol, les trois visuels sortent du dossier en éventail.
const papers = [
  'left-[4%] top-[14%] -rotate-3 group-hover:-translate-x-[28%] group-hover:-translate-y-[62%] group-hover:-rotate-18 group-focus-visible:-translate-x-[28%] group-focus-visible:-translate-y-[62%] group-focus-visible:-rotate-18',
  'right-[4%] top-[12%] rotate-3 group-hover:translate-x-[28%] group-hover:-translate-y-[60%] group-hover:rotate-18 group-focus-visible:translate-x-[28%] group-focus-visible:-translate-y-[60%] group-focus-visible:rotate-18',
  'left-[23%] top-[7%] group-hover:-translate-y-[78%] group-focus-visible:-translate-y-[78%]',
]

const caption = 'w-max max-w-30 text-balance rounded-md px-2 py-0.5 text-center text-[0.8125rem] font-semibold leading-tight group-hover:bg-select group-hover:text-window group-focus-visible:bg-select group-focus-visible:text-window'

type IconProps = { item: Item; onOpen: (icon: Element) => void; label?: string; size?: number }

/** Sur le bureau comme dans le Finder : un dossier s'il contient plusieurs projets, sinon le visuel du projet. */
export function ItemIcon(props: IconProps) {
  return isFolder(props.item) ? <FolderIcon {...props} /> : <FileIcon {...props} />
}

/** Un projet seul : son visuel, posé tel quel. */
function FileIcon({ item, onOpen, label = '', size }: IconProps) {
  return (
    <button onClick={(e) => onOpen(e.currentTarget.firstElementChild ?? e.currentTarget)} className="group flex w-full cursor-[inherit] flex-col items-center gap-2.5 rounded-xl">
      <Visual shot={item.previews[0]} thumb draggable={false} style={{ width: size && `${(size * 1.2) / 16}rem` }} className="aspect-[8/5] w-full rounded-lg object-cover shadow-card transition-transform group-hover:scale-105" />
      <span className={`${caption} ${label}`}>{item.title}</span>
    </button>
  )
}

/** Le dossier : au survol, le rabat s'ouvre et les visuels sortent. */
function FolderIcon({ item, onOpen, label = '', size }: IconProps) {
  const { previews } = item
  const sheets = [previews[1] ?? previews[0], previews[2] ?? previews[0], previews[0]]
  return (
    <button onClick={(e) => onOpen(e.currentTarget.firstElementChild ?? e.currentTarget)} className="group flex w-full cursor-[inherit] flex-col items-center gap-2 rounded-2xl">
      <span aria-hidden style={{ width: size && `${size / 16}rem` }} className="relative block aspect-[10/9] w-full perspective-[600px]">
        <svg viewBox="0 0 100 90" className="absolute inset-0 size-full fill-folder-back drop-shadow-lg">
          <path d="M0 8Q0 0 8 0H27C36 0 38 8 47 8H92Q100 8 100 16V82Q100 90 92 90H8Q0 90 0 82Z" />
        </svg>
        {sheets.map((sheet, i) => (
          <Visual key={i} shot={sheet} thumb draggable={false} className={`absolute h-[54%] w-[54%] rounded-md border-2 border-window bg-window object-cover shadow-card transition-transform duration-300 ease-out ${papers[i]}`} />
        ))}
        <span className="absolute inset-x-0 bottom-0 h-[78%] origin-bottom rounded-[9%/11%] border-t border-window/60 bg-linear-to-b from-folder-light to-folder shadow-card transition-transform duration-300 ease-out group-hover:-rotate-x-35 group-focus-visible:-rotate-x-35" />
      </span>
      <span className={`${caption} ${label}`}>{item.title}</span>
    </button>
  )
}
