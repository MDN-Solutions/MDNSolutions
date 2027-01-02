/*
 * Tiras de antes e depois das animações: os mesmos instantes, uma linha por versão do site (docs/evidencias-animacoes/).
 *
 *   node evidencias.mjs "Antes=http://127.0.0.1:4313" "Agora=http://127.0.0.1:4311" [--so catalogo] [--pasta ../docs/evidencias-animacoes]
 *
 * Cada versão precisa estar servida numa porta (node server.mjs, com RAIZ e PORT). A captura é a do próprio Chrome (screencast): cada
 * quadro traz a hora em que foi pintado, e a tira usa o último quadro pintado até o instante pedido. Nada é redesenhado.
 */
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";
import path from "node:path";

const args = process.argv.slice(2), opcao = (nome, padrao) => { const i = args.indexOf(nome); return i < 0 ? padrao : args.splice(i, 2)[1]; };
const SO = opcao("--so", ""), PASTA = path.resolve(opcao("--pasta", "../docs/evidencias-animacoes"));
const versoes = args.map((a) => { const i = a.indexOf("="); return { rotulo: a.slice(0, i), base: a.slice(i + 1) }; });
if (!versoes.length) { console.error('Diga ao menos uma versão: "Antes=http://127.0.0.1:4313"'); process.exit(1); }

const PC = [1440, 900], CEL = [390, 844];
const rolarAte = (seletor, altura) => async (page) => { await page.evaluate(([s, a]) => scrollTo({ top: document.querySelector(s).getBoundingClientRect().top + scrollY - innerHeight * a, behavior: "instant" }), [seletor, altura]); };
// para uma tela antes do lugar e desce essa tela em 750 ms, como um giro da roda do mouse
const descerAte = (seletor, altura) => ({ antes: rolarAte(seletor, altura + 1), espera: 1500, acao: async (page) => { await page.evaluate(() => { const y = scrollY, h = innerHeight, t0 = performance.now(), passo = (t) => { const k = Math.min(1, Math.max(0, (t - t0) / 750)); scrollTo({ top: y + h * (1 - (1 - k) ** 2), behavior: "instant" }); if (k < 1) requestAnimationFrame(passo); }; requestAnimationFrame(passo); }); } });
const clicar = (seletor) => async (page) => { const alvo = page.locator(seletor).filter({ visible: true }).first(); await alvo.evaluate((e) => e.click(), undefined, { timeout: 4000 }); };

/* t: instantes em ms, contados da primeira pintura (abertura) ou da ação. antes: o que preparar com a página parada, fora da filmagem. */
const CENAS = [
  { nome: "catalogo-abertura-computador", rota: "/catalogo/", tela: PC, t: [0, 180, 320, 480, 750, 1500] },
  { nome: "catalogo-abertura-celular", rota: "/catalogo/", tela: CEL, t: [0, 180, 320, 480, 750, 1500] },
  { nome: "catalogo-solucoes-computador", rota: "/catalogo/", tela: PC, ...descerAte(".svc-list", 0.3), t: [150, 350, 550, 750, 1000, 1800] },
  { nome: "catalogo-projetos-computador", rota: "/catalogo/", tela: PC, ...descerAte(".projects", 0.12), t: [150, 350, 550, 750, 1000, 1800] },
  { nome: "catalogo-projetos-celular", rota: "/catalogo/", tela: CEL, ...descerAte(".projects", 0.14), t: [150, 350, 550, 750, 1000, 1800] },
  { nome: "catalogo-placas-computador", rota: "/catalogo/", tela: PC, ...descerAte(".models", 0.25), t: [150, 350, 550, 750, 1000, 1800] },
  { nome: "navegacao-inicial-para-solucoes", semHero3d: true, rota: "/", tela: PC, acao: clicar(".header__nav a[href*='catalogo']"), t: [120, 350, 600, 900, 1200, 1600, 2200] },
  { nome: "navegacao-para-pagina-de-apoio", rota: "/duvidas/", tela: PC, acao: clicar(".footer a[href*='criacao-de-sites']"), t: [120, 300, 450, 600, 800, 1050, 1500] },
  { nome: "inicial-abertura-computador", rota: "/", tela: PC, t: [0, 180, 360, 560, 900, 2200] },
  { nome: "inicial-abertura-celular", rota: "/", tela: CEL, t: [0, 180, 360, 560, 900, 2200] },
  { nome: "inicial-clientes", rota: "/", tela: PC, antes: rolarAte(".clients", 0.55), espera: 2500, acao: async () => {}, t: [0, 1000, 2000, 3000], corte: [0, 380, 1440, 330] },
  { nome: "menu-celular", rota: "/duvidas/", tela: CEL, acao: clicar(".header__menu-button"), t: [30, 120, 220, 340, 500, 900] },
  { nome: "rodape-computador", rota: "/duvidas/", tela: PC, ...descerAte(".footer", 0.45), t: [150, 350, 550, 750, 1000, 1800] },
  { nome: "cartao-com-mouse", rota: "/catalogo/", tela: PC, antes: rolarAte(".projects", 0.12), espera: 2600, acao: async (page) => { const c = await page.locator(".projects > li").first().boundingBox(); await page.mouse.move(c.x + 20, c.y + 60); await page.mouse.move(c.x + c.width * 0.7, c.y + c.height * 0.72, { steps: 14 }); }, t: [0, 150, 350, 700], corte: [90, 90, 720, 620] },
].filter((c) => c.nome.includes(SO));

const navegador = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });

async function filmar(cena, base) {
  const [L, A] = cena.tela, celular = L < 700, escala = celular ? 0.8 : 0.5;
  const ctx = await navegador.newContext({ viewport: { width: L, height: A }, locale: "pt-BR", ...(celular ? { hasTouch: true, isMobile: true } : {}) });
  await ctx.route((u) => /^https?:$/.test(u.protocol) && u.hostname !== "127.0.0.1", (r) => r.abort());
  // o 3D da inicial, que sem placa de vídeo não liga. Desenhado por software ele toma a máquina inteira: fica fora das cenas de navegação
  if (!cena.semHero3d) await ctx.addInitScript(() => { window.MDN_WEBGL_POR_SOFTWARE = true; });
  const page = await ctx.newPage(), cdp = await ctx.newCDPSession(page), quadros = [];
  cdp.on("Page.screencastFrame", (f) => { quadros.push([f.metadata.timestamp * 1000, f.data]); cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {}); });
  const gravar = () => cdp.send("Page.startScreencast", { format: "jpeg", quality: 85, maxWidth: Math.round(L * escala), maxHeight: Math.round(A * escala), everyNthFrame: 1 });
  let inicio;
  if (cena.acao) {
    await page.goto(base + cena.rota); await page.waitForTimeout(2200);
    if (cena.antes) await cena.antes(page);
    await page.waitForTimeout(cena.espera ?? 300); await gravar(); await page.waitForTimeout(200);
    inicio = Date.now(); await cena.acao(page); await page.waitForTimeout(cena.t.at(-1) + 700);
  } else {
    await page.goto("about:blank"); await gravar(); await page.goto(base + cena.rota, { waitUntil: "commit" }); await page.waitForTimeout(cena.t.at(-1) + 1800);
    inicio = await page.evaluate(() => performance.timeOrigin + (performance.getEntriesByType("paint").find((p) => p.name === "first-contentful-paint")?.startTime ?? 0));
  }
  await cdp.send("Page.stopScreencast"); await ctx.close();
  return cena.t.map((t) => (quadros.filter(([h]) => h <= inicio + t + 10).at(-1) ?? quadros[0])[1]);
}

mkdirSync(PASTA, { recursive: true });
for (const cena of CENAS) {
  // versão em que a página ou o botão ainda não existia fica sem quadros, e a tira diz isso
  const linhas = []; for (const v of versoes) linhas.push({ ...v, quadros: await filmar(cena, v.base).catch(() => []) });
  const [L, A] = cena.tela, [cx, cy, cl, ca] = cena.corte ?? [0, 0, L, A], larg = L < 700 ? 190 : cena.t.length > 6 ? 226 : cena.t.length > 4 ? 262 : 392, z = larg / cl;
  const html = `<style>body{margin:0;background:#0b0b10;color:#f4f2fb;font:600 13px system-ui,sans-serif}main{display:inline-grid;grid-template-columns:repeat(${cena.t.length},${larg}px);gap:6px 8px;padding:12px}h2{grid-column:1/-1;margin:6px 0 0;font-size:15px}span{color:#b9b3d6}div{width:${larg}px;height:${Math.round(ca * z)}px;overflow:hidden;position:relative;border-radius:4px;background:#000}img{position:absolute;width:${L * z}px;left:${-cx * z}px;top:${-cy * z}px}</style><main>${cena.t.map((t) => `<span>${t} ms</span>`).join("")}${linhas.map((l) => `<h2>${l.rotulo}${l.quadros.length ? "" : ": ainda não existia"}</h2>${l.quadros.map((q) => `<div><img src="data:image/jpeg;base64,${q}"></div>`).join("")}`).join("")}</main>`;
  const folha = await navegador.newPage({ viewport: { width: 1700, height: 1200 } }); await folha.setContent(html); await folha.waitForTimeout(200);
  await folha.locator("main").screenshot({ path: path.join(PASTA, `${cena.nome}.jpg`), type: "jpeg", quality: 72 }); await folha.close();
  console.log(`${cena.nome}.jpg`);
}
await navegador.close();
