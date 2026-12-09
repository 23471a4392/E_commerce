#!/usr/bin/env node
/**
 * Local CI verification pipeline.
 * Runs static lint checks, TypeScript compilation checks, and Vitest test suite sequentially.
 */
import { spawnSync } from 'node:child_process';

const steps = [
  { name: 'Static Lint & TypeScript Check', command: 'npm run lint' },
  { name: 'Unit & Integration Test Suite', command: 'npm test' },
];

for (const step of steps) {
  console.log(`\n=== Running: ${step.name} ===`);
  const result = spawnSync(step.command, {
    stdio: 'inherit',
    shell: true,
  });
  if (result.status !== 0) {
    console.error(`\n[CI FAILED] Step "${step.name}" exited with code ${result.status}`);
    process.exit(result.status ?? 1);
  }
}

console.log('\n[CI PASSED] All verification gates succeeded.');
