// Regrava, em demonstracoes/index.html, o exemplo que já vem pronto no HTML: o mesmo que site.js desenha no estado inicial.
// Rode depois de mudar site.js ou os dados do ramo Salão. O caso DEMO-003 avisa quando os dois ficam diferentes.
// Uso, na raiz do projeto (com "npm ci" feito em tests/):
//   node tools/demonstracoes/atualizar.mjs         grava
//   node tools/demonstracoes/atualizar.mjs --ver   só avisa se está em dia
// CHROME_PATH aponta para um Chrome já instalado; sem ele, usa o do Playwright.
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const raiz = new URL("../../", import.meta.url), arquivo = new URL("demonstracoes/index.html", raiz), PORT = "4199", base = `http://127.0.0.1:${PORT}`;
const { chromium } = createRequire(new URL("tests/package.json", raiz))("@playwright/test");

const servidor = spawn(process.execPath, [fileURLToPath(new URL("tests/server.mjs", raiz))], { env: { ...process.env, PORT }, stdio: "ignore" });
let navegador;
try {
  for (let i = 0; ; i++) {
    if (await fetch(base).then((r) => r.ok, () => false)) break;
    if (i > 50) throw new Error("O servidor local (tests/server.mjs) não respondeu.");
    await new Promise((ok) => setTimeout(ok, 100));
  }
  navegador = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
  const pagina = await navegador.newPage({ viewport: { width: 1440, height: 900 } });
  await pagina.goto(`${base}/demonstracoes/`);
  await pagina.waitForSelector("[data-bancada][data-pronta]");
  const desenhado = await pagina.evaluate(() => {
    const ex = document.querySelector("[data-rolo] > .ex").cloneNode(true);
    ex.querySelector(".ex-letreiro").removeAttribute("style"); // a medida inicial vem do CSS
    ex.setAttribute("inert", ""); // parado até a bancada assumir
    return ex.outerHTML;
  });
  // uma seção por linha, para o diff ser legível
  const exemplo = desenhado.replace(/ (inert|hidden|data-nome|novalidate)=""/g, " $1").replace(/(<\/header>|<\/section>)/g, "$1\n").trim();
  const html = await readFile(arquivo, "utf8"), novo = html.replace(/<!--EXEMPLO-->[\s\S]*?<!--\/EXEMPLO-->/, () => `<!--EXEMPLO-->${exemplo}\n<!--/EXEMPLO-->`), emDia = novo === html;
  if (process.argv.includes("--ver")) { console.log(emDia ? "Em dia." : "Desatualizado: rode node tools/demonstracoes/atualizar.mjs"); process.exitCode = emDia ? 0 : 1; }
  else { if (!emDia) await writeFile(arquivo, novo); console.log(emDia ? "Já estava em dia." : "Exemplo regravado."); }
} finally {
  if (navegador) await navegador.close();
  servidor.kill();
}
