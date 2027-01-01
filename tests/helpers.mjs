// Utilitários compartilhados pelos casos de teste.
// Cada caso tem ID, descrição, pré-condição, procedimento e resultado esperado; o resultado real é
// registrado durante a execução (anotação "real") e o reporter.mjs transforma tudo em docs/qa/.
import { test as base, expect } from "@playwright/test";

export { expect };
export const PROD = process.env.PROD_URL ? process.env.PROD_URL.replace(/\/$/, "") : "";
export const WA_NUMERO = "5581998576040";
export const HOME = "/";
export const CATALOGO = "/catalogo/";

export const VIEWPORTS = [
  { nome: "360×800", width: 360, height: 800 },
  { nome: "375×812", width: 375, height: 812 },
  { nome: "390×844", width: 390, height: 844 },
  { nome: "414×896", width: 414, height: 896 },
  { nome: "768×1024", width: 768, height: 1024 },
  { nome: "1024×768", width: 1024, height: 768 },
  { nome: "1280×800", width: 1280, height: 800 },
  { nome: "1440×900", width: 1440, height: 900 },
  { nome: "1920×1080", width: 1920, height: 1080 }
];
export const PAGINAS = [
  { nome: "Página inicial", sigla: "home", path: HOME },
  { nome: "Catálogo", sigla: "catálogo", path: CATALOGO }
];
// Páginas com a lista própria de verificações (18-paginas-novas): entrar em PAGINAS renumeraria os casos antigos
export const NOVAS = [
  { nome: "Demonstrações", sigla: "demonstrações", path: "/demonstracoes/" },
  { nome: "Dúvidas", sigla: "dúvidas", path: "/duvidas/" },
  { nome: "Orçamento", sigla: "orçamento", path: "/orcamento/" },
  { nome: "Sites em Olinda e Recife", sigla: "olinda e recife", path: "/criacao-de-sites-olinda-recife/" },
  { nome: "Privacidade", sigla: "privacidade", path: "/privacidade/" }
];

const LOCAIS = new Set(["127.0.0.1", "localhost"]);
const INTERCEPTADOS = /^https:\/\/(wa\.me|api\.whatsapp\.com|www\.instagram\.com|[a-z0-9-]+\.vercel\.app|www\.estudiomoniquemarques\.com\.br)\//;

// Toda navegação para fora do servidor local é interceptada: links de WhatsApp, Instagram e sites de
// clientes recebem uma página falsa local (nada chega aos serviços reais); o resto é bloqueado.
export const test = base.extend({
  externas: [async ({ context }, use) => {
    const lista = [];
    const prodOrigin = PROD ? new URL(PROD).origin : null;
    await context.route((url) => !LOCAIS.has(url.hostname) && url.origin !== prodOrigin, async (route) => {
      const url = route.request().url();
      lista.push(url);
      if (INTERCEPTADOS.test(url)) {
        await route.fulfill({
          status: 200,
          contentType: "text/html; charset=utf-8",
          body: "<!doctype html><html lang=pt-BR><title>Interceptado</title><p>Navegação externa interceptada pelo teste. Nada foi enviado.</p></html>"
        });
      } else {
        await route.abort("blockedbyclient");
      }
    });
    await use(lista);
  }, { auto: true }]
});

const PRE_PADRAO = "Servidor local (tests/server.mjs) com a branch auditoria-qa; Chromium controlado pelo Playwright; navegação externa interceptada.";

export function caso(id, meta, fn) {
  const annotation = [
    { type: "categoria", description: meta.cat },
    { type: "pre", description: meta.pre || PRE_PADRAO },
    { type: "proc", description: meta.proc },
    { type: "esperado", description: meta.esperado }
  ];
  test(`${id} ${meta.descricao}`, { annotation }, async ({ page, context, request, browser, externas }, testInfo) => {
    const r = (texto) => testInfo.annotations.push({ type: "real", description: String(texto) });
    await fn({ page, context, request, browser, externas, testInfo, r });
  });
}

export async function abrir(page, path, vp) {
  if (vp) await page.setViewportSize({ width: vp.width, height: vp.height });
  const resposta = await page.goto(path, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  return resposta;
}

// Erros de console, exceções e respostas com falha durante a vida da página.
export function monitorar(page) {
  const m = { console: [], excecoes: [], falhas: [], respostas: [] };
  page.on("console", (msg) => { if (msg.type() === "error" || msg.type() === "warning") m.console.push(`${msg.type()}: ${msg.text()}`); });
  page.on("pageerror", (err) => m.excecoes.push(err.message));
  page.on("requestfailed", (req) => { if (!/blockedbyclient/i.test(req.failure()?.errorText || "")) m.falhas.push(`${req.url()} (${req.failure()?.errorText})`); });
  page.on("response", (res) => { m.respostas.push(res); if (res.status() >= 400) m.falhas.push(`${res.status()} ${res.url()}`); });
  return m;
}

export async function larguras(page) {
  return page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, cliente: document.documentElement.clientWidth }));
}

// Elementos com conteúdo (texto, imagem, controles) que passam das bordas da tela, mesmo que um
// contêiner com overflow: hidden esconda o excesso (aí o texto fica cortado para quem lê). Ignora o
// que fica fora de propósito (carrossel com rolagem própria, faixa animada, trilho movido pela
// rolagem), conteúdo só para leitores de tela e decoração marcada com aria-hidden.
export async function conteudoCortado(page, { soNaTela = false, permitidos = [] } = {}) {
  return page.evaluate(({ soNaTela, permitidos }) => {
    const vw = document.documentElement.clientWidth;
    const fora = [];
    // fora da tela de propósito: dentro de um carrossel com rolagem própria, de uma faixa animada
    // (marquee) ou de um trilho movido pela rolagem; nos dois últimos, o trilho é mais largo que a tela
    const rolavel = (el) => {
      for (let p = el.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement) {
        const cs = getComputedStyle(p);
        const largo = p.scrollWidth > vw + 1 || p.getBoundingClientRect().width > vw + 1;
        if (/(auto|scroll)/.test(cs.overflowX) && p.scrollWidth > p.clientWidth) return true;
        if (largo && (cs.transform !== "none" || cs.translate !== "none" || p.getAnimations().length)) return true;
      }
      return false;
    };
    for (const el of document.body.querySelectorAll("*")) {
      if (el.closest("[aria-hidden='true'], .sr-only, .visually-hidden, svg, script, style, template, noscript")) continue;
      if (permitidos.length && el.closest(permitidos.join(","))) continue;
      const cs = getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) === 0) continue;
      const temTexto = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      const controle = /^(IMG|A|BUTTON|INPUT|SELECT|TEXTAREA|VIDEO|PICTURE)$/.test(el.tagName);
      if (!temTexto && !controle) continue;
      const box = el.getBoundingClientRect();
      if (box.width === 0 || box.height === 0) continue;
      if (soNaTela && (box.bottom < 0 || box.top > innerHeight)) continue;
      if ((box.right > vw + 1 || box.left < -1) && !rolavel(el)) {
        fora.push(`${el.tagName.toLowerCase()}${el.id ? "#" + el.id : ""}.${[...el.classList].join(".")} [${Math.round(box.left)}, ${Math.round(box.right)}]`);
      }
    }
    return fora;
  }, { soNaTela, permitidos });
}

export async function linksWhatsApp(page) {
  return page.$$eval("a[href*='wa.me']", (links) => links.map((a) => ({
    href: a.getAttribute("href"), target: a.getAttribute("target"), rel: a.getAttribute("rel") || "", texto: a.textContent.replace(/\s+/g, " ").trim()
  })));
}

export function lerWhatsApp(href) {
  const url = new URL(href);
  return { host: url.host, numero: url.pathname.replace(/\//g, ""), texto: url.searchParams.get("text") };
}

// texto da mesma cor do fundo: o axe não reprova, devolve como "incompleto" (equalRatio). Aqui conta como falha
export const textoSumido = (res) => { const l = res.incomplete.filter((v) => v.id === "color-contrast").flatMap((v) => v.nodes.filter((n) => n.any.some((x) => x.data && x.data.messageKey === "equalRatio")).map((n) => n.target.join(" "))); return l.length ? [`texto da cor do fundo (${l.slice(0, 3).join("; ")})`] : []; };

export async function semMovimento(page) {
  return page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running"
    && (a.effect?.getComputedTiming?.().iterations === Infinity || (a.effect?.getComputedTiming?.().endTime || 0) > 1000)).length);
}

// Espera a rolagem terminar. Com mudar=true, primeiro espera a página sair da posição inicial
// (a rolagem suave pode demorar a começar quando a máquina está ocupada).
export async function aguardarRolagem(page, { mudar = false, de = null, limite = 8000 } = {}) {
  const fim = Date.now() + limite;
  if (mudar) {
    const inicial = de ?? (await page.evaluate(() => window.scrollY));
    while (Date.now() < fim && (await page.evaluate(() => window.scrollY)) === inicial) await page.waitForTimeout(80);
  }
  let anterior = -1, estavel = 0;
  while (Date.now() < fim) {
    const y = await page.evaluate(() => window.scrollY);
    estavel = y === anterior ? estavel + 1 : 0;
    if (estavel >= 6) return y;
    anterior = y;
    await page.waitForTimeout(120);
  }
  return anterior;
}

// Passa pelos três modelos NFC como quem desliza o carrossel, esperando cada foto carregar
// (as fotos usam loading="lazy" e o carrossel rola na horizontal no celular).
export async function carregarFotosNfc(page) {
  await page.locator("#nfc").scrollIntoViewIfNeeded();
  const itens = page.locator(".models li");
  for (let i = 0; i < (await itens.count()); i++) {
    await itens.nth(i).evaluate((li) => li.scrollIntoView({ block: "nearest", inline: "center" }));
    await page.waitForFunction((n) => { const img = document.querySelectorAll(".models img")[n]; return img && img.complete && img.naturalWidth > 0; }, i, { timeout: 10000 }).catch(() => {});
  }
}

// Textos visíveis desenhados um por cima do outro (abaixo do cabeçalho). Ignora o que está coberto por um
// fundo opaco (uma seção que sobe sobre a outra), elementos fixos e decoração marcada com aria-hidden.
export async function textosSobrepostos(page) {
  return page.evaluate(() => {
    const topo = document.querySelector("[data-header], .header")?.getBoundingClientRect().bottom ?? 0;
    const opacidade = (el) => { let o = 1; for (let p = el; p; p = p.parentElement) o *= Number(getComputedStyle(p).opacity); return o; };
    const fixo = (el) => { for (let p = el; p && p !== document.body; p = p.parentElement) if (getComputedStyle(p).position === "fixed") return true; return false; };
    const itens = [];
    for (const el of document.body.querySelectorAll("*")) {
      if (el.closest("[aria-hidden='true'], .sr-only, .visually-hidden, svg, script, style, template, noscript, header, dialog")) continue;
      const textos = [...el.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim());
      if (!textos.length) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === "hidden" || cs.display === "none" || opacidade(el) < 0.25 || fixo(el)) continue;
      for (const n of textos) {
        const faixa = document.createRange(); faixa.selectNodeContents(n);
        for (const c of faixa.getClientRects()) if (c.width > 4 && c.height > 4 && c.bottom > topo + 4 && c.top < innerHeight) itens.push({ el, h: c.height, l: c.left, r: c.right, t: Math.max(c.top, topo), b: Math.min(c.bottom, innerHeight) });
      }
    }
    const opaco = (el) => { const m = getComputedStyle(el).backgroundColor.match(/[\d.]+/g) || []; return m.length === 3 || Number(m[3]) >= 0.95; };
    const achados = new Set();
    for (let i = 0; i < itens.length; i += 1) for (let j = i + 1; j < itens.length; j += 1) {
      const a = itens[i], b = itens[j];
      if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el)) continue;
      const w = Math.min(a.r, b.r) - Math.max(a.l, b.l), h = Math.min(a.b, b.b) - Math.max(a.t, b.t);
      if (w < 6 || h < 0.35 * Math.min(a.h, b.h)) continue; // linhas do mesmo título se tocam de leve
      const pilha = document.elementsFromPoint((Math.max(a.l, b.l) + Math.min(a.r, b.r)) / 2, (Math.max(a.t, b.t) + Math.min(a.b, b.b)) / 2);
      const ia = pilha.indexOf(a.el), ib = pilha.indexOf(b.el);
      if (ia < 0 || ib < 0) continue; // recortado ou sem área ali
      if (pilha.slice(0, Math.max(ia, ib)).some((el) => el !== a.el && el !== b.el && !el.contains(a.el) !== !el.contains(b.el) && opaco(el))) continue;
      achados.add([a.el, b.el].map((el) => `"${el.textContent.trim().replace(/\s+/g, " ").slice(0, 28)}"`).join(" × "));
    }
    return [...achados];
  });
}
