import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Proxy /api → Express HW2 (cổng 4000). Client gọi fetch('/api/...') như cùng origin.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    open: true,
    proxy: {
      '/api': 'http://127.0.0.1:4000',
    },
  },
});