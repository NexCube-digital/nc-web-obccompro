import react from '@vitejs/plugin-react'
import { visualizer } from 'rollup-plugin-visualizer'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

const securityHeaders = {
  'Content-Security-Policy': "default-src 'self'; script-src 'self' 'sha256-fO0amZjx4CWq3f7PG/BIvwLRlMWTJrflkikgayAVj/4=' 'sha256-aHq/Wvuaj6DuAyeVmrykRRWbGjRcpVBT69LtqvLICkc=' https://api.midtrans.com https://unpkg.com; style-src 'self' 'unsafe-inline' https://unpkg.com; img-src 'self' data: blob: https:; font-src 'self' data:; connect-src 'self' https://api.midtrans.com https://*.midtrans.com https://mt1.google.com https://*.googleapis.com https://*.googleusercontent.com; frame-src 'self' https://*.midtrans.com https://www.youtube-nocookie.com https://www.instagram.com https://www.tiktok.com https://www.google.com; worker-src 'self' blob:; media-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests",
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), geolocation=(), microphone=(), payment=(), usb=()',
  'X-Permitted-Cross-Domain-Policies': 'none',
}

const devSecurityHeaders = {
  ...securityHeaders,
  'Cache-Control': 'no-store, no-cache, must-revalidate',
  'Content-Security-Policy': securityHeaders['Content-Security-Policy']
    .replace(/ 'sha256-[^']+'/g, '')
    .replace("script-src 'self'", "script-src 'self' 'unsafe-inline'"),
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    ...(process.env.BUNDLE_REPORT_PATH
      ? [visualizer({ filename: process.env.BUNDLE_REPORT_PATH, gzipSize: true, brotliSize: true, open: false })]
      : []),
    react(),
    tailwindcss()
  ],
  preview: {
    host: '127.0.0.1',
    headers: securityHeaders,
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
      '/uploads': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
  server: {
    host: 'localhost',
    port: 5174,
    strictPort: true,
    headers: devSecurityHeaders,
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
      '/uploads': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
})
