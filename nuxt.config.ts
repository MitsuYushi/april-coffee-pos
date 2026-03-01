// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2024-04-03',
  devtools: { enabled: true },
  css: ['~/assets/styles/index.css'],
  vite: {
    server: {
      allowedHosts: [
        'outdoorsy-crissy-nonhypostatically.ngrok-free.dev',
        /\.ngrok-free\.dev$/,
        /\.ngrok-free\.app$/,
        /\.ngrok\.io$/,
      ],
    },
  },
  app: {
    head: {
      viewport: 'width=device-width, initial-scale=1, viewport-fit=cover',
      meta: [
        { name: 'theme-color', content: '#f5f0eb' },
        { name: 'mobile-web-app-capable', content: 'yes' },
      ],
    },
  },
})
