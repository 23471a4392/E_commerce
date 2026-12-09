#!/usr/bin/env node
/**
 * Repository static quality & hygiene linter.
 * Checks for merge conflict markers, exposed secrets, invalid JSON, and debugger statements.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const IGNORE_DIRS = new Set(['node_modules', '.git', 'dist', 'coverage']);
const CODE_EXTS = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs']);

const SECRET_PATTERNS = [
  /ghp_[A-Za-z0-9]{20,}/,
  /github_pat_[A-Za-z0-9_]{20,}/,
  /AKIA[0-9A-Z]{16}/,
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
];

const CONFLICT_PATTERNS = [
  /^<{7}\s/m,
  /^={7}$/m,
  /^>{7}\s/m,
];

const errors = [];
let filesChecked = 0;

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORE_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      // Skip compiled server/dist
      if (full.endsWith(path.join('server', 'dist'))) continue;
      walk(full);
    } else {
      checkFile(full);
    }
  }
}

function stripJsonComments(str) {
  return str
    .replace(/\\"|"(?:\\"|[^"])*"|(\/\/.*|\/\*[\s\S]*?\*\/)/g, (m, g) => (g ? '' : m));
}

function checkFile(filePath) {
  const rel = path.relative(ROOT, filePath);
  const ext = path.extname(filePath);

  if (ext === '.json') {
    filesChecked++;
    try {
      const raw = fs.readFileSync(filePath, 'utf8');
      const normalized = path.basename(filePath).startsWith('tsconfig') ? stripJsonComments(raw) : raw;
      JSON.parse(normalized);
    } catch (err) {
      errors.push(`${rel}: Invalid JSON (${err.message})`);
    }
    return;
  }

  if (!CODE_EXTS.has(ext) && ext !== '.md' && ext !== '.yml' && ext !== '.yaml') {
    return;
  }

  filesChecked++;
  const content = fs.readFileSync(filePath, 'utf8');

  for (const pattern of CONFLICT_PATTERNS) {
    if (pattern.test(content)) {
      errors.push(`${rel}: Contains unresolved merge conflict marker`);
    }
  }

  if (rel !== path.join('scripts', 'lint.mjs')) {
    for (const pattern of SECRET_PATTERNS) {
      if (pattern.test(content)) {
        errors.push(`${rel}: Potential hardcoded secret detected`);
      }
    }
  }

  if (CODE_EXTS.has(ext) && !rel.includes('seeds')) {
    if (/^\s*debugger\s*;?\s*$/m.test(content)) {
      errors.push(`${rel}: Leftover debugger statement`);
    }
  }
}

walk(ROOT);

if (errors.length > 0) {
  console.error(`Lint failed with ${errors.length} issue(s):`);
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log(`Lint passed: ${filesChecked} files checked with 0 issues.`);
