import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

// The app keeps invoices and (optionally) an AI key in the browser, so production
// builds only run scripts that ship with the app. `connect-src https:` is needed
// because people can point AI mode at their own provider.
const csp = [
  "default-src 'self'",
  "script-src 'self' 'wasm-unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "worker-src 'self' blob:",
  "connect-src 'self' data: blob: https: http://localhost:* http://127.0.0.1:*",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ')

const cspMeta: Plugin = {
  name: 'csp-meta',
  apply: 'build',
  transformIndexHtml: () => [
    { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: csp }, injectTo: 'head-prepend' },
  ],
}

export default defineConfig({
  base: './', // works from any folder, including GitHub Pages
  plugins: [react(), cspMeta],
  build: { chunkSizeWarningLimit: 2000 },
})
