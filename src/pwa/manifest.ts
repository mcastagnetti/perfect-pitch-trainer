/** Web app manifest. Colors mirror --color-primary and --color-bg in src/styles/tokens.css. */
export const manifest = {
  name: 'ChromaTone',
  short_name: 'ChromaTone',
  description: 'Train your perfect pitch, a few minutes a day.',
  display: 'standalone',
  orientation: 'portrait',
  theme_color: '#4f46e5',
  background_color: '#f6f7fb',
  start_url: './',
  scope: './',
  icons: [
    { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    {
      src: 'icons/icon-maskable-512.png',
      sizes: '512x512',
      type: 'image/png',
      purpose: 'maskable',
    },
  ],
} as const;
