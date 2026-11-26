import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The API runs on port 4000. In development the web app proxies to it,
// so the browser only ever talks to one address.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:4000',
      '/uploads': 'http://localhost:4000'
    }
  },
  build: { chunkSizeWarningLimit: 900 }
});
