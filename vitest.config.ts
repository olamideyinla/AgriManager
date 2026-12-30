import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test-utils/setup.ts'],
    // e2e/*.spec.ts are Playwright specs (run via `npm run test:e2e`), not
    // vitest tests — vitest's default include glob matches *.spec.ts too,
    // which fails loudly (`test.describe() not expected here`) since
    // @playwright/test's test object isn't vitest's. Vitest's own defaults
    // replicated here since setting `exclude` at all overrides them.
    exclude: [
      '**/node_modules/**', '**/dist/**', '**/cypress/**',
      '**/.{idea,git,cache,output,temp}/**',
      '**/{karma,rollup,webpack,vite,vitest,jest,ava,babel,nyc,cypress,tsup,build}.config.*',
      'e2e/**',
    ],
    coverage: {
      provider: 'istanbul',
      reporter: ['text', 'html', 'lcov'],
      include: [
        'src/core/services/**',
        'src/core/sync/**',
        'src/core/database/hooks/**',
        'src/features/**',
      ],
      thresholds: {
        statements: 60,
        branches: 60,
        functions: 60,
        lines: 60,
      },
    },
  },
  resolve: {
    alias: { '@': '/src' },
  },
})
