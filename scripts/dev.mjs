import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

const deathwatchAssetsDir = path.join(rootDir, "public", "deathwatch");
const extractScriptPath = path.join(rootDir, "scripts", "extract-assets.mjs");

if (!existsSync(deathwatchAssetsDir)) {
  if (existsSync(extractScriptPath)) {
    console.log("[dev] Extrayendo assets iniciales de Kill Team...");
    const result = spawnSync(process.execPath, [extractScriptPath], {
      cwd: rootDir,
      stdio: "inherit",
    });
    if (result.status !== 0) {
      process.exit(result.status ?? 1);
    }
  } else {
    console.warn(
      "[dev] public/deathwatch no existe y no se encontro scripts/extract-assets.mjs; continuando.",
    );
  }
}

const isWin = process.platform === "win32";
const children = [];
let shuttingDown = false;

function killChild(child) {
  if (!child || child.killed || child.exitCode !== null) return;
  if (isWin && child.pid) {
    spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], {
      stdio: "ignore",
    });
  } else {
    child.kill("SIGTERM");
  }
}

function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children) {
    killChild(child);
  }
  process.exit(exitCode);
}

function startProcess(label, command, args) {
  const child = spawn(command, args, {
    cwd: rootDir,
    stdio: "inherit",
    shell: isWin,
  });
  children.push(child);

  child.on("error", (err) => {
    console.error(`[dev:${label}] Error al iniciar:`, err);
    shutdown(1);
  });

  child.on("exit", (code, signal) => {
    if (!shuttingDown) {
      const normalizedCode = code ?? (signal ? 0 : 1);
      if (normalizedCode !== 0) {
        console.error(
          `[dev:${label}] Proceso finalizado con codigo ${normalizedCode}.`,
        );
      }
      shutdown(normalizedCode);
    }
  });

  return child;
}

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));

startProcess("server", "bun", ["run", "local-server/index.ts"]);
startProcess("client", "npx", ["vite", "--host"]);
