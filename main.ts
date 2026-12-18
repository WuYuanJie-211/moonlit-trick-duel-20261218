// Moonlit Trick Duel entrypoint: stages the static game and its screenshots into the output
// directory, then builds the make.fun dossier with the kit's buildDossier helper.

import { buildDossier } from "./vendor/makefun-game.ts";

const repoRoot = new URL(".", import.meta.url).pathname.replace(/\/$/, "");
const outDir = (process.env.MAKEFUN_OUTPUT_DIR || "/output").replace(/\/$/, "");
const fs = process.getBuiltinModule("node:fs");
const path = process.getBuiltinModule("node:path");

function copyTree(srcDir, destDir) {
  fs.mkdirSync(destDir, { recursive: true, mode: 0o755 });
  const entries = fs.readdirSync(srcDir, { withFileTypes: true })
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  for (const entry of entries) {
    const src = path.join(srcDir, entry.name);
    const dest = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      copyTree(src, dest);
    } else if (entry.isFile()) {
      fs.copyFileSync(src, dest);
      fs.chmodSync(dest, 0o644);
    }
  }
}

fs.mkdirSync(outDir, { recursive: true, mode: 0o755 });
copyTree(path.join(repoRoot, "game"), path.join(outDir, "game"));
copyTree(path.join(repoRoot, "screenshots"), path.join(outDir, "screenshots"));

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});

const dossierPath = path.join(outDir, "dossier.json");
// buildDossier returns the dossier already encoded as canonical JSON bytes — write them as-is.
fs.writeFileSync(dossierPath, dossier, { mode: 0o644 });
fs.chmodSync(dossierPath, 0o644);
console.log(`dossier written: ${dossierPath}`);
