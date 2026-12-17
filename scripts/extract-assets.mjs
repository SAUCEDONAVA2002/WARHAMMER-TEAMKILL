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

// Recortes sin figura completa (letreros, fondo vacío o piezas sueltas).
const RECORTES_DEFECTUOSOS = new Set([
  "blades-of-khaine/op-04",
  "brood-brothers/op-07", "brood-brothers/op-10",
  "celestian-insidiants/op-03",
  "corsair-voidscarred/op-05",
  "death-korps/op-08",
  "exaction-squad/op-10", "exaction-squad/op-12",
  "farstalker-kinband/op-09",
  "fellgor-ravagers/op-01", "fellgor-ravagers/op-02",
  "hand-of-the-archon/op-02", "hand-of-the-archon/op-07", "hand-of-the-archon/op-09", "hand-of-the-archon/op-11",
  "imperial-navy-breachers/op-11",
  "legionaries/op-11", "legionaries/op-12",
  "nemesis-claw/op-03", "nemesis-claw/op-06",
  "pathfinders/op-04",
  "phobos-strike-team/op-04", "phobos-strike-team/op-08",
  "scout-squad/op-05", "scout-squad/op-10",
  "void-dancer-troupe/op-04", "void-dancer-troupe/op-06", "void-dancer-troupe/op-08",
  "wolf-scouts/op-04",
]);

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
        if (!RECORTES_DEFECTUOSOS.has(`${slug}/${outName.slice(0, -4)}`)) {
          urls.push(`/operatives/${slug}/${outName}`);
        }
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
