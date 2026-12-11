import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Proxy al dashboard de perforación (no envía cabeceras CORS). En Vercel lo hace vercel.json.
const proxyPerforacion = {
  '/api/perforacion': {
    target: 'https://dashboard-gerencial-ten.vercel.app',
    changeOrigin: true,
    rewrite: () => '/api/dashboard?periodo=30d',
  },
};

export default defineConfig({
  server: { proxy: proxyPerforacion },
  preview: { proxy: proxyPerforacion },
  plugins: [react(), tailwindcss()],
  build: { chunkSizeWarningLimit: 1000 },
  test: { environment: 'node' },
} as never);
