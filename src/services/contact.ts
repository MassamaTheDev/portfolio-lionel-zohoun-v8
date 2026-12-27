import { isPreview } from '@/data/content'

/** Envoie le formulaire au serveur (server/index.mjs). Dans l'aperçu, l'envoi est simulé. */
export async function sendMessage(body: string) {
  if (isPreview) return new Promise((ok) => setTimeout(ok, 700))
  const answer = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body })
  if (!answer.ok) throw new Error(String(answer.status))
}
