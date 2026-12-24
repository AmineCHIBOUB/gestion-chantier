import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // En développement, /api est transmis à Laravel : même adresse qu'en production
  server: { port: 3000, proxy: { '/api': 'http://localhost:8000' } },
  test: { environment: 'jsdom', globals: true },
});
