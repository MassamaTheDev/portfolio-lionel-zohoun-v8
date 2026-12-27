

export const isVideo = (src: string) => /\.(mp4|webm|mov)($|\?)/.test(src) || src.startsWith('data:video')
