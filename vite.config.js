import { defineConfig } from 'vite';

// relative asset paths, so the built site works from any folder or GitHub Pages URL
export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 1500 },
});
