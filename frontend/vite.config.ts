import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { renderSitemapXml } from './src/sitemap.ts'

// Generate dist/sitemap.xml from src/sitemap.ts at build time and serve /sitemap.xml in dev/preview.
const sitemapPlugin = (): Plugin => {
  const serveXml = (
    reqUrl: string | undefined,
    res: { setHeader: (k: string, v: string) => void; end: (body: string) => void },
    next: () => void,
  ) => {
    if (reqUrl?.split('?')[0] === '/sitemap.xml') {
      res.setHeader('Content-Type', 'application/xml; charset=utf-8')
      res.end(renderSitemapXml())
      return
    }
    next()
  }

  return {
    name: 'ujrat-sitemap',
    configureServer(server) {
      server.middlewares.use((req, res, next) => serveXml(req.url, res, next))
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => serveXml(req.url, res, next))
    },
    generateBundle() {
      if (process.env.UJRAT_SKIP_PRERENDER) return
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: renderSitemapXml(),
      })
    },
  }
}

// Prerender SEO shell (scripts/prerender.mjs, no deps): dist/</route>/index.html per public route.
const prerenderPlugin = () => ({
  name: 'ujrat-prerender',
  closeBundle() {
    if (process.env.UJRAT_SKIP_PRERENDER) return
    const script = path.resolve(import.meta.dirname, '../scripts/prerender.mjs')
    if (existsSync(script)) execFileSync(process.execPath, [script], { stdio: 'inherit' })
  },
})

const escapeAttr = (v: string) =>
  v.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

// Inject optional Google / Bing Webmaster verification tags when configured at build time.
const seoVerificationPlugin = (): Plugin => ({
  name: 'ujrat-seo-verification',
  transformIndexHtml() {
    const tags: { tag: 'meta'; attrs: { name: string; content: string }; injectTo: 'head' }[] = []
    const googleToken = process.env.VITE_GOOGLE_SITE_VERIFICATION?.trim()
    const bingToken = process.env.VITE_BING_SITE_VERIFICATION?.trim()
    if (googleToken) {
      tags.push({ tag: 'meta', attrs: { name: 'google-site-verification', content: escapeAttr(googleToken) }, injectTo: 'head' })
    }
    if (bingToken) {
      tags.push({ tag: 'meta', attrs: { name: 'msvalidate.01', content: escapeAttr(bingToken) }, injectTo: 'head' })
    }
    return tags
  },
})

// https://vite.dev/config/
export default defineConfig({
  resolve: {
    alias: {
      '@/app': path.resolve(import.meta.dirname, './src/app'),
      '@/shared': path.resolve(import.meta.dirname, './src/shared'),
      '@/features': path.resolve(import.meta.dirname, './src/features'),
      '@/supabase': path.resolve(import.meta.dirname, '../backend/supabase'),
      '@ujrat/shared-types': path.resolve(import.meta.dirname, '../packages/shared-types/src'),
    },
  },
  plugins: [
    sitemapPlugin(),
    seoVerificationPlugin(),
    prerenderPlugin(),
    react(),
    tailwindcss(),
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          const normalized = id.replace(/\\/g, '/');
          if (normalized.includes('/node_modules/')) {
            // Keep lazy @sentry/* SDK out of vendor-react so builds/routes without
            // active error tracking never preload it.
            if (normalized.includes('/node_modules/@sentry/')) {
              return undefined;
            }
            // posthog-js is dynamically imported at runtime (shared/lib/posthog).
            // vendor-utils below is statically imported by the entry chunk (via
            // lucide-react), so anything left in it loads on every page — keeping
            // posthog-js out means builds without a PostHog key never download it.
            if (normalized.includes('/node_modules/posthog-js/')) {
              return undefined;
            }
            if (normalized.includes('/node_modules/qrcode.react/')) {
              return 'vendor-qr';
            }
            // lucide-react is NOT specially chunked: it falls through to the
            // shared vendor-utils chunk (the entry imports it via shared/ui/Feedback).
            if (/\/node_modules\/(?:react|react-dom|react-router|react-router-dom|scheduler)\//.test(normalized)) {
              return 'vendor-react';
            }
            if (normalized.includes('/node_modules/@supabase/')) {
              return 'vendor-supabase';
            }
            if (normalized.includes('/node_modules/@tanstack/')) {
              return 'vendor-tanstack';
            }
            if (normalized.includes('/node_modules/zod/')) {
              return 'vendor-validation';
            }
            return 'vendor-utils';
          }
        }
      }
    }
  }
})

