import { type SubmitEvent, useState } from 'react'
import { createRoot } from 'react-dom/client'
import logo from '@/assets/icons/about.webp'
import '@/styles/index.css'

type View = 'connexion' | 'changer' | 'oubli' | 'nouveau'
const views: Record<View, { title: string; button: string; done?: string }> = {
  connexion: { title: 'Back-office', button: 'Se connecter' },
  changer: { title: 'Changer de mot de passe', button: 'Changer', done: 'Mot de passe changé. Tous les appareils sont déconnectés.' },
  oubli: { title: 'Mot de passe oublié', button: 'Recevoir le lien', done: 'Lien envoyé. Il est valable 30 minutes ; regarde aussi dans les indésirables.' },
  nouveau: { title: 'Nouveau mot de passe', button: 'Enregistrer', done: 'Mot de passe enregistré. Tu peux te connecter.' },
}
const errors: Record<string, string> = {
  password: 'Mot de passe incorrect.',
  link: 'Ce lien a expiré ou a déjà servi. Demandes-en un autre.',
  weak: 'Le nouveau mot de passe doit avoir entre 12 et 200 caractères.',
  different: 'Les deux nouveaux mots de passe sont différents.',
  rate: 'Trop d\'essais. Réessaie dans dix minutes.',
  mail: "Le mail n'est pas parti. Vérifie SMTP_PASS et SITE_URL dans Coolify.",
  stockage: 'Le serveur ne peut rien enregistrer. Dans Coolify, ajoute un volume monté sur /data (Persistent Storage), puis redéploie.',
  github: 'Mot de passe correct, mais GitHub refuse la connexion. Vérifie GITHUB_TOKEN dans Coolify : le jeton a peut-être expiré.',
}

const reset = new URLSearchParams(location.hash.slice(1)).get('jeton')
// Le jeton quitte la barre d'adresse et l'historique dès qu'il est lu.
if (reset) history.replaceState(null, '', location.pathname)

const field = 'mt-1.5 w-full rounded-xl border border-line bg-fg/8 px-3.5 py-2.5 text-base font-normal outline-none focus:border-action focus:ring-2 focus:ring-action/60'
const link = 'cursor-pointer text-sm font-medium text-link hover:underline'

function Password({ name, label, fresh }: { name: string; label: string; fresh?: boolean }) {
  return (
    <label className="text-sm font-medium">
      {label}
      <input name={name} type="password" required minLength={fresh ? 12 : undefined} maxLength={200} autoComplete={fresh ? 'new-password' : 'current-password'} className={field} />
    </label>
  )
}

function Account() {
  const [view, setView] = useState<View>(reset ? 'nouveau' : 'connexion')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState('')
  const show = (next: View, message = '') => { setView(next); setError(''); setDone(message) }

  const submit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    const { again, ...body } = Object.fromEntries(new FormData(e.currentTarget))
    setDone('')
    if (body.next !== again) return setError(errors.different)
    setError('')
    setBusy(true)
    try {
      const answer = await fetch(`/api/admin/${view}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...body, reset }) })
      const result = await answer.json()
      if (!answer.ok) setError(errors[result.error] ?? 'Le serveur a refusé la demande.')
      else if (view === 'connexion') {
        // Le CMS lit sa session ici et se connecte tout seul.
        localStorage.setItem('sveltia-cms.user', JSON.stringify({ backendName: 'github', token: result.token }))
        location.replace('/admin/')
      } else show('connexion', views[view].done)
    } catch {
      setError('Le serveur ne répond pas. Réessaie dans un instant.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-page p-4 text-fg">
      <form key={view} onSubmit={submit} className="flex w-full max-w-sm flex-col gap-4 rounded-2xl border border-card-edge bg-card p-6 shadow-card">
        <img src={logo} alt="" className="size-12" />
        <h1 className="text-xl font-semibold">{views[view].title}</h1>
        {view === 'oubli' && <p className="text-sm text-fg-soft">Un lien pour choisir un mot de passe part vers l'adresse mail du propriétaire du site. Il sert aussi pour la toute première connexion.</p>}
        {(view === 'connexion' || view === 'changer') && <Password name="password" label={view === 'changer' ? 'Mot de passe actuel' : 'Mot de passe'} />}
        {(view === 'changer' || view === 'nouveau') && (
          <>
            <Password name="next" label="Nouveau mot de passe (12 caractères au moins)" fresh />
            <Password name="again" label="Encore une fois" fresh />
          </>
        )}
        <p role="alert" className="text-sm font-medium text-red-700 empty:hidden">{error}</p>
        <p role="status" className="text-sm font-medium empty:hidden">{done}</p>
        <button disabled={busy} className="cursor-pointer rounded-xl bg-fg px-5 py-2.5 text-sm font-semibold text-solid disabled:opacity-60">{busy ? 'Un instant...' : views[view].button}</button>
        <div className="flex flex-wrap justify-between gap-3">
          {view !== 'connexion' && <button type="button" onClick={() => show('connexion')} className={link}>Retour à la connexion</button>}
          {view === 'connexion' && <button type="button" onClick={() => show('changer')} className={link}>Changer de mot de passe</button>}
          {view !== 'oubli' && <button type="button" onClick={() => show('oubli')} className={link}>Mot de passe oublié ?</button>}
        </div>
      </form>
    </main>
  )
}

createRoot(document.getElementById('root')!).render(<Account />)
