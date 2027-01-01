// As verificações gerais do site (tela, acessibilidade, SEO, resiliência) aplicadas às páginas que não são a inicial nem o catálogo.
import AxeBuilder from "@axe-core/playwright";
import { caso, expect, abrir, larguras, conteudoCortado, monitorar, semMovimento, textoSumido, NOVAS } from "../helpers.mjs";

const CELULAR = { width: 390, height: 844 };
const DESKTOP = { width: 1440, height: 900 };
const TELAS = [[320, 568], [360, 740], [390, 844], [430, 932], [768, 1024], [844, 390], [1024, 768], [1280, 800], [1440, 900], [1920, 1080]];
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const axe = async (page) => {
  const res = await new AxeBuilder({ page }).withTags(TAGS).analyze(), ruins = textoSumido(res);
  for (const v of res.violations) {
    const nos = [];
    for (const alvo of v.nodes.map((n) => n.target.join(" "))) {
      // um botão cortado pela rolagem de dentro do exemplo parece pequeno: traz para o meio e mede só ele de novo
      if (v.id === "target-size") { await page.locator(alvo).first().evaluate((e) => e.scrollIntoView({ block: "center" })); if (!(await new AxeBuilder({ page }).include(alvo).withRules(["target-size"]).analyze()).violations.length) continue; }
      nos.push(alvo);
    }
    if (nos.length) ruins.push(`${v.id} (${nos.length}: ${nos.slice(0, 2).join("; ")})`);
  }
  return ruins;
};
const ligada = async (page, pg) => {
  if (pg.path === "/demonstracoes/") await page.waitForSelector("[data-bancada][data-pronta]");
  else if (pg.path === "/orcamento/") { await page.waitForSelector("dialog.orc[open]"); await page.keyboard.press("Escape"); await page.waitForFunction(() => !document.documentElement.classList.contains("orc-aberto")); } // as etapas têm os próprios casos: aqui é a página atrás delas
  else await page.waitForTimeout(150);
};
// quem chega depois das duas primeiras vem no fim: os números dos casos antigos não mudam
const [demonstracoes, duvidas, ...depois] = NOVAS;
let n = 0; const id = () => `PAG-${String((n += 1)).padStart(3, "0")}`;

// ---------- Tela ----------
const telas = (pg) => TELAS.forEach(([width, height]) => {
  caso(id(), { cat: "Responsividade", descricao: `${pg.nome} em ${width}×${height}: nada passa das bordas`, proc: `Percorrer ${pg.path} de cima a baixo, uma tela por vez`, esperado: "Sem rolagem lateral e sem texto, imagem ou botão cortado" }, async ({ page, r }) => {
    await abrir(page, pg.path, { width, height }); await ligada(page, pg); const cortados = new Set(), alto = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < alto; y += Math.round(height * 0.9)) { await page.evaluate((t) => window.scrollTo({ top: t, behavior: "instant" }), y); await page.waitForTimeout(90); for (const x of await conteudoCortado(page, { soNaTela: true, permitidos: ["[data-rolo]"] })) cortados.add(x); }
    const l = await larguras(page); r(`largura ${l.scroll}/${l.cliente}; altura ${alto}; cortados: ${[...cortados].slice(0, 5).join(" | ") || "nenhum"}`);
    expect(l.scroll).toBeLessThanOrEqual(l.cliente); expect([...cortados]).toEqual([]);
  });
});
[demonstracoes, duvidas].forEach(telas);

// ---------- Acessibilidade ----------
const clicar = (page, s) => page.locator(s).first().evaluate((e) => e.click());
const ESTADOS = [
  ["Demonstrações, site", "/demonstracoes/", async () => {}],
  ["Demonstrações, site escuro em cartaz", "/demonstracoes/", async (p) => { await clicar(p, "input[name=tema][value=escuro]"); await clicar(p, "input[name=layout][value=cartaz]"); }],
  ["Demonstrações, site em âmbar e vitrine", "/demonstracoes/", async (p) => { await clicar(p, "input[name=cor][value=ambar]"); await clicar(p, "input[name=layout][value=vitrine]"); }],
  ["Demonstrações, catálogo com pedido e erro", "/demonstracoes/", async (p) => { await clicar(p, "#aba-catalogo"); await p.waitForSelector(".ex-loja"); await clicar(p, "[data-mais]"); if (await p.locator(".ex-barra").isVisible()) await clicar(p, ".ex-barra"); await clicar(p, ".ex-pedido [type=submit]"); }],
  ["Demonstrações, agenda com horário escolhido", "/demonstracoes/", async (p) => { await clicar(p, "#aba-agenda"); await p.waitForSelector(".ex-agenda"); await clicar(p, ".ex-hora input:not(:disabled)"); }],
  ["Demonstrações, comprovante da agenda", "/demonstracoes/", async (p) => { await clicar(p, "#aba-agenda"); await p.waitForSelector(".ex-agenda"); await clicar(p, ".ex-hora input:not(:disabled)"); await p.fill(".ex-resumo [name=nome]", "Ana"); await clicar(p, ".ex-resumo [type=submit]"); }],
  ["Demonstrações, painel", "/demonstracoes/", async (p) => { await clicar(p, "#aba-painel"); await p.waitForSelector(".ex-painel"); }],
  ["Demonstrações, painel escuro no caixa", "/demonstracoes/", async (p) => { await clicar(p, "input[name=tema][value=escuro]"); await clicar(p, "#aba-painel"); await p.waitForSelector(".ex-painel"); await clicar(p, "[data-vista=caixa]"); await clicar(p, ".ex-ficha [type=submit]"); }],
  ["Dúvidas, todas abertas", "/duvidas/", async (p) => { await p.evaluate(() => document.querySelectorAll("details").forEach((d) => { d.open = true; })); }],
  ["Orçamento, negócio", "/duvidas/", async (p) => { await clicar(p, ".falta [data-orcamento]"); await p.waitForSelector("dialog.orc[open]"); }],
  ["Orçamento, soluções sugeridas", "/duvidas/", async (p) => { await clicar(p, ".falta [data-orcamento]"); await p.waitForSelector("dialog.orc[open]"); await clicar(p, "[name=orc-ramo][value=loja]"); await p.locator(".orc__passos button").nth(2).click(); }],
  ["Orçamento, revisão", "/duvidas/", async (p) => { await clicar(p, ".falta [data-orcamento]"); await p.waitForSelector("dialog.orc[open]"); await p.locator(".orc__passos button").last().click(); }],
];
for (const [nome, rota, preparar] of ESTADOS) for (const vp of [CELULAR, DESKTOP]) {
  caso(id(), { cat: "Acessibilidade e movimento reduzido", descricao: `${nome} (${vp.width}px): sem violações automáticas WCAG 2.2 AA`, proc: "Preparar o estado e rodar o axe-core com as regras A e AA", esperado: "0 violações" }, async ({ page, r }) => {
    await abrir(page, rota, vp); await ligada(page, { path: rota }); await preparar(page); await page.waitForTimeout(700); const v = await axe(page); r(`${v.length} violações ${v.join(" | ")}`); expect(v).toEqual([]);
  });
}

const gerais = (pg) => {
  caso(id(), { cat: "Acessibilidade e movimento reduzido", descricao: `${pg.nome}: títulos, imagens, idioma e rótulos`, proc: "Listar h1–h6, <img> e campos", esperado: "Um h1, nenhum nível pulado, imagens com alt e medidas, todo campo com nome" }, async ({ page, r }) => {
    await abrir(page, pg.path, DESKTOP); await ligada(page, pg);
    const m = await page.evaluate(() => { const h = [...document.querySelectorAll("h1,h2,h3,h4,h5,h6")].map((x) => +x.tagName[1]); return { h1: h.filter((x) => x === 1).length, saltos: h.filter((x, i) => i && x > h[i - 1] + 1).length, imagens: [...document.images].filter((i) => !i.hasAttribute("alt") || !i.hasAttribute("width") || !i.hasAttribute("height")).length, campos: [...document.querySelectorAll("input,select,textarea")].filter((c) => !(c.labels && c.labels.length) && !c.getAttribute("aria-label")).length, lang: document.documentElement.lang }; });
    r(JSON.stringify(m)); expect(m).toEqual({ h1: 1, saltos: 0, imagens: 0, campos: 0, lang: "pt-BR" });
  });
  caso(id(), { cat: "Acessibilidade e movimento reduzido", descricao: `${pg.nome} (390px): alvos de toque com pelo menos 24×24 px`, proc: "Medir links, botões e campos visíveis, menos links no meio de um texto", esperado: "Nenhum menor que 24×24 px" }, async ({ page, r }) => {
    await abrir(page, pg.path, CELULAR); await ligada(page, pg);
    const m = await page.evaluate(() => [...document.querySelectorAll("a[href], button, input, select, textarea, summary")].filter((el) => { const c = getComputedStyle(el), b = el.getBoundingClientRect(); return b.width && b.height && c.visibility !== "hidden" && !(el.tagName === "A" && c.display === "inline" && el.parentElement.closest("p, li, td") && el.parentElement.textContent.trim().length > el.textContent.trim().length + 2); }).map((el) => { const b = el.getBoundingClientRect(); return [(el.textContent || el.getAttribute("aria-label") || el.name || el.id).replace(/\s+/g, " ").trim().slice(0, 28), Math.round(b.width), Math.round(b.height)]; }));
    const ruins = m.filter(([, w, h]) => w < 24 || h < 24); r(`${m.length} alvos; pequenos: ${ruins.map((x) => x.join(" ")).join(", ") || "nenhum"}`); expect(ruins).toEqual([]);
  });
  caso(id(), { cat: "Acessibilidade e movimento reduzido", descricao: `${pg.nome}: foco do teclado sempre visível`, proc: "Apertar Tab 45 vezes; ler o contorno do elemento focado ou do desenho que o representa", esperado: "Todo foco com indicador" }, async ({ page, r }) => {
    await abrir(page, pg.path, DESKTOP); await ligada(page, pg); const sem = []; let total = 0;
    for (let i = 0; i < 45; i += 1) {
      await page.keyboard.press("Tab");
      const f = await page.evaluate(() => { const el = document.activeElement; if (!el || el === document.body) return null; const v = (x) => { if (!x) return false; const c = getComputedStyle(x); return (c.outlineStyle !== "none" && parseFloat(c.outlineWidth) > 0) || c.boxShadow !== "none"; }; return [`${el.tagName.toLowerCase()} ${(el.textContent || el.getAttribute("aria-label") || el.value || "").replace(/\s+/g, " ").trim().slice(0, 24)}`, v(el) || (el.matches("input") && (v(el.closest("label")) || v(el.nextElementSibling)))]; });
      if (f) { total += 1; if (!f[1]) sem.push(f[0]); }
    }
    r(`${total} focos; sem indicador: ${sem.join(", ") || "nenhum"}`); expect(sem).toEqual([]);
  });
  caso(id(), { cat: "Acessibilidade e movimento reduzido", descricao: `${pg.nome}: refluxo em 320 px e texto com espaçamento ampliado`, proc: "Abrir em 320×256; em 390 px, ampliar entrelinha e espaços como pede a WCAG 1.4.12", esperado: "Sem rolagem lateral nem botão com texto cortado" }, async ({ page, r }) => {
    await abrir(page, pg.path, { width: 320, height: 256 }); await ligada(page, pg); const a = await larguras(page); await abrir(page, pg.path, CELULAR); await ligada(page, pg);
    await page.addStyleTag({ content: "* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; } p { margin-bottom: 2em !important; }" }); await page.waitForTimeout(300); const b = await larguras(page);
    const cortados = await page.$$eval("a.button, button, summary", (l) => l.filter((e) => e.getBoundingClientRect().width > 0 && e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent.replace(/\s+/g, " ").trim().slice(0, 30)));
    r(`320px ${a.scroll}/${a.cliente}; ampliado ${b.scroll}/${b.cliente}; cortados: ${cortados.join(" | ") || "nenhum"}`); expect(a.scroll).toBeLessThanOrEqual(a.cliente); expect(b.scroll).toBeLessThanOrEqual(b.cliente); expect(cortados).toEqual([]);
  });
  caso(id(), { cat: "Acessibilidade e movimento reduzido", descricao: `${pg.nome} com 'reduzir movimento': nada longo ou infinito`, pre: "Chromium com prefers-reduced-motion: reduce.", proc: "Emular reduce e contar animações com mais de 1 s ou sem fim", esperado: "0" }, async ({ page, r }) => {
    await page.emulateMedia({ reducedMotion: "reduce" }); await abrir(page, pg.path, DESKTOP); await ligada(page, pg); await page.waitForTimeout(600); const m = await semMovimento(page); r(`${m}`); expect(m).toBe(0);
  });

  // ---------- SEO ----------
  caso(id(), { cat: "SEO", descricao: `${pg.nome}: título, descrição, canonical, redes sociais e dados estruturados`, proc: "Ler as metas e o JSON-LD", esperado: "Título de 30 a 65 e descrição de 70 a 170 caracteres; canonical = og:url; imagem absoluta; trilha com Início e a página" }, async ({ page, r }) => {
    await abrir(page, pg.path, DESKTOP);
    const m = await page.evaluate(() => { const q = (s) => document.querySelector(s)?.getAttribute("content"); const g = JSON.parse(document.querySelector("script[type='application/ld+json']").textContent)["@graph"]; return { titulo: document.title, desc: q("meta[name=description]"), canonical: document.querySelector("link[rel=canonical]").href, og: q("meta[property='og:url']"), ogt: q("meta[property='og:title']"), img: q("meta[property='og:image']"), tw: q("meta[name='twitter:card']"), robots: q("meta[name=robots]") || "", tipos: g.map((x) => x["@type"]), trilha: g.find((x) => x["@type"] === "BreadcrumbList").itemListElement.map((x) => x.item) }; });
    r(JSON.stringify(m)); const u = `https://www.mdnsolutions.com.br${pg.path}`; expect(m.titulo.length).toBeGreaterThanOrEqual(30); expect(m.titulo.length).toBeLessThanOrEqual(65); expect(m.titulo).toContain("MDN Solutions"); expect(m.desc.length).toBeGreaterThanOrEqual(70); expect(m.desc.length).toBeLessThanOrEqual(170);
    expect([m.canonical, m.og, m.ogt, m.tw]).toEqual([u, u, m.titulo, "summary_large_image"]); expect(m.img).toMatch(/^https:\/\/www\.mdnsolutions\.com\.br\//); expect(m.robots).not.toContain("noindex"); expect(m.trilha).toEqual(["https://www.mdnsolutions.com.br/", u]);
  });

  // ---------- Resiliência ----------
  caso(id(), { cat: "Desempenho e segurança", descricao: `${pg.nome}: sem erro no console, sem arquivo faltando, sem recurso externo`, proc: "Abrir, percorrer e pedir cada arquivo citado no HTML e no CSS", esperado: "Console limpo, tudo 200, nenhum domínio de fora" }, async ({ page, request, r }) => {
    const m = monitorar(page); await abrir(page, pg.path, DESKTOP); await ligada(page, pg); await page.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += 700) { window.scrollTo(0, y); await new Promise((ok) => setTimeout(ok, 60)); } });
    const refs = await page.evaluate(() => { const u = new Set(); document.querySelectorAll("img[src], script[src], link[href]").forEach((e) => ["src", "href"].forEach((a) => e.getAttribute(a) && u.add(new URL(e.getAttribute(a), location.href).href))); for (const s of document.styleSheets) for (const g of s.cssRules) for (const x of g.cssText.matchAll(/url\("?([^")]+)"?\)/g)) if (!x[1].startsWith("data:")) u.add(new URL(x[1], s.href || location.href).href); return [...u]; });
    const ruins = []; for (const u of refs.filter((x) => x.startsWith(new URL(page.url()).origin))) { const s = (await request.get(new URL(u).pathname)).status(); if (s !== 200) ruins.push(`${u} ${s}`); }
    const fora = m.respostas.map((x) => x.url()).filter((u) => !u.startsWith(new URL(page.url()).origin) && !u.startsWith("data:") && !u.startsWith("blob:"));
    r(`${refs.length} arquivos; faltando: ${ruins.join(", ") || "nenhum"}; console: ${m.console.length}; exceções: ${m.excecoes.length}; fora: ${fora.length}`); expect(ruins).toEqual([]); expect(m.console).toEqual([]); expect(m.excecoes).toEqual([]); expect(m.falhas).toEqual([]); expect(fora).toEqual([]);
  });
  caso(id(), { cat: "Desempenho e segurança", descricao: `${pg.nome} sem JavaScript: conteúdo e contato no lugar`, pre: "Contexto com JavaScript desligado.", proc: "Abrir em 390 px, ler título, contato e controles à vista", esperado: "Título e link do WhatsApp visíveis; nenhum controle que dependa de JavaScript" }, async ({ browser, page, r }) => {
    const base = process.env.BASE_URL || "http://127.0.0.1:4173", c = await browser.newContext({ javaScriptEnabled: false, viewport: CELULAR }), p = await c.newPage(); await p.goto(new URL(pg.path, base).href);
    const h1 = await p.locator("h1").isVisible(), zap = await p.locator("main a[href*='wa.me']").evaluateAll((l) => l.filter((a) => a.getBoundingClientRect().height > 0).length), mortos = await p.locator("main button, main input").evaluateAll((l) => l.filter((x) => x.getBoundingClientRect().height > 0 && !x.closest("[inert]")).length), lado = await p.locator("html").evaluate((h) => h.scrollWidth - h.clientWidth);
    await c.close(); r(`h1 ${h1}; WhatsApp ${zap}; controles sem função ${mortos}; estouro ${lado}`); expect(h1).toBe(true); expect(zap).toBeGreaterThan(0); expect(mortos).toBe(0); expect(lado).toBeLessThanOrEqual(0);
  });
  caso(id(), { cat: "Desempenho e segurança", descricao: `${pg.nome}: nada salta enquanto carrega`, proc: "Somar os deslocamentos de layout (CLS) em 390 e 1440 px, percorrendo a página", esperado: "Menos de 0,02 nas duas" }, async ({ browser, r }) => {
    const base = process.env.BASE_URL || "http://127.0.0.1:4173", saida = [];
    for (const vp of [CELULAR, DESKTOP]) { const c = await browser.newContext({ viewport: vp }), p = await c.newPage(); await p.addInitScript(() => { window.__cls = 0; new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!e.hadRecentInput) window.__cls += e.value; })).observe({ type: "layout-shift", buffered: true }); }); await p.goto(new URL(pg.path, base).href); await p.waitForTimeout(1200); await p.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += 500) { window.scrollTo(0, y); await new Promise((ok) => setTimeout(ok, 80)); } }); saida.push(+(await p.evaluate(() => window.__cls)).toFixed(4)); await c.close(); }
    r(`CLS ${saida.join(" e ")}`); saida.forEach((x) => expect(x).toBeLessThan(0.02));
  });
};
[demonstracoes, duvidas].forEach(gerais);
depois.forEach((pg) => { telas(pg); gerais(pg); });
