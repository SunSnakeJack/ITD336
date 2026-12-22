import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'

// Preloads the /login images from index.html so they do not wait for the JS bundle and session check.
// The file names are read from the bundle because they carry a content hash.
function preloadLoginImages(): Plugin {
  return {
    name: 'preload-login-images',
    transformIndexHtml: {
      order: 'post',
      handler(html, { bundle }) {
        if (!bundle) return
        const url = (name: string) => {
          const file = Object.values(bundle).find((item) => item.type === 'asset' && item.names.includes(`${name}.webp`))
          if (!file) throw new Error(`Login image missing from bundle: ${name}`)
          return `/${file.fileName}`
        }
        const links = [
          { href: url('login-background-desktop'), media: '(min-width: 701px)' },
          { href: url('login-background-mobile'), media: '(max-width: 700px)' },
          { href: url('logo-it-key'), fetchPriority: 'high' },
          { href: url('faculty-logo-placeholder'), fetchPriority: 'high' },
        ]
        const script = `if (/^\\/login\\/?$/.test(location.pathname)) for (const link of ${JSON.stringify(links)}) document.head.append(Object.assign(document.createElement('link'), { rel: 'preload', as: 'image' }, link))`
        // Must run after the viewport meta, or phones match the media queries at the 980px default width,
        // and before the stylesheet, which would otherwise delay the script.
        const viewport = /<meta name="viewport"[^>]*>/
        if (!viewport.test(html)) throw new Error('Viewport meta missing from index.html')
        return html.replace(viewport, (meta) => `${meta}\n    <script>${script}</script>`)
      },
    },
  }
}

export default defineConfig({ plugins: [react(), preloadLoginImages()], test: { pool: 'threads', fileParallelism: false } })
