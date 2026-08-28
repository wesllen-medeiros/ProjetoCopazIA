const alvoProxyDev = process.env.NUXT_DEV_API_PROXY || 'http://localhost:3001'
const alvoProxyComercial = process.env.NUXT_DEV_COMERCIAL_API_PROXY || 'http://localhost:3002'

export default defineNuxtConfig({
  compatibilityDate: '2025-08-24',
  ssr: false,
  css: ['~/assets/css/main.css'],
  runtimeConfig: {
    public: {
      apiBase: '/api',
      comercialApiBase: '/api-comercial',
    },
  },
  app: {
    head: {
      title: 'CopazIA',
      htmlAttrs: { lang: 'pt-BR' },
      link: [
        { rel: 'icon', type: 'image/x-icon', href: '/favicon.ico' },
        { rel: 'icon', type: 'image/png', href: '/favicon.png' },
        { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
      ],
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        {
          name: 'description',
          content: 'Plataforma CopazIA — gestão de agentes, empresa e acesso.',
        },
      ],
    },
  },
  nitro: {
    prerender: {
      crawlLinks: false,
      routes: ['/'],
    },
  },
  build: {
    transpile: ['vue-echarts', 'echarts', 'zrender'],
  },
  vite: {
    optimizeDeps: {
      include: [
        'echarts',
        'vue-echarts',
        'echarts/core',
        'echarts/charts',
        'echarts/components',
        'echarts/renderers',
      ],
    },
    server: {
      host: '0.0.0.0',
      watch: {
        usePolling: true,
        interval: 300,
      },
      proxy: {
        '/api-comercial': {
          target: alvoProxyComercial,
          changeOrigin: true,
          rewrite: (caminho: string) => caminho.replace(/^\/api-comercial/, ''),
        },
        '/api': {
          target: alvoProxyDev,
          changeOrigin: true,
          rewrite: (caminho: string) => caminho.replace(/^\/api/, ''),
        },
      },
    },
  },
})
