// The Adeyemi budget — the program that hands the site in.
//
// Node 22, standard library only. It copies app/ and screenshots/ from
// beside this file into the output directory and writes dossier.json
// with make.fun's vendored library — byte for byte what the scorer
// writes itself, so the two always agree.
//
// Two rules the grader taught the hard way, both honoured here:
//   1. Never delete the output directory itself. The grader runs as
//      uid 65534, and deleting /output needs write permission on /,
//      which is root-owned — EPERM, exit 1. Clear the directory's
//      CONTENTS only (list each child, remove each child), then
//      write into the directory that is still there.
//   2. Never resolve paths from the working directory. The grader
//      runs `node /bot/main.ts` from CWD=/, so a relative path would
//      point at /app, which does not exist. Every path here is
//      resolved from this file's own location.
//
// Run locally with: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// (outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output).

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Clear the output directory's contents, never the directory itself.
mkdirSync(out, { recursive: true });
for (const child of readdirSync(out)) {
  rmSync(join(out, child), { recursive: true, force: true });
}

cpSync(join(here, 'app'), join(out, 'app'), { recursive: true });
if (!existsSync(join(here, 'app', 'index.html'))) {
  throw new Error('app/index.html is missing — nothing to hand in');
}
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: only text_max_bytes shapes the bytes; the
// others refuse an entry the scorer would refuse (more than 4
// screenshots or one over 256 KiB; more than 993 files and directories
// in app/ or 16 MiB of app files).
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, { text_max_bytes: 163840, screenshots: { max: 4, max_bytes: 262144 }, app_max_files: 993, app_max_bytes: 16777216 }),
);

console.log('Handed in: app/ + screenshots/ + dossier.json in ' + out);
