import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const DEATHWATCH_SRC = path.join(ROOT, "client", "src", "assets-base64");
const DEATHWATCH_OUT = path.join(ROOT, "public", "deathwatch");
const RECORTADOS_SRC = path.join(ROOT, "personajes-recortados");
const OPERATIVES_OUT = path.join(ROOT, "public", "operatives");
const MANIFEST_OUT = path.join(ROOT, "src", "data", "factionImagesManifest.ts");
const TERRAIN_SRC = path.join(ROOT, "terrain-pieces");
const TERRAIN_OUT = path.join(ROOT, "public", "terrain-pieces");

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
  const srcStat = statSync(srcPath, { throwIfNoEntry: false });
  const destStat = statSync(destPath, { throwIfNoEntry: false });
  if (
    srcStat &&
    destStat &&
    destStat.isFile() &&
    destStat.size > 0 &&
    destStat.mtimeMs >= srcStat.mtimeMs
  ) {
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
      .filter((name) => name.endsWith(".jpg.b64") && !name.startsWith("reglas-breves"))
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

  ensureDir(OPERATIVES_OUT);
  const manifest = {};

  if (existsSync(RECORTADOS_SRC)) {
    const slugs = readdirSync(RECORTADOS_SRC, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort();

    for (const slug of slugs) {
      const srcDir = path.join(RECORTADOS_SRC, slug);
      const outDir = path.join(OPERATIVES_OUT, slug);
      ensureDir(outDir);

      const files = readdirSync(srcDir)
        .filter((name) => /^op-.*\.jpg\.b64$/i.test(name))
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
        urls.push(`/operatives/${slug}/${outName}`);
      }
      manifest[slug] = urls;
    }
  }

  // Deathwatch uses its dedicated high-res full-body cutouts first
  if (existsSync(DEATHWATCH_OUT)) {
    const dwPortraits = [
      "/deathwatch/sargento-vigia.jpg",
      "/deathwatch/egida.jpg",
      "/deathwatch/bombardero.jpg",
      "/deathwatch/disruptor.jpg",
      "/deathwatch/tirador.jpg",
    ];
    manifest["deathwatch"] = [...dwPortraits, ...(manifest["deathwatch"] ?? [])];
  }

  ensureDir(TERRAIN_OUT);
  if (existsSync(TERRAIN_SRC)) {
    for (const file of readdirSync(TERRAIN_SRC).filter((name) => name.endsWith(".jpg.b64")).sort()) {
      if (decodeBase64File(path.join(TERRAIN_SRC, file), path.join(TERRAIN_OUT, file.slice(0, -4)))) {
        decodedCount += 1;
      } else {
        skippedCount += 1;
      }
    }
  }

  ensureDir(path.dirname(MANIFEST_OUT));
  const manifestLines = [
    "// Generado por scripts/extract-assets.mjs. Solo recortes de figuritas a color (cero PDFs).",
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
