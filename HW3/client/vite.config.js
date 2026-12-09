import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// DEV: proxy /api → Express HW3 (cổng 4001), VITE_API_BASE_URL để trống.
// PRODUCTION (Vercel): không có proxy — client gọi thẳng VITE_API_BASE_URL (Render).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    open: true,
    proxy: {
      '/api': 'http://127.0.0.1:4001',
    },
  },
  build: {
    sourcemap: false,   // không đưa source map lên production
    target: 'es2022',
  },
});