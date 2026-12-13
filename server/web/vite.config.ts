import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The API runs on :4000. Proxying /api keeps the session cookie same-origin
// (SameSite=Strict, HttpOnly) in development.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: { '/api': { target: process.env.API_URL ?? 'http://localhost:4000', changeOrigin: false } },
  },
  preview: {
    proxy: { '/api': { target: process.env.API_URL ?? 'http://localhost:4000', changeOrigin: false } },
  },
});
