import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    // Fake project: overrides .env so tests can never reach the real database.
    env: {
      VITE_SUPABASE_URL: 'http://supabase.test.invalid',
      VITE_SUPABASE_ANON_KEY: 'test-anon-key',
    },
    setupFiles: ['./src/test/setup.ts'],
    fileParallelism: false,
    testTimeout: 15000,
  },
})
