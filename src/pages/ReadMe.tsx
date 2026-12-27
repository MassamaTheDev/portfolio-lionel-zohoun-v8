import { useEffect, useRef, useState } from 'react'
import { Line, type LineName } from '@/components/Icons/Glyphs'
import { Window } from '@/components/Window/Window'
import { useLang } from '@/context/LangContext'
import { readme } from '@/data/content'
import { rem } from '@/utils/device'

const fonts = [
  ['Inter', 'var(--font-sans)'],
  ['Georgia', 'Georgia, "Times New Roman", serif'],
  ['JetBrains Mono', 'var(--font-mono)'],
  ['Comic Sans', '"Comic Sans MS", "Comic Neue", cursive'],
]

const weights = [['Light', 300], ['Regular', 400], ['Medium', 500], ['Bold', 700], ['Black', 900]] as const

const sizes = [12, 14, 16, 18, 20, 24, 30, 36, 48]

const marks = [
  { command: 'bold', sign: 'B', look: 'font-bold', fr: 'Gras', en: 'Bold' },
  { command: 'italic', sign: 'I', look: 'italic font-serif', fr: 'Italique', en: 'Italic' },
  { command: 'underline', sign: 'U', look: 'underline underline-offset-2', fr: 'Souligné', en: 'Underline' },
  { command: 'strikeThrough', sign: 'S', look: 'line-through', fr: 'Barré', en: 'Strikethrough' },
]

const sides: { command: string; glyph: LineName; fr: string; en: string }[] = [
  { command: 'justifyLeft', glyph: 'left', fr: 'Aligner à gauche', en: 'Align left' },
  { command: 'justifyCenter', glyph: 'center', fr: 'Centrer', en: 'Center' },
  { command: 'justifyRight', glyph: 'right', fr: 'Aligner à droite', en: 'Align right' },
]

const commands = [...marks, ...sides].map((x) => x.command)

/** read me.txt : un vrai petit traitement de texte. Le visiteur écrit et met en forme, rien n'est enregistré. */
export function ReadMe() {
  const { t, lang } = useLang()
  const sheet = useRef<HTMLDivElement>(null)
  const [font, setFont] = useState(fonts[0][1])
  const [weight, setWeight] = useState(400)
  const [size, setSize] = useState(16)
  const [active, setActive] = useState<string[]>([])

  // Les boutons s'allument selon le texte où se trouve le curseur.
  useEffect(() => {
    const read = () => {
      const at = getSelection()?.anchorNode
      if (at && sheet.current?.contains(at)) setActive(commands.filter((command) => document.queryCommandState(command)))
    }
    document.addEventListener('selectionchange', read)
    return () => document.removeEventListener('selectionchange', read)
  }, [])

  // execCommand est ancien, mais c'est la seule mise en forme fournie par tous les navigateurs, annulation comprise.
  const format = (command: string) => {
    const selection = getSelection()
    if (!sheet.current || !selection) return
    // Sans texte sélectionné, le bouton agit sur toute la page.
    if (selection.isCollapsed || !sheet.current.contains(selection.anchorNode)) {
      sheet.current.focus()
      selection.selectAllChildren(sheet.current)
    }
    document.execCommand(command)
    setActive(commands.filter((x) => document.queryCommandState(x)))
  }
  const button = 'grid size-7 place-items-center rounded-md text-sm hover:bg-fg/14 aria-pressed:bg-fg/22'
  const list = 'h-8 rounded-lg border border-line bg-fg/8 px-2 text-sm [&>option]:bg-solid [&>option]:text-fg'
  return (
    <Window title="read me.txt" className="h-full">
      <div role="toolbar" aria-label={t('Mise en forme', 'Formatting')} className="flex shrink-0 flex-wrap items-center gap-2 px-4 pb-3">
        <span className="flex rounded-lg border border-line bg-fg/8 p-px">
          {/* onMouseDown empêche le bouton de voler la sélection du texte. */}
          {marks.map((m) => <button key={m.command} onMouseDown={(e) => e.preventDefault()} onClick={() => format(m.command)} aria-pressed={active.includes(m.command)} aria-label={t(m.fr, m.en)} title={t(m.fr, m.en)} className={`${button} ${m.look}`}>{m.sign}</button>)}
        </span>
        <select value={font} onChange={(e) => setFont(e.target.value)} aria-label={t('Police', 'Font')} className={list}>{fonts.map(([name, value]) => <option key={name} value={value}>{name}</option>)}</select>
        <select value={weight} onChange={(e) => setWeight(Number(e.target.value))} aria-label={t('Graisse', 'Weight')} className={list}>{weights.map(([name, value]) => <option key={name} value={value}>{name}</option>)}</select>
        <select value={size} onChange={(e) => setSize(Number(e.target.value))} aria-label={t('Taille', 'Size')} className={list}>{sizes.map((x) => <option key={x}>{x}</option>)}</select>
        <span className="flex rounded-lg border border-line bg-fg/8 p-px">
          {sides.map((s) => <button key={s.command} onMouseDown={(e) => e.preventDefault()} onClick={() => format(s.command)} aria-pressed={active.includes(s.command)} aria-label={t(s.fr, s.en)} title={t(s.fr, s.en)} className={button}><Line name={s.glyph} className="size-4" /></button>)}
        </span>
      </div>
      <div
        key={lang} // changer de langue repart d'une feuille propre
        ref={sheet}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline
        aria-label={t('Texte modifiable de read me.txt', 'Editable text of read me.txt')}
        spellCheck={false}
        onPaste={(e) => { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain')) }}
        onKeyDown={(e) => { if (e.key === 'PageDown' || e.key === 'PageUp') sheet.current?.scrollBy({ top: (e.key === 'PageDown' ? 20 : -20) * rem() }) }}
        style={{ fontFamily: font, fontWeight: weight, fontSize: `${size / 16}rem` }}
        className="mx-3 mb-3 min-h-0 grow overflow-y-auto rounded-2xl bg-solid/55 px-6 py-8 leading-relaxed outline-none focus-visible:ring-2 focus-visible:ring-action sm:px-14 [&>*+*]:mt-[1em] [&_h2]:text-[1.6em] [&_h2]:font-bold [&_h2]:normal-case [&_h2]:leading-tight [&_h2]:tracking-tight"
      >
        <h2>{t('Salut, moi c\'est Lionel Zohoun', "Hi, I'm Lionel Zohoun")}</h2>
        <p>{t(readme.intro)}</p>
        {readme.body.map((p) => <p key={t(p)}>{t(p)}</p>)}
        <p><b>{t('Ce que je fais', 'What I do')}</b></p>
        <ul>{readme.chips.map((chip) => <li key={t(chip)}>{t(chip)}</li>)}</ul>
        <p>{t('Ce fichier est à vous : changez la police, la taille, ou corrigez mes fautes. Rien n\'est enregistré.', 'This file is yours: change the font, the size, or fix my typos. Nothing is saved.')}</p>
      </div>
    </Window>
  )
}
