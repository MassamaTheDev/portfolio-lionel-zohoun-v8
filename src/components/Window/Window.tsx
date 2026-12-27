import { createContext, type PointerEventHandler, type ReactNode, useContext } from 'react'
import { useLang } from '@/context/LangContext'

type Controls = { onClose: () => void; onMinimize: () => void; onGrab?: PointerEventHandler }

/** Une vraie fenêtre fournit ses commandes ; sans elles, les pastilles ne sont qu'un décor. */
export const WindowControls = createContext<Controls | null>(null)

export function TrafficLights() {
  const controls = useContext(WindowControls)
  const { t } = useLang()
  const lights = [
    { color: 'bg-close', sign: '×', label: t('Fermer la fenêtre', 'Close window'), action: controls?.onClose },
    { color: 'bg-minimize', sign: '−', label: t('Réduire la fenêtre', 'Minimize window'), action: controls?.onMinimize },
  ]
  if (!controls) return <span className="flex gap-2">{lights.map((x) => <i key={x.color} className={`size-3 rounded-full ring-1 ring-black/12 ${x.color}`} />)}</span>
  return (
    <span className="group -mx-1 flex">
      {lights.map((x) => (
        <button key={x.color} onClick={x.action} onPointerDown={(e) => e.stopPropagation()} aria-label={x.label} className="rounded-full p-1.5">
          <i className={`grid size-3 place-items-center rounded-full text-[0.6875rem] font-bold not-italic leading-none text-ink/0 ring-1 ring-black/12 group-focus-within:text-ink/70 group-hover:text-ink/70 ${x.color}`}>{x.sign}</i>
        </button>
      ))}
    </span>
  )
}

/** La barre du haut d'une fenêtre : elle sert aussi de poignée pour la déplacer. */
export function TitleBar({ children, className = '' }: { children?: ReactNode; className?: string }) {
  const controls = useContext(WindowControls)
  return <div onPointerDown={controls?.onGrab} className={`flex shrink-0 select-none items-center ${className}`}>{children}</div>
}

type WindowProps = { title: ReactNode; subtitle?: string; tools?: ReactNode; className?: string; children: ReactNode }

/** L'intérieur d'une fenêtre : le verre, lui, est posé par AppWindow. */
export function Window({ title, subtitle, tools, className = '', children }: WindowProps) {
  return (
    <div className={`flex flex-col overflow-hidden ${className}`}>
      <TitleBar className={"h-11 gap-4 px-4 text-sm"}>
        <span className="flex-1"><TrafficLights /></span>
        <span className="min-w-0 text-center leading-tight">
          <span className="block truncate font-semibold">{title}</span>
          {subtitle && <span className="block truncate text-[0.6875rem] text-fg-soft">{subtitle}</span>}
        </span>
        <span className="flex flex-1 justify-end">{tools}</span>
      </TitleBar>
      {children}
    </div>
  )
}
