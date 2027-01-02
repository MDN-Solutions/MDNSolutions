import { chromium } from "@playwright/test";
import { caso, expect, abrir, aguardarRolagem, HOME, CATALOGO } from "../helpers.mjs";

const cat = "Movimento e animações";
const BASE = process.env.BASE_URL || "http://127.0.0.1:4173";
const DESKTOP = { width: 1440, height: 900 };
const semRede = { proxy: { server: "http://127.0.0.1:9", bypass: "127.0.0.1,localhost" } };
const comWebGL = async () => chromium.launch({ ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}), ...(process.env.PROD_URL ? {} : semRede), args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });

caso("MOT-001", { cat, descricao: "Bibliotecas de animação servidas pelo próprio site", proc: "Abrir as duas páginas, passar por elas até o fim e listar de onde vêm GSAP, SplitText, DrawSVG, Lenis e os módulos de movimento", esperado: "Todos do próprio domínio, com status 200, e nenhuma CDN externa" }, async ({ page, externas, r }) => {
  const vistos = [];
  page.on("response", (res) => { if (/assets\/(vendor|premium)|js\/motion/.test(res.url())) vistos.push(`${new URL(res.url()).pathname} ${res.status()}`); });
  for (const rota of [HOME, CATALOGO]) {
    await abrir(page, rota, DESKTOP);
    const altura = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < altura; y += 700) { await page.evaluate((v) => window.scrollTo({ top: v, behavior: "instant" }), y); await page.waitForTimeout(60); }
    await page.waitForLoadState("networkidle");
  }
  r(`${[...new Set(vistos)].join(", ")}; externas: ${externas.length}`);
  for (const lib of ["gsap", "SplitText", "DrawSVGPlugin", "lenis"]) expect(vistos.some((v) => v.startsWith(`/assets/vendor/${lib}.min.js`)), lib).toBe(true);
  expect(vistos.every((v) => v.endsWith(" 200"))).toBe(true);
  expect(externas).toEqual([]);
});

caso("MOT-002", { cat, descricao: "Rolagem suave ligada no computador", proc: "Abrir a página inicial e o catálogo em 1440×900", esperado: "html com a classe lenis e window.MDNLenis nas duas" }, async ({ page, r }) => {
  const res = [];
  for (const rota of [HOME, CATALOGO]) { await abrir(page, rota, DESKTOP); res.push(await page.evaluate(() => document.documentElement.classList.contains("lenis") && !!window.MDNLenis)); }
  r(`página inicial ${res[0]}, catálogo ${res[1]}`);
  expect(res).toEqual([true, true]);
});

caso("MOT-003", { cat, descricao: "Com 'reduzir movimento' o site volta ao comportamento nativo", pre: "Chromium com prefers-reduced-motion: reduce.", proc: "Abrir o catálogo e a página inicial com reduzir movimento e procurar Lenis, cursor, títulos divididos, cortina e faixa animada", esperado: "Nada disso ativo" }, async ({ page, r }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const res = [];
  for (const rota of [CATALOGO, HOME]) {
    await abrir(page, rota, DESKTOP); await page.mouse.move(400, 300); await page.waitForTimeout(400);
    res.push(await page.evaluate(() => ({ lenis: !!window.MDNLenis, cursor: !!document.querySelector(".cursor"), linhas: document.querySelectorAll(".split-line").length, cortina: getComputedStyle(document.querySelector(".curtain")).display, faixa: document.querySelector(".ticker__track") ? getComputedStyle(document.querySelector(".ticker__track")).animationName : "none", hero3d: !!document.querySelector(".hero canvas") })));
  }
  r(res.map((x) => JSON.stringify(x)).join(" | "));
  for (const x of res) expect([x.lenis, x.cursor, x.linhas, x.cortina, x.faixa, x.hero3d]).toEqual([false, false, 0, "none", "none", false]);
});

caso("MOT-004", { cat, descricao: "Cursor segue o mouse, cresce em links e mostra 'Explorar' na captura dos projetos", proc: "Mover o mouse sobre texto, sobre um link do menu e sobre a captura de um projeto do catálogo", esperado: "Cursor visível; classe is-link no menu; is-view com rótulo 'Explorar' na captura, que abre o visor no clique" }, async ({ page, r }) => {
  await abrir(page, CATALOGO, DESKTOP);
  await page.mouse.move(700, 500); await page.waitForTimeout(200);
  const ligado = await page.evaluate(() => document.querySelector(".cursor")?.classList.contains("is-on"));
  await page.locator(".header__nav-link").first().hover(); await page.waitForTimeout(200);
  const link = await page.evaluate(() => document.querySelector(".cursor").className);
  await page.locator(".project__open").first().scrollIntoViewIfNeeded(); await page.locator(".project__open").first().hover(); await page.waitForTimeout(300);
  const ver = await page.evaluate(() => [document.querySelector(".cursor").className, document.querySelector(".cursor__label").textContent]);
  r(`visível ${ligado}; sobre o menu: ${link}; sobre o projeto: ${ver.join(" / ")}`);
  expect(ligado).toBe(true); expect(link).toContain("is-link"); expect(ver[0]).toContain("is-view"); expect(ver[1]).toBe("Explorar");
  await page.locator(".project__open").first().click();
  await expect(page.locator("dialog.visor")).toBeVisible();
});

caso("MOT-005", { cat, descricao: "Em telas de toque não há cursor nem botões magnéticos", pre: "Contexto com toque (isMobile, hasTouch), 390×844.", proc: "Abrir as duas páginas em modo celular com toque", esperado: "Nenhum .cursor e nenhum [data-magnetic]" }, async ({ browser, r }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await ctx.route((u) => !["127.0.0.1", "localhost"].includes(u.hostname), (route) => route.abort());
  const page = await ctx.newPage(); const res = [];
  for (const rota of [HOME, CATALOGO]) { await page.goto(BASE + rota); res.push(await page.evaluate(() => [document.querySelectorAll(".cursor").length, document.querySelectorAll("[data-magnetic]").length])); }
  await ctx.close();
  r(`página inicial ${res[0]}, catálogo ${res[1]} (cursores, magnéticos)`);
  expect(res).toEqual([[0, 0], [0, 0]]);
});

caso("MOT-006", { cat, descricao: "Botão magnético acompanha o mouse e volta ao lugar", proc: "Mover o mouse para a borda do botão principal do catálogo e depois sair dele", esperado: "--mag-x diferente de 0 com o mouse dentro e volta a ~0 depois de sair" }, async ({ page, r }) => {
  await abrir(page, CATALOGO, DESKTOP);
  const botao = page.locator(".hero__actions .button--primary");
  const b = await botao.boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.move(b.x + b.width - 4, b.y + b.height / 2, { steps: 4 }); await page.waitForTimeout(600);
  const dentro = await botao.evaluate((el) => parseFloat(getComputedStyle(el).getPropertyValue("--mag-x")) || 0);
  await page.mouse.move(b.x + b.width / 2, b.y + 400, { steps: 4 }); await page.waitForTimeout(1400);
  const fora = await botao.evaluate((el) => parseFloat(getComputedStyle(el).getPropertyValue("--mag-x")) || 0);
  r(`--mag-x com o mouse na borda: ${dentro.toFixed(1)}px; depois de sair: ${fora.toFixed(1)}px`);
  expect(Math.abs(dentro)).toBeGreaterThan(5); expect(Math.abs(fora)).toBeLessThan(1);
});

caso("MOT-007", { cat, descricao: "Títulos revelados por linha mantêm o texto para leitores de tela", proc: "Ler o título 'Soluções' do catálogo depois da divisão em linhas", esperado: "Dividido em linhas com máscara e nome acessível igual ao texto original" }, async ({ page, r }) => {
  await abrir(page, CATALOGO, DESKTOP);
  const t = await page.evaluate(() => { const h = document.getElementById("solucoes-titulo"); return { linhas: h.querySelectorAll(".split-line").length, aria: h.getAttribute("aria-label"), texto: h.textContent.replace(/\s+/g, " ").trim() }; });
  const nome = await page.getByRole("heading", { name: "Soluções", exact: true }).count();
  r(`linhas ${t.linhas}, aria-label "${t.aria}", título encontrado pelo nome acessível: ${nome}`);
  expect(t.linhas).toBeGreaterThan(0); expect(nome).toBe(1);
});

caso("MOT-008", { cat, descricao: "Nenhum título fica escondido depois de entrar na tela", proc: "Percorrer o catálogo inteiro devagar e medir o deslocamento de cada linha dividida", esperado: "Todas as linhas no lugar (deslocamento < 1px)" }, async ({ page, r }) => {
  await abrir(page, CATALOGO, DESKTOP);
  await page.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += 300) { window.scrollTo(0, y); await new Promise((ok) => setTimeout(ok, 90)); } });
  // a animação dura ~1 s, mas com a máquina ocupada o GSAP estica o tempo: espera até 6 s antes de dizer que ficou presa
  await page.waitForFunction(() => [...document.querySelectorAll(".split-line")].every((l) => Math.abs(new DOMMatrixReadOnly(getComputedStyle(l).transform).m42) <= 1), null, { timeout: 6000 }).catch(() => {});
  const res = await page.$$eval(".split-line", (ls) => ({ total: ls.length, fora: ls.filter((l) => Math.abs(new DOMMatrixReadOnly(getComputedStyle(l).transform).m42) > 1).map((l) => l.textContent.trim().slice(0, 25)) }));
  r(`${res.total} linhas; ainda deslocadas: ${res.fora.join(", ") || "nenhuma"}`);
  expect(res.fora).toEqual([]);
});

caso("MOT-009", { cat, descricao: "Cortina cobre a tela na ida do catálogo para a página inicial e sai sozinha na chegada", pre: "Navegador sem transição nativa entre páginas (a nativa está em ANI-011).", proc: "Clicar na marca do catálogo, medir a cortina antes da troca e na página inicial depois de 1,5 s", esperado: "Antes da troca: cortina no topo (≈ 0px); depois: página inicial com a cortina já escondida" }, async ({ page, r }) => {
  await page.addInitScript(() => { delete window.CSSViewTransitionRule; });
  await abrir(page, CATALOGO, DESKTOP);
  await page.click(".header__brand");
  await page.waitForFunction(() => document.documentElement.classList.contains("curtain-out") && Math.abs(document.querySelector(".curtain").getBoundingClientRect().top) < 2, null, { timeout: 3000 });
  await page.waitForURL((u) => u.pathname === "/");
  await page.waitForTimeout(1500);
  const chegada = await page.evaluate(() => [document.documentElement.classList.contains("curtain-in"), getComputedStyle(document.querySelector(".curtain")).visibility]);
  r(`cortina cobriu antes da troca; na chegada: curtain-in=${chegada[0]}, visibilidade ${chegada[1]}`);
  expect(chegada).toEqual([true, "hidden"]);
});

caso("MOT-010", { cat, descricao: "Âncoras suaves chegam ao mesmo ponto da âncora nativa e atualizam o endereço", proc: "No catálogo, clicar em 'Projetos' no menu, esperar e comparar com a posição de scrollIntoView", esperado: "Diferença ≤ 2px e endereço com #projetos" }, async ({ page, r }) => {
  await abrir(page, CATALOGO, DESKTOP);
  await page.locator(".header__nav").getByRole("link", { name: "Projetos", exact: true }).click();
  const y = await aguardarRolagem(page, { mudar: true, de: 0 });
  const nativo = await page.evaluate(() => { const antes = scrollY; document.getElementById("projetos").scrollIntoView({ behavior: "instant" }); const n = scrollY; window.scrollTo({ top: antes, behavior: "instant" }); return n; });
  const hash = await page.evaluate(() => location.hash);
  r(`suave ${y}px, nativo ${nativo}px, endereço ${hash}`);
  expect(Math.abs(y - nativo)).toBeLessThanOrEqual(2); expect(hash).toBe("#projetos");
});

caso("MOT-011", { cat, descricao: "Faixa de serviços do catálogo anda, é decorativa e só cita serviços oficiais", proc: "Ler aria-hidden, animação e itens da faixa", esperado: "aria-hidden=true, animação rodando e itens todos presentes na lista de soluções" }, async ({ page, r }) => {
  await abrir(page, CATALOGO, DESKTOP);
  const f = await page.evaluate(() => { const t = document.querySelector(".ticker"); const itens = [...t.querySelectorAll(".ticker__list:not(.ticker__list--copia) li")].map((l) => l.textContent); const texto = document.getElementById("solucoes").innerText.toLowerCase(); return { aria: t.getAttribute("aria-hidden"), rodando: document.querySelector(".ticker__track").getAnimations().some((a) => a.playState === "running"), fora: itens.filter((i) => !texto.includes(i.toLowerCase().replace(/^placas nfc$/, "produtos nfc").replace(/^domínio e publicação$/, "domínios e publicação").replace(/^plataformas de cadastro$/, "plataformas de cadastro"))), total: itens.length }; });
  r(`aria-hidden ${f.aria}, animando ${f.rodando}, ${f.total} itens; fora da lista de soluções: ${f.fora.join(", ") || "nenhum"}`);
  expect([f.aria, f.rodando]).toEqual(["true", true]); expect(f.fora).toEqual([]);
});

// O WebGL do teste é por software (SwiftShader). O site recusa esse caso de propósito; o sinalizador libera.
const liberar3d = (page) => page.addInitScript(() => { window.MDN_WEBGL_POR_SOFTWARE = true; });

caso("MOT-012", { cat, descricao: "Hero 3D com o monograma MDN carrega no computador e substitui a imagem parada", pre: "Chromium com WebGL por software (SwiftShader) liberado, 1440×900, mouse.", proc: "Abrir a página inicial e esperar o 3D", esperado: "Canvas WebGL no hero, classe hero--3d e imagem de reserva escondida" }, async ({ r }) => {
  const b = await comWebGL();
  try {
    const page = await b.newPage({ viewport: DESKTOP }); await liberar3d(page);
    await page.goto(BASE + HOME, { waitUntil: "load" });
    await page.waitForSelector(".hero--3d", { timeout: 20000 });
    // a imagem some numa transição: espera o fim dela em vez de um tempo fixo
    await page.waitForFunction(() => getComputedStyle(document.querySelector(".hero__poster")).opacity === "0", null, { timeout: 8000 }).catch(() => {});
    const res = await page.evaluate(() => ({ canvas: document.querySelectorAll(".hero__scene canvas").length, imagem: getComputedStyle(document.querySelector(".hero__poster")).opacity }));
    r(`canvas ${res.canvas}, opacidade da imagem de reserva ${res.imagem}`);
    expect(res.canvas).toBe(1); expect(Number(res.imagem)).toBe(0);
  } finally { await b.close(); }
});

caso("MOT-013", { cat, descricao: "Hero 3D só é baixado depois do carregamento da página", pre: "Chromium com WebGL por software liberado, 1440×900.", proc: "Comparar o instante do evento load com o início da requisição de hero3d.min.js", esperado: "Requisição começa depois do load (não atrasa a primeira tela)" }, async ({ r }) => {
  const b = await comWebGL();
  try {
    const page = await b.newPage({ viewport: DESKTOP }); await liberar3d(page);
    await page.goto(BASE + HOME, { waitUntil: "load" });
    await page.waitForSelector(".hero--3d", { timeout: 20000 });
    const t = await page.evaluate(() => ({ load: performance.getEntriesByType("navigation")[0].loadEventEnd, req: performance.getEntriesByType("resource").find((e) => e.name.includes("hero3d"))?.startTime, kb: Math.round((performance.getEntriesByType("resource").find((e) => e.name.includes("hero3d"))?.encodedBodySize || 0) / 1024) }));
    r(`load em ${Math.round(t.load)} ms; hero3d pedido em ${Math.round(t.req)} ms (${t.kb} KB)`);
    expect(t.req).toBeGreaterThan(t.load);
  } finally { await b.close(); }
});

for (const [id, nome, preparar] of [["MOT-014", "sem aceleração de vídeo", async (page) => page.setViewportSize(DESKTOP)], ["MOT-015", "com 'reduzir movimento'", async (page) => { await liberar3d(page); await page.setViewportSize(DESKTOP); await page.emulateMedia({ reducedMotion: "reduce" }); }]]) {
  caso(id, { cat, descricao: `Hero 3D não é baixado ${nome}`, pre: "Chromium com WebGL por software.", proc: `Abrir a página inicial ${nome} e esperar 4 s`, esperado: "Nenhuma requisição de hero3d.min.js e imagem de reserva visível" }, async ({ r }) => {
    const b = await comWebGL();
    try {
      const page = await b.newPage(); await preparar(page);
      const pedidos = []; page.on("request", (q) => q.url().includes("hero3d") && pedidos.push(q.url()));
      await page.goto(BASE + HOME, { waitUntil: "load" }); await page.waitForTimeout(4000);
      const imagem = await page.evaluate(() => ({ o: getComputedStyle(document.querySelector(".hero__poster")).opacity, w: document.querySelector(".hero__poster img").naturalWidth }));
      r(`requisições do 3D: ${pedidos.length}; imagem de reserva com opacidade ${imagem.o} e ${imagem.w} px`);
      expect(pedidos).toEqual([]); expect(Number(imagem.o)).toBe(1); expect(imagem.w).toBeGreaterThan(0);
    } finally { await b.close(); }
  });
}
