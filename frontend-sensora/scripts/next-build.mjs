import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// Next grava NEXT_PUBLIC_* no bundle na hora do build. No Workers Builds o
// `wrangler.jsonc` não entra nesse passo sozinho, então o login saía sem URL
// da API e o navegador chamava o próprio site.
function lerVarsPublicas() {
  const raw = readFileSync(path.join(projectRoot, "wrangler.jsonc"), "utf8");
  const semComentarios = raw
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:"'\\])\/\/.*$/gm, "$1");
  const config = JSON.parse(semComentarios);
  const vars = config.vars ?? {};
  const env = { ...process.env };

  for (const [key, value] of Object.entries(vars)) {
    if (typeof value === "string" && (env[key] == null || env[key] === "")) {
      env[key] = value;
    }
  }

  return env;
}

const result = spawnSync("npx", ["next", "build"], {
  cwd: projectRoot,
  stdio: "inherit",
  env: lerVarsPublicas(),
});

process.exit(result.status ?? 1);
