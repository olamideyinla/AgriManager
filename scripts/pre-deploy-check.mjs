#!/usr/bin/env node
/**
 * Pre-deploy gate, meant to be run by hand before any real production
 * deploy — frontend (`vercel --prod`) or backend (`supabase functions
 * deploy` / `supabase db query --yes` for a migration).
 *
 * Why this exists instead of just relying on CI: this project's actual
 * deploy practice has never gone through .github/workflows/ci.yml or
 * deploy-prod.yml (the tag-triggered pipeline hadn't fired in 8+ months as
 * of this writing — see docs/audits/system-architecture.md §6), and neither
 * workflow covers backend deploys (Supabase migrations/Edge Functions) at
 * all, which make up most of how this app actually ships changes. Rather
 * than pretend a different deploy process will suddenly be adopted, this
 * gives the ACTUAL process (direct CLI deploys) the same checks CI already
 * has, so skipping them takes a conscious choice, not just an oversight.
 *
 * Runs lint -> typecheck -> test -> build, fails fast on the first red step,
 * and never deploys anything itself — just reports pass/fail with the exit
 * code CI already relies on (0 = safe to deploy, non-zero = don't).
 */

import { spawnSync } from 'node:child_process'

const STEPS = [
  { name: 'Lint', cmd: 'npm', args: ['run', 'lint'] },
  { name: 'Typecheck', cmd: 'npm', args: ['run', 'typecheck'] },
  { name: 'Unit tests', cmd: 'npx', args: ['vitest', 'run', '--no-file-parallelism'] },
  { name: 'Production build', cmd: 'npm', args: ['run', 'build'] },
]

console.log('── Pre-deploy check ─────────────────────────────────────────────\n')

for (const step of STEPS) {
  console.log(`▸ ${step.name}...`)
  const result = spawnSync(step.cmd, step.args, { stdio: 'inherit', shell: true })
  if (result.status !== 0) {
    console.error(`\n✗ ${step.name} failed — stopping here. Do not deploy.`)
    process.exit(result.status ?? 1)
  }
  console.log(`✓ ${step.name} passed\n`)
}

console.log('── All checks passed — safe to deploy ───────────────────────────')
