import { type SubmitEvent, useRef, useState } from 'react'
import { useLang } from '@/context/LangContext'
import { isPreview } from '@/data/content'
import { sendMessage } from '@/services/contact'

/** Le formulaire de contact : la fenêtre Contact et la version simple s'en servent toutes les deux. */
export function ContactForm({ onCancel }: { onCancel: () => void }) {
  const { t } = useLang()
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle')
  const form = useRef<HTMLFormElement>(null)
  const send = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    const body = JSON.stringify(Object.fromEntries(new FormData(e.currentTarget)))
    setState('sending')
    try {
      await sendMessage(body)
      form.current?.reset()
      setState('sent')
    } catch {
      setState('failed') // Le message reste dans le formulaire, rien n'est perdu.
    }
  }
  const field = 'mt-1.5 w-full rounded-xl border border-line bg-fg/8 px-3.5 py-2.5 text-base font-normal outline-none placeholder:text-fg-soft/75 focus:border-action focus:ring-2 focus:ring-action/60'
  return (
    <form ref={form} onSubmit={send} className="flex min-h-0 grow flex-col gap-3.5 overflow-y-auto p-5 pt-2">
      <label className="text-sm font-medium">{t('Votre nom', 'Your name')}<input name="name" required maxLength={80} autoComplete="name" className={field} /></label>
      <label className="text-sm font-medium">{t('Votre e-mail', 'Your email')}<input name="email" type="email" required maxLength={120} autoComplete="email" className={field} /></label>
      <label className="flex min-h-32 grow flex-col text-sm font-medium">{t('Votre message', 'Your message')}<textarea name="message" required minLength={10} maxLength={4000} placeholder={t('Un brief, une idée, un poste à pourvoir ? Deux phrases suffisent.', 'A brief, an idea, a role to fill? Two sentences are enough.')} className={`${field} grow resize-none`} /></label>
      {/* Champ piège : invisible pour les visiteurs, rempli par les robots. */}
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
      <p role="status" className="text-sm font-medium empty:hidden">
        {state === 'sent' && (isPreview ? t("Aperçu : l'envoi est simulé, aucun message n'est parti.", 'Preview: sending is simulated, no message left.') : t('Message envoyé. Je vous réponds vite.', 'Message sent. I will get back to you soon.'))}
        {state === 'failed' && t("L'envoi n'a pas abouti. Votre message est toujours là : réessayez, ou écrivez-moi par e-mail.", 'Sending failed. Your message is still here: try again, or email me.')}
      </p>
      <div className="flex justify-end gap-2.5">
        <button type="button" onClick={onCancel} className="rounded-xl bg-fg/12 px-4 py-2 text-sm font-semibold hover:bg-fg/20">{state === 'sent' ? t('Fermer', 'Close') : t('Annuler', 'Cancel')}</button>
        <button disabled={state === 'sending'} className="rounded-xl bg-fg px-5 py-2 text-sm font-semibold text-solid disabled:opacity-60">{state === 'sending' ? t('Envoi...', 'Sending...') : t('Envoyer', 'Send')}</button>
      </div>
    </form>
  )
}
