

// L'essentiel de l'API de Spotify : https://developer.spotify.com/documentation/embeds/references/iframe-api
export type Player = { loadEntity: (url: string) => void; play: () => void; pause: () => void; resume: () => void; destroy: () => void; addListener: (event: string, listener: (e: { data: { isPaused: boolean } }) => void) => void }

type Spotify = { createController: (element: HTMLElement, options: { url: string; width: string; height: number }, ready: (player: Player) => void) => void }

let spotify: Promise<Spotify> | undefined

/** Le programme de Spotify n'est chargé qu'au premier clic sur Lecture : rien n'est envoyé à Spotify avant. */
export const loadSpotify = () =>
  (spotify ??= new Promise<Spotify>((ready, failed) => {
    Object.assign(window, { onSpotifyIframeApiReady: ready })
    const script = document.createElement('script')
    script.src = 'https://open.spotify.com/embed/iframe-api/v1'
    script.async = true
    script.onerror = failed
    setTimeout(failed, 8000)
    document.head.append(script)
  }).catch((error) => {
    spotify = undefined // un nouvel essai reste possible
    throw error
  }))
