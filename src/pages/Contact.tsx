import { ContactForm } from '@/components/Form/ContactForm'
import { Window } from '@/components/Window/Window'
import { useDesk } from '@/context/DeskContext'
import { icon } from '@/data/content'

/** Contact : une petite fenêtre, et rien d'autre que le formulaire. */
export function Contact() {
  const { close } = useDesk()
  return (
    <Window title={<span className="inline-flex items-center gap-2"><img src={icon('mail')} alt="" className="size-5" />Contact</span>} className="h-full">
      <ContactForm onCancel={() => close('contact')} />
    </Window>
  )
}
