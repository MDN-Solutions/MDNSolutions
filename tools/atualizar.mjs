// Refaz tudo o que é gerado, na ordem certa: menu, rodapé e número, dúvidas, demonstrações, CSS da inicial e política de segurança.
// Uso, na raiz do projeto:  node tools/atualizar.mjs        (grava)
//                           node tools/atualizar.mjs --ver  (só avisa o que está atrasado)
// Na dúvida, rode sempre antes de enviar: o que já está em dia não muda. As imagens têm geradores próprios (flow, compartilhar, hero3d).
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const GERADORES = ["partes/atualizar.mjs", "duvidas/atualizar.mjs", "demonstracoes/atualizar.mjs", "css/juntar.mjs", "seguranca/csp.mjs"]; // a política lê o HTML final: fica por último
let atrasados = 0;
for (const g of GERADORES) {
  const { status, stdout, stderr } = spawnSync(process.execPath, [fileURLToPath(new URL(g, import.meta.url)), ...process.argv.slice(2)], { encoding: "utf8", cwd: fileURLToPath(new URL("../", import.meta.url)) });
  console.log(`${status ? "✘" : "✓"} tools/${g}: ${(stdout || stderr).trim().split("\n").filter((l) => /\S/.test(l)).slice(status ? -4 : -1).join("\n    ")}`);
  if (status) atrasados += 1;
}
process.exit(atrasados ? 1 : 0);
