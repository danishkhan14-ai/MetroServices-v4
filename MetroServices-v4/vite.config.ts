import path from 'path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  server: {
    port: 3000,
    host: '0.0.0.0',
    // while testing locally, send /api calls to your deployed site (the Gemini key stays on the server)
    proxy: { '/api': { target: 'https://metroservices.vercel.app', changeOrigin: true } },
  },
  plugins: [react()],
  resolve: { alias: { '@': path.resolve(__dirname, '.') } },
  build: {
    rollupOptions: {
      output: { manualChunks: { vendor: ['react', 'react-dom'], supabase: ['@supabase/supabase-js'] } },
    },
  },
});
