// Imagens do MDN Flow com lançamentos de exemplo: a tela real (tela.webp, feita sem dados para não expor ninguém) recebe por cima
// uma tabela e totais inventados. Quem olha entende o que o sistema faz; a página e a própria imagem dizem que é exemplo.
// Uso, na raiz do projeto:  (cd tests && npm i --no-save @fontsource-variable/inter) && node tools/flow/gerar.mjs
// Precisa do Chrome (o do Playwright ou CHROME_PATH=/usr/bin/google-chrome) e do Python com Pillow, que grava o WebP.
// Quando houver uma captura real com dados de teste, troque os arquivos de assets/flow/ por ela e apague esta pasta.
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const aqui = new URL("./", import.meta.url), saida = new URL("../../assets/flow/", import.meta.url);
const pedir = createRequire(new URL("../../tests/package.json", import.meta.url));
const { chromium } = pedir("@playwright/test");
const letra = process.env.INTER || path.join(path.dirname(pedir.resolve("@fontsource-variable/inter/package.json")), "files/inter-latin-wght-normal.woff2"); // a letra do produto
const dado = async (arquivo, tipo) => `data:${tipo};base64,${(await readFile(arquivo)).toString("base64")}`;

// inventados: dia, descrição, categoria, conta, situação e valor em reais
const LANCAMENTOS = [
  ["22/06", "Internet", "Contas fixas", "Banco", "Pendente", -110],
  ["20/06", "Encomenda", "Vendas", "Banco", "Pendente", 150],
  ["18/06", "Venda no balcão", "Vendas", "Caixa", "Realizada", 480],
  ["17/06", "Serviço agendado", "Serviços", "Banco", "Realizada", 320],
  ["16/06", "Conta de luz", "Contas fixas", "Banco", "Realizada", -190],
  ["15/06", "Fornecedor", "Compras", "Banco", "Realizada", -350],
];
const reais = (v) => `R$ ${Math.abs(v).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`;
const soma = (situacao, sinal) => Math.abs(LANCAMENTOS.filter((l) => l[4] === situacao && Math.sign(l[5]) === sinal).reduce((t, l) => t + l[5], 0));
const entrou = soma("Realizada", 1), saiu = soma("Realizada", -1);
const TOTAIS = [["Receitas realizadas", entrou, "verde"], ["Despesas realizadas", saiu, "laranja"], ["Resultado realizado", entrou - saiu, ""], ["A receber (pendente)", soma("Pendente", 1), ""], ["A pagar (pendente)", soma("Pendente", -1), ""]];

const base = `@font-face { font-family: I; font-weight: 100 900; src: url(${await dado(letra, "font/woff2")}) format("woff2"); }
  * { box-sizing: border-box; margin: 0; } body { background: #0a0a0a; color: #fff; font-family: I; } .verde { color: #3fb68b; } .laranja { color: #e8895f; }`;
const X = [326, 467, 615.5, 758.5, 911.5]; // onde cada total está na tela real

const TELA = `<!doctype html><style>${base}
  body { position: relative; width: 1600px; height: 742px; overflow: hidden; background: url(${await dado(new URL("tela.webp", aqui), "image/webp")}); }
  .total { position: absolute; top: 291px; width: 112px; height: 22px; background: #141414; font-size: 15px; font-weight: 620; line-height: 23px; letter-spacing: -0.005em; }
  .painel { position: absolute; left: 305px; top: 329px; width: 1243px; height: 392px; padding: 0 21px; border: 1px solid #1e1e1e; border-top: 0; border-radius: 0 0 15px 15px; background: #141414; font-size: 14px; letter-spacing: 0.012em; }
  .linha { display: grid; grid-template-columns: 92px 1.5fr 1fr 0.8fr 0.9fr 150px; align-items: center; height: 51px; border-bottom: 1px solid #262626; color: #a3a3a3; }
  .linha:first-child { height: 42px; color: #808080; font-size: 13px; } .linha b { color: #f2f2f2; font-weight: 560; } .linha :last-child { text-align: right; font-weight: 620; }
  .linha i { display: inline-block; width: 7px; height: 7px; margin-right: 8px; border-radius: 50%; background: #3fb68b; vertical-align: 1px; } .linha .p { background: #d8a13a; }
  .nota { height: 43px; color: #808080; font-size: 13px; line-height: 43px; }
</style>${TOTAIS.map(([, v, cor], i) => `<p class="total ${cor}" style="left:${X[i]}px">${reais(v)}</p>`).join("")}
<div class="painel"><div class="linha"><span>Data</span><span>Descrição</span><span>Categoria</span><span>Conta</span><span>Situação</span><span>Valor</span></div>
${LANCAMENTOS.map(([dia, nome, cat, conta, sit, v]) => `<div class="linha"><span>${dia}</span><b>${nome}</b><span>${cat}</span><span>${conta}</span><span><i class="${sit === "Pendente" ? "p" : ""}"></i>${sit}</span><span class="${v > 0 ? "verde" : "laranja"}">${v > 0 ? "+" : "−"} ${reais(v)}</span></div>`).join("")}
<p class="nota">Lançamentos de exemplo</p></div>`;

// o recorte dos totais, na escala do destaque que flutua na frente da tela
const FAIXA = `<!doctype html><style>${base}
  body { position: relative; width: 1078px; height: 103px; overflow: hidden; background: #141414; } div { position: absolute; top: 24px; }
  p { color: #8b8b8b; font-size: 18px; line-height: 20px; letter-spacing: 0.002em; } b { display: block; margin-top: 9px; font-size: 20.5px; font-weight: 640; line-height: 24px; letter-spacing: -0.005em; }
</style>${TOTAIS.map(([nome, v, cor], i) => `<div style="left:${[31, 238, 456, 666, 890][i]}px"><p>${nome}</p><b class="${cor}">${reais(v)}</b></div>`).join("")}`;

const pasta = await mkdtemp(path.join(tmpdir(), "flow-"));
const navegador = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
for (const [nome, html, width, height] of [["tela", TELA, 1600, 742], ["totais", FAIXA, 1078, 103]]) {
  const p = await navegador.newPage({ viewport: { width, height } });
  await p.setContent(html); await p.evaluate(() => document.fonts.ready);
  await writeFile(path.join(pasta, `${nome}.png`), await p.screenshot());
}
await navegador.close();
execFileSync("python3", ["-c", `
import sys
from PIL import Image
de, para = sys.argv[1:3]
t = Image.open(de + "/tela.png").convert("RGB")
t.save(para + "flow-exemplo-1600.webp", quality=58, method=6)
t.resize((900, 417), Image.LANCZOS).save(para + "flow-exemplo-900.webp", quality=62, method=6)
Image.open(de + "/totais.png").convert("RGB").save(para + "flow-exemplo-totais.webp", quality=66, method=6)
`, pasta, fileURLToPath(saida)], { stdio: "inherit" });
await rm(pasta, { recursive: true });
console.log(TOTAIS.map(([n, v]) => `${n}: ${reais(v)}`).join("; "));
