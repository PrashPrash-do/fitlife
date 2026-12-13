import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
// Content Security Policy, added to production builds only (the dev server needs inline scripts).
const csp = {
  name: 'csp',
  apply: 'build',
  transformIndexHtml: () => [{ tag: 'meta', injectTo: 'head-prepend', attrs: { 'http-equiv': 'Content-Security-Policy', content: "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' data: blob: https://*.supabase.co wss://*.supabase.co https://generativelanguage.googleapis.com; object-src 'none'; base-uri 'self'" } }],
}

export default defineConfig({ base: './', plugins: [csp, react()] });
