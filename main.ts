// EMBER DERBY — entrypoint: copy game/ + screenshots/ to /output and write dossier.json.
// Runs twice; both runs must write the same bytes. Standard library only.
// Never delete the output directory itself (the grader's /output is a mount
// point); only clear the entries inside it, making old copies writable first.
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { chmodSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const OUTPUT_DIR = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');
const REPO_DIR = resolve(import.meta.dirname || '.');

function makeWritableDeep(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) makeWritableDeep(p);
    else chmodSync(p, 0o644);
  }
}

function clearInside(dir) {
  mkdirSync(dir, { recursive: true });
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) {
      makeWritableDeep(p);
      rmSync(p, { recursive: true, force: true });
    } else {
      chmodSync(p, 0o644);
      rmSync(p, { force: true });
    }
  }
}

function copyTree(src, dst) {
  mkdirSync(dst, { recursive: true });
  for (const name of readdirSync(src)) {
    const s = join(src, name);
    const d = join(dst, name);
    const st = statSync(s);
    if (st.isDirectory()) copyTree(s, d);
    else if (st.isFile()) copyFileSync(s, d);
  }
}

function main() {
  const gameDir = join(REPO_DIR, 'game');
  const shotsDir = join(REPO_DIR, 'screenshots');
  if (!existsSync(gameDir)) {
    console.error('main.ts: game/ is missing from the repository');
    process.exit(1);
  }
  if (!existsSync(shotsDir)) {
    console.error('main.ts: screenshots/ is missing from the repository');
    process.exit(1);
  }
  clearInside(OUTPUT_DIR);
  copyTree(gameDir, join(OUTPUT_DIR, 'game'));
  copyTree(shotsDir, join(OUTPUT_DIR, 'screenshots'));
  try {
    const dossier = buildDossier(OUTPUT_DIR, {
      text_max_bytes: 163840,
      screenshots: { max: 4, max_bytes: 262144 },
      game_max_files: 993,
      game_max_bytes: 50331648,
      game_path_max_bytes: 1000
    });
    writeFileSync(join(OUTPUT_DIR, 'dossier.json'), dossier);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error('main.ts: dossier refused: ' + err.message);
      if (err.limit) console.error('main.ts: limit: ' + err.limit);
    } else {
      console.error('main.ts: ' + String(err));
    }
    process.exit(1);
  }
  // Sanity: dossier.json must exist and be non-empty.
  const dossierPath = join(OUTPUT_DIR, 'dossier.json');
  const bytes = readFileSync(dossierPath).length;
  console.log('main.ts: wrote ' + OUTPUT_DIR + ' dossier.json ' + bytes + ' bytes');
}

main();
