// Les médias sur Zipline : le champ des fiches, la page « Médias », et le rangement après l'enregistrement d'un projet.
import CMS, { type CustomFieldControlProps } from '@sveltia/cms'
import { isVideo } from '@/utils/media'

// Le React du CMS : ses composants ne marchent pas avec celui du site.
const { useEffect, useRef, useState } = CMS.React

type Use = { title: string; flag?: string }
type Media = { id: string; url: string; name: string; label: string; type: string; size: number; folder: string; trash: boolean; uses: Use[] | null }
type Library = { files: Media[]; flags: { id: string; label: { fr: string } }[] }

const online = !import.meta.env.DEV
const MAX_FILE = 95_000_000
const IMAGES = 'image/jpeg,image/png,image/webp'
const errors: Record<string, string> = {
  session: 'Ta session est finie. Reconnecte-toi, puis recommence.',
  reglages: 'Zipline n\'est pas encore réglé : ajoute ZIPLINE_URL et ZIPLINE_TOKEN dans Coolify, puis redéploie.',
  token: 'Zipline refuse le token. Vérifie ZIPLINE_TOKEN dans Coolify.',
  dossier: 'Le dossier « nekketsu-portfolio » est introuvable à la racine de Zipline.',
  zipline: 'Zipline ne répond pas correctement. Réessaie dans un instant.',
  github: 'GitHub ne répond pas : impossible de lire la liste des flags. Réessaie dans un instant.',
  flag: 'Ce flag n\'existe pas, ou porte le nom réservé « Corbeille ». Enregistre d\'abord la page des flags.',
  fichier: 'Ce fichier n\'est plus là. Actualise la liste.',
  type: 'Format refusé. Images : JPG, PNG, WebP. Vidéos : MP4, WebM.',
  size: 'Fichier trop lourd : 95 Mo au plus.',
  rate: 'Zipline demande une pause. Réessaie dans une minute.',
}
const explain = (error?: string) => errors[error ?? ''] ?? 'Le serveur n\'a pas répondu comme prévu. Réessaie dans un instant.'
const problem = (error: unknown) => (error instanceof Error ? error.message : explain())

const headers = () => {
  const { token = '' } = JSON.parse(localStorage.getItem('sveltia-cms.user') ?? '{}') as { token?: string }
  return { Authorization: `token ${token}` }
}

async function ask<T>(path = '', data?: object): Promise<T> {
  if (!online) throw new Error('Les médias Zipline se gèrent sur le site en ligne.')
  const answer = await fetch(`/api/admin/medias${path}`, { headers: { ...headers(), ...(data && { 'Content-Type': 'application/json' }) }, ...(data && { method: 'POST', body: JSON.stringify(data) }) }).catch(() => null)
  const result = await answer?.json().catch(() => null)
  if (!answer?.ok) throw new Error(explain(result?.error))
  return result
}

/** XMLHttpRequest plutôt que fetch : lui seul donne la progression d'un envoi. */
const upload = (file: File, flag: string | undefined, progress: (percent: number) => void) =>
  new Promise<{ url: string }>((done, fail) => {
    if (!online) return fail(new Error('Les médias Zipline s\'envoient depuis le site en ligne.'))
    if (file.size > MAX_FILE) return fail(new Error(explain('size')))
    if (!`${IMAGES},video/mp4,video/webm`.split(',').includes(file.type)) return fail(new Error(explain('type')))
    const request = new XMLHttpRequest()
    request.open('POST', `/api/admin/medias/envoyer?${new URLSearchParams({ nom: file.name, ...(flag && { flag }) })}`)
    for (const [name, value] of Object.entries({ ...headers(), 'Content-Type': file.type })) request.setRequestHeader(name, value)
    request.responseType = 'json'
    request.upload.onprogress = (e) => progress(Math.round((e.loaded / e.total) * 100))
    request.onload = () => (request.status === 201 ? done(request.response) : fail(new Error(explain(request.response?.error))))
    request.onerror = () => fail(new Error('L\'envoi a été coupé. Vérifie ta connexion, puis recommence.'))
    request.send(file)
  })

const style = document.createElement('style')
style.textContent = `
.zm { display: flex; flex-direction: column; gap: 12px; font-size: 14px }
.zm-page { padding: 24px; height: 100%; overflow: auto; box-sizing: border-box }
.zm label { display: inline-flex; align-items: center; gap: 8px }
.zm-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px }
.zm button, .zm select, .zm-pick { font: inherit; color: inherit; background: color-mix(in srgb, currentColor 8%, transparent); border: 1px solid color-mix(in srgb, currentColor 25%, transparent); border-radius: 6px; padding: 7px 12px; min-height: 36px; box-sizing: border-box; cursor: pointer }
.zm select option { color: #111; background: #fff }
.zm button:disabled, .zm-pick[aria-disabled=true] { opacity: .5; cursor: default }
.zm button:focus-visible, .zm select:focus-visible, .zm-pick:focus-within { outline: 2px solid #2f6df6; outline-offset: 2px }
.zm-pick input { position: absolute; opacity: 0; width: 1px; height: 1px }
.zm .zm-danger { color: #d3302f }
.zm-view { max-width: 320px; max-height: 220px; border-radius: 8px; object-fit: contain; align-self: flex-start; background: color-mix(in srgb, currentColor 8%, transparent) }
.zm-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 12px; list-style: none; margin: 0; padding: 0 }
.zm-grid li { display: flex; flex-direction: column; gap: 6px; min-width: 0 }
.zm-grid img, .zm-grid video { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; border-radius: 8px; background: color-mix(in srgb, currentColor 8%, transparent) }
.zm-grid button.zm-choose { padding: 0; border: 0; background: none; text-align: left }
.zm-choose img, .zm-choose video { display: block }
.zm-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap }
.zm-soft { opacity: .75; font-size: 13px; margin: 0 }
.zm-error { color: #d3302f; font-weight: 600; margin: 0 }
.zm-error:empty, .zm-status:empty { display: none }
.zm-shelf { max-height: 420px; overflow: auto; padding: 4px }
.zm-toast { position: fixed; bottom: 24px; left: 50%; translate: -50%; z-index: 9999; max-width: 90vw; padding: 12px 18px; border-radius: 8px; background: #7a1717; color: #fff; font: 14px system-ui }
`
document.head.append(style)

function View({ url, alt = '', className }: { url: string; alt?: string; className?: string }) {
  return isVideo(url) ? <video src={`${url}#t=0.1`} muted playsInline preload="metadata" className={className} aria-label={alt || undefined} /> : <img src={url} alt={alt} loading="lazy" className={className} />
}

function Pick({ label, accept, multiple, disabled, onFiles }: { label: string; accept: string; multiple?: boolean; disabled: boolean; onFiles: (files: File[]) => void }) {
  return (
    <label className="zm-pick" aria-disabled={disabled}>
      {label}
      <input type="file" accept={accept} multiple={multiple} disabled={disabled} onChange={(e) => { onFiles([...(e.target.files ?? [])]); e.target.value = '' }} />
    </label>
  )
}

const weight = (size: number) => (size < 1e6 ? `${Math.max(1, Math.round(size / 1e3))} Ko` : `${(size / 1e6).toFixed(1).replace('.', ',')} Mo`)

/** Le champ « Image ou vidéo » d'une fiche. Sa valeur reste un texte : une adresse Zipline, ou le chemin d'une image du dépôt. */
function MediaField({ value, onChange, entry, forID, field, getAsset, pickFile }: CustomFieldControlProps) {
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [library, setLibrary] = useState<Library | null>(null)
  const [open, setOpen] = useState(false)
  const onlyImages = Boolean(field.get('only_images'))
  const flag = entry?.getIn(['data', 'flags', 0]) as string | undefined
  const remote = typeof value === 'string' && value.startsWith('http')
  const current = library?.files.find((file) => file.url === value)

  const run = async (label: string, work: () => Promise<void>) => {
    setBusy(label)
    setError('')
    await work().catch((e) => setError(problem(e)))
    setBusy('')
  }
  const load = async () => setLibrary(await ask<Library>())
  // Pour signaler un visuel parti à la corbeille. Sans réponse, le champ marche quand même.
  useEffect(() => { if (remote && online) load().catch(() => {}) }, [remote, value])

  const send = ([file]: File[]) => file && void run('Envoi : 0 %', async () => {
    if (onlyImages && !file.type.startsWith('image/')) throw new Error('Ici, seulement une image : JPG, PNG ou WebP.')
    const { url } = await upload(file, flag, (percent) => setBusy(percent < 100 ? `Envoi : ${percent} %` : 'Zipline range le fichier...'))
    onChange(url)
    setOpen(false)
  })
  const files = library?.files.filter((file) => !file.trash && (!onlyImages || !isVideo(file.url))) ?? []

  return (
    <div className="zm" id={forID} role="group">
      {value && <View url={remote || value.startsWith('blob:') ? value : getAsset?.(value)?.url ?? value} alt="Visuel actuel" className="zm-view" />}
      {current?.trash && (
        <p className="zm-error">
          Ce fichier est dans la corbeille.{' '}
          <button type="button" disabled={!!busy} onClick={() => void run('Restauration...', async () => { await ask('/restaurer', { id: current.id, flag }); await load() })}>Restaurer</button>
        </p>
      )}
      <div className="zm-row">
        <Pick label={value ? 'Envoyer un autre fichier' : 'Envoyer un fichier'} accept={onlyImages ? IMAGES : `${IMAGES},video/mp4,video/webm`} disabled={!!busy} onFiles={send} />
        <button type="button" disabled={!!busy} aria-expanded={open} onClick={() => (open ? setOpen(false) : void run('Lecture de Zipline...', async () => { await load(); setOpen(true) }))}>Choisir dans la médiathèque</button>
        <button type="button" disabled={!!busy} onClick={() => void run('', async () => {
          const picked = await pickFile({ kind: onlyImages ? 'image' : 'file', accept: onlyImages ? 'image/*' : 'image/*,video/mp4,video/webm', allowURL: false })
          if (picked && !Array.isArray(picked)) onChange(picked.value)
        })}>Images du dépôt</button>
        {value && <button type="button" disabled={!!busy} onClick={() => onChange('')}>Retirer</button>}
      </div>
      <p role="status" className="zm-status zm-soft">{busy}</p>
      <p role="alert" className="zm-error">{error}</p>
      {open && (files.length ? (
        <ul className="zm-grid zm-shelf">
          {files.map((file) => (
            <li key={file.id}>
              <button type="button" className="zm-choose" onClick={() => { onChange(file.url); setOpen(false) }}>
                <View url={file.url} />
                <span className="zm-name" style={{ display: 'block' }}>{file.label}</span>
              </button>
              <span className="zm-soft">{file.folder || 'Sans flag'}</span>
            </li>
          ))}
        </ul>
      ) : <p className="zm-soft">La médiathèque est vide pour l'instant.</p>)}
    </div>
  )
}

const where = (files: Media[]) => {
  if (files.some((file) => !file.uses)) return 'Impossible de vérifier où il est utilisé : GitHub ne répond pas.'
  const titles = [...new Set(files.flatMap((file) => file.uses!.map((use) => use.title)))]
  return titles.length ? `Encore utilisé dans : ${titles.join(', ')}.` : ''
}

function MediaPage() {
  const [library, setLibrary] = useState<Library | null>(null)
  const [busy, setBusy] = useState('Lecture de Zipline...')
  const [error, setError] = useState('')
  const [folder, setFolder] = useState('*')
  const [trash, setTrash] = useState(false)
  const [flag, setFlag] = useState('')
  const queueRef = useRef(Promise.resolve())

  const refresh = async () => { const fresh = await ask<Library>(); setLibrary(fresh); return fresh }
  // L'un après l'autre : choisir un fichier ramène aussi sur la page, donc l'actualise juste avant l'envoi.
  const run = (label: string, work: () => Promise<unknown>) => {
    queueRef.current = queueRef.current.then(async () => {
      setBusy(label)
      setError('')
      await work().catch((e) => setError(problem(e)))
      setBusy('')
    })
  }
  useEffect(() => {
    const read = () => run('Lecture de Zipline...', refresh)
    read()
    window.addEventListener('focus', read)
    return () => window.removeEventListener('focus', read)
  }, [])

  const send = (files: File[]) => files.length && run('Envoi...', async () => {
    const failed: string[] = []
    // L'un après l'autre : Zipline limite le nombre d'envois.
    for (const [i, file] of files.entries()) {
      await upload(file, flag || undefined, (percent) => setBusy(`Envoi ${i + 1} sur ${files.length} : ${percent} %`)).catch((e) => failed.push(`${file.name} : ${problem(e)}`))
    }
    await refresh()
    if (failed.length) throw new Error(failed.join(' '))
  })
  const discard = (file: Media) => run('Mise à la corbeille...', async () => {
    const now = (await refresh()).files.find((item) => item.id === file.id)
    const used = now && where([now])
    if (used && !confirm(`Mettre « ${file.label} » à la corbeille ?\n\n${used}\nIl restera visible sur le site tant que tu ne le retires pas de la fiche.`)) return
    await ask('/corbeille', { id: file.id })
    await refresh()
  })
  const erase = (ids: string[]) => run('Vérification...', async () => {
    const targets = (await refresh()).files.filter((file) => file.trash && ids.includes(file.id))
    if (!targets.length) return
    const names = targets.slice(0, 10).map((file) => `- ${file.label}`).join('\n') + (targets.length > 10 ? `\n- et ${targets.length - 10} autres` : '')
    const used = where(targets)
    if (!confirm(`Supprimer définitivement ${targets.length > 1 ? `ces ${targets.length} fichiers` : 'ce fichier'} ? C'est sans retour.\n\n${names}${used && `\n\n${used}`}`)) return
    try {
      for (const [i, file] of targets.entries()) {
        setBusy(`Suppression ${i + 1} sur ${targets.length}...`)
        await ask('/supprimer', { id: file.id })
      }
    } finally {
      await refresh()
    }
  })

  const files = library?.files ?? []
  const folders = [...new Set(files.filter((file) => !file.trash).map((file) => file.folder))].sort()
  const shown = files.filter((file) => file.trash === trash && (trash || folder === '*' || file.folder === folder))
  const flags = library?.flags ?? []

  return (
    <div className="zm zm-page">
      <div className="zm-row">
        <button type="button" aria-pressed={!trash} disabled={!trash} onClick={() => setTrash(false)}>Médias</button>
        <button type="button" aria-pressed={trash} disabled={trash} onClick={() => setTrash(true)}>Corbeille ({files.filter((file) => file.trash).length})</button>
        <button type="button" disabled={!!busy} onClick={() => run('Lecture de Zipline...', refresh)}>Actualiser</button>
      </div>
      {trash ? (
        <div className="zm-row">
          <button type="button" className="zm-danger" disabled={!!busy || !shown.length} onClick={() => erase(shown.map((file) => file.id))}>Vider la corbeille</button>
          <p className="zm-soft">Un fichier à la corbeille garde son lien et reste visible sur le site tant qu'une fiche l'utilise.</p>
        </div>
      ) : (
        <div className="zm-row">
          <label>Voir <select value={folder} onChange={(e) => setFolder(e.target.value)}><option value="*">Tous les dossiers</option>{folders.map((name) => <option key={name} value={name}>{name || 'Sans flag'}</option>)}</select></label>
          <label>Ranger dans <select value={flag} onChange={(e) => setFlag(e.target.value)}><option value="">Sans flag</option>{flags.map((item) => <option key={item.id} value={item.id}>{item.label.fr}</option>)}</select></label>
          <Pick label="Envoyer des fichiers" accept={`${IMAGES},video/mp4,video/webm`} multiple disabled={!!busy || !library} onFiles={send} />
        </div>
      )}
      <p role="status" className="zm-status zm-soft">{busy}</p>
      <p role="alert" className="zm-error">{error}</p>
      {library && !shown.length && <p className="zm-soft">{trash ? 'La corbeille est vide.' : 'Aucun média ici.'}</p>}
      <ul className="zm-grid">
        {shown.map((file) => (
          <li key={file.id}>
            <a href={file.url} target="_blank" rel="noreferrer" aria-label={`Ouvrir ${file.label}`}><View url={file.url} /></a>
            <span className="zm-name" title={file.label}>{file.label}</span>
            <span className="zm-soft">{trash ? '' : `${file.folder || 'Sans flag'}, `}{weight(file.size)}</span>
            {!!file.uses?.length && <span className="zm-soft">{file.uses.map((use) => use.title).join(', ')}</span>}
            {trash ? (
              <>
                <select aria-label={`Restaurer ${file.label} dans`} disabled={!!busy} value="?" onChange={(e) => {
                  const chosen = e.target.value || undefined // lu tout de suite : le menu revient aussitôt à « Restaurer dans... »
                  run('Restauration...', async () => { await ask('/restaurer', { id: file.id, flag: chosen }); await refresh() })
                }}>
                  <option value="?" disabled>Restaurer dans...</option>
                  {/* Le dossier du projet qui l'utilise est proposé en premier. */}
                  {[...flags].sort((a, b) => Number(b.id === file.uses?.[0]?.flag) - Number(a.id === file.uses?.[0]?.flag)).map((item) => <option key={item.id} value={item.id}>{item.label.fr}</option>)}
                  <option value="">Sans flag</option>
                </select>
                <button type="button" className="zm-danger" disabled={!!busy} onClick={() => erase([file.id])}>Supprimer définitivement</button>
              </>
            ) : (
              <div className="zm-row">
                <button type="button" onClick={() => run('', () => navigator.clipboard.writeText(file.url))}>Copier le lien</button>
                <button type="button" className="zm-danger" disabled={!!busy} onClick={() => discard(file)}>Corbeille</button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Après l'enregistrement d'un projet, ses fichiers rejoignent le dossier de son premier flag. L'enregistrement n'attend pas. */
function tidy({ entry }: { entry: { toJS: () => unknown } }) {
  const { collection, data } = entry.toJS() as { collection: string; data: { flags?: string[]; draft?: { image?: string }; previews?: { image?: string }[] } }
  if (!online || collection !== 'projets') return
  const files = [data.draft, ...(data.previews ?? [])].flatMap((shot) => (shot?.image?.startsWith('http') ? [decodeURIComponent(shot.image.split('/').at(-1)!)] : []))
  if (!files.length) return
  void ask('/ranger', { files, flag: data.flags?.[0] }).catch((error) => {
    const toast = Object.assign(document.createElement('div'), { className: 'zm-toast', textContent: `Projet enregistré, mais ses fichiers n'ont pas été rangés sur Zipline. ${problem(error)}` })
    toast.setAttribute('role', 'alert')
    document.body.append(toast)
    setTimeout(() => toast.remove(), 10_000)
  })
}

export function registerMedias() {
  CMS.registerFieldType('zipline', MediaField)
  CMS.registerCustomPage({ id: 'medias', label: 'Médias', icon: 'perm_media', component: MediaPage })
  CMS.registerEventListener({ name: 'postSave', handler: tidy })
}
