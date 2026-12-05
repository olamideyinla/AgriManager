import { defineConfig, loadEnv, type Plugin, type HtmlTagDescriptor } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { visualizer } from 'rollup-plugin-visualizer'

/**
 * Injects analytics <script> tags into index.html at build/serve time, driven
 * by env. Previously index.html carried only a placeholder comment and NOTHING
 * ever replaced it, so Plausible never loaded and every trackEvent() was a
 * silent no-op. This plugin fixes that and adds optional GA4.
 */
function analyticsPlugin(env: Record<string, string>): Plugin {
  return {
    name: 'inject-analytics',
    transformIndexHtml() {
      const tags: HtmlTagDescriptor[] = []
      const plausibleDomain = env.VITE_PLAUSIBLE_DOMAIN
      const ga4Id = env.VITE_GA4_MEASUREMENT_ID

      if (plausibleDomain) {
        tags.push({
          tag: 'script',
          attrs: { defer: true, 'data-domain': plausibleDomain, src: 'https://plausible.io/js/script.js' },
          injectTo: 'head',
        })
        // Queue stub so events fired before the script loads aren't lost.
        tags.push({
          tag: 'script',
          children:
            'window.plausible=window.plausible||function(){(window.plausible.q=window.plausible.q||[]).push(arguments)}',
          injectTo: 'head',
        })
      }

      if (ga4Id) {
        tags.push({
          tag: 'script',
          attrs: { async: true, src: `https://www.googletagmanager.com/gtag/js?id=${ga4Id}` },
          injectTo: 'head',
        })
        tags.push({
          tag: 'script',
          children: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${ga4Id}');`,
          injectTo: 'head',
        })
      }

      return tags
    },
  }
}

export default defineConfig(({ mode }) => {
  const isAnalyze = mode === 'analyze'
  const env = loadEnv(mode, process.cwd(), '')

  return {
    plugins: [
      react(),
      analyticsPlugin(env),
      VitePWA({
        strategies: 'injectManifest',
        srcDir: 'src',
        filename: 'sw.ts',
        registerType: 'autoUpdate',
        includeAssets: ['favicon.ico', 'icons/*.svg', 'icons/*.png'],
        manifest: false,
        injectManifest: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        },
      }),
      // Bundle analysis: run with `npm run build:analyze`
      visualizer({
        open: isAnalyze,
        filename: 'dist/stats.html',
        gzipSize: true,
        brotliSize: true,
        template: 'treemap',
      }) as Plugin,
    ],

    resolve: {
      alias: { '@': '/src' },
    },

    build: {
      // Target modern browsers — matches our PWA audience
      target: 'es2020',

      // Hidden source maps: generated but URL stripped from bundle (safe for Sentry upload)
      sourcemap: mode === 'production' || mode === 'staging' ? 'hidden' : true,

      // Warn for chunks > 600KB (before gzip)
      chunkSizeWarningLimit: 600,

      rollupOptions: {
        output: {
          // Deterministic asset names with content hashing for long-term caching
          chunkFileNames: 'assets/[name]-[hash].js',
          entryFileNames: 'assets/[name]-[hash].js',
          assetFileNames: 'assets/[name]-[hash].[ext]',

          // Split vendor dependencies into stable chunks so users don't re-download
          // unchanged vendor code on every app update
          manualChunks(id) {
            if (!id.includes('node_modules')) return undefined

            // React ecosystem — very stable, cache aggressively
            if (id.includes('/react/') || id.includes('/react-dom/') || id.includes('/react-router'))
              return 'vendor-react'

            // Charts — recharts + d3 sub-packages are large, isolate them
            if (id.includes('/recharts/') || id.includes('/d3-') || id.includes('/victory'))
              return 'vendor-charts'

            // Database layer — changes rarely
            if (id.includes('/dexie'))
              return 'vendor-db'

            // Supabase client — auth + realtime, isolate for easy updates
            if (id.includes('/@supabase/'))
              return 'vendor-supabase'

            // TanStack — query + virtual, usually updated together
            if (id.includes('/@tanstack/'))
              return 'vendor-query'

            // PDF/export — heavy, only loaded on report pages
            if (id.includes('/jspdf') || id.includes('/jszip') || id.includes('/papaparse'))
              return 'vendor-export'

            // Form validation — loaded with every form
            if (id.includes('/react-hook-form') || id.includes('/@hookform/') || id.includes('/zod'))
              return 'vendor-forms'

            // Icons — tree-shaken per import, keep separate so icon updates don't bust other chunks
            if (id.includes('/lucide-react'))
              return 'vendor-icons'

            // Sentry — monitoring, keep isolated so it doesn't affect app chunk hashes
            if (id.includes('/@sentry/'))
              return 'vendor-sentry'

            // Everything else goes to a misc vendor chunk
            return 'vendor-misc'
          },
        },
      },
    },
  }
})
