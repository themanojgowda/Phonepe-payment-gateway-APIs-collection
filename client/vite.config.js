import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// During dev, proxy backend calls to the Express server on :4000.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:4000',
      '/webhook': 'http://localhost:4000',
      '/callback': 'http://localhost:4000',
    },
  },
});
