import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { caso, expect, abrir, monitorar, test, HOME, CATALOGO, PAGINAS } from "../helpers.mjs";

const catP = "Performance, rede e segurança";
const CELULAR = { width: 390, height: 844 };
const RAIZ = path.resolve(new URL("../..", import.meta.url).pathname);

const medirVitais = () => {
  window.__vitais = { lcp: 0, cls: 0 };
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__vitais.lcp = e.startTime; }).observe({ type: "largest-contentful-paint", buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__vitais.cls += e.value; }).observe({ type: "layout-shift", buffered: true });
};
const percorrer = (page) => page.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += 500) { window.scrollTo(0, y); await new Promise((ok) => setTimeout(ok, 50)); } window.scrollTo(0, 0); });
const recursos = (page) => page.evaluate(() => {
  const lista = performance.getEntriesByType("resource").map((e) => ({ url: e.name, bytes: e.transferSize || e.encodedBodySize || 0, tipo: e.initiatorType }));
  const nav = performance.getEntriesByType("navigation")[0];
  return { lista, total: lista.reduce((s, e) => s + e.bytes, 0) + (nav?.transferSize || nav?.encodedBodySize || 0) };
});

const limites = { [HOME]: { kb: 1500, req: 50 }, [CATALOGO]: { kb: 1000, req: 40 } };
let n = 0;
const pid = () => `PERF-${String(++n).padStart(3, "0")}`;
for (const pg of PAGINAS) {
  caso(pid(), { cat: catP, descricao: `${pg.nome} (celular): peso do carregamento inicial dentro do orçamento`, proc: "Abrir em 390×844 sem rolar e somar transferSize de documento e recursos", esperado: `Menos de ${limites[pg.path].kb} KB` }, async ({ page, r }) => {
    await abrir(page, pg.path, CELULAR); await page.waitForLoadState("networkidle");
    const rs = await recursos(page);
    r(`${Math.round(rs.total / 1024)} KB em ${rs.lista.length + 1} requisições`);
    expect(rs.total / 1024).toBeLessThan(limites[pg.path].kb);
  });
}
for (const pg of PAGINAS) {
  caso(pid(), { cat: catP, descricao: `${pg.nome} (celular): número de requisições no carregamento inicial`, proc: "Contar as requisições até a rede ficar ociosa, sem rolar", esperado: `Menos de ${limites[pg.path].req}` }, async ({ page, r }) => {
    await abrir(page, pg.path, CELULAR); await page.waitForLoadState("networkidle");
    const rs = await recursos(page);
    const porTipo = rs.lista.reduce((acc, e) => ((acc[e.tipo] = (acc[e.tipo] || 0) + 1), acc), {});
    r(`${rs.lista.length + 1} requisições (${Object.entries(porTipo).map(([k, v]) => `${k}: ${v}`).join(", ")})`);
    expect(rs.lista.length + 1).toBeLessThan(limites[pg.path].req);
  });
}
for (const pg of PAGINAS) {
  caso(pid(), { cat: catP, descricao: `${pg.nome}: nenhuma requisição com erro, do topo ao fim`, proc: "Abrir, percorrer a página inteira e registrar respostas 4xx/5xx e falhas de rede", esperado: "Nenhuma" }, async ({ page, r }) => {
    const m = monitorar(page);
    await abrir(page, pg.path, CELULAR); await percorrer(page); await page.waitForLoadState("networkidle");
    r(`${m.respostas.length} respostas; com erro: ${m.falhas.join(" | ") || "nenhuma"}`);
    expect(m.falhas).toEqual([]);
  });
}
for (const pg of PAGINAS) {
  caso(pid(), { cat: catP, descricao: `${pg.nome}: console sem erros nem avisos`, proc: "Abrir, percorrer a página e registrar mensagens de erro/aviso e exceções", esperado: "Nenhuma" }, async ({ page, r }) => {
    const m = monitorar(page);
    await abrir(page, pg.path, CELULAR); await percorrer(page); await page.waitForTimeout(500);
    r(`erros/avisos: ${[...m.console, ...m.excecoes].join(" | ") || "nenhum"}`);
    expect([...m.console, ...m.excecoes]).toEqual([]);
  });
}
for (const pg of PAGINAS) {
  caso(pid(), { cat: catP, descricao: `${pg.nome} (celular): LCP medido no navegador abaixo de 2,5 s`, pre: "Servidor local, sem limitação de rede ou CPU (valor de laboratório).", proc: "Medir largest-contentful-paint com PerformanceObserver até 2 s após o load", esperado: "LCP < 2500 ms" }, async ({ page, r }) => {
    await page.addInitScript(medirVitais);
    await abrir(page, pg.path, CELULAR); await page.waitForTimeout(2000);
    const v = await page.evaluate(() => window.__vitais);
    r(`LCP ${Math.round(v.lcp)} ms`);
    expect(v.lcp).toBeLessThan(2500);
  });
}
for (const pg of PAGINAS) {
  caso(pid(), { cat: catP, descricao: `${pg.nome} (celular): CLS abaixo de 0,1 no carregamento e na rolagem`, proc: "Somar layout-shift sem interação recente durante o carregamento e uma rolagem completa", esperado: "CLS < 0,1" }, async ({ page, r }) => {
    await page.addInitScript(medirVitais);
    await abrir(page, pg.path, CELULAR); await page.waitForTimeout(800); await percorrer(page); await page.waitForTimeout(500);
    const v = await page.evaluate(() => window.__vitais);
    r(`CLS ${v.cls.toFixed(4)}`);
    expect(v.cls).toBeLessThan(0.1);
  });
}
caso(pid(), { cat: catP, descricao: "Fontes hospedadas no próprio site (sem Google Fonts)", proc: "Abrir as duas páginas e listar requisições de fonte", esperado: "Todas as fontes .woff2 do próprio domínio; nenhuma chamada a fonts.googleapis.com ou fonts.gstatic.com" }, async ({ page, externas, r }) => {
  const fontes = [];
  page.on("request", (req) => { if (req.resourceType() === "font") fontes.push(new URL(req.url()).host + new URL(req.url()).pathname); });
  for (const rota of [HOME, CATALOGO]) { await abrir(page, rota); await page.waitForLoadState("networkidle"); }
  const google = externas.filter((u) => /fonts\.(googleapis|gstatic)\.com/.test(u));
  r(`fontes: ${[...new Set(fontes)].join(", ")}; chamadas ao Google Fonts: ${google.length}`);
  expect(google).toEqual([]);
  expect(fontes.every((f) => f.startsWith("127.0.0.1"))).toBe(true);
});
for (const pg of PAGINAS) {
  caso(pid(), { cat: catP, descricao: `${pg.nome}: nenhum recurso de terceiros no carregamento`, proc: "Abrir, percorrer e listar requisições para outros domínios", esperado: "Nenhuma (sem rastreadores, CDNs ou widgets externos)" }, async ({ page, externas, r }) => {
    await abrir(page, pg.path, CELULAR); await percorrer(page); await page.waitForLoadState("networkidle");
    r(`requisições externas: ${externas.join(", ") || "nenhuma"}`);
    expect(externas).toEqual([]);
  });
}
for (const pg of PAGINAS) {
  caso(pid(), { cat: catP, descricao: `${pg.nome}: imagens em formatos modernos`, proc: "Listar imagens carregadas na página (exceto ícones do navegador e imagens de compartilhamento)", esperado: "Todas em WebP, AVIF ou SVG" }, async ({ page, r }) => {
    await abrir(page, pg.path, CELULAR); await percorrer(page); await page.waitForLoadState("networkidle");
    const imgs = await page.evaluate(() => [...new Set([...document.images].map((i) => i.currentSrc).filter(Boolean))].map((u) => new URL(u).pathname));
    const antigas = imgs.filter((u) => !/\.(webp|avif|svg)$/i.test(u));
    r(`${imgs.length} imagens; fora de WebP/AVIF/SVG: ${antigas.join(", ") || "nenhuma"}`);
    expect(antigas).toEqual([]);
  });
}
for (const pg of PAGINAS) {
  caso(pid(), { cat: catP, descricao: `${pg.nome}: imagens abaixo da primeira tela com carregamento adiado`, proc: "Em 390×844, listar <img> que começam abaixo da primeira tela sem loading=lazy", esperado: "Nenhuma" }, async ({ page, r }) => {
    await abrir(page, pg.path, CELULAR);
    const res = await page.$$eval("img", (imgs) => { const fora = imgs.filter((i) => i.getBoundingClientRect().top + scrollY > innerHeight * 1.2); return { total: fora.length, ansiosas: fora.filter((i) => i.loading !== "lazy").map((i) => i.getAttribute("src")) }; });
    r(`${res.total} imagens abaixo da primeira tela; sem lazy: ${res.ansiosas.join(", ") || "nenhuma"}`);
    expect(res.ansiosas).toEqual([]);
  });
}
for (const pg of PAGINAS) {
  caso(pid(), { cat: catP, descricao: `${pg.nome}: scripts não bloqueiam a primeira pintura`, proc: "Listar <script src> no <head> sem defer, async ou type=module", esperado: "Nenhum" }, async ({ page, r }) => {
    await abrir(page, pg.path);
    const bloq = await page.$$eval("head script[src]", (ss) => ss.filter((s) => !s.defer && !s.async && s.type !== "module").map((s) => s.getAttribute("src")));
    const total = await page.$$eval("script[src]", (ss) => ss.length);
    r(`${total} scripts externos; bloqueantes no head: ${bloq.join(", ") || "nenhum"}`);
    expect(bloq).toEqual([]);
  });
}

// Lighthouse: lê o resumo gerado por scripts/lighthouse.mjs
const resumoLH = (() => { try { return JSON.parse(fs.readFileSync(path.join(RAIZ, "docs/qa/lighthouse/resumo.json"), "utf8")); } catch { return null; } })();
const minimos = { performance: { celular: 0.8, computador: 0.9 }, accessibility: 0.95, "best-practices": 0.95, seo: 0.95 };
const nomes = { performance: "Desempenho", accessibility: "Acessibilidade", "best-practices": "Boas práticas", seo: "SEO" };
for (const [pagina, rota] of [["home", HOME], ["catalogo", CATALOGO]]) for (const modo of ["celular", "computador"]) for (const categoria of Object.keys(minimos)) {
  const minimo = typeof minimos[categoria] === "number" ? minimos[categoria] : minimos[categoria][modo];
  caso(pid(), { cat: catP, descricao: `Lighthouse ${modo}, ${pagina === "home" ? "página inicial" : "catálogo"}: nota de ${nomes[categoria]} ≥ ${minimo * 100}`, pre: "Lighthouse rodado localmente por tests/scripts/lighthouse.mjs (limitação simulada padrão; 2 núcleos, sem GPU).", proc: `Ler a nota de ${categoria} em docs/qa/lighthouse/resumo.json`, esperado: `Nota ≥ ${minimo * 100}` }, async ({ r }) => {
    test.skip(!resumoLH, "NAO_EXECUTADO: rode 'npm run lighthouse' antes dos testes para gerar docs/qa/lighthouse/resumo.json");
    const item = resumoLH.resultados.find((x) => x.pagina === pagina && x.modo === modo);
    const nota = item?.notas?.[categoria];
    r(`nota ${Math.round(nota * 100)} (Lighthouse ${item.lighthouse}; LCP ${item.metricas.lcpMs} ms, TBT ${item.metricas.tbtMs} ms, CLS ${item.metricas.cls})`);
    expect(nota ?? "medição vazia", "o Lighthouse precisa ter conseguido medir").not.toBe("medição vazia");
    expect(nota).toBeGreaterThanOrEqual(minimo);
  });
}

// Conexão ruim: o HTML chega em dois pedaços, com o corte logo depois do título
for (const pg of PAGINAS) {
  caso(pid(), { cat: catP, descricao: `${pg.nome} (celular): a abertura não pula quando o HTML chega aos poucos`, proc: "Em 390×844 e sem baixar as fontes, entregar o HTML em dois pedaços, com 1,2 s de intervalo e o corte logo depois do título, e somar layout-shift", esperado: "CLS < 0,02" }, async ({ page, r }) => {
    const origem = new URL(process.env.BASE_URL || "http://127.0.0.1:4173");
    const servidor = http.createServer((req, res) => http.get({ host: origem.hostname, port: origem.port, path: req.url }, async (resposta) => {
      if (req.url !== pg.path) { res.writeHead(resposta.statusCode, resposta.headers); resposta.pipe(res); return; }
      const partes = []; for await (const parte of resposta) partes.push(parte);
      const html = Buffer.concat(partes).toString(), corte = html.indexOf("</h1>") + 5;
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      res.write(html.slice(0, corte)); setTimeout(() => res.end(html.slice(corte)), 1200);
    }));
    await new Promise((ok) => servidor.listen(0, "127.0.0.1", ok));
    try {
      await page.route(/\.woff2$/, (rota) => rota.abort()); // só o HTML em questão: a troca de fonte depende das fontes do aparelho
      await page.addInitScript(medirVitais);
      await page.setViewportSize(CELULAR);
      await page.goto(`http://127.0.0.1:${servidor.address().port}${pg.path}`, { waitUntil: "load" }); await page.waitForTimeout(1500);
      const v = await page.evaluate(() => ({ cls: window.__vitais.cls, titulo: document.querySelector("h1").getBoundingClientRect().height, estilos: document.styleSheets.length }));
      r(`CLS ${v.cls.toFixed(4)}; ${v.estilos} folhas de estilo`);
      expect(v.titulo).toBeGreaterThan(0); expect(v.estilos).toBeGreaterThan(1);
      expect(v.cls).toBeLessThan(0.02);
    } finally { servidor.closeAllConnections(); servidor.close(); }
  });
}

// ---------- Segurança e privacidade ----------
const catSeg = "Performance, rede e segurança";
let k = 0;
const sid = () => `SEC-${String(++k).padStart(3, "0")}`;
for (const pg of PAGINAS) {
  caso(sid(), { cat: catSeg, descricao: `${pg.nome}: todo link em nova aba usa rel=noopener`, proc: "Listar a[target=_blank] sem noopener/noreferrer", esperado: "Nenhum" }, async ({ page, r }) => {
    await abrir(page, pg.path);
    const res = await page.$$eval("a[target='_blank']", (as) => ({ total: as.length, sem: as.filter((a) => !/noopener|noreferrer/.test(a.rel)).map((a) => a.getAttribute("href")) }));
    r(`${res.total} links em nova aba; sem noopener: ${res.sem.join(", ") || "nenhum"}`);
    expect(res.sem).toEqual([]);
  });
}
caso(sid(), { cat: catSeg, descricao: "Nenhum manipulador de evento embutido no HTML (onclick etc.)", proc: "Procurar atributos on* nas três páginas", esperado: "Nenhum" }, async ({ page, r }) => {
  const achados = [];
  for (const rota of [HOME, CATALOGO, "/nao-existe"]) { await abrir(page, rota); achados.push(...(await page.evaluate(() => [...document.querySelectorAll("*")].flatMap((el) => [...el.attributes].filter((a) => /^on/i.test(a.name)).map((a) => `${el.tagName}[${a.name}]`))))); }
  r(`atributos on*: ${achados.join(", ") || "nenhum"}`);
  expect(achados).toEqual([]);
});
caso(sid(), { cat: catSeg, descricao: "Script do catálogo não injeta HTML com dados digitados", proc: "Análise estática de catalogo.js: procurar innerHTML, outerHTML, insertAdjacentHTML, document.write e eval", esperado: "Nenhum uso; a prévia usa textContent" }, async ({ r }) => {
  const js = fs.readFileSync(path.join(RAIZ, "catalogo/assets/js/catalogo.js"), "utf8");
  const usos = (js.match(/innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\(|new Function/g) || []);
  r(`usos perigosos: ${usos.join(", ") || "nenhum"}; prévia via textContent: ${/preview\.textContent\s*=/.test(js)}`);
  expect(usos).toEqual([]);
  expect(/preview\.textContent\s*=/.test(js)).toBe(true);
});
caso(sid(), { cat: catSeg, descricao: "Código digitado no formulário aparece como texto, sem executar", proc: "Preencher Nome com <img src=x onerror=alert(1)> e Descrição com <script>alert(2)</script>, preparar a mensagem", esperado: "Nenhum diálogo, nenhum elemento novo na prévia e o texto aparece literal" }, async ({ page, r }) => {
  const dialogos = []; page.on("dialog", async (d) => { dialogos.push(d.message()); await d.dismiss(); });
  await abrir(page, CATALOGO, CELULAR);
  await page.fill("#f-nome", "<img src=x onerror=alert(1)>");
  await page.selectOption("#f-solucao", { index: 1 });
  await page.fill("#f-descricao", "<script>alert(2)</script>");
  await page.click("#orcamento .quote__submit");
  await page.waitForTimeout(500);
  const prev = await page.$eval("[data-wa-preview]", (p) => ({ filhos: p.children.length, texto: p.textContent }));
  r(`diálogos: ${dialogos.length}; elementos dentro da prévia: ${prev.filhos}; texto literal: ${prev.texto.includes("<img src=x onerror=alert(1)>")}`);
  expect([dialogos.length, prev.filhos]).toEqual([0, 0]);
  expect(prev.texto).toContain("<script>alert(2)</script>");
});
caso(sid(), { cat: catSeg, descricao: "Tentativa de injetar parâmetros no link do WhatsApp fica presa no texto", proc: "Preencher Nome com 'x&phone=5511999999999&text=oi' e ler os parâmetros do link gerado", esperado: "Link só com o parâmetro text, número da MDN inalterado e o trecho dentro da mensagem" }, async ({ page, r }) => {
  await abrir(page, CATALOGO, CELULAR);
  await page.fill("#f-nome", "x&phone=5511999999999&text=oi");
  await page.selectOption("#f-solucao", { index: 1 });
  await page.click("#orcamento .quote__submit");
  const href = await page.getAttribute("[data-wa-open]", "href");
  const u = new URL(href);
  r(`caminho ${u.pathname}; parâmetros: ${[...u.searchParams.keys()].join(", ")}`);
  expect(u.pathname).toBe("/5581998576040");
  expect([...u.searchParams.keys()]).toEqual(["text"]);
  expect(u.searchParams.get("text")).toContain("Nome: x&phone=5511999999999&text=oi");
});
caso(sid(), { cat: catSeg, descricao: "Uso do formulário não escreve dados pessoais no console", proc: "Preencher e preparar o pedido registrando todas as mensagens do console", esperado: "Nenhuma mensagem com os dados digitados" }, async ({ page, r }) => {
  const msgs = []; page.on("console", (m) => msgs.push(m.text()));
  await abrir(page, CATALOGO, CELULAR);
  await page.fill("#f-nome", "Fulana Privada"); await page.selectOption("#f-solucao", { index: 3 }); await page.fill("#f-descricao", "dado sensível de teste");
  await page.click("#orcamento .quote__submit"); await page.waitForTimeout(300);
  const vazou = msgs.filter((m) => /Fulana|sensível/.test(m));
  r(`${msgs.length} mensagens no console; com dados digitados: ${vazou.length}`);
  expect(vazou).toEqual([]);
});
const permitidos = /^(https:\/\/wa\.me\/|https:\/\/www\.instagram\.com\/mdnsolutions\/|https:\/\/(trio-vilela|tio-pet|make-express)\.vercel\.app\/|https:\/\/www\.estudiomoniquemarques\.com\.br\/|mailto:|tel:)/;
for (const pg of PAGINAS) {
  caso(sid(), { cat: catSeg, descricao: `${pg.nome}: links externos só para destinos conhecidos`, proc: "Listar links para fora do site e comparar com a lista de destinos esperados (WhatsApp, Instagram da MDN e sites de clientes)", esperado: "Nenhum destino desconhecido" }, async ({ page, r }) => {
    await abrir(page, pg.path);
    const ext = await page.$$eval("a[href]", (as) => as.map((a) => a.getAttribute("href")).filter((h) => /^(https?:|mailto:|tel:)/.test(h)));
    const fora = [...new Set(ext.filter((h) => !permitidos.test(h)))];
    r(`${ext.length} links externos; fora da lista: ${fora.join(", ") || "nenhum"}`);
    expect(fora).toEqual([]);
  });
}
caso(sid(), { cat: catSeg, descricao: "Nenhuma chave, token ou senha nos arquivos publicados", proc: "Varrer HTML, CSS, JS, JSON e TXT publicados procurando padrões de segredo (sk_, api_key, token, password, AKIA, chaves privadas)", esperado: "Nenhuma ocorrência" }, async ({ r }) => {
  const ignorar = new Set(["tests", "docs", ".github", ".git", "node_modules"]);
  const arquivos = [];
  const andar = (dir) => { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { if (ignorar.has(e.name)) continue; const p = path.join(dir, e.name); if (e.isDirectory()) andar(p); else if (/\.(html|css|js|mjs|json|txt|xml)$/.test(e.name)) arquivos.push(p); } };
  andar(RAIZ);
  const padrao = /(sk_live_|sk_test_|api[_-]?key\s*[:=]|secret\s*[:=]|password\s*[:=]|AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY-----|ghp_[A-Za-z0-9]{20,}|Bearer\s+[A-Za-z0-9._-]{20,})/i;
  const achados = arquivos.filter((a) => padrao.test(fs.readFileSync(a, "utf8"))).map((a) => path.relative(RAIZ, a));
  r(`${arquivos.length} arquivos varridos; com possível segredo: ${achados.join(", ") || "nenhum"}`);
  expect(achados).toEqual([]);
});
for (const pg of PAGINAS) {
  caso(sid(), { cat: catSeg, descricao: `${pg.nome}: o site não grava cookies nem armazenamento local`, proc: "Abrir, percorrer e ler cookies, localStorage e sessionStorage", esperado: "Tudo vazio" }, async ({ page, context, r }) => {
    await abrir(page, pg.path, CELULAR); await percorrer(page);
    const s = await page.evaluate(() => [localStorage.length, sessionStorage.length]);
    const c = (await context.cookies()).length;
    r(`cookies ${c}, localStorage ${s[0]}, sessionStorage ${s[1]}`);
    expect([c, ...s]).toEqual([0, 0, 0]);
  });
}
caso(sid(), { cat: catSeg, descricao: "Página 404 não reflete o endereço pedido (sem XSS refletido)", proc: "Requisitar /<script>alert(1)</script> e procurar o trecho na resposta", esperado: "404 e o trecho ausente do HTML" }, async ({ request, r }) => {
  const res = await request.get("/%3Cscript%3Ealert(1)%3C/script%3E");
  const corpo = await res.text();
  r(`status ${res.status()}; trecho refletido: ${corpo.includes("<script>alert(1)")}`);
  expect(res.status()).toBe(404);
  expect(corpo.includes("alert(1)")).toBe(false);
});
caso(sid(), { cat: catSeg, descricao: "Nenhum iframe nem script de terceiros nas páginas", proc: "Listar iframes e scripts com src de outro domínio nas três páginas", esperado: "Nenhum" }, async ({ page, r }) => {
  const achados = [];
  for (const rota of [HOME, CATALOGO, "/nao-existe"]) { await abrir(page, rota); achados.push(...(await page.evaluate(() => [...document.querySelectorAll("iframe"), ...[...document.querySelectorAll("script[src]")].filter((s) => new URL(s.src).origin !== location.origin)].map((e) => e.outerHTML.slice(0, 60))))); }
  r(`encontrados: ${achados.join(", ") || "nenhum"}`);
  expect(achados).toEqual([]);
});
