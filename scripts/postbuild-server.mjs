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

// Copy static JS seed files so compiled server/dist can require them directly
const srcSeedsDir = path.join(process.cwd(), 'server', 'src', 'db', 'seeds');
const distSeedsDir = path.join(distDir, 'server', 'src', 'db', 'seeds');
if (fs.existsSync(srcSeedsDir)) {
  fs.mkdirSync(distSeedsDir, { recursive: true });
  for (const file of fs.readdirSync(srcSeedsDir)) {
    if (file.endsWith('.js')) {
      fs.copyFileSync(path.join(srcSeedsDir, file), path.join(distSeedsDir, file));
    }
  }
}

console.log('Prepared server/dist CommonJS manifest and copied seed modules.');
