import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Configuration prévue à la fois pour le dev web rapide et l'empaquetage Tauri v2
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
