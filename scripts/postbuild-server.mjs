#!/usr/bin/env node
/**
 * Ensures compiled server CommonJS output in server/dist runs cleanly
 * even though the root package.json specifies "type": "module".
 */
import fs from 'node:fs';
import path from 'node:path';

const distDir = path.join(process.cwd(), 'server', 'dist');
if (!fs.existsSync(distDir)) {
  fs.mkdirSync(distDir, { recursive: true });
}

const pkgPath = path.join(distDir, 'package.json');
fs.writeFileSync(pkgPath, JSON.stringify({ type: 'commonjs' }, null, 2) + '\n', 'utf8');
console.log('Wrote server/dist/package.json with { "type": "commonjs" }.');
