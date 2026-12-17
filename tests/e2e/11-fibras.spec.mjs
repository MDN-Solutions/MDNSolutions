import { chromium } from "@playwright/test";
import { caso, expect, abrir, HOME, CATALOGO } from "../helpers.mjs";

// Fibras luminosas do hero (assets/fibras/), fase 1.
// O ambiente de teste não tem placa de vídeo: o WebGL2 roda por software (SwiftShader). Nesse caso, sem
// pedido na URL, as fibras ficam de fora de propósito (FIB-008). Os casos que precisam delas ligadas
// forçam um nível com ?fibras=baixo|medio|alto, como faria uma pessoa testando a página.

const cat = "Fibras luminosas (hero)";
const BASE = process.env.BASE_URL || "http://127.0.0.1:4173";
const DESKTOP = { width: 1440, height: 900 };
const PRE = "Chromium com WebGL2 por software (SwiftShader); servidor local; navegação externa bloqueada.";
const semRede = { proxy: { server: "http://127.0.0.1:9", bypass: "127.0.0.1,localhost" } };
const lancar = () => chromium.launch({ ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}), ...(process.env.PROD_URL ? {} : semRede), args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });

// aviso do próprio Chrome quando a composição da página é feita por software (o quadro do WebGL é copiado
// de volta para a memória): é do ambiente de teste, não do código; os casos registram quantas vezes apareceu
const AVISO_AMBIENTE = /GPU stall due to ReadPixels/;

async function abrirFibras(b, { query = "?fibras=baixo", viewport = DESKTOP, reduzir = false, antes } = {}) {
  const movel = viewport.width < 768;
  const ctx = await b.newContext({ viewport, isMobile: movel, hasTouch: movel, reducedMotion: reduzir ? "reduce" : "no-preference", locale: "pt-BR" });
  await ctx.route((u) => !["127.0.0.1", "localhost"].includes(u.hostname), (route) => route.abort());
  if (antes) await ctx.addInitScript(antes);
  const page = await ctx.newPage();
  const m = { erros: [], avisos: [], ambiente: 0, pedidos: [] };
  page.on("pageerror", (e) => m.erros.push(e.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") m.erros.push(msg.text());
    else if (msg.type() === "warning") AVISO_AMBIENTE.test(msg.text()) ? m.ambiente++ : m.avisos.push(msg.text());
  });
  page.on("request", (q) => m.pedidos.push(new URL(q.url()).pathname));
  await page.goto(BASE + HOME + query, { waitUntil: "load" });
  return { ctx, page, m };
}
const ativas = (page, timeout = 30000) => page.waitForFunction(() => window.__fibras && window.__fibras.estado().ativo, null, { timeout });
const estado = (page) => page.evaluate(() => window.__fibras.estado());
const emRepouso = (page, timeout = 45000) => page.waitForFunction(() => window.__fibras.estado().repouso, null, { timeout, polling: 250 });
const opacidadeIlustracao = (page) => page.evaluate(() => Number(getComputedStyle(document.querySelector(".hero-visual")).opacity));

caso("FIB-001", { cat, descricao: "Camada das fibras é decorativa e só começa depois do carregamento", pre: PRE, proc: "Abrir a página inicial com ?fibras=baixo em 1440×900 e ler a camada e os tempos de carregamento", esperado: "Um canvas fixo atrás do conteúdo (z-index -1), aria-hidden, sem eventos de ponteiro; criado e com o motor pedido depois do load" }, async ({ r }) => {
  const b = await lancar();
  try {
    const { page } = await abrirFibras(b);
    await ativas(page);
    const c = await page.evaluate(() => {
      const cv = document.querySelectorAll(".fibras-camada");
      const cs = getComputedStyle(cv[0]);
      const load = performance.getEntriesByType("navigation")[0].loadEventEnd;
      const motor = performance.getEntriesByType("resource").find((e) => e.name.includes("/assets/fibras/motor.js"));
      return { n: cv.length, aria: cv[0].getAttribute("aria-hidden"), ponteiro: cs.pointerEvents, z: cs.zIndex, pos: cs.position, load: Math.round(load), criada: Math.round(window.__fibras.estado().criadaEm), motor: motor ? Math.round(motor.startTime) : null };
    });
    r(`${c.n} canvas; aria-hidden ${c.aria}; pointer-events ${c.ponteiro}; z-index ${c.z}; ${c.pos}; load ${c.load} ms, motor pedido em ${c.motor} ms, camada criada em ${c.criada} ms`);
    expect([c.n, c.aria, c.ponteiro, c.z, c.pos]).toEqual([1, "true", "none", "-1", "fixed"]);
    expect(c.motor).toBeGreaterThan(c.load);
    expect(c.criada).toBeGreaterThan(c.load);
  } finally { await b.close(); }
});

caso("FIB-002", { cat, descricao: "Textos, botões e links do hero continuam clicáveis por cima das fibras", pre: PRE, proc: "Com as fibras ativas, pegar o elemento no centro de cada botão e link do hero e do menu (elementFromPoint) e sondar uma grade de 48 pontos da tela", esperado: "Cada ponto central cai no próprio botão ou link; a camada nunca é o alvo do clique" }, async ({ r }) => {
  const b = await lancar();
  try {
    const { page } = await abrirFibras(b);
    await ativas(page); await page.waitForTimeout(3200);
    const c = await page.evaluate(() => {
      const alvos = [...document.querySelectorAll(".hero__actions a, .hero__recent a, .header__cta, .header__nav-link, .fibras-controle")];
      const falhas = alvos.filter((el) => { const q = el.getBoundingClientRect(); const hit = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); return !(hit && (hit === el || el.contains(hit))); }).map((el) => el.textContent.trim().slice(0, 30));
      let camada = 0;
      for (let i = 0; i < 8; i++) for (let j = 0; j < 6; j++) { const hit = document.elementFromPoint((i + 0.5) * innerWidth / 8, (j + 0.5) * innerHeight / 6); if (hit && hit.classList.contains("fibras-camada")) camada++; }
      return { total: alvos.length, falhas, camada };
    });
    r(`${c.total} botões e links conferidos; sem acesso: ${c.falhas.join(", ") || "nenhum"}; pontos em que a camada recebeu o clique: ${c.camada}/48`);
    expect(c.total).toBeGreaterThan(8);
    expect(c.falhas).toEqual([]);
    expect(c.camada).toBe(0);
  } finally { await b.close(); }
});

caso("FIB-003", { cat, descricao: "Monograma feito de fibras é o padrão e o hero 3D não é baixado", pre: PRE, proc: "Abrir com ?fibras=baixo em 1440×900, mover o mouse e esperar as fibras", esperado: "html data-monograma=fibras, hero com hero--fibras, ilustração SVG escondida e nenhuma requisição de hero3d.min.js" }, async ({ r }) => {
  const b = await lancar();
  try {
    const { page, m } = await abrirFibras(b);
    await page.mouse.move(900, 300); await ativas(page);
    await page.waitForFunction(() => getComputedStyle(document.querySelector(".hero-visual")).opacity === "0", null, { timeout: 8000 }).catch(() => {});
    const c = await page.evaluate(() => ({ attr: document.documentElement.dataset.monograma, classe: document.querySelector(".hero").classList.contains("hero--fibras"), mono: window.__fibras.estado().monograma }));
    const svg = await opacidadeIlustracao(page);
    const hero3d = m.pedidos.filter((p) => p.includes("hero3d"));
    r(`data-monograma ${c.attr}; hero--fibras ${c.classe}; monograma ${c.mono}; opacidade da ilustração ${svg}; pedidos do hero 3D: ${hero3d.length}`);
    expect([c.attr, c.classe, c.mono, svg]).toEqual(["fibras", true, "fibras", 0]);
    expect(hero3d).toEqual([]);
  } finally { await b.close(); }
});

caso("FIB-004", { cat, descricao: "Alternativa B (?monograma=3d) segue disponível junto com as fibras", pre: PRE, proc: "Abrir com ?fibras=baixo&monograma=3d em 1440×900, mover o mouse e esperar o 3D e as fibras", esperado: "hero3d.min.js baixado, classe hero--3d, sem hero--fibras, fibras ativas com monograma 3d" }, async ({ r }) => {
  const b = await lancar();
  try {
    const { page, m } = await abrirFibras(b, { query: "?fibras=baixo&monograma=3d" });
    await page.mouse.move(900, 300);
    await page.waitForSelector(".hero--3d", { timeout: 20000 }); await ativas(page);
    const c = await page.evaluate(() => ({ fibrasClasse: document.querySelector(".hero").classList.contains("hero--fibras"), mono: window.__fibras.estado().monograma, camada: !!document.querySelector(".fibras-camada") }));
    const hero3d = m.pedidos.filter((p) => p.includes("hero3d")).length;
    r(`pedidos do hero 3D: ${hero3d}; hero--3d sim; hero--fibras ${c.fibrasClasse}; monograma ${c.mono}; camada das fibras ${c.camada}`);
    expect(hero3d).toBeGreaterThan(0);
    expect([c.fibrasClasse, c.mono, c.camada]).toEqual([false, "3d", true]);
  } finally { await b.close(); }
});

caso("FIB-005", { cat, descricao: "Controle 'Pausar efeitos': visível, acessível pelo teclado e lembrado entre visitas", pre: PRE, proc: "Com as fibras ativas, localizar o botão pelo nome, medir, focar com o teclado, acionar com Enter, recarregar e acionar de novo", esperado: "Botão com nome 'Pausar efeitos' dentro da ilustração, 44 px de altura ou mais; Enter pausa (vira 'Retomar efeitos'); a escolha volta depois de recarregar; clicar retoma" }, async ({ r }) => {
  const b = await lancar();
  try {
    const { page } = await abrirFibras(b);
    await ativas(page);
    const botao = page.getByRole("button", { name: "Pausar efeitos" });
    await expect(botao).toBeVisible();
    const caixa = await botao.boundingBox();
    const dentro = await page.evaluate(() => !!document.querySelector(".hero__art .fibras-controle") && document.querySelector(".fibras-controle").type === "button");
    await botao.focus();
    const focado = await page.evaluate(() => document.activeElement.classList.contains("fibras-controle"));
    await page.keyboard.press("Enter");
    const pausado = [await page.locator(".fibras-controle").innerText(), (await estado(page)).modo];
    await page.reload({ waitUntil: "load" }); await ativas(page);
    const depois = [await page.locator(".fibras-controle").innerText(), (await estado(page)).modo];
    await page.getByRole("button", { name: "Retomar efeitos" }).click();
    const retomado = [await page.locator(".fibras-controle").innerText(), (await estado(page)).modo];
    r(`altura ${Math.round(caixa.height)} px, dentro da ilustração ${dentro}, foco pelo teclado ${focado}; Enter → ${pausado.join(" / ")}; recarregada → ${depois.join(" / ")}; clique → ${retomado.join(" / ")}`);
    expect(caixa.height).toBeGreaterThanOrEqual(44);
    expect([dentro, focado]).toEqual([true, true]);
    expect(pausado).toEqual(["Retomar efeitos", "estatico"]);
    expect(depois).toEqual(["Retomar efeitos", "estatico"]);
    expect(retomado).toEqual(["Pausar efeitos", "animado"]);
  } finally { await b.close(); }
});

caso("FIB-006", { cat, descricao: "Com 'reduzir movimento' as fibras começam paradas e o botão liga o movimento", pre: PRE + " prefers-reduced-motion: reduce.", proc: "Abrir com ?fibras=baixo e reduzir movimento, contar quadros por 2 s, acionar 'Ativar efeitos' e contar de novo; acionar outra vez", esperado: "Começa em modo estático, sem quadros novos; o botão liga a animação (quadros aumentam) e depois pausa de novo, independente da preferência" }, async ({ r }) => {
  const b = await lancar();
  try {
    const { page } = await abrirFibras(b, { reduzir: true });
    await ativas(page);
    const e1 = await estado(page); await page.waitForTimeout(2000); const e2 = await estado(page);
    const rotulo1 = await page.locator(".fibras-controle").innerText();
    await page.locator(".fibras-controle").click(); await page.waitForTimeout(2500);
    const e3 = await estado(page);
    await page.locator(".fibras-controle").click();
    const e4 = await estado(page); const rotulo2 = await page.locator(".fibras-controle").innerText();
    r(`início: ${e1.modo}, ${e1.quadros} → ${e2.quadros} quadros em 2 s, botão '${rotulo1}'; depois do clique: ${e3.modo}, ${e3.quadros} quadros; segundo clique: ${e4.modo}, botão '${rotulo2}'`);
    expect([e1.modo, e2.quadros - e1.quadros, rotulo1]).toEqual(["estatico", 0, "Ativar efeitos"]);
    expect(e3.modo).toBe("animado"); expect(e3.quadros).toBeGreaterThan(e2.quadros);
    expect([e4.modo, rotulo2]).toEqual(["estatico", "Retomar efeitos"]);
  } finally { await b.close(); }
});

caso("FIB-007", { cat, descricao: "Sem WebGL2 o hero mantém a ilustração original, sem erros", pre: PRE + " WebGL2RenderingContext removido antes da página carregar.", proc: "Abrir com ?fibras=alto num navegador sem WebGL2 e esperar 4 s", esperado: "Nenhuma camada nem controle, ilustração SVG visível, motivo 'sem-webgl2', motor não baixado e console sem erros" }, async ({ r }) => {
  const b = await lancar();
  try {
    const { page, m } = await abrirFibras(b, { query: "?fibras=alto", antes: () => { delete window.WebGL2RenderingContext; } });
    await page.waitForTimeout(4000);
    const c = await page.evaluate(() => ({ camada: document.querySelectorAll(".fibras-camada, .fibras-controle").length, motivo: window.__fibras.estado().motivo, ativas: document.documentElement.classList.contains("fibras-ativas") }));
    const svg = await opacidadeIlustracao(page);
    const motor = m.pedidos.filter((p) => p.includes("/assets/fibras/motor.js")).length;
    r(`camada/controle: ${c.camada}; motivo ${c.motivo}; fibras-ativas ${c.ativas}; opacidade da ilustração ${svg}; motor baixado ${motor}x; erros: ${m.erros.join(" | ") || "nenhum"}`);
    expect([c.camada, c.motivo, c.ativas, svg, motor]).toEqual([0, "sem-webgl2", false, 1, 0]);
    expect(m.erros).toEqual([]);
  } finally { await b.close(); }
});

caso("FIB-008", { cat, descricao: "WebGL só por software: as fibras ficam de fora e o motor nem é baixado", pre: PRE, proc: "Abrir a página inicial sem parâmetros (o renderizador é o SwiftShader) e esperar 4 s", esperado: "Motivo 'renderizacao-por-software', nenhuma camada, ilustração SVG visível e só o index.js das fibras pedido" }, async ({ r }) => {
  const b = await lancar();
  try {
    const { page, m } = await abrirFibras(b, { query: "" });
    await page.waitForTimeout(4000);
    const e = await estado(page);
    const camada = await page.locator(".fibras-camada").count();
    const svg = await opacidadeIlustracao(page);
    const arquivos = [...new Set(m.pedidos.filter((p) => p.startsWith("/assets/fibras/")))];
    r(`motivo ${e.motivo} (${e.renderer.slice(0, 60)}); camadas ${camada}; opacidade da ilustração ${svg}; arquivos das fibras pedidos: ${arquivos.join(", ")}`);
    expect([e.ativo, e.motivo, camada, svg]).toEqual([false, "renderizacao-por-software", 0, 1]);
    expect(arquivos).toEqual(["/assets/fibras/index.js"]);
  } finally { await b.close(); }
});

caso("FIB-009", { cat, descricao: "Depois da abertura as fibras param de desenhar e voltam com a rolagem", pre: PRE, proc: "Abrir com ?fibras=baixo em 1280×720, esperar o repouso, contar quadros por 1,5 s, rolar 300 px com a roda do mouse, contar de novo e esperar o novo repouso", esperado: "Em repouso nenhum quadro novo; a rolagem desenha quadros; depois volta a parar" }, async ({ r }) => {
  const b = await lancar();
  try {
    const { page } = await abrirFibras(b, { viewport: { width: 1280, height: 720 } });
    await ativas(page); await emRepouso(page);
    const q1 = (await estado(page)).quadros; await page.waitForTimeout(1500); const q2 = (await estado(page)).quadros;
    await page.mouse.move(640, 600); await page.mouse.wheel(0, 300); await page.waitForTimeout(900);
    const q3 = (await estado(page)).quadros;
    await emRepouso(page);
    const q4 = (await estado(page)).quadros; await page.waitForTimeout(1500); const q5 = (await estado(page)).quadros;
    r(`em repouso: ${q1} → ${q2}; depois da rolagem: ${q3}; novo repouso: ${q4} → ${q5}`);
    expect(q2).toBe(q1); expect(q3).toBeGreaterThan(q2); expect(q5).toBe(q4);
  } finally { await b.close(); }
});

caso("FIB-010", { cat, descricao: "Com a aba escondida o desenho é suspenso e volta ao mostrar a aba", pre: PRE + " visibilidade da aba simulada (document.hidden + evento visibilitychange).", proc: "Com as fibras ativas, esconder a aba, rolar e contar quadros por 1 s; mostrar a aba de novo", esperado: "Nenhum quadro com a aba escondida; quadros voltam ao mostrar" }, async ({ r }) => {
  const b = await lancar();
  try {
    const { page } = await abrirFibras(b);
    await ativas(page);
    const vis = (oculto) => page.evaluate((o) => { Object.defineProperty(document, "hidden", { configurable: true, get: () => o }); Object.defineProperty(document, "visibilityState", { configurable: true, get: () => (o ? "hidden" : "visible") }); document.dispatchEvent(new Event("visibilitychange")); }, oculto);
    await vis(true);
    const q1 = (await estado(page)).quadros;
    await page.evaluate(() => window.scrollBy(0, 200)); await page.waitForTimeout(1000);
    const q2 = (await estado(page)).quadros;
    await vis(false); await page.evaluate(() => window.scrollBy(0, -100)); await page.waitForTimeout(1200);
    const q3 = (await estado(page)).quadros;
    r(`aba escondida: ${q1} → ${q2} quadros; aba visível de novo: ${q3}`);
    expect(q2).toBe(q1); expect(q3).toBeGreaterThan(q2);
  } finally { await b.close(); }
});

caso("FIB-011", { cat, descricao: "Catálogo não carrega nada das fibras", proc: "Abrir /catalogo/ em 1440×900, esperar 3 s e listar recursos", esperado: "Nenhum arquivo de /assets/fibras/, nenhuma camada e window.__fibras indefinido" }, async ({ page, r }) => {
  await abrir(page, CATALOGO, DESKTOP); await page.waitForTimeout(3000);
  const c = await page.evaluate(() => ({ arquivos: performance.getEntriesByType("resource").filter((e) => e.name.includes("/assets/fibras/")).length, camada: !!document.querySelector(".fibras-camada"), api: typeof window.__fibras }));
  r(`arquivos das fibras: ${c.arquivos}; camada ${c.camada}; window.__fibras ${c.api}`);
  expect(c).toEqual({ arquivos: 0, camada: false, api: "undefined" });
});

caso("FIB-012", { cat, descricao: "Sem rolagem lateral com as fibras ativas (320, 390 e 1440 px)", pre: PRE, proc: "Abrir com ?fibras=baixo em 320×568, 390×844 e 1440×900 e comparar scrollWidth com clientWidth", esperado: "scrollWidth menor ou igual a clientWidth nas três larguras" }, async ({ r }) => {
  const b = await lancar();
  try {
    const res = [];
    for (const vp of [{ width: 320, height: 568 }, { width: 390, height: 844 }, DESKTOP]) {
      const { ctx, page } = await abrirFibras(b, { viewport: vp });
      await ativas(page);
      res.push(await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]));
      await ctx.close();
    }
    r(res.map((x, i) => `${["320", "390", "1440"][i]}: ${x[0]}/${x[1]}`).join("; "));
    for (const [s, c] of res) expect(s).toBeLessThanOrEqual(c);
  } finally { await b.close(); }
});

caso("FIB-013", { cat, descricao: "Console sem erros nem exceções com as fibras ativas, do topo ao fim da página", pre: PRE, proc: "Abrir com ?fibras=baixo em 390×844, percorrer a página inteira e voltar ao topo", esperado: "Nenhum erro, exceção ou aviso do site (o aviso de cópia de quadro da composição por software do ambiente é contado à parte)" }, async ({ r }) => {
  const b = await lancar();
  try {
    const { page, m } = await abrirFibras(b, { viewport: { width: 390, height: 844 } });
    await ativas(page);
    await page.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += 500) { window.scrollTo(0, y); await new Promise((ok) => setTimeout(ok, 60)); } window.scrollTo(0, 0); });
    await page.waitForTimeout(1500);
    r(`erros/exceções: ${m.erros.join(" | ") || "nenhum"}; avisos: ${m.avisos.join(" | ") || "nenhum"}; aviso do ambiente (GPU stall due to ReadPixels): ${m.ambiente}x`);
    expect(m.erros).toEqual([]); expect(m.avisos).toEqual([]);
  } finally { await b.close(); }
});

caso("FIB-014", { cat, descricao: "Nível de qualidade escolhido pela URL e trocado em tempo real", pre: PRE, proc: "Abrir com ?fibras=medio, ler o nível, trocar para baixo por window.__fibras.nivel e contar quadros", esperado: "Nível 'medio' pedido pela URL; depois 'baixo', com quadro novo desenhado" }, async ({ r }) => {
  const b = await lancar();
  try {
    const { page } = await abrirFibras(b, { query: "?fibras=medio" });
    await ativas(page);
    const e1 = await estado(page);
    await page.evaluate(() => window.__fibras.nivel("baixo")); await page.waitForTimeout(800);
    const e2 = await estado(page);
    r(`início: ${e1.nivel} (${e1.motivo}), ${e1.quadros} quadros; depois: ${e2.nivel}, ${e2.quadros} quadros`);
    expect([e1.nivel, e1.motivo, e2.nivel]).toEqual(["medio", "pedido-pela-url", "baixo"]);
    expect(e2.quadros).toBeGreaterThan(e1.quadros);
  } finally { await b.close(); }
});

caso("FIB-015", { cat, descricao: "A camada some quando o hero sai da tela e volta ao subir", pre: PRE, proc: "Com as fibras ativas em 1440×900, rolar até Projetos, esperar, ler o estado; voltar ao topo", esperado: "Longe do hero: visivel=false e canvas com visibility hidden; no topo: visivel=true" }, async ({ r }) => {
  const b = await lancar();
  try {
    const { page } = await abrirFibras(b);
    await ativas(page);
    await page.evaluate(() => window.scrollTo({ top: document.getElementById("projetos").offsetTop + 1600, behavior: "instant" })); await page.waitForTimeout(2500);
    const longe = await page.evaluate(() => [window.__fibras.estado().visivel, getComputedStyle(document.querySelector(".fibras-camada")).visibility]);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" })); await page.waitForTimeout(2500);
    const topo = await page.evaluate(() => [window.__fibras.estado().visivel, getComputedStyle(document.querySelector(".fibras-camada")).visibility]);
    r(`longe do hero: ${longe.join(", ")}; no topo: ${topo.join(", ")}`);
    expect(longe).toEqual([false, "hidden"]); expect(topo).toEqual([true, "visible"]);
  } finally { await b.close(); }
});

caso("FIB-016", { cat, descricao: "As fibras leem o motor de cenas sem criar outra rolagem", proc: "Na página inicial em 1440×900, ler window.MDNScenes, assinar avisos e rolar 300 px", esperado: "Modo 'pin'; read('hero') com e, q, x numéricos e pinned=true; read de cena inexistente = null; avisos recebidos durante a rolagem; só um sistema de rolagem suave (Lenis)" }, async ({ page, r }) => {
  await abrir(page, HOME, DESKTOP); await page.waitForTimeout(800);
  const c = await page.evaluate(async () => {
    const s = window.MDNScenes; let avisos = 0;
    const sair = s.subscribe(() => avisos++);
    const h = s.read("hero");
    window.scrollTo(0, 300); await new Promise((ok) => setTimeout(ok, 700)); sair();
    return { modo: s.mode, h, nada: s.read("nao-existe"), avisos, lenis: document.querySelectorAll("html.lenis").length };
  });
  r(`modo ${c.modo}; hero ${JSON.stringify(c.h)}; inexistente ${c.nada}; avisos ${c.avisos}; Lenis ${c.lenis}`);
  expect(c.modo).toBe("pin"); expect(c.h.pinned).toBe(true);
  for (const k of ["e", "q", "x"]) expect(typeof c.h[k]).toBe("number");
  expect(c.nada).toBeNull(); expect(c.avisos).toBeGreaterThan(0); expect(c.lenis).toBe(1);
});

caso("FIB-017", { cat, descricao: "Perda do contexto WebGL devolve a ilustração original, sem erros", pre: PRE, proc: "Com as fibras ativas, provocar a perda do contexto (WEBGL_lose_context) e esperar 1,5 s", esperado: "Camada e controle removidos, ilustração SVG visível de novo, motivo 'contexto-perdido' e console sem erros" }, async ({ r }) => {
  const b = await lancar();
  try {
    const { page, m } = await abrirFibras(b);
    await ativas(page); await page.waitForTimeout(1000);
    await page.evaluate(() => document.querySelector(".fibras-camada").getContext("webgl2").getExtension("WEBGL_lose_context").loseContext());
    await page.waitForTimeout(1500);
    const c = await page.evaluate(() => ({ restos: document.querySelectorAll(".fibras-camada, .fibras-controle").length, motivo: window.__fibras.estado().motivo, classe: document.querySelector(".hero").classList.contains("hero--fibras") }));
    const svg = await opacidadeIlustracao(page);
    r(`restos ${c.restos}; motivo ${c.motivo}; hero--fibras ${c.classe}; opacidade da ilustração ${svg}; erros: ${m.erros.join(" | ") || "nenhum"}; avisos: ${m.avisos.join(" | ") || "nenhum"}`);
    expect([c.restos, c.motivo, c.classe, svg]).toEqual([0, "contexto-perdido", false, 1]);
    expect(m.erros).toEqual([]); expect(m.avisos).toEqual([]);
  } finally { await b.close(); }
});
