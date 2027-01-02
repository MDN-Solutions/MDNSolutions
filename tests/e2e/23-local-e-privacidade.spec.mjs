// Página de Olinda e Recife, aviso de privacidade e medição (desligada por padrão).
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { caso, expect, abrir, lerWhatsApp, HOME, CATALOGO, WA_NUMERO } from "../helpers.mjs";

const local = "Página de Olinda e Recife", priv = "Privacidade e medição";
const raiz = path.resolve(fileURLToPath(new URL("../..", import.meta.url)));
const LOCAL = "/criacao-de-sites-olinda-recife/", PRIVACIDADE = "/privacidade/";
const DESKTOP = { width: 1440, height: 900 };
const CELULAR = { width: 390, height: 844 };
const TODAS = [HOME, CATALOGO, "/demonstracoes/", "/duvidas/", "/orcamento/", LOCAL, PRIVACIDADE];
const limpo = (t) => t.replace(/\s+/g, " ").trim();
const assistente = (page) => page.locator("dialog.orc");

// ---------- Página local ----------

caso("LOC-001", { cat: local, descricao: "Nenhum parágrafo repete texto de outra página, e título, H1 e descrição são só dela", proc: "Comparar parágrafos e itens com mais de 40 caracteres com os das outras páginas, sem contar cabeçalho e rodapé", esperado: "Nenhum repetido; título, H1 e descrição diferentes de todos" }, async ({ page, r }) => {
  const ler = async (rota) => { await abrir(page, rota, DESKTOP); return page.evaluate(() => ({ titulo: document.title, h1: document.querySelector("h1").textContent.replace(/\s+/g, " ").trim(), desc: document.querySelector("meta[name=description]").content, textos: [...document.querySelectorAll("main p, main li, main dd, main td")].filter((e) => !e.querySelector("p, li")).map((e) => e.textContent.replace(/\s+/g, " ").trim()).filter((t) => t.length > 40) })); };
  const dela = await ler(LOCAL), repetidos = [], iguais = [];
  for (const rota of TODAS.filter((x) => x !== LOCAL)) { const o = await ler(rota); dela.textos.forEach((t) => { if (o.textos.includes(t)) repetidos.push(`${rota}: ${t.slice(0, 60)}`); }); ["titulo", "h1", "desc"].forEach((k) => { if (o[k] === dela[k]) iguais.push(`${rota} ${k}`); }); }
  r(`"${dela.titulo}" / "${dela.h1}"; ${dela.textos.length} textos; repetidos: ${repetidos.join(" | ") || "nenhum"}; iguais: ${iguais.join(", ") || "nenhum"}`);
  expect(dela.h1).toBe("Criação de sites em Olinda e Recife"); expect(repetidos).toEqual([]); expect(iguais).toEqual([]);
});

caso("LOC-002", { cat: local, descricao: "O lugar de cada projeto é o que a página inicial informa, e os links funcionam", proc: "Comparar os três projetos com a ficha 'Local' da página inicial; conferir âncoras e endereços", esperado: "Mesmos lugares; cada 'Ver o projeto' acha o projeto; 'Abrir o site' igual ao da página inicial" }, async ({ page, r }) => {
  await abrir(page, LOCAL, DESKTOP);
  const daqui = await page.evaluate(() => [...document.querySelectorAll(".caso")].map((c) => ({ id: c.dataset.id, lugar: c.querySelector(".caso__lugar").textContent.trim(), ancora: c.querySelector("a[href^='/#']").getAttribute("href"), site: c.querySelector("a[href^='http']").href })));
  await abrir(page, HOME, DESKTOP);
  const la = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll("[data-project]")].map((c) => [c.id, { lugar: [...c.querySelectorAll("dt")].find((d) => d.textContent === "Local")?.nextElementSibling.textContent || "", site: c.querySelector("a[href^='http']").href }])));
  r(daqui.map((d) => `${d.id}: ${d.lugar} / ${la[d.id]?.lugar}`).join("; ")); expect(daqui).toHaveLength(3);
  for (const d of daqui) { expect(`${d.lugar}, PE`).toBe(la[d.id].lugar); expect(d.site).toBe(la[d.id].site); expect(d.ancora).toBe(`/#${d.id}`); }
});

caso("LOC-003", { cat: local, descricao: "Nada inventado: sem preço, endereço, prazo em dias ou outro telefone", proc: "Procurar R$, rua, avenida, CEP, 'dias', 'semanas' e telefones no texto; ler as cidades citadas", esperado: "Nenhum; só Olinda e Recife; conversa com o número da MDN" }, async ({ page, r }) => {
  await abrir(page, LOCAL, DESKTOP); const texto = limpo(await page.locator("main").innerText());
  const achados = texto.match(/R\$|\b(rua|avenida|av\.|cep)\b|\b\d+ (dias|semanas|horas)\b|\(\d{2}\) ?\d{4,5}-?\d{4}|\b(Paulista|Jaboatão|Camaragibe|Igarassu|Caruaru)\b|garant/gi) || [];
  const zaps = await page.$$eval("main a[href*='wa.me']", (as) => as.map((a) => a.href)); r(`achados: ${achados.join(", ") || "nenhum"}; ${zaps.length} conversas: "${lerWhatsApp(zaps[0]).texto}"`);
  expect(achados).toEqual([]); expect(zaps.length).toBe(2); for (const z of zaps) { expect(lerWhatsApp(z).numero).toBe(WA_NUMERO); expect(lerWhatsApp(z).texto).toContain("sites em Olinda e Recife"); }
});

caso("LOC-004", { cat: local, descricao: "A sugestão de cada ramo é a mesma que o site já dá, e chega marcada no orçamento", proc: "Comparar nomes e ids com NEGOCIOS e SOLUCOES de pedido.js; abrir o orçamento de cada linha e ler ramo e soluções na mensagem", esperado: "7 ramos, na ordem do site, com soluções que o site sugere; todas na mensagem" }, async ({ page, r }) => {
  await abrir(page, LOCAL, DESKTOP);
  const site = await page.evaluate(async () => { const m = await import("/assets/premium/pedido.js"); return { negocios: m.NEGOCIOS, solucoes: m.SOLUCOES }; });
  const linhas = await page.$$eval(".ramo", (l) => l.map((x) => ({ nome: x.querySelector(".ramo__nome").textContent, ids: x.querySelector("[data-orcamento]").dataset.orcamento.split(","), href: x.querySelector("a").getAttribute("href") })));
  expect(linhas.map((l) => l.nome)).toEqual(Object.values(site.negocios).map((n) => n.nome)); const visto = [];
  for (const [i, l] of linhas.entries()) {
    const [ramo, ...ids] = l.ids; expect(site.negocios[ramo].nome).toBe(l.nome); expect(ids.every((id) => site.negocios[ramo].itens.includes(id))).toBe(true); expect(l.href).toBe(`/orcamento/#${l.ids.join(",")}`);
    await abrir(page, LOCAL, DESKTOP); await page.evaluate(() => sessionStorage.clear()); await page.locator(".ramo__link").nth(i).click(); await expect(assistente(page)).toBeVisible(); expect(new URL(page.url()).pathname).toBe(LOCAL);
    await page.locator(".orc__passos button").last().click(); const msg = lerWhatsApp(await page.locator("[data-orc-abrir]").getAttribute("href")).texto;
    expect(msg.toLowerCase()).toContain(l.nome.toLowerCase()); for (const id of ids) expect(msg).toContain(site.solucoes[id]); visto.push(`${l.nome}: ${ids.join("+")}`);
  }
  r(visto.join("; "));
});

caso("LOC-005", { cat: local, descricao: "A página é encontrada: rodapé de todas as páginas, sobre, dúvidas e sitemap", proc: "Procurar o link em cada página e no sitemap; ler os dados estruturados", esperado: "Link no rodapé das 7 páginas, no Sobre da inicial e na resposta sobre cidades; Service com Olinda e Recife, sem endereço" }, async ({ page, request, r }) => {
  const sem = []; for (const rota of TODAS) { await abrir(page, rota, DESKTOP); if (!(await page.locator(`footer a[href="${LOCAL}"]`).count())) sem.push(rota); }
  await abrir(page, HOME, DESKTOP); const sobre = await page.locator(`#sobre a[href="${LOCAL}"]`).count(); await abrir(page, "/duvidas/", DESKTOP); const duvida = await page.locator(`#regiao-atendida a[href="${LOCAL}"]`).count();
  await abrir(page, LOCAL, DESKTOP); const grafo = JSON.parse(await page.locator("script[type='application/ld+json']").textContent())["@graph"], servico = grafo.find((x) => x["@type"] === "Service");
  const mapa = (await (await request.get("/sitemap.xml")).text()).includes(LOCAL); r(`sem link: ${sem.join(", ") || "nenhuma"}; sobre ${sobre}; dúvidas ${duvida}; sitemap ${mapa}; área ${servico.areaServed.map((a) => a.name).join(" e ")}`);
  expect(sem).toEqual([]); expect([sobre, duvida, mapa]).toEqual([1, 1, true]); expect(servico.areaServed.map((a) => a.name)).toEqual(["Olinda", "Recife"]); expect(JSON.stringify(grafo)).not.toMatch(/address|priceRange|openingHours|aggregateRating/);
});

// ---------- Privacidade ----------

caso("PRI-001", { cat: priv, descricao: "O aviso de privacidade está no rodapé de todas as páginas", proc: "Procurar o link no rodapé das 7 páginas e abrir", esperado: "Link em todas; a página responde 200 com os sete assuntos" }, async ({ page, r }) => {
  const sem = []; for (const rota of TODAS) { await abrir(page, rota, CELULAR); if (!(await page.locator(`footer a[href="${PRIVACIDADE}"]`).isVisible())) sem.push(rota); }
  const abriu = page.waitForEvent("load"); await page.locator(`footer a[href="${PRIVACIDADE}"]`).click(); await abriu; await expect(page).toHaveURL(new RegExp(`${PRIVACIDADE}$`)); const assuntos = (await page.locator("main h2").allTextContents()).map(limpo); r(`sem link: ${sem.join(", ") || "nenhuma"}; ${assuntos.join(", ")}`);
  expect(sem).toEqual([]); expect(assuntos).toEqual(["O que você escreve", "O que fica no navegador", "Links que você compartilha", "Sites de clientes", "Hospedagem", "Medição de visitas", "Seus dados nas conversas"]);
});

caso("PRI-002", { cat: priv, descricao: "O que o aviso diz é o que o site faz: armazenamento, cookies e rede", proc: "Usar pedido, orçamento, demonstração com logo e link compartilhado; listar chaves guardadas, cookies e pedidos a outros endereços", esperado: "Só as chaves citadas no aviso, na sessão; nenhum cookie nem armazenamento permanente; nenhum pedido de fora; o texto digitado no orçamento não é guardado" }, async ({ page, context, externas, r }) => {
  const SEGREDO = "Padaria Secreta do Zé"; await abrir(page, PRIVACIDADE, DESKTOP); const citadas = (await page.$$eval("[data-chaves]", (l) => l.flatMap((e) => e.dataset.chaves.split(" ")))).sort(); const vistas = new Set(), anotar = async () => (await page.evaluate(() => Object.keys(sessionStorage))).forEach((k) => vistas.add(k));
  await abrir(page, CATALOGO, DESKTOP); await page.locator("[data-solucao] button, button[data-solucao]").first().click(); await anotar();
  await page.locator(".header__cta").click(); await expect(assistente(page)).toBeVisible(); await page.locator("dialog.orc input[type=radio][value=outro]").check({ force: true }); await page.locator("dialog.orc .orc__texto input").first().fill(SEGREDO); await page.locator("dialog.orc input[name=orc-hoje], dialog.orc input[type=checkbox]").first().check({ force: true }); await anotar();
  const guardado = await page.evaluate(() => JSON.stringify({ ...sessionStorage })); await page.keyboard.press("Escape");
  await abrir(page, "/demonstracoes/", DESKTOP); await page.waitForSelector("[data-bancada][data-pronta]"); await page.fill("#nome-negocio", "Loja de Teste"); await page.locator("input[name=cor]").nth(2).check({ force: true }); await anotar();
  await page.evaluate(() => { const c = document.createElement("canvas"); c.width = 60; c.height = 40; c.getContext("2d").fillRect(5, 5, 40, 20); return new Promise((ok) => c.toBlob((b) => { const d = new DataTransfer(); d.items.add(new File([b], "logo.png", { type: "image/png" })); const i = document.querySelector("input[type=file]"); i.files = d.files; i.dispatchEvent(new Event("change", { bubbles: true })); ok(); })); });
  await page.waitForFunction(() => sessionStorage.getItem("mdn-demo-logo")); await anotar();
  await page.goto("/duvidas/"); await page.goto("/demonstracoes/#ideia=1&r=loja&l=vitrine&n=Loja%20da%20Ana"); await page.waitForSelector("[data-bancada][data-pronta]"); await page.waitForTimeout(300); await anotar();
  const cookies = await context.cookies(), permanente = await page.evaluate(async () => [Object.keys(localStorage).length, (await indexedDB.databases()).length, (await caches.keys()).length]);
  r(`citadas: ${citadas.join(", ")}; vistas: ${[...vistas].sort().join(", ")}; cookies ${cookies.length}; permanente ${permanente.join("/")}; pedidos de fora ${externas.length}; digitado guardado ${guardado.includes(SEGREDO)}`);
  expect([...vistas].sort()).toEqual(citadas); expect(cookies).toEqual([]); expect(permanente).toEqual([0, 0, 0]); expect(externas).toEqual([]); expect(guardado).not.toContain(SEGREDO);
});

// ---------- Medição ----------

const ID = "0f8fad5b-d9cb-469f-a165-70867728950e", CASA = "https://www.mdnsolutions.com.br", GATEWAY = "https://gateway.umami.is/api/send";
const TIPOS = { html: "text/html; charset=utf-8", css: "text/css", js: "text/javascript", mjs: "text/javascript", webp: "image/webp", png: "image/png", svg: "image/svg+xml", woff2: "font/woff2", ico: "image/x-icon", vcf: "text/vcard" };
// cópia do site com a medição ligada, servida pelo teste como se fosse o endereço de verdade: nada vai à internet
async function comMedicao(browser, { id = ID, ...opcoes } = {}, usar) {
  const pasta = mkdtempSync(path.join(tmpdir(), "mdn-")), ignorar = new Set([".git", "node_modules", "docs", "tests"]);
  const ctx = await browser.newContext({ viewport: DESKTOP, locale: "pt-BR", ...opcoes.contexto }), envios = [], fora = [];
  try {
    cpSync(raiz, pasta, { recursive: true, filter: (o) => !ignorar.has(path.basename(o)) });
    const dados = path.join(pasta, "tools/partes/dados.mjs"); writeFileSync(dados, readFileSync(dados, "utf8").replace('medicao = ""', `medicao = "${id}"`)); execFileSync("node", ["tools/partes/atualizar.mjs"], { cwd: pasta });
    if (opcoes.antes) await ctx.addInitScript(opcoes.antes);
    await ctx.route("**/*", async (rota) => {
      const q = rota.request(), u = new URL(q.url());
      if (u.href === GATEWAY) { envios.push({ corpo: q.postDataJSON(), cabecalhos: await q.allHeaders() }); return rota.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" }, body: "{}" }); }
      if (u.origin !== CASA) { fora.push(u.href); return rota.fulfill({ status: 200, contentType: "text/html", body: "<title>fora</title>" }); }
      const arquivo = path.join(pasta, decodeURIComponent(u.pathname), u.pathname.endsWith("/") ? "index.html" : ""); return existsSync(arquivo) ? rota.fulfill({ status: 200, contentType: TIPOS[arquivo.split(".").pop()] || "application/octet-stream", body: readFileSync(arquivo) }) : rota.fulfill({ status: 404, body: "" });
    });
    await usar({ page: await ctx.newPage(), ctx, envios, fora, pasta });
  } finally { await ctx.close(); rmSync(pasta, { recursive: true, force: true }); }
}

caso("MED-001", { cat: priv, descricao: "Desligada: o módulo de medição nem é baixado e o aviso diz que nada é contado", proc: "Abrir as 7 páginas, clicar e listar os arquivos pedidos; ler o aviso", esperado: "Nenhum pedido a medicao.js nem a outro endereço; 'Hoje o site não conta visitas nem toques'" }, async ({ page, externas, r }) => {
  const pedidos = []; page.on("request", (q) => pedidos.push(q.url())); for (const rota of TODAS) { await abrir(page, rota, DESKTOP); await page.waitForTimeout(200); }
  const aviso = limpo(await page.locator("section[aria-labelledby=medicao] div").innerText()); r(`medicao.js pedido ${pedidos.filter((u) => u.includes("medicao.js")).length} vez(es); de fora ${externas.length}; aviso: ${aviso}`);
  expect(pedidos.some((u) => u.includes("medicao.js"))).toBe(false); expect(externas).toEqual([]); expect(aviso).toContain("não conta visitas nem toques"); expect(readFileSync(path.join(raiz, "assets/premium/funcoes.js"), "utf8")).toContain('const MEDICAO = "";');
});

caso("MED-002", { cat: priv, descricao: "Ligada: cada visita e cada toque contam uma vez, com a página e a origem", pre: "Cópia do site com um id de exemplo; gateway do Umami respondido pelo teste.", proc: "Chegar do Instagram com utm_source à página local, tocar no WhatsApp, abrir o orçamento, concluir; abrir o catálogo", esperado: "1 visita por página, com caminho, campanha e domínio de origem; 1 evento por toque; aviso de privacidade trocado" }, async ({ browser, r }) => {
  await comMedicao(browser, {}, async ({ page, ctx, envios, pasta }) => {
    await page.goto(`${CASA}${LOCAL}?utm_source=instagram&utm_campaign=bio&nome=Maria%20da%20Silva`, { referer: "https://l.instagram.com/?u=segredo" }); await expect.poll(() => envios.length).toBe(1); const visita = envios[0].corpo;
    await Promise.all([ctx.waitForEvent("page"), page.locator("main a[href*='wa.me']").first().click()]); await page.locator(".ramo__link").first().click(); await expect(assistente(page)).toBeVisible(); await page.locator(".orc__passos button").last().click(); await Promise.all([ctx.waitForEvent("page"), page.locator("[data-orc-abrir]").click()]); await page.waitForTimeout(300);
    const nomes = envios.slice(1).map((e) => e.corpo.payload.name); await page.goto(`${CASA}/catalogo/`); await expect.poll(() => envios.filter((e) => e.corpo.payload.url === "/catalogo/").length).toBe(2); const catalogo = envios.filter((e) => e.corpo.payload.url === "/catalogo/").map((e) => e.corpo.payload.name || "visita");
    const aviso = readFileSync(path.join(pasta, "privacidade/index.html"), "utf8"); r(`visita: ${JSON.stringify(visita)}; toques: ${nomes.join(", ")}; catálogo: ${catalogo.join(", ")}`);
    expect(visita).toEqual({ type: "event", payload: { website: ID, hostname: "www.mdnsolutions.com.br", url: `${LOCAL}?utm_source=instagram&utm_campaign=bio`, title: expect.stringContaining("Olinda e Recife"), referrer: "https://l.instagram.com/", language: "pt-BR", screen: expect.stringMatching(/^\d+x\d+$/) } });
    for (const n of ["click_whatsapp", "start_quote_assistant", "complete_quote_assistant"]) expect(nomes.filter((x) => x === n).length, n).toBe(n === "click_whatsapp" ? 2 : 1); expect(catalogo.sort()).toEqual(["view_catalog", "visita"]);
    expect(aviso).toContain("O site conta visitas com o Umami"); expect(aviso).not.toContain("não conta visitas"); expect(envios.every((e) => !e.cabecalhos.cookie && !e.cabecalhos.referer)).toBe(true);
  });
});

caso("MED-003", { cat: priv, descricao: "Ligada: nada do que se digita nem o nome num link compartilhado é enviado", pre: "Cópia do site com um id de exemplo.", proc: "Abrir um link de ideia com nome, digitar nome de negócio e texto do orçamento, tocar em tudo e procurar esses textos nos envios", esperado: "Nenhum envio com o que foi digitado, com o que vem depois do # ou com parâmetro desconhecido" }, async ({ browser, r }) => {
  await comMedicao(browser, {}, async ({ page, envios }) => {
    await page.goto(`${CASA}/demonstracoes/?cpf=12345678900#ideia=1&r=loja&l=vitrine&n=Loja%20da%20Ana`); await page.waitForSelector("[data-bancada][data-pronta]"); await page.fill("#nome-negocio", "Padaria do Zé"); await page.locator("input[name=cor]").nth(3).check({ force: true });
    await page.locator(".header__cta").click(); await expect(assistente(page)).toBeVisible(); await page.locator("dialog.orc input[value=outro]").check({ force: true }); await page.locator("dialog.orc .orc__texto input").first().fill("Oficina do Chico"); await page.waitForTimeout(400);
    const tudo = JSON.stringify(envios.map((e) => e.corpo)); r(`${envios.length} envios: ${envios.map((e) => e.corpo.payload.name || "visita").join(", ")}`); expect(envios.length).toBeGreaterThan(2);
    for (const t of ["Ana", "Padaria", "Zé", "Chico", "ideia=", "cpf", "123456"]) expect(tudo, t).not.toContain(t);
  });
});

caso("MED-004", { cat: priv, descricao: "Ligada: quem pede para não ser seguido não conta, e cópias do site também não", pre: "Cópia do site com um id de exemplo.", proc: "Abrir com Do Not Track, com Global Privacy Control e num endereço de prévia", esperado: "Nenhum envio nos três; site sem erro" }, async ({ browser, r }) => {
  const visto = [];
  for (const [nome, antes] of [["Do Not Track", () => Object.defineProperty(Navigator.prototype, "doNotTrack", { get: () => "1" })], ["Global Privacy Control", () => Object.defineProperty(Navigator.prototype, "globalPrivacyControl", { get: () => true })]]) await comMedicao(browser, { antes }, async ({ page, envios }) => { const erros = []; page.on("pageerror", (e) => erros.push(e.message)); await page.goto(`${CASA}/`); await page.waitForTimeout(600); await page.locator(".header__cta").click(); await expect(assistente(page)).toBeVisible(); visto.push(`${nome}: ${envios.length} envios, ${erros.length} erros`); expect([envios.length, erros.length]).toEqual([0, 0]); });
  await comMedicao(browser, {}, async ({ page, ctx, envios, pasta }) => {
    const PREVIA = "https://mdnsolutions-git-teste.vercel.app"; await ctx.route(`${PREVIA}/**`, (rota) => { const u = new URL(rota.request().url()), a = path.join(pasta, u.pathname, u.pathname.endsWith("/") ? "index.html" : ""); return existsSync(a) ? rota.fulfill({ status: 200, contentType: TIPOS[a.split(".").pop()] || "application/octet-stream", body: readFileSync(a) }) : rota.fulfill({ status: 404, body: "" }); });
    await page.goto(`${PREVIA}/`); await page.waitForTimeout(600); visto.push(`prévia: ${envios.length} envios`); expect(envios).toEqual([]);
  });
  r(visto.join("; "));
});

caso("MED-005", { cat: priv, descricao: "Um id errado não é gravado nas páginas", proc: "Rodar o gerador numa cópia com medicao = 'meu-site'", esperado: "Para com uma mensagem e sai com erro" }, async ({ r }) => {
  const pasta = mkdtempSync(path.join(tmpdir(), "mdn-")), ignorar = new Set([".git", "node_modules", "docs", "tests", "projects", "fonts"]); let saida = "", codigo = 0;
  try { cpSync(raiz, pasta, { recursive: true, filter: (o) => !ignorar.has(path.basename(o)) }); const dados = path.join(pasta, "tools/partes/dados.mjs"); writeFileSync(dados, readFileSync(dados, "utf8").replace('medicao = ""', 'medicao = "meu-site"')); execFileSync("node", ["tools/partes/atualizar.mjs"], { cwd: pasta, stdio: "pipe" }); } catch (e) { saida = String(e.stderr); codigo = e.status; }
  const gravou = readFileSync(path.join(pasta, "assets/premium/funcoes.js"), "utf8").includes("meu-site"); rmSync(pasta, { recursive: true, force: true }); r(`código ${codigo}; gravou ${gravou}; ${limpo(saida).match(/medicao: [^.]*?0{12}/)?.[0] || ""}`); expect(codigo).toBe(1); expect(gravou).toBe(false); expect(saida).toContain("o id do site no Umami tem o formato");
});
