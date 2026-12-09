import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Proxy /api và /media → Express HW1 (cổng 4000).
// Client gọi fetch('/api/...') và <video src="/media/..."> như cùng origin.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    open: true,
    proxy: {
      '/api': 'http://127.0.0.1:4000',
      '/media': 'http://127.0.0.1:4000',
    },
  },
});