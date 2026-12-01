// Submission handler for make.fun program/v1 harness
// This runs in the container and copies the built game to /output

import * as fs from 'fs';
import * as path from 'path';
import { buildDossier } from './vendor/makefun-game.ts';

const GAME_DIR = path.join('/bot', 'game');
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const SCREENSHOTS_DIR = path.join('/bot', 'screenshots');

async function main() {
  console.log('🌱 Garden Tales - Submission Handler');
  console.log('=====================================');

  // Ensure output directory exists
  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }

  // Copy game directory to output
  console.log('📁 Copying game files to /output...');
  copyDir(GAME_DIR, path.join(OUTPUT_DIR, 'game'));

  // Copy screenshots from repo root
  if (fs.existsSync(SCREENSHOTS_DIR)) {
    console.log('📸 Copying screenshots...');
    copyDir(SCREENSHOTS_DIR, path.join(OUTPUT_DIR, 'screenshots'));
  } else {
    console.error('❌ No screenshots directory found at', SCREENSHOTS_DIR);
    process.exit(1);
  }

  // Create dossier.json using kit's buildDossier
  console.log('📋 Building dossier...');
  const dossier = buildDossier(OUTPUT_DIR, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  });

  fs.writeFileSync(path.join(OUTPUT_DIR, 'dossier.json'), dossier);
  console.log('✅ Submission ready!');
}

function copyDir(src: string, dest: string) {
  if (!fs.existsSync(dest)) {
    fs.mkdirSync(dest, { recursive: true });
  }

  const entries = fs.readdirSync(src, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);

    if (entry.isDirectory()) {
      copyDir(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

main().catch(err => {
  console.error('❌ Submission failed:', err);
  process.exit(1);
});