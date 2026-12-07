#!/usr/bin/env node
/**
 * Pre-commit gate, installed by simple-git-hooks (see "simple-git-hooks" in package.json).
 * Any failure aborts the commit. Never bypass it with --no-verify.
 *
 * - Prettier + ESLint on the staged files.
 * - Typecheck + unit tests for every workspace package with staged changes, plus the packages
 *   that depend on it (a change in packages/i18n also checks apps/mobile).
 * - A change to shared tooling (root package.json, lockfile, tsconfig.base, ESLint config…) runs
 *   the full pnpm lint / typecheck / test.
 */
import { execFileSync, spawnSync } from 'node:child_process';

const GLOBAL_FILES =
  /^(package\.json|pnpm-lock\.yaml|pnpm-workspace\.yaml|tsconfig\.base\.json|eslint\.config\.mjs|\.prettierrc|\.prettierignore|\.nvmrc|scripts\/pre-commit\.mjs)$/;
const PACKAGE_DIR = /^((?:apps|packages)\/[^/]+)\//;
const LINTABLE = /\.(c|m)?[jt]sx?$/;

function stagedFiles(filter) {
  const out = execFileSync(
    'git',
    ['diff', '--cached', '--name-only', '-z', `--diff-filter=${filter}`],
    {
      encoding: 'utf8',
    },
  );
  return out.split('\0').filter(Boolean);
}

function run(label, args) {
  console.log(`\n▶ ${label}`);
  const result = spawnSync('pnpm', args, { stdio: 'inherit' });
  if (result.status !== 0) {
    console.error(`\n✖ ${label} failed – commit aborted. Fix the errors and commit again.`);
    process.exit(result.status ?? 1);
  }
}

const changed = stagedFiles('ACMRD'); // deletions still affect a package's typecheck
const present = stagedFiles('ACMR'); // files that exist and can be linted/formatted

if (changed.length === 0) process.exit(0);

if (present.length > 0) {
  run('Prettier (staged files)', ['exec', 'prettier', '--check', '--ignore-unknown', ...present]);
}

if (changed.some((file) => GLOBAL_FILES.test(file))) {
  console.log('\nShared tooling changed – checking the whole monorepo.');
  run('Lint', ['lint']);
  run('Typecheck', ['typecheck']);
  run('Tests', ['test']);
  process.exit(0);
}

const lintable = present.filter((file) => LINTABLE.test(file));
if (lintable.length > 0) {
  run('ESLint (staged files)', [
    'exec',
    'eslint',
    '--max-warnings',
    '0',
    '--no-warn-ignored',
    ...lintable,
  ]);
}

const packageDirs = [
  ...new Set(changed.map((file) => PACKAGE_DIR.exec(file)?.[1]).filter(Boolean)),
];
if (packageDirs.length === 0) {
  console.log('\nNo workspace package changed – skipping typecheck and tests.');
  process.exit(0);
}

// "...{dir}" = the package in dir and every package that depends on it.
const filters = packageDirs.flatMap((dir) => ['--filter', `...{./${dir}}`]);
console.log(`\nChanged packages: ${packageDirs.join(', ')} (+ dependents)`);
run('Typecheck', [...filters, '--if-present', 'run', 'typecheck']);
run('Tests', [...filters, '--if-present', 'run', 'test']);
