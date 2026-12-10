import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Configured for both fast web iteration and future Tauri v2 bundling
export default defineConfig({
  plugins: [react()],
  clearScreen: false,
  base: './',
  server: {
    port: 5173,
    strictPort: false,
    host: '127.0.0.1',
  },
});

