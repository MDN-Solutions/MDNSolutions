// Central de dúvidas, camada de eventos e a integração das páginas novas com o resto do site.
import { caso, expect, abrir, HOME, CATALOGO } from "../helpers.mjs";
import { readFile } from "node:fs/promises";

const DESKTOP = { width: 1440, height: 900 };
const CELULAR = { width: 390, height: 844 };
const raiz = new URL("../../", import.meta.url);
const ler = (f) => readFile(new URL(f, raiz), "utf8");

// ---------- Dúvidas ----------
const catD = "Dúvidas";

caso("DUV-001", { cat: catD, descricao: "Seis assuntos, abertos e fechados pelo teclado", proc: "Contar assuntos e perguntas; focar uma pergunta e apertar Enter duas vezes", esperado: "6 assuntos, pelo menos 20 perguntas, abre e fecha" }, async ({ page, r }) => {
  await abrir(page, "/duvidas/", DESKTOP); const n = await page.evaluate(() => [document.querySelectorAll(".tema").length, document.querySelectorAll("[data-duvida]").length, document.querySelectorAll(".temas a").length]);
  const d = page.locator("#prazo"); await d.locator("summary").focus(); await page.keyboard.press("Enter"); const a = await d.evaluate((x) => x.open); await page.keyboard.press("Enter"); const b = await d.evaluate((x) => x.open);
  r(`${n}; ${a} → ${b}`); expect(n[0]).toBe(6); expect(n[1]).toBeGreaterThanOrEqual(20); expect(n[2]).toBe(6); expect([a, b]).toEqual([true, false]);
});

caso("DUV-002", { cat: catD, descricao: "Dados estruturados iguais ao texto da página", proc: "Comparar cada pergunta e resposta do FAQPage com o que está escrito", esperado: "Mesma lista, na mesma ordem (se falhar: node tools/duvidas/atualizar.mjs)" }, async ({ page, r }) => {
  await abrir(page, "/duvidas/", DESKTOP); const [dados, tela] = await page.evaluate(() => { const j = JSON.parse(document.querySelector("script[type='application/ld+json']").textContent)["@graph"].find((x) => x["@type"] === "FAQPage"); const t = (e) => e.textContent.replace(/\s+/g, " ").trim(); return [j.mainEntity.map((q) => [q.name, q.acceptedAnswer.text]), [...document.querySelectorAll("[data-duvida]")].map((d) => [t(d.querySelector("h3")), t(d.querySelector("[data-resposta]"))])]; });
  r(`${dados.length} no JSON-LD, ${tela.length} na página`); expect(dados).toEqual(tela);
});

caso("DUV-003", { cat: catD, descricao: "Link direto abre a pergunta", proc: "Abrir /duvidas/#preco-de-um-site", esperado: "Pergunta aberta e na tela, abaixo do cabeçalho" }, async ({ page, r }) => {
  await abrir(page, "/duvidas/#preco-de-um-site", DESKTOP); await page.waitForTimeout(900); const m = await page.locator("#preco-de-um-site").evaluate((d) => ({ aberta: d.open, topo: Math.round(d.getBoundingClientRect().top), alto: innerHeight }));
  r(JSON.stringify(m)); expect(m.aberta).toBe(true); expect(m.topo).toBeGreaterThan(40); expect(m.topo).toBeLessThan(m.alto);
});

caso("DUV-004", { cat: catD, descricao: "Só fatos confirmados: sem prazo, garantia, desconto ou preço inventado", proc: "Procurar valores e promessas no texto da página", esperado: "O único valor é R$ 79,90 (placa NFC, igual ao catálogo); nenhum número de dias, parcelas ou garantia" }, async ({ page, r }) => {
  await abrir(page, "/duvidas/", DESKTOP); const t = await page.evaluate(() => document.querySelector("main").textContent.replace(/\s+/g, " ")); const valores = [...new Set(t.match(/R\$ ?[\d.,]+\d/g) || [])], promessas = t.match(/\d+ (dias|horas|semanas|meses)|garanti|parcel|desconto|grátis|gratuit|melhor preço|suporte 24/gi) || [];
  r(`valores: ${valores}; promessas: ${promessas}`); expect(valores.map((v) => v.replace(/\s/g, ""))).toEqual(["R$79,90"]); expect(promessas).toEqual([]);
});

caso("DUV-005", { cat: catD, descricao: "Sem JavaScript, perguntas e respostas continuam acessíveis", pre: "Chromium com JavaScript desligado.", proc: "Abrir a página sem JavaScript, abrir uma pergunta e ler", esperado: "Resposta visível; nenhum botão sem função" }, async ({ browser, r }) => {
  const c = await browser.newContext({ javaScriptEnabled: false }), p = await c.newPage(); await p.goto(new URL("/duvidas/", process.env.BASE_URL || "http://127.0.0.1:4173").href);
  await p.locator("#prazo summary").click(); await expect(p.locator("#prazo [data-resposta]")).toBeVisible(); const t = await p.locator("#prazo [data-resposta]").innerText(); await c.close(); r(t); expect(t).toContain("Depende do que entra no projeto");
});

// ---------- Eventos ----------
const catE = "Eventos";
const ouvir = (page) => page.addInitScript(() => { window.__ev = []; document.addEventListener("mdn:evento", (e) => window.__ev.push([e.detail.nome, e.detail.dados])); });
const eventos = (page) => page.evaluate(() => window.__ev);
const pronto = (page) => page.waitForFunction(() => window.MDNEventos);

caso("EVT-001", { cat: catE, descricao: "Só passam nomes e valores da lista; texto livre é barrado", proc: "Registrar um evento desconhecido e um conhecido com nome, telefone, frase e propriedade extra", esperado: "Desconhecido ignorado; do conhecido só sobram ids, números e verdadeiro/falso previstos" }, async ({ page, r }) => {
  await ouvir(page); await abrir(page, HOME, DESKTOP); await pronto(page);
  await page.evaluate(() => { const g = window.MDNEventos.registrar; g("inventado", { a: 1 }); g("open_demo", { exemplo: "site", ramo: "Salão da Dona Nita", telefone: "81999999999" }); g("select_solution", { solucao: "maria@exemplo.com", incluida: true }); });
  const e = await eventos(page); r(JSON.stringify(e)); expect(e).toEqual([["open_demo", { exemplo: "site" }], ["select_solution", { incluida: true }]]);
});

caso("EVT-002", { cat: catE, descricao: "Cada ação gera um evento só, com os dados certos, e nada vai para a rede", proc: "Nas demonstrações: trocar aba e cor, comparar, abrir e concluir o orçamento; na página de dúvidas: abrir uma pergunta; no catálogo: marcar solução e tocar num WhatsApp", esperado: "Sequência exata, sem repetição; nenhum pedido de rede fora do site" }, async ({ page, context, r }) => {
  const fora = []; page.on("request", (q) => { if (!/^http:\/\/(127\.0\.0\.1|localhost)|^data:|^blob:/.test(q.url())) fora.push(q.url()); });
  await ouvir(page); await abrir(page, "/demonstracoes/", DESKTOP); await page.waitForSelector("[data-bancada][data-pronta]"); await pronto(page);
  await page.locator("#aba-agenda").click(); await page.waitForSelector(".ex-agenda"); await page.locator("input[name=cor][value=rosa]").evaluate((x) => x.click()); await page.locator("[data-comparar=sistema]").click();
  await page.locator(".proximo [data-orcamento]").click(); await page.waitForSelector("dialog.orc[open]"); await page.locator(".orc__passos button").last().click();
  const [zap] = await Promise.all([context.waitForEvent("page"), page.click("[data-orc-abrir]")]); await zap.close(); const a = await eventos(page);
  await abrir(page, "/duvidas/", DESKTOP); await pronto(page); await page.locator("#prazo summary").click(); await page.locator("#prazo summary").click(); const b = await eventos(page);
  await abrir(page, CATALOGO, DESKTOP); await pronto(page); await page.locator("#solucoes").scrollIntoViewIfNeeded(); await page.waitForFunction(() => document.querySelector("[data-solucao] .mais--lado")); await page.locator('[data-solucao="landing"] .mais--lado').click(); const c = await eventos(page);
  r([a, b, c].map((x) => JSON.stringify(x)).join(" | "));
  expect(a).toEqual([["open_demo", { exemplo: "agenda", ramo: "salao" }], ["change_demo_customization", { campo: "cor", exemplo: "agenda" }], ["compare_solutions", { solucoes: "landing,site,catalogo" }], ["start_quote_assistant", { origem: "fechamento" }], ["complete_quote_assistant", { solucoes: 0, demonstracao: false }], ["click_whatsapp", { origem: "orcamento-em-etapas" }]]);
  expect(b).toEqual([["faq_open", { pergunta: "prazo" }]]); expect(c).toEqual([["view_catalog", {}], ["select_solution", { solucao: "landing", incluida: true }]]); expect(fora).toEqual([]);
});

caso("EVT-003", { cat: catE, descricao: "Ligar um fornecedor recebe o que já aconteceu; se ele falhar, o site segue", proc: "Registrar, conectar uma função e depois outra que dá erro", esperado: "Entrega o passado e o novo; erro do fornecedor não aparece" }, async ({ page, r }) => {
  const erros = []; page.on("pageerror", (e) => erros.push(e.message)); await abrir(page, CATALOGO, DESKTOP); await pronto(page);
  const e = await page.evaluate(() => { const v = []; window.MDNEventos.conectar((n, d) => v.push([n, d])); window.MDNEventos.registrar("faq_open", { pergunta: "prazo" }); window.MDNEventos.conectar(() => { throw new Error("fora do ar"); }); window.MDNEventos.registrar("faq_open", { pergunta: "prazo" }); return v; });
  r(`${JSON.stringify(e)}; erros: ${erros.length}`); expect(e).toEqual([["view_catalog", {}], ["faq_open", { pergunta: "prazo" }]]); expect(erros).toEqual([]);
});

caso("EVT-004", { cat: catE, descricao: "Sem a camada de eventos o site funciona igual", proc: "Tirar MDNEventos da página, trocar de exemplo e abrir o orçamento", esperado: "Tudo funciona, sem erro de página" }, async ({ page, r }) => {
  const erros = []; page.on("pageerror", (e) => erros.push(e.message)); await page.addInitScript(() => Object.defineProperty(window, "MDNEventos", { get: () => undefined, set: () => {} })); await abrir(page, "/demonstracoes/", DESKTOP); await page.waitForSelector("[data-bancada][data-pronta]");
  await page.locator("#aba-painel").click(); await page.waitForSelector(".ex-painel"); await page.locator(".saida [data-orcamento]").click(); await expect(page.locator("dialog.orc")).toBeVisible(); r(`erros: ${erros.length}`); expect(erros).toEqual([]);
});

caso("EVT-005", { cat: catE, descricao: "'Já sou cliente' conta como pedido de ajuda, não como interesse em contratar", proc: "No rodapé do catálogo, tocar em 'Já sou cliente' e depois no telefone", esperado: "Um contact_support e um click_whatsapp, os dois com a origem" }, async ({ page, context, r }) => {
  await ouvir(page); await abrir(page, CATALOGO, DESKTOP); await pronto(page);
  for (const s of [".footer [data-cliente]", ".footer a[href*='wa.me']:not([data-cliente])"]) { const [aba] = await Promise.all([context.waitForEvent("page"), page.locator(s).click()]); await aba.close(); }
  const e = (await eventos(page)).filter(([n]) => n !== "view_catalog"); r(JSON.stringify(e)); expect(e).toEqual([["contact_support", { origem: "footer" }], ["click_whatsapp", { origem: "footer" }]]);
});

// ---------- Integração ----------
const catI = "Integração das páginas novas";

caso("INT-001", { cat: catI, descricao: "Demonstrações no menu de todas as páginas; a página atual fica marcada", proc: "Ler o menu do computador e o do celular nas cinco páginas", esperado: "Link em todas; aria-current=page só na própria página, mesmo depois de rolar" }, async ({ page, r }) => {
  const saida = {};
  for (const rota of [HOME, CATALOGO, "/demonstracoes/", "/duvidas/", "/orcamento/"]) { await abrir(page, rota, DESKTOP); await page.mouse.wheel(0, 600); await page.waitForTimeout(400); saida[rota] = await page.evaluate(() => [...document.querySelectorAll("header nav a[href='/demonstracoes/']")].map((a) => a.getAttribute("aria-current"))); }
  r(JSON.stringify(saida)); expect(saida).toEqual({ "/": [null, null], "/catalogo/": [null, null], "/demonstracoes/": ["page", "page"], "/duvidas/": [null, null], "/orcamento/": [null, null] });
});

for (const [id, vp] of [["INT-002", DESKTOP], ["INT-003", CELULAR]]) {
  caso(id, { cat: catI, descricao: `Página inicial: o nome digitado vira letreiro e chega às demonstrações (${vp.width}px)`, proc: "Escrever o nome no bloco, conferir o letreiro e a altura do palco, apertar Enter", esperado: "Letras com o nome, palco com a mesma altura, destino com o nome no campo e fora do endereço" }, async ({ page, r }) => {
    await abrir(page, HOME, vp); await page.evaluate(() => { const c = window.MDNMotion?.core, y = document.querySelector("#demonstracoes").offsetTop; if (window.MDNLenis) window.MDNLenis.scrollTo(y, { immediate: true, force: true }); else window.scrollTo(0, y); return !!c; });
    await page.waitForFunction(() => document.querySelector(".prova .letreiro").style.getPropertyValue("--corpo")); const alto = () => page.evaluate(() => document.querySelector("#demonstracoes").offsetHeight); const h0 = await alto();
    await page.fill("#prova-nome", "Ateliê da Nita"); const letras = await page.$$eval(".prova .letreiro:not(.prova__reflexo) span", (l) => l.map((x) => x.textContent).join(" ")); const h1 = await alto(); const cabe = await page.evaluate(() => { const l = document.querySelector(".prova .letreiro").getBoundingClientRect(), p = document.querySelector(".prova__palco").getBoundingClientRect(); return l.right <= p.right + 2 && l.left >= p.left - 2; });
    await page.press("#prova-nome", "Enter"); await page.waitForURL("**/demonstracoes/"); await page.waitForSelector("[data-bancada][data-pronta]"); const nome = await page.inputValue("#nome-negocio"), marca = await page.locator(".ex-marca").textContent();
    r(`${letras}; ${h0} → ${h1}; cabe: ${cabe}; ${nome} / ${marca}; ${page.url()}`); expect(letras).toBe("ATELIÊ DA NITA"); expect(h1).toBe(h0); expect(cabe).toBe(true); expect([nome, marca]).toEqual(["Ateliê da Nita", "Ateliê da Nita"]); expect(page.url()).not.toMatch(/Nita/);
  });
}

caso("INT-004", { cat: catI, descricao: "'Como funciona' saiu do menu, mas continua na página e no rodapé", proc: "Procurar a seção e o link do rodapé da página inicial", esperado: "Seção #como-funciona e link no rodapé" }, async ({ page, r }) => {
  await abrir(page, HOME, DESKTOP); const m = await page.evaluate(() => [!!document.querySelector("section#como-funciona"), document.querySelector(".footer a[href='#como-funciona']")?.textContent]); r(String(m)); expect(m).toEqual([true, "Como funciona"]);
});

caso("INT-005", { cat: catI, descricao: "Todo link interno das páginas leva a uma página e a uma âncora que existem", proc: "Ler href internos de todas as páginas e conferir arquivo e id; em /orcamento/#… conferir se o id é de uma solução ou de um negócio", esperado: "Nenhum link quebrado" }, async ({ r }) => {
  const arquivos = { "/": "index.html", "/catalogo/": "catalogo/index.html", "/demonstracoes/": "demonstracoes/index.html", "/duvidas/": "duvidas/index.html", "/orcamento/": "orcamento/index.html", "/criacao-de-sites-olinda-recife/": "criacao-de-sites-olinda-recife/index.html", "/privacidade/": "privacidade/index.html", "/404.html": "404.html" }, html = {}; for (const [k, f] of Object.entries(arquivos)) html[k] = await ler(f);
  const abas = new Set(["site", "catalogo", "agenda", "painel"]), ruins = []; let n = 0;
  const pedido = await ler("assets/premium/pedido.js"), pedivel = (a) => a.split(",").every((id) => new RegExp(`[\\s{]${id}: [{"]`).test(pedido));
  for (const [de, t] of Object.entries(html)) for (const [, href] of t.matchAll(/<a[^>]*\shref="([^"]*)"/g)) {
    if (/^(https?:|mailto:|tel:)/.test(href) || /\.(vcf|png|svg)$/.test(href)) continue; n += 1;
    const [rota, ancora] = href.split("#"), alvo = rota || de; if (!html[alvo]) { ruins.push(`${de} → ${href}`); continue; }
    if (ancora && !html[alvo].includes(`id="${ancora}"`) && !(alvo === "/demonstracoes/" && abas.has(ancora)) && !(alvo === "/orcamento/" && pedivel(ancora))) ruins.push(`${de} → ${href}`);
  }
  r(`${n} links; quebrados: ${ruins.join(", ") || "nenhum"}`); expect(ruins).toEqual([]);
});

caso("INT-006", { cat: catI, descricao: "Imagens e fonte novas leves", proc: "Medir os arquivos criados para as demonstrações", esperado: "Objetos até 30 KB, miniaturas até 5 KB, fonte até 25 KB" }, async ({ r }) => {
  const m = {}; for (const id of ["salao", "loja", "comida", "pet", "eventos", "saude", "servicos"]) for (const s of ["", "-mini"]) m[id + s] = (await readFile(new URL(`assets/img/objetos/${id}${s}.webp`, raiz))).length; const fonte = (await readFile(new URL("assets/fonts/gilda-display-latin-400-normal.woff2", raiz))).length;
  r(`${JSON.stringify(m)}; fonte ${fonte}`); Object.entries(m).forEach(([k, v]) => expect(v).toBeLessThan(k.endsWith("-mini") ? 5120 : 30720)); expect(fonte).toBeLessThan(25600);
});
