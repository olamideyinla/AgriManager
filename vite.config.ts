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

      // Don't inject <link rel="modulepreload"> hints. With our manualChunks
      // vendor grouping, rolldown-vite otherwise unions app-only vendor chunks
      // (Supabase, charts, export, Query) into the MARKETING shell's preloads,
      // so the prerendered pages fetched ~1 MB of JS they never execute. With
      // this off, each bundle fetches only the chunks it actually imports.
      modulePreload: false,

      // Hidden source maps: generated but URL stripped from bundle (safe for Sentry upload)
      sourcemap: mode === 'production' || mode === 'staging' ? 'hidden' : true,

      // Warn for chunks > 600KB (before gzip)
      chunkSizeWarningLimit: 600,

      rollupOptions: {
        // Two HTML entries so the marketing and app bundles have fully separate
        // module-preload graphs — the marketing shell never preloads app-only
        // vendors (Supabase/Dexie/charts/export/Query).
        input: {
          index: 'index.html',
          app: 'app.html',
        },
        output: {
          // Deterministic asset names with content hashing for long-term caching
          chunkFileNames: 'assets/[name]-[hash].js',
          entryFileNames: 'assets/[name]-[hash].js',
          assetFileNames: 'assets/[name]-[hash].[ext]',

          // Chunking is left to rolldown's automatic per-entry / per-dynamic-import
          // splitting. The previous manualChunks forced every dependency into fixed
          // vendor buckets, which ENTANGLED the marketing and app graphs: a shared
          // transitive dependency landing in, say, vendor-charts made the marketing
          // bundle statically import the whole chart chunk. Automatic splitting is
          // entry- and dynamic-import-aware, so app-only libraries (Supabase, Dexie,
          // recharts, jsPDF, React Query) stay out of the prerendered marketing pages.
          // (Trade-off: slightly less stable long-term vendor caching for the app;
          // acceptable, and revisitable with targeted splitting once the split is proven.)
        },
      },
    },
  }
})
