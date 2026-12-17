import type { MetadataRoute } from 'next'

export const dynamic = 'force-static'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'ONG EICF — Ensemble Imaginons et Construisons le Futur',
    short_name: 'ONG EICF',
    description:
      'Organisation Non Gouvernementale ivoirienne dédiée au développement communautaire, à l’eau-assainissement, au genre, à l’éducation et à la cohésion sociale.',
    start_url: '/',
    display: 'standalone',
    background_color: '#faf8f4',
    theme_color: '#06352a',
    lang: 'fr-CI',
    icons: [
      {
        src: '/logo.png',
        sizes: '512x512',
        type: 'image/png',
      },
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
      },
    ],
  }
}
