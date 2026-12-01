import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// Valores públicos do build ficam no ambiente (variáveis de build da
// Cloudflare, ou .env.production local). O wrangler.jsonc versionado não
// carrega URL nem chave.
function lerEnvFile(nome) {
  const arquivo = path.join(projectRoot, nome);
  if (!existsSync(arquivo)) return {};
  const vars = {};
  for (const linha of readFileSync(arquivo, "utf8").split("\n")) {
    const texto = linha.trim();
    if (!texto || texto.startsWith("#")) continue;
    const igual = texto.indexOf("=");
    if (igual === -1) continue;
    const chave = texto.slice(0, igual).trim();
    let valor = texto.slice(igual + 1).trim();
    if (
      (valor.startsWith('"') && valor.endsWith('"')) ||
      (valor.startsWith("'") && valor.endsWith("'"))
    ) {
      valor = valor.slice(1, -1);
    }
    vars[chave] = valor;
  }
  return vars;
}

const env = {
  ...lerEnvFile(".env.production"),
  ...lerEnvFile(".env.production.local"),
  ...process.env,
};

if (!env.NEXT_PUBLIC_API_URL) {
  console.error(
    "NEXT_PUBLIC_API_URL não está no ambiente deste build. Defina as variáveis públicas em Cloudflare > Workers > sensora-loja-landing > Settings > Build > Build variables. Elas não vão no Git.",
  );
  process.exit(1);
}

const result = spawnSync("npx", ["next", "build"], {
  cwd: projectRoot,
  stdio: "inherit",
  env,
});

process.exit(result.status ?? 1);
