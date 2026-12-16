import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const DEATHWATCH_SRC = path.join(ROOT, "client", "src", "assets-base64");
const DEATHWATCH_OUT = path.join(ROOT, "public", "deathwatch");
const PERSONAJES_SRC = path.join(ROOT, "personajes");
const FACTIONS_OUT = path.join(ROOT, "public", "factions");
const MANIFEST_OUT = path.join(ROOT, "src", "data", "factionImagesManifest.ts");

function ensureDir(dirPath) {
  if (!existsSync(dirPath)) {
    mkdirSync(dirPath, { recursive: true });
  }
}

function fileHasContent(filePath) {
  const stat = statSync(filePath, { throwIfNoEntry: false });
  return Boolean(stat && stat.isFile() && stat.size > 0);
}

function decodeBase64File(srcPath, destPath) {
  if (fileHasContent(destPath)) {
    return false;
  }
  const raw = readFileSync(srcPath, "utf8");
  const stripped = raw.replace(/^data:[^;]+;base64,/, "").replace(/\s+/g, "");
  const buffer = Buffer.from(stripped, "base64");
  if (buffer.length === 0) {
    throw new Error(`Decoded empty buffer from ${srcPath}`);
  }
  writeFileSync(destPath, buffer);
  return true;
}

function main() {
  const start = performance.now();
  let decodedCount = 0;
  let skippedCount = 0;

  ensureDir(DEATHWATCH_OUT);
  if (existsSync(DEATHWATCH_SRC)) {
    const dwFiles = readdirSync(DEATHWATCH_SRC)
      .filter((name) => name.endsWith(".jpg.b64"))
      .sort();

    for (const file of dwFiles) {
      const outName = file.slice(0, -4);
      const srcPath = path.join(DEATHWATCH_SRC, file);
      const destPath = path.join(DEATHWATCH_OUT, outName);
      if (decodeBase64File(srcPath, destPath)) {
        decodedCount += 1;
      } else {
        skippedCount += 1;
      }
    }
  }

  ensureDir(FACTIONS_OUT);
  const manifest = {};

  if (existsSync(PERSONAJES_SRC)) {
    const slugs = readdirSync(PERSONAJES_SRC, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort();

    for (const slug of slugs) {
      const srcDir = path.join(PERSONAJES_SRC, slug);
      const outDir = path.join(FACTIONS_OUT, slug);
      ensureDir(outDir);

      const files = readdirSync(srcDir)
        .filter((name) => /^seleccion-.*\.jpg\.b64$/i.test(name))
        .sort();

      const urls = [];
      for (const file of files) {
        const outName = file.slice(0, -4);
        const srcPath = path.join(srcDir, file);
        const destPath = path.join(outDir, outName);
        if (decodeBase64File(srcPath, destPath)) {
          decodedCount += 1;
        } else {
          skippedCount += 1;
        }
        urls.push(`/factions/${slug}/${outName}`);
      }
      manifest[slug] = urls;
    }
  }

  ensureDir(path.dirname(MANIFEST_OUT));
  const manifestLines = [
    "// Archivo generado por scripts/extract-assets.mjs. No editar manualmente.",
    "export const FACTION_IMAGES_MANIFEST: Record<string, string[]> = {",
  ];
  for (const [slug, urls] of Object.entries(manifest)) {
    const serialized = urls.map((u) => JSON.stringify(u)).join(", ");
    manifestLines.push(`  ${JSON.stringify(slug)}: [${serialized}],`);
  }
  manifestLines.push("};", "");
  const manifestContent = manifestLines.join("\n");

  const prevContent = existsSync(MANIFEST_OUT) ? readFileSync(MANIFEST_OUT, "utf8") : null;
  if (prevContent !== manifestContent) {
    writeFileSync(MANIFEST_OUT, manifestContent, "utf8");
  }

  const elapsedMs = Math.round(performance.now() - start);
  console.log(
    `[extract-assets] factions=${Object.keys(manifest).length} decoded=${decodedCount} skipped=${skippedCount} time=${elapsedMs}ms`,
  );
}

main();
