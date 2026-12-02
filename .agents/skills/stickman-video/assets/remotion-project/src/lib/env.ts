import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

/**
 * Load key=value pairs from nearby .env files without overwriting existing process.env vars.
 */
export function loadNearestEnvFiles(startDir: string): void {
  let current = resolve(startDir);
  const visited = new Set<string>();

  while (!visited.has(current)) {
    visited.add(current);
    const envPath = join(current, ".env");
    if (existsSync(envPath)) {
      try {
        const lines = readFileSync(envPath, "utf8").split(/\r?\n/);
        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line || line.startsWith("#")) continue;
          const eqIdx = line.indexOf("=");
          if (eqIdx <= 0) continue;
          const key = line.slice(0, eqIdx).trim();
          let val = line.slice(eqIdx + 1).trim();
          if (
            (val.startsWith('"') && val.endsWith('"')) ||
            (val.startsWith("'") && val.endsWith("'"))
          ) {
            val = val.slice(1, -1);
          }
          if (key && !(key in process.env)) {
            process.env[key] = val;
          }
        }
      } catch {
        // Ignore unreadable .env files
      }
    }

    if (existsSync(join(current, ".git"))) {
      break;
    }
    const parent = dirname(current);
    if (parent === current) {
      break;
    }
    current = parent;
  }
}
