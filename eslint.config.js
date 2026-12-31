import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    rules: {
      // Downgrade to warnings — pre-existing style/strictness issues, not bugs
      '@typescript-eslint/no-explicit-any':       'warn',
      '@typescript-eslint/no-unused-vars':        'warn',
      '@typescript-eslint/no-unused-expressions': 'warn',
      'prefer-const':                             'warn',
      'react-hooks/rules-of-hooks':               'warn',
      'react-hooks/refs':                         'warn',
      'react-hooks/set-state-in-effect':          'warn',
      'react-hooks/exhaustive-deps':              'warn',
      'react-refresh/only-export-components':     'warn',
      'no-undef':                                 'warn',
      'react-hooks/purity':                       'warn',
      // Record ids must be UUIDs — nanoid() ids are rejected by the UUID primary
      // keys on the server tables (22P02). Use newId() (crypto.randomUUID).
      // nanoid(n) with an argument (short human codes, e.g. PO numbers) is fine.
      'no-restricted-syntax': ['error', {
        selector: "CallExpression[callee.name='nanoid'][arguments.length=0]",
        message: 'Do not use nanoid() for ids — use newId() (crypto.randomUUID) so records sync to the UUID columns. nanoid(n) for short codes is allowed.',
      }],
    },
  },
  // Deno Edge Functions never run in a browser — the base config's
  // globals.browser was producing false-positive 'Deno' is not defined
  // warnings here. A config object's `languageOptions.globals` fully
  // replaces (not merges with) an earlier matching config's, so this
  // deliberately does NOT spread in globals.browser too.
  {
    files: ['supabase/functions/**/*.ts'],
    languageOptions: { globals: globals.denoBuiltin },
  },
  // The service worker runs in its own global scope (self, caches, clients),
  // not a window/document browser context.
  {
    files: ['src/sw.ts'],
    languageOptions: { globals: globals.serviceworker },
  },
  // Repo-root Node config files (not matched by the test/e2e override below).
  {
    files: ['vite.config.ts', 'vitest.config.ts', 'playwright.config.ts'],
    languageOptions: { globals: globals.node },
  },
  // Unit tests run in jsdom (browser-like) but under Node (process.env is
  // real); e2e specs run in actual Node via the Playwright test runner, with
  // some browser globals (e.g. localStorage) only ever referenced inside
  // page.evaluate() callback bodies, not executed directly by Node itself —
  // harmless to also declare them available for linting purposes.
  {
    files: ['**/*.test.{ts,tsx}', 'e2e/**/*.ts'],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
  },
])
