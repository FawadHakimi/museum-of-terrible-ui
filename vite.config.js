import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// On GitHub Pages the site lives at https://<user>.github.io/museum-of-terrible-ui/
// so every file URL needs that prefix. The deploy workflow sets GITHUB_PAGES=true;
// local dev and Vercel keep serving from the root "/".
export default defineConfig({
  base: process.env.GITHUB_PAGES ? '/museum-of-terrible-ui/' : '/',
  plugins: [react()],
});
