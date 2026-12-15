import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vitest/config'

// Tests d'intégration réels du correcteur : environnement Node, sandbox réelle.
export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    environment: 'node',
    include: ['correcteur/**/*.test.mjs', 'src/**/*.correcteur.test.ts'],
    testTimeout: 60000,
    globals: false,
  },
})
