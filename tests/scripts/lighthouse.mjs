// Roda o Lighthouse (celular e computador) nas páginas servidas localmente e grava um
// resumo em docs/qa/lighthouse/resumo.json. Os relatórios completos ficam em tests/test-results/lighthouse/.
// Uso: CHROME_PATH=/usr/bin/google-chrome node scripts/lighthouse.mjs   (servidor local em :4173)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import lighthouse from "lighthouse";
import desktopConfig from "lighthouse/core/config/desktop-config.js";
import * as chromeLauncher from "chrome-launcher";

const raiz = path.resolve(fileURLToPath(new URL("../..", import.meta.url)));
const base = process.env.BASE_URL || "http://127.0.0.1:4173";
const paginas = [["home", "/"], ["catalogo", "/catalogo/"], ["demonstracoes", "/demonstracoes/"], ["duvidas", "/duvidas/"], ["orcamento", "/orcamento/"], ["olinda-recife", "/criacao-de-sites-olinda-recife/"], ["privacidade", "/privacidade/"]];
const modos = [["celular", undefined], ["computador", desktopConfig]];
const pastaCompleta = path.join(raiz, "tests", "test-results", "lighthouse");
fs.mkdirSync(pastaCompleta, { recursive: true });
fs.mkdirSync(path.join(raiz, "docs", "qa", "lighthouse"), { recursive: true });

const abrirChrome = () => chromeLauncher.launch({ chromePath: process.env.CHROME_PATH, chromeFlags: ["--headless=new", "--no-sandbox", "--disable-gpu"] });
let chrome = await abrirChrome();
const resumo = { geradoEm: new Date().toISOString(), base, observacao: "Rodado em ambiente local de auditoria (2 núcleos, sem GPU), com a limitação simulada padrão do Lighthouse. Valores de laboratório, não de usuários reais.", resultados: [] };
try {
  for (const [nome, rota] of paginas) for (const [modo, config] of modos) {
    const nota = (r) => r.lhr.categories.performance.score;
    // às vezes o Chrome sem tela não registra a primeira pintura, e a medição volta vazia. Isso não é nota: troca de navegador e mede de novo
    const medir = async (tentativa = 1) => {
      const r = await lighthouse(base + rota, { port: chrome.port, output: ["json", "html"], logLevel: "error", onlyCategories: ["performance", "accessibility", "best-practices", "seo"] }, config);
      if (nota(r) !== null || tentativa === 3) return r;
      console.warn(`${nome} ${modo}: medição vazia, tentativa ${tentativa} (${Object.values(r.lhr.audits).find((x) => x.errorMessage)?.errorMessage || "sem motivo"})`);
      await chrome.kill(); chrome = await abrirChrome();
      return medir(tentativa + 1);
    };
    // a máquina do GitHub oscila (o mesmo site passou e, 13 minutos depois, tirou 0,63): nota baixa é medida mais duas vezes e vale a do meio
    let res = await medir(); const medidas = [nota(res)];
    if (nota(res) < 0.9) { const tres = [res, await medir(), await medir()]; medidas.push(...tres.slice(1).map(nota)); res = tres.sort((x, y) => nota(x) - nota(y))[1]; }
    const lhr = res.lhr;
    fs.writeFileSync(path.join(pastaCompleta, `${nome}-${modo}.html`), res.report[1]);
    const a = (id) => lhr.audits[id]?.numericValue;
    resumo.resultados.push({
      pagina: nome, rota, modo, lighthouse: lhr.lighthouseVersion,
      notas: Object.fromEntries(Object.entries(lhr.categories).map(([k, c]) => [k, c.score])),
      metricas: { fcpMs: Math.round(a("first-contentful-paint")), lcpMs: Math.round(a("largest-contentful-paint")), tbtMs: Math.round(a("total-blocking-time")), cls: Number(a("cumulative-layout-shift")?.toFixed(3)), siMs: Math.round(a("speed-index")) },
      ...(medidas.length > 1 && { medidas }),
      falhas: Object.values(lhr.audits).filter((x) => x.score !== null && x.score < 0.9 && x.scoreDisplayMode === "binary").map((x) => x.id),
      avisos: lhr.runWarnings
    });
    console.log(nome, modo, JSON.stringify(resumo.resultados.at(-1).notas), JSON.stringify(resumo.resultados.at(-1).metricas));
  }
} finally {
  await chrome.kill();
}
fs.writeFileSync(path.join(raiz, "docs", "qa", "lighthouse", "resumo.json"), JSON.stringify(resumo, null, 2));
