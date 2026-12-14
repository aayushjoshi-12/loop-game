/// <reference types="vitest/config" />
import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  // Phaser alone is ~1.2 MB minified; split later if load time matters on mobile.
  build: { target: 'es2022', chunkSizeWarningLimit: 1600 },
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
});
