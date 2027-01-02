// Imagens que aparecem quando alguém compartilha um endereço (Open Graph, 1200×630).
// Uso, na raiz do projeto, com as dependências de tests/ instaladas:  node tools/compartilhar/gerar.mjs
// Precisa do Chrome: o do Playwright ou CHROME_PATH=/usr/bin/google-chrome. Para uma página nova, some uma linha em IMAGENS.
import { createRequire } from "node:module";
import { readFile, writeFile } from "node:fs/promises";

const raiz = new URL("../../", import.meta.url);
const { chromium } = createRequire(new URL("tests/package.json", raiz))("@playwright/test");
const dado = async (arquivo, tipo) => `data:${tipo};base64,${(await readFile(new URL(arquivo, raiz))).toString("base64")}`;

// [arquivo, primeira linha, título, frase, objetos de assets/img/objetos]
const IMAGENS = [
  ["orcamento/og-orcamento.jpg", "Orçamento", "Cinco perguntas e a mensagem sai pronta.", "Site, catálogo, sistema ou placa NFC.", ["loja", "comida", "pet"]],
  ["criacao-de-sites-olinda-recife/og-olinda-recife.jpg", "Olinda e Recife", "Criação de sites para negócios daqui.", "Landing page, site, catálogo ou sistema.", ["salao", "comida", "servicos"]],
];

const fonte = await dado("assets/fonts/bricolage-grotesque-latin.woff2", "font/woff2");
const logo = await dado("assets/img/logo-256.webp", "image/webp");
const navegador = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const pagina = await navegador.newPage({ viewport: { width: 1200, height: 630 } });
for (const [arquivo, antes, titulo, frase, objetos] of IMAGENS) {
  const fotos = await Promise.all(objetos.map((o) => dado(`assets/img/objetos/${o}.webp`, "image/webp")));
  await pagina.setContent(`<!doctype html><style>
    @font-face { font-family: B; font-weight: 200 800; src: url(${fonte}) format("woff2"); }
    * { box-sizing: border-box; margin: 0; }
    body { position: relative; width: 1200px; height: 630px; padding: 72px 80px; overflow: hidden; background: radial-gradient(46% 70% at 84% 52%, rgb(123 63 242 / 0.42), transparent 72%), #07070b; color: #f4f3f8; font-family: B; }
    header { display: flex; align-items: center; gap: 20px; font-size: 30px; font-weight: 640; letter-spacing: -0.015em; }
    header img { width: 64px; height: 64px; border: 1px solid #2c2c36; border-radius: 18px; }
    header span { color: #a3a2b0; font-weight: 400; }
    h1 { width: 690px; margin-top: 84px; font-size: 76px; font-weight: 640; line-height: 1.02; letter-spacing: -0.045em; text-wrap: balance; }
    p { margin-top: 28px; color: #c4c4c4; font-size: 32px; letter-spacing: -0.01em; }
    .o { position: absolute; }
    .o0 { right: 222px; top: 84px; width: 226px; } .o1 { right: 36px; top: 196px; width: 236px; } .o2 { right: 178px; top: 366px; width: 208px; }
  </style><header><img src="${logo}" alt="">MDN Solutions <span>${antes}</span></header><h1>${titulo}</h1><p>${frase}</p>${fotos.map((f, i) => `<img class="o o${i}" src="${f}" alt="">`).join("")}`);
  await pagina.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())]));
  await writeFile(new URL(arquivo, raiz), await pagina.screenshot({ type: "jpeg", quality: 86 }));
  console.log(arquivo);
}
await navegador.close();
