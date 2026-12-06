// main.ts — the hand-in program for "The Lantern Keeper's Last Night".
//
// It copies game/ and screenshots/ from this repository into the output
// directory (MAKEFUN_OUTPUT_DIR, default /output) and writes
// dossier.json there with buildDossier from vendor/makefun-game.ts.
//
// Deterministic by construction: files are walked in code-unit order, no
// timestamps or random names ever enter the output, so two runs write
// byte-identical bytes. The output directory itself is never removed —
// only its contents are cleared (the grader owns the directory).

import { readdirSync, statSync, mkdirSync, copyFileSync, writeFileSync, rmSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function byCodeUnit(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

// List every entry below a directory, depth-first, in a fixed order.
function listEntries(dir: string): string[] {
  const found: string[] = [];
  const walk = (current: string) => {
    const names = readdirSync(current).sort(byCodeUnit);
    for (const name of names) {
      const full = join(current, name);
      const st = statSync(full);
      if (st.isDirectory()) {
        walk(full);
      } else if (st.isFile()) {
        found.push(full);
      }
    }
  };
  walk(dir);
  return found;
}

// Clear the CONTENTS of the output directory, never the directory itself:
// the grader's /output mount is root-owned and deleting it fails the run.
function clearOutputContents(dir: string): void {
  mkdirSync(dir, { recursive: true });
  for (const name of readdirSync(dir).sort(byCodeUnit)) {
    rmSync(join(dir, name), { recursive: true, force: true });
  }
}

function copyTree(srcDir: string, destDir: string): void {
  mkdirSync(destDir, { recursive: true });
  for (const full of listEntries(srcDir)) {
    const rel = full.slice(srcDir.length + 1);
    const dest = join(destDir, rel);
    mkdirSync(dirname(dest), { recursive: true });
    copyFileSync(full, dest);
  }
}

function main(): void {
  const gameDir = join(REPO_ROOT, 'game');
  const shotsDir = join(REPO_ROOT, 'screenshots');

  clearOutputContents(OUTPUT_DIR);
  copyTree(gameDir, join(OUTPUT_DIR, 'game'));
  copyTree(shotsDir, join(OUTPUT_DIR, 'screenshots'));

  const dossier = buildDossier(OUTPUT_DIR, DOSSIER_CAPS);
  writeFileSync(join(OUTPUT_DIR, 'dossier.json'), dossier);

  const gameFiles = listEntries(join(OUTPUT_DIR, 'game')).length;
  const shotFiles = readdirSync(join(OUTPUT_DIR, 'screenshots')).length;
  console.log(`lantern-keeper: wrote ${gameFiles} game files, ${shotFiles} screenshots, dossier.json (${dossier.length} bytes) to ${OUTPUT_DIR}`);
}

main();
