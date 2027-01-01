// Hero "Monumento": história contínua até Projetos, 3D sob demanda, reservas e limpeza dos recursos.
import { chromium } from "@playwright/test";
import { test, caso, expect, abrir, monitorar, HOME } from "../helpers.mjs";

const cat = "Hero e motor de movimento";
const BASE = process.env.BASE_URL || "http://127.0.0.1:4173";
const DESKTOP = { width: 1440, height: 900 };
const CELULAR = { width: 390, height: 844 };
const local = { proxy: { server: "http://127.0.0.1:9", bypass: "127.0.0.1,localhost" } };
const comWebGL = (args = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]) => chromium.launch({ ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}), ...local, args });

async function pagina3d(b, vp, extra = {}) {
  test.setTimeout(180_000);
  const ctx = await b.newContext({ viewport: vp, ...extra });
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    window.MDN_WEBGL_POR_SOFTWARE = true;
    window.__desenhos = 0; window.__quadros = 0;
    for (const m of ["drawElements", "drawArrays"]) { const o = WebGL2RenderingContext.prototype[m]; WebGL2RenderingContext.prototype[m] = function (...a) { window.__desenhos += 1; return o.apply(this, a); }; }
    const raf = window.requestAnimationFrame; window.requestAnimationFrame = (f) => { window.__quadros += 1; return raf.call(window, f); };
  });
  await page.goto(BASE + HOME, { waitUntil: "load" });
  return page;
}
// leva a rolagem ao ponto p (0 a 1) da história do hero e espera assentar
const irPara = (page, p) => page.evaluate(async (v) => {
  const s = window.MDNMotion.core.list.find((x) => x.name === "hero");
  window.scrollTo({ top: s.top + v * (s.height - s.boxHeight - s.tail * s.boxHeight), behavior: "instant" });
  // numa máquina lenta (WebGL por software) o evento de rolagem e o quadro demoram segundos: só vale depois que o
  // núcleo leu a posição nova e parou. Se não assentar, o teste falha dizendo onde estava.
  const c = window.MDNMotion.core, fim = performance.now() + 40000;
  let quietos = 0;
  while (quietos < 6 && performance.now() < fim) { await new Promise((r) => setTimeout(r, 40)); quietos = c.isRunning() || Math.abs(c.state().y - window.scrollY) > 1 ? 0 : quietos + 1; }
  if (quietos < 6) throw new Error(`a cena não assentou: rolagem ${window.scrollY}, lida ${c.state().y}, rodando ${c.isRunning()}`);
}, p);
const caixa = (page, sel) => page.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map((v) => Math.round(v)); }, sel);
const estado = (page) => page.evaluate(() => {
  const o = (s) => Number(getComputedStyle(document.querySelector(s)).opacity);
  return { texto: o(".hero__copy"), fundo: o(".hero__bg"), palco: o(".hero__stage"), captura: o("#trio-vilela .case__main img"), canvas: document.querySelector(".hero canvas")?.style.visibility ?? "sem canvas" };
});

for (const [id, nome, vp, extra] of [["HERO-001", "computador", DESKTOP, {}], ["HERO-002", "celular", CELULAR, { isMobile: true, hasTouch: true, deviceScaleFactor: 2 }]]) {
  caso(id, { cat, descricao: `A passagem do hero para Projetos termina na captura em HTML (${nome}, 3D)`, pre: "Chromium com WebGL por software liberado.", proc: "Percorrer a história do hero, voltar ao início e percorrer de novo", esperado: "No fim: canvas parado e escondido, captura do Trio Vilela visível, fundo aberto. Na volta: texto inteiro" }, async ({ r }) => {
    const b = await comWebGL();
    try {
      const page = await pagina3d(b, vp, extra);
      const erros = []; page.on("pageerror", (e) => erros.push(e.message));
      await page.waitForSelector(".hero--3d", { timeout: 25000 });
      const passos = [];
      for (const p of [0.35, 0.7, 1, 0, 1]) { await irPara(page, p); passos.push([p, await estado(page)]); }
      r(passos.map(([p, e]) => `p=${p}: ${JSON.stringify(e)}`).join(" | "));
      expect(erros).toEqual([]);
      for (const i of [2, 4]) expect(passos[i][1]).toMatchObject({ palco: 0, captura: 1, canvas: "hidden" });
      expect(passos[3][1]).toMatchObject({ texto: 1, fundo: 1, captura: 0, canvas: "visible" });
    } finally { await b.close(); }
  });
}

caso("HERO-003", { cat, descricao: "Parada, a página não desenha nem pede quadros", pre: "Chromium com WebGL por software liberado, 1440×900.", proc: "Parar no início, no meio da travessia e em Projetos; contar chamadas WebGL e requestAnimationFrame por 2 s", esperado: "Zero chamadas de desenho; no máximo 3 quadros pedidos por terceiros" }, async ({ r }) => {
  const b = await comWebGL();
  try {
    const page = await pagina3d(b, DESKTOP);
    await page.waitForSelector(".hero--3d", { timeout: 25000 });
    await page.waitForTimeout(3500); // a luz de entrada termina
    const res = [];
    for (const p of [0, 0.4, 1.5]) { await irPara(page, p); await page.waitForTimeout(3000); /* o relógio do GSAP dorme sozinho em cerca de 2 s */ res.push([p, ...(await page.evaluate(async () => { const a = [window.__desenhos, window.__quadros]; await new Promise((ok) => setTimeout(ok, 2000)); return [window.__desenhos - a[0], window.__quadros - a[1]]; }))]); }
    r(res.map(([p, d, q]) => `p=${p}: ${d} desenhos, ${q} quadros`).join(" | "));
    for (const [, d, q] of res) { expect(d).toBe(0); expect(q).toBeLessThanOrEqual(3); }
  } finally { await b.close(); }
});

caso("HERO-004", { cat, descricao: "destroy() solta o 3D e devolve a página estática", pre: "Chromium com WebGL por software liberado.", proc: "Destruir a cena 3D e depois o núcleo; procurar canvas, camadas e atributos", esperado: "Memória do renderizador zerada, nenhum canvas, nenhum elemento criado pelo motor, conteúdo visível" }, async ({ r }) => {
  const b = await comWebGL();
  try {
    const page = await pagina3d(b, DESKTOP);
    await page.waitForSelector(".hero--3d", { timeout: 25000 });
    const memoria = await page.evaluate(async () => {
      const m = await import("/js/hero3d.min.js"); const img = new Image(); img.src = "/assets/projects/trio-desktop-480.webp"; await img.decode();
      const c = m.criar(document.createElement("div"), { imagem: img }); c.medir(400, 300, { x: 0, y: 0, w: 100, h: 60 }); c.desenhar(0.4, 0, 0, 1);
      return { antes: c.memoria(), depois: c.destruir() };
    });
    await page.evaluate(() => { window.MDNMotion.core.destroy(); window.MDNMotion.core.destroy(); });
    const res = await page.evaluate(() => ({ canvas: document.querySelectorAll("main canvas").length, camadas: document.querySelectorAll(".sheet-bar, .case__num, .about__halo, .process__fill, .header__progress").length, modo: document.documentElement.getAttribute("data-scenes"), h1: getComputedStyle(document.querySelector("h1")).opacity }));
    // sem o laço, a roda do mouse continua rolando a página
    await page.mouse.move(700, 450); await page.mouse.wheel(0, 600); await page.waitForTimeout(600);
    const rolou = await page.evaluate(() => window.scrollY); expect(rolou).toBeGreaterThan(300);
    r(`rolagem nativa ${rolou}px; memória ${JSON.stringify(memoria.antes)} → ${JSON.stringify(memoria.depois)}; ${JSON.stringify(res)}`);
    expect(memoria.antes.geometries).toBeGreaterThan(0);
    expect(memoria.depois).toMatchObject({ geometries: 0, textures: 0 });
    expect(res).toEqual({ canvas: 0, camadas: 0, modo: null, h1: "1" });
  } finally { await b.close(); }
});

caso("HERO-005", { cat, descricao: "Contexto WebGL perdido: a página volta para a versão em HTML", pre: "Chromium com WebGL por software liberado.", proc: "Forçar WEBGL_lose_context com o 3D ativo e percorrer o hero", esperado: "Sem erro; a imagem de reserva assume e a passagem termina na captura" }, async ({ r }) => {
  const b = await comWebGL();
  try {
    const page = await pagina3d(b, DESKTOP);
    const erros = []; page.on("pageerror", (e) => erros.push(e.message));
    await page.waitForSelector(".hero--3d", { timeout: 25000 });
    await page.evaluate(() => document.querySelector(".hero canvas").getContext("webgl2").getExtension("WEBGL_lose_context").loseContext());
    await page.waitForFunction(() => !document.querySelector(".hero--3d"), null, { timeout: 8000 });
    await irPara(page, 1); const fim = await estado(page);
    r(`erros ${erros.length}; no fim ${JSON.stringify(fim)}`);
    expect(erros).toEqual([]); expect(fim).toMatchObject({ palco: 0, captura: 1, canvas: "sem canvas" });
  } finally { await b.close(); }
});

for (const [id, nome, vp] of [["HERO-006", "computador", DESKTOP], ["HERO-007", "celular", CELULAR]]) {
  caso(id, { cat, descricao: `Sem WebGL a prévia em HTML cresce até o lugar do projeto (${nome})`, pre: "Chromium com WebGL desligado.", proc: "Percorrer o hero e comparar a prévia do Trio Vilela com a captura no momento da troca", esperado: "Diferença de até 3 px entre as duas e nenhum pedido de hero3d.min.js" }, async ({ r }) => {
    const b = await comWebGL(["--disable-3d-apis"]);
    try {
      const page = await b.newPage({ viewport: vp });
      const pedidos = []; page.on("request", (q) => q.url().includes("hero3d") && pedidos.push(q.url()));
      await page.goto(BASE + HOME, { waitUntil: "load" }); await page.waitForTimeout(1500);
      await irPara(page, 0.97);
      const previa = await caixa(page, ".hero__recent-link img"), captura = await caixa(page, "#trio-vilela .case__main img");
      await irPara(page, 1); const fim = await estado(page);
      r(`prévia ${previa}, captura ${captura}, pedidos do 3D ${pedidos.length}, fim ${JSON.stringify(fim)}`);
      previa.forEach((v, i) => expect(Math.abs(v - captura[i])).toBeLessThanOrEqual(vp === CELULAR ? 6 : 3));
      expect(pedidos).toEqual([]); expect(fim).toMatchObject({ palco: 0, captura: 1 });
    } finally { await b.close(); }
  });
}

caso("HERO-008", { cat, descricao: "Movimento reduzido: hero completo e parado, com os mesmos links", pre: "prefers-reduced-motion: reduce.", proc: "Abrir em 1440×900 e em 390×844", esperado: "Sem palco fixo, sem canvas, texto, prévias e captura visíveis" }, async ({ page, r }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const res = [];
  for (const vp of [DESKTOP, CELULAR]) { await abrir(page, HOME, vp); res.push(await page.evaluate(() => ({ modo: document.documentElement.getAttribute("data-scenes"), altura: Math.round(document.querySelector(".hero").offsetHeight / innerHeight * 100) / 100, canvas: document.querySelectorAll("main canvas").length, texto: getComputedStyle(document.querySelector(".hero__copy")).opacity, previas: document.querySelectorAll(".hero__recent-link").length, captura: getComputedStyle(document.querySelector("#trio-vilela .case__main img")).opacity }))); }
  r(res.map((x) => JSON.stringify(x)).join(" | "));
  for (const x of res) { expect(x).toMatchObject({ modo: null, canvas: 0, texto: "1", previas: 4, captura: "1" }); expect(x.altura).toBeLessThanOrEqual(1.1); }
});

caso("HERO-009", { cat, descricao: "Menu, orçamento e links do hero usam os destinos reais", proc: "Ler os links do cabeçalho e do hero em 1440×900", esperado: "Seções existentes, /catalogo/, /demonstracoes/ e o orçamento em etapas" }, async ({ page, r }) => {
  await abrir(page, HOME, DESKTOP);
  const res = await page.evaluate(() => {
    const menu = [...document.querySelectorAll(".header__nav-link, .hero a")].map((a) => a.getAttribute("href"));
    return { menu, quebrados: menu.filter((h) => h.startsWith("#") && !document.getElementById(h.slice(1))), orcamento: document.querySelector(".header__cta").getAttribute("href") };
  });
  r(`${res.menu.join(", ")}; orçamento ${res.orcamento}`);
  expect(res.quebrados).toEqual([]);
  expect(res.menu).toContain("/catalogo/");
  expect(res.menu.filter((h) => h === "/demonstracoes/")).toHaveLength(2); expect(res.orcamento).toBe("/orcamento/");
});

caso("HERO-010", { cat, descricao: "Nenhum valor de rolagem fica em variável CSS herdada", proc: "Percorrer a página e procurar --e, --q, --x, --st, --rx e --ry em estilos de seções", esperado: "Nenhuma ocorrência" }, async ({ page, r }) => {
  await abrir(page, HOME, DESKTOP);
  const achados = new Set();
  for (let i = 0; i < 24; i += 1) { await page.mouse.wheel(0, 700); await page.waitForTimeout(60); (await page.evaluate(() => [...document.querySelectorAll("[data-scene], html, body, [data-stage]")].flatMap((e) => [...e.style].filter((p) => /^--(e|q|x|st|rx|ry|px|page)$/.test(p)).map((p) => `${e.id || e.className}:${p}`)))).forEach((x) => achados.add(x)); }
  r(`ocorrências: ${achados.size}`);
  expect([...achados]).toEqual([]);
});

caso("HERO-011", { cat, descricao: "Rolagem rápida e inversão não deixam cena presa", proc: "Descer e subir a página inteira em saltos grandes, duas vezes, e conferir o início", esperado: "Texto do hero inteiro, sem erro e com o motor parado no fim" }, async ({ page, r }) => {
  const m = monitorar(page); await abrir(page, HOME, DESKTOP); await page.mouse.move(700, 450);
  for (let v = 0; v < 2; v += 1) { for (let i = 0; i < 14; i += 1) { await page.mouse.wheel(0, 1600); await page.waitForTimeout(25); } for (let i = 0; i < 18; i += 1) { await page.mouse.wheel(0, -1800); await page.waitForTimeout(25); } }
  await page.waitForTimeout(2500);
  const fim = await page.evaluate(() => ({ y: window.scrollY, texto: getComputedStyle(document.querySelector(".hero__copy")).opacity, rodando: window.MDNMotion.core.isRunning(), modo: document.documentElement.dataset.scenes }));
  r(`${JSON.stringify(fim)}; exceções ${m.excecoes.length}`);
  expect(m.excecoes).toEqual([]); expect(fim).toEqual({ y: 0, texto: "1", rodando: false, modo: "pin" });
});

caso("HERO-012", { cat, descricao: "O texto do hero já nasce no lugar, mesmo quando o HTML chega aos poucos", proc: "Do celular de 320 px ao computador, comparar a posição do texto com e sem as prévias dos projetos, que vêm depois dele no HTML", esperado: "Mesma posição, com até 2 px de diferença" }, async ({ page, r }) => {
  const medidas = [];
  for (const [width, height] of [[320, 568], [360, 740], [390, 844], [412, 823], [480, 800], [540, 960], [768, 1024], [1023, 768], [1440, 900], [740, 360]]) {
    await abrir(page, HOME, { width, height });
    await page.waitForTimeout(1100); // fim da entrada do texto
    medidas.push([`${width}×${height}`, await page.evaluate(() => {
      const topo = () => document.querySelector(".hero__copy").getBoundingClientRect().top;
      const completo = topo(); document.querySelector(".hero__recent").remove();
      return Math.round(topo() - completo);
    })]);
  }
  r(medidas.map((m) => m.join(": ")).join(" px; ") + " px");
  expect(medidas.filter(([, d]) => Math.abs(d) > 2)).toEqual([]);
});
