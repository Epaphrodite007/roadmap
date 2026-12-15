import { fileURLToPath, URL } from 'node:url'
import { configDefaults, defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      // Module virtuel de vite-plugin-pwa, absent sous Vitest : remplacé par un stub.
      'virtual:pwa-register/react': fileURLToPath(new URL('./src/test/pwa-register-react.ts', import.meta.url)),
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['src/test/setup.ts'],
    globals: false,
    // Les tests du correcteur tournent à part (npm run test:correcteur), en environnement Node.
    exclude: [...configDefaults.exclude, 'correcteur/**', '**/*.correcteur.test.ts'],
  },
})
