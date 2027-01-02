// Partes comuns (cabeçalho, botão de WhatsApp, rodapé), rótulos dos botões, orçamento por endereço e caminho de quem já é cliente.
import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { caso, expect, abrir, aguardarRolagem, lerWhatsApp, HOME, CATALOGO, WA_NUMERO } from "../helpers.mjs";

const cat = "Partes comuns e contato";
const raiz = path.resolve(fileURLToPath(new URL("../..", import.meta.url)));
const DESKTOP = { width: 1440, height: 900 };
const CELULAR = { width: 390, height: 844 };
const ROTAS = [HOME, CATALOGO, "/demonstracoes/", "/duvidas/", "/orcamento/"];
const MENU = ["Soluções", "Projetos", "Demonstrações", "Sobre", "Dúvidas"];
const assistente = (page) => page.locator("dialog.orc");
// /orcamento/ abre as etapas sozinha: para olhar a página, fecha antes
const abrirPagina = async (page, rota, vp) => { await abrir(page, rota, vp); if (rota === "/orcamento/") { await expect(assistente(page)).toBeVisible(); await page.keyboard.press("Escape"); await expect(assistente(page)).toBeHidden(); } };
const limpo = (t) => t.replace(/\s+/g, " ").trim();

// ---------- Partes geradas ----------

caso("PAR-001", { cat, descricao: "Cabeçalho, botão de WhatsApp, rodapé e número em dia em todas as páginas", pre: "Nenhuma.", proc: "node tools/partes/atualizar.mjs --ver", esperado: "Sai com 0: nada foi mudado à mão" }, async ({ r }) => {
  let saida = "", codigo = 0;
  try { saida = execFileSync("node", ["tools/partes/atualizar.mjs", "--ver"], { cwd: raiz, encoding: "utf8" }); } catch (e) { saida = e.stdout; codigo = e.status; }
  r(saida.trim()); expect(codigo).toBe(0);
});

caso("PAR-002", { cat, descricao: "Trocar o número em um lugar só troca em todos", pre: "Cópia do site numa pasta temporária.", proc: "Pôr outro número em tools/partes/dados.mjs, rodar o gerador e procurar o número antigo em páginas, scripts, cartão de contato e dados estruturados", esperado: "Nenhum resto do número antigo; o novo nos links, no texto, no .vcf, no JSON-LD e no script; QR Code refeito" }, async ({ r }) => {
  const pasta = mkdtempSync(path.join(tmpdir(), "mdn-")), novo = "5581912345678";
  try {
    const ignorar = new Set([".git", "node_modules", "docs", "tests", "fonts", "projects"]);
    cpSync(raiz, pasta, { recursive: true, filter: (o) => !ignorar.has(path.basename(o)) });
    const dados = path.join(pasta, "tools/partes/dados.mjs"); writeFileSync(dados, readFileSync(dados, "utf8").replace(WA_NUMERO, novo));
    const qr = readFileSync(path.join(pasta, "assets/img/qr-whatsapp.svg"), "utf8");
    execFileSync("node", ["tools/partes/atualizar.mjs"], { cwd: pasta });
    const ler = (a) => readFileSync(path.join(pasta, a), "utf8"), arquivos = ["index.html", "404.html", "catalogo/index.html", "demonstracoes/index.html", "duvidas/index.html", "orcamento/index.html", "assets/premium/pedido.js", "assets/premium/orcamento.js", "assets/mdn-solutions.vcf"];
    const restos = arquivos.filter((a) => /5581998576040|99857-?6040/.test(ler(a)));
    const certos = { texto: ler("index.html").includes("(81) 91234-5678"), dados: ler("index.html").includes('"telephone": "+55-81-91234-5678"'), cartao: ler("assets/mdn-solutions.vcf").includes(`:+${novo}`), script: ler("assets/premium/pedido.js").includes(`NUMERO = "${novo}"`), qr: ler("assets/img/qr-whatsapp.svg") !== qr };
    r(`restos em: ${restos.join(", ") || "nenhum"}; ${JSON.stringify(certos)}`);
    expect(restos).toEqual([]); expect(Object.values(certos).every(Boolean)).toBe(true);
  } finally { rmSync(pasta, { recursive: true, force: true }); }
});

caso("PAR-003", { cat, descricao: "Mesmo menu, na mesma ordem, em todas as páginas, com a página atual marcada", proc: "Ler o menu do computador e o do celular de cada página e o destino de cada item", esperado: "Soluções, Projetos, Demonstrações, Sobre e Dúvidas nos dois; só a página atual marcada; todo destino existe" }, async ({ page, request, r }) => {
  const atual = { [CATALOGO]: "Soluções", "/demonstracoes/": "Demonstrações", "/duvidas/": "Dúvidas" }, res = [];
  for (const rota of ROTAS) {
    await abrirPagina(page, rota, DESKTOP);
    const e = await page.evaluate(() => { const ler = (s) => [...document.querySelectorAll(s)].map((a) => a.textContent.trim()); return { pc: ler(".header__nav-link"), cel: ler(".header__panel-link"), marcada: ler('.header__nav-link[aria-current="page"]'), destinos: [...document.querySelectorAll(".header__nav-link, .footer a[href^='/'], .footer a[href^='#']")].map((a) => a.href) }; });
    expect(e.pc).toEqual(MENU); expect(e.cel).toEqual(MENU); expect(e.marcada).toEqual(atual[rota] ? [atual[rota]] : []);
    for (const url of new Set(e.destinos)) { const u = new URL(url), resposta = await request.get(u.pathname); expect(resposta.status(), url).toBe(200); if (u.hash) expect(await resposta.text(), url).toContain(`id="${u.hash.slice(1)}"`); }
    res.push(`${rota}: ${e.marcada[0] || "nenhum marcado"}, ${new Set(e.destinos).size} destinos`);
  }
  r(res.join("; "));
});

// ---------- Um rótulo, um destino ----------

caso("ROT-001", { cat, descricao: "'Pedir orçamento' abre o assistente e 'Falar no WhatsApp' abre a conversa, em todas as páginas", proc: "Ler o texto e o destino de todos os links e botões das cinco páginas, no HTML e depois de montados", esperado: "Cada rótulo com um só tipo de destino; nenhum rótulo antigo para as mesmas ações" }, async ({ page, r }) => {
  const res = [], antigos = /Solicitar orçamento|Fale com a MDN|Falar com a MDN|Conversar pelo WhatsApp|Revisar pedido/;
  for (const rota of ROTAS) {
    await abrirPagina(page, rota, DESKTOP);
    if (rota === HOME || rota === CATALOGO) { // com a folha do pedido montada (a marcação da inicial já chega ao catálogo)
      await page.locator("#solucoes").scrollIntoViewIfNeeded(); await page.waitForFunction(() => document.querySelector("[data-solucao] button"));
      if (rota === HOME) await page.locator('[data-negocio="loja"]').click();
      await expect(page.locator(".bandeja__acoes")).toBeVisible();
    }
    const links = await page.$$eval("a, button", (l) => l.map((a) => ({ texto: a.textContent.replace(/\s+/g, " ").trim(), href: a.getAttribute("href") || "", etapas: a.matches("a[data-orcamento]") })));
    const pedir = links.filter((l) => /^Pedir orçamento/.test(l.texto)), falar = links.filter((l) => /^Falar no WhatsApp/.test(l.texto));
    for (const l of pedir) expect(l, rota).toMatchObject({ etapas: true, href: expect.stringMatching(/^\/orcamento\/(#[a-z,]+)?$/) });
    for (const l of falar) expect(l, rota).toMatchObject({ etapas: false, href: expect.stringContaining(`wa.me/${WA_NUMERO}?text=`) });
    expect(links.filter((l) => antigos.test(l.texto)), rota).toEqual([]);
    res.push(`${rota}: ${pedir.length} pedir, ${falar.length} falar`);
  }
  r(res.join("; "));
});

caso("ROT-002", { cat, descricao: "Violeta só em conversão: o botão branco navega", proc: "Ler a cor de fundo e o destino de cada botão grande das páginas", esperado: "Todo botão violeta leva ao orçamento, ao WhatsApp ou ao envio do formulário; todo botão branco leva a outra parte do site ou é ação do exemplo" }, async ({ page, r }) => {
  const res = [];
  for (const rota of ROTAS) {
    await abrirPagina(page, rota, DESKTOP);
    const b = await page.$$eval(".button--action, .button--primary", (l) => l.map((a) => ({ texto: a.textContent.replace(/\s+/g, " ").trim().slice(0, 40), cor: getComputedStyle(a).backgroundColor, conversao: a.matches("[data-orcamento], [href*='wa.me'], [type=submit], [data-wa-open]"), acao: a.classList.contains("button--action") })));
    for (const x of b) { expect(x.conversao, `${rota} ${x.texto}`).toBe(x.acao); if (x.acao) expect(x.cor, x.texto).toBe("rgb(123, 63, 242)"); }
    res.push(`${rota}: ${b.filter((x) => x.acao).length} violeta, ${b.filter((x) => !x.acao).length} branco`);
  }
  r(res.join("; "));
});

caso("ROT-003", { cat, descricao: "Todo link tem endereço, inclusive os que os scripts criam", proc: "Abrir as cinco páginas, rolar até o fim e procurar <a> sem href; no catálogo, também depois de marcar e desmarcar uma solução", esperado: "Nenhum link sem endereço (o Lighthouse reprova o SEO da página por um só)" }, async ({ page, r }) => {
  const visto = [], sem = () => page.evaluate(() => [...document.querySelectorAll("a:not([href]), a[href='']")].map((a) => a.className || a.textContent.trim()));
  for (const rota of ROTAS) {
    await abrirPagina(page, rota, DESKTOP); await page.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight) { window.scrollTo(0, y); await new Promise((ok) => setTimeout(ok, 60)); } });
    const vazios = await sem(); if (rota === CATALOGO) { const mais = page.locator("[data-solucao] button, button[data-solucao]").first(); await mais.click(); await expect(page.locator(".bandeja")).toHaveClass(/is-on/); await mais.click(); await expect(page.locator(".bandeja")).not.toHaveClass(/is-on/); vazios.push(...(await sem())); }
    visto.push(`${rota}: ${vazios.join(", ") || "nenhum"}`); expect(vazios).toEqual([]);
  }
  r(visto.join(" | "));
});

caso("ROT-004", { cat, descricao: "Botão de contorno tem o mesmo desenho em link e em <button>, em todas as páginas", proc: "Ler o fundo de cada .button e comparar com o que o navegador dá a um <button> sem estilo", esperado: "Nenhum com o cinza do navegador" }, async ({ page, r }) => {
  const visto = [];
  for (const rota of ROTAS) {
    await abrirPagina(page, rota, DESKTOP);
    const v = await page.evaluate(() => { const cru = document.createElement("button"); cru.style.cssText = "all: revert"; document.body.append(cru); const padrao = getComputedStyle(cru).backgroundColor; cru.remove(); const todos = [...document.querySelectorAll(".button")]; return { total: todos.length, ruins: todos.filter((e) => getComputedStyle(e).backgroundColor === padrao).map((e) => e.textContent.replace(/\s+/g, " ").trim()) }; });
    visto.push(`${rota} ${v.total} botões, ${v.ruins.join(", ") || "todos certos"}`); expect.soft(v.total, rota).toBeGreaterThan(0); expect.soft(v.ruins, rota).toEqual([]);
  }
  r(visto.join(" | "));
});

// ---------- Contato sempre à mão no celular ----------

for (const [id, vp] of [["FLU-001", CELULAR], ["FLU-002", { width: 360, height: 800 }], ["FLU-003", { width: 768, height: 1024 }]]) {
  caso(id, { cat, descricao: `${vp.width}×${vp.height}: contato à vista em toda a rolagem, com um só botão fixo, que não tampa nenhum controle`, proc: "Descer cada página de meia em meia tela; em cada parada contar os botões fixos, procurar um caminho de contato e o que está embaixo do botão", esperado: "Orçamento ou WhatsApp à vista em todas as paradas; no máximo um botão fixo; nenhum botão, campo ou link com mais de 30% embaixo dele" }, async ({ page, r }) => {
    const res = [];
    for (const rota of ROTAS) {
      await abrirPagina(page, rota, vp); let paradas = 0, semContato = 0, demais = 0; const cobertos = new Set();
      for (let y = 0, fim = 0; !fim; y += vp.height / 2) {
        await page.evaluate((v) => window.scrollTo({ top: v, behavior: "instant" }), y); await page.waitForTimeout(330);
        const e = await page.evaluate(() => {
          const aVista = (el) => { const b = el.getBoundingClientRect(), c = getComputedStyle(el); return b.width > 0 && c.visibility === "visible" && Number(c.opacity) > 0.5 && b.top >= 0 && b.bottom <= innerHeight + 1; };
          const fixos = [...document.querySelectorAll(".wa-float, .autoplay")].filter(aVista), f = fixos.find((x) => x.matches(".wa-float")), tampados = [];
          if (f) { const b = f.getBoundingClientRect(); document.querySelectorAll("main :is(a, button, input, select, textarea, summary), footer a").forEach((el) => { const a = el.getBoundingClientRect(); const w = Math.min(a.right, b.right) - Math.max(a.left, b.left), h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top); if (a.width && w > 0 && h > 0 && (w * h) / (a.width * a.height) > 0.3 && getComputedStyle(el).visibility === "visible") tampados.push(el.textContent.replace(/\s+/g, " ").trim().slice(0, 30) || el.className); }); }
          return { fixos: fixos.length, contato: aVista(document.querySelector(".header__cta")) || !!f, tampados, fim: scrollY + innerHeight >= document.documentElement.scrollHeight - 2 };
        });
        paradas += 1; semContato += e.contato ? 0 : 1; demais += e.fixos > 1 ? 1 : 0; e.tampados.forEach((t) => cobertos.add(t)); fim = e.fim;
      }
      res.push({ rota, paradas, semContato, demais, cobertos: [...cobertos] });
    }
    r(JSON.stringify(res)); for (const x of res) { expect(x.semContato, x.rota).toBe(0); expect(x.demais, x.rota).toBe(0); expect(x.cobertos, x.rota).toEqual([]); }
  });
}

caso("FLU-004", { cat, descricao: "Botão de WhatsApp: fora da abertura, longe do fim da página e recolhido onde já há contato", proc: "Em 390×844, ler o botão no topo, depois de uma tela, na seção Contato e no fim de cada página", esperado: "Escondido no topo, no contato e no rodapé; visível no meio, com nome acessível e conversa com mensagem" }, async ({ page, r }) => {
  const res = [], ver = () => page.evaluate(() => getComputedStyle(document.querySelector(".wa-float")).visibility === "visible");
  const ir = async (fn, arg) => { await page.evaluate(fn, arg); await aguardarRolagem(page); await page.waitForTimeout(450); return ver(); };
  for (const rota of [HOME, CATALOGO, "/duvidas/"]) {
    await abrir(page, rota, CELULAR); const topo = await ver();
    const meio = await ir((s) => document.querySelector(s).scrollIntoView({ block: "start", behavior: "instant" }), { [HOME]: "#como-funciona", [CATALOGO]: "#projetos", "/duvidas/": "#dominio" }[rota]);
    const contato = rota === "/duvidas/" ? false : await ir(() => document.querySelector("#contato").scrollIntoView({ block: "start", behavior: "instant" }));
    const fim = await ir(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" })); res.push({ rota, topo, meio, contato, fim });
  }
  const link = await page.locator(".wa-float").evaluate((a) => ({ nome: a.textContent.replace(/\s+/g, " ").trim(), href: a.href, w: Math.round(a.getBoundingClientRect().width), h: Math.round(a.getBoundingClientRect().height) }));
  r(`${JSON.stringify(res)}; ${JSON.stringify(link)}`);
  for (const x of res) expect(x).toMatchObject({ topo: false, meio: true, contato: false, fim: false });
  expect(link.nome).toContain("WhatsApp"); expect(lerWhatsApp(link.href).texto).toContain("Olá!"); expect([link.w, link.h]).toEqual([52, 52]);
});

caso("FLU-005", { cat, descricao: "Menu do celular sem rolagem em 360×800, com os três caminhos de contato", proc: "Abrir o menu das cinco páginas, medir a rolagem do painel e ler os caminhos", esperado: "Painel sem rolagem; Pedir orçamento, Falar no WhatsApp e Já sou cliente com alvos de 44 px ou mais" }, async ({ page, r }) => {
  const res = [];
  for (const rota of ROTAS) {
    await abrirPagina(page, rota, { width: 360, height: 800 }); await page.locator(".header__menu-button").click(); await expect(page.locator("#menu-mobile")).toHaveAttribute("data-open", "true");
    const e = await page.evaluate(() => { const p = document.getElementById("menu-mobile"); return { sobra: p.scrollHeight - p.clientHeight, baixos: [...p.querySelectorAll("a, button")].filter((a) => a.getBoundingClientRect().height < 44).length, caminhos: [...p.querySelectorAll(".header__panel-footer :is(a, button)")].map((a) => a.textContent.replace(/\s+/g, " ").trim()) }; });
    res.push(`${rota}: sobra ${e.sobra}px, ${e.caminhos.length} caminhos`); expect(e.sobra, rota).toBeLessThanOrEqual(0); expect(e.baixos, rota).toBe(0);
    for (const nome of ["Pedir orçamento", "Falar no WhatsApp", "Já sou cliente"]) expect(e.caminhos.some((c) => c.startsWith(nome)), `${rota} ${nome}`).toBe(true);
  }
  r(res.join("; "));
});

caso("FLU-006", { cat, descricao: "Pelo menu do celular: o assistente abre com o menu fechado e, ao fechar, o foco volta para o botão do menu", proc: "Abrir o menu no catálogo, tocar em Pedir orçamento e fechar com Esc: com calma e com o menu ainda saindo da tela", esperado: "Menu fechado, assistente aberto; depois, foco no botão do menu e página livre, nos dois ritmos" }, async ({ page, r }) => {
  const visto = [];
  for (const ritmo of ["com calma", "na hora"]) {
    await abrir(page, CATALOGO, CELULAR);
    // "na hora": o menu leva 20 s para sumir, e o Esc chega no meio. Era assim que o foco caía num link que ia desaparecer
    if (ritmo === "na hora") await page.addStyleTag({ content: ".header__panel[data-open='false'] { transition: visibility 0s linear 20s !important; }" });
    await page.locator(".header__menu-button").click(); await page.locator(".header__panel-footer [data-orcamento]").click(); await expect(assistente(page)).toBeVisible();
    const a = await page.evaluate(() => ({ menu: document.getElementById("menu-mobile").dataset.open, inerte: document.querySelector("main").inert })); if (ritmo === "com calma") await page.waitForTimeout(400);
    await page.keyboard.press("Escape"); await expect(assistente(page)).toBeHidden(); await page.waitForFunction(() => !document.documentElement.classList.contains("orc-aberto"));
    const b = await page.evaluate(() => ({ foco: document.activeElement.className, trava: document.documentElement.style.overflow }));
    visto.push(`${ritmo}: ${JSON.stringify(a)}; ${JSON.stringify(b)}`); expect(a).toEqual({ menu: "false", inerte: false }); expect(b.foco).toContain("header__menu-button"); expect(b.trava).not.toBe("hidden");
  }
  r(visto.join(" | "));
});

caso("FLU-007", { cat, descricao: "Rolagem automática no celular: começa pelo menu e some quando termina", proc: "Em 390×844, abrir o menu da inicial, tocar em Rolagem automática, pausar, continuar e tocar na página", esperado: "A página anda com o painel à vista e o botão do WhatsApp recolhido; depois do toque na página, o painel sai" }, async ({ page, r }) => {
  await abrir(page, HOME, CELULAR); const antes = await page.locator(".tour").isVisible();
  await page.locator(".header__menu-button").click(); await page.locator("[data-fecha-menu]").click(); await expect(page.locator(".tour__painel")).toBeVisible();
  const foco = await page.evaluate(() => document.activeElement.className); await expect.poll(() => page.evaluate(() => window.scrollY), { timeout: 15000 }).toBeGreaterThan(60);
  const zap = await page.evaluate(() => getComputedStyle(document.querySelector(".wa-float")).visibility);
  await page.locator("button.autoplay").click(); await page.waitForTimeout(500); const y = await page.evaluate(() => window.scrollY); await page.waitForTimeout(900); const parou = Math.abs((await page.evaluate(() => window.scrollY)) - y) < 3;
  await page.evaluate(() => window.scrollBy({ top: 200, behavior: "instant" })); await expect(page.locator(".tour")).toBeHidden();
  r(`antes ${antes}; foco ${foco}; WhatsApp ${zap}; pausou ${parou}; saiu ao rolar`); expect(antes).toBe(false); expect(foco).toContain("autoplay"); expect(zap).toBe("hidden"); expect(parou).toBe(true);
});

// ---------- Orçamento por endereço ----------

caso("END-001", { cat, descricao: "/orcamento/ abre o assistente sozinha e continua útil depois de fechada", proc: "Abrir /orcamento/, ler a etapa, fechar com Esc, ler a página e abrir de novo pelo botão", esperado: "Etapa 1 de 5 sem nada marcado; página com título, explicação e WhatsApp; o botão reabre" }, async ({ page, r }) => {
  await abrir(page, "/orcamento/", DESKTOP); await expect(assistente(page)).toBeVisible(); const etapa = await page.locator(".orc__conta").textContent(), marcados = await page.locator(".orc input:checked").count();
  await page.keyboard.press("Escape"); await expect(assistente(page)).toBeHidden(); const h1 = limpo(await page.locator("h1").textContent()), zap = lerWhatsApp(await page.locator("main a[href*='wa.me']").getAttribute("href"));
  await page.locator("[data-orcamento-ja]").click(); await expect(assistente(page)).toBeVisible();
  r(`${etapa}; marcados ${marcados}; ${h1}; ${zap.texto}`); expect([etapa, marcados]).toEqual(["Etapa 1 de 5", 0]); expect(h1).toContain("orçamento"); expect(zap.numero).toBe(WA_NUMERO);
});

caso("END-002", { cat, descricao: "O endereço leva a solução e o negócio, e ignora o que não conhece", proc: "Abrir /orcamento/#catalogo, /orcamento/#pet,site, e endereços com ids inventados e HTML", esperado: "Solução e ramo marcados; nada do endereço aparece na tela nem na mensagem quando não é um id conhecido" }, async ({ browser, r }) => {
  const res = [];
  for (const h of ["catalogo", "pet,site", "site+agenda", "constructor,__proto__", "%3Cimg%20src=x%20onerror=alert(1)%3E"]) {
    const ctx = await browser.newContext({ viewport: DESKTOP, locale: "pt-BR", baseURL: process.env.BASE_URL || "http://127.0.0.1:4173" }), page = await ctx.newPage(); let alerta = false; page.on("dialog", (d) => { alerta = true; d.dismiss(); });
    try {
      await page.goto(`/orcamento/#${h}`); await expect(assistente(page)).toBeVisible(); const ramo = await page.locator("[name=orc-ramo]:checked").count() ? await page.locator("[name=orc-ramo]:checked").getAttribute("value") : "";
      await page.locator(".orc__passos button").nth(2).click(); const itens = await page.$$eval("[name=orc-solucao]:checked", (l) => l.map((x) => x.value)); await page.locator(".orc__passos button").last().click();
      const texto = await page.locator(".orc__papel").inputValue(), dentro = await page.evaluate(() => document.querySelectorAll("dialog.orc img[onerror]").length); res.push({ h, ramo, itens, estranho: /constructor|proto|onerror|img/.test(texto) || dentro > 0 || alerta });
    } finally { await ctx.close(); }
  }
  r(JSON.stringify(res)); expect(res[0].itens).toEqual(["catalogo"]); expect(res[1].ramo).toBe("pet"); expect(res[1].itens).toContain("site"); expect(res[2].itens).toEqual(["site", "agenda"]);
  for (const x of res.slice(3)) expect(x).toMatchObject({ ramo: "", itens: [] }); expect(res.some((x) => x.estranho)).toBe(false);
});

caso("END-003", { cat, descricao: "/orcamento/ sem JavaScript, e com o módulo cortado, oferece o WhatsApp sem botão morto", pre: "JavaScript desligado; depois, orcamento.js cortado.", proc: "Abrir /orcamento/ nos dois casos e ler o que está à vista", esperado: "Sem 'Responder as perguntas'; explicação e WhatsApp à vista; com o módulo cortado, aviso do que houve" }, async ({ browser, page, r }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: CELULAR, baseURL: process.env.BASE_URL || "http://127.0.0.1:4173" }); let a;
  try { const p = await ctx.newPage(); await p.goto("/orcamento/"); a = { botao: await p.locator("[data-orcamento-ja]").isVisible(), zap: await p.locator("main a[href*='wa.me']").isVisible(), lista: await p.locator(".pedir__lista li").count() }; } finally { await ctx.close(); }
  await page.route("**/assets/premium/orcamento.js", (rota) => rota.abort()); await abrir(page, "/orcamento/", CELULAR); await expect(page.locator(".pedir__falha")).toBeVisible();
  const b = { botao: await page.locator("[data-orcamento-ja]").isVisible(), zap: await page.locator("main a[href*='wa.me']").isVisible() };
  r(`${JSON.stringify(a)}; ${JSON.stringify(b)}`); expect(a).toEqual({ botao: false, zap: true, lista: 5 }); expect(b).toEqual({ botao: false, zap: true });
});

caso("END-004", { cat, descricao: "Cada linha do catálogo abre o assistente com a solução dela e tem endereço para compartilhar", proc: "Tocar nas 13 linhas com orçamento do catálogo e ler a etapa Soluções e o endereço", esperado: "A solução da linha marcada; endereço /orcamento/#id" }, async ({ page, r }) => {
  await abrir(page, CATALOGO, DESKTOP); const res = [], ids = await page.$$eval(".svc[data-orcamento]", (l) => l.map((a) => [a.dataset.orcamento, a.getAttribute("href")]));
  for (const [id, href] of ids) {
    await page.locator(`.svc[data-orcamento="${id}"]`).evaluate((a) => a.click()); await expect(assistente(page)).toBeVisible(); await page.locator(".orc__passos button").nth(2).click();
    const certo = await page.locator(`[name=orc-solucao][value="${id}"]`).isChecked(); await page.locator(".orc__passos button").last().click(); await page.click("text=Recomeçar"); await page.keyboard.press("Escape"); await expect(assistente(page)).toBeHidden(); res.push([id, href, certo]);
  }
  r(JSON.stringify(res)); expect(res).toHaveLength(13); for (const [id, href, certo] of res) { expect(href).toBe(`/orcamento/#${id}`); expect(certo, id).toBe(true); }
});

caso("END-005", { cat, descricao: "O que foi marcado na página chega ao assistente, e o envio direto leva o mesmo pedido", proc: "Nas duas páginas, escolher Loja, tocar em Pedir orçamento, ler a etapa Soluções; fechar e ler o link Enviar direto", esperado: "Ramo e soluções iguais nos dois caminhos" }, async ({ browser, r }) => {
  const res = [];
  for (const rota of [HOME, CATALOGO]) {
    const ctx = await browser.newContext({ viewport: DESKTOP, locale: "pt-BR", baseURL: process.env.BASE_URL || "http://127.0.0.1:4173" }), page = await ctx.newPage();
    try {
      await page.goto(rota); await page.locator("#solucoes").scrollIntoViewIfNeeded(); await page.waitForFunction(() => document.querySelector("[data-solucao] button")); await page.locator('[data-negocio="loja"]').click();
      const direto = lerWhatsApp(await page.locator(".bandeja__direto").getAttribute("href")); await page.locator(".bandeja__acoes [data-orcamento]").click(); await expect(assistente(page)).toBeVisible();
      const ramo = await page.locator("[name=orc-ramo]:checked").getAttribute("value"); await page.locator(".orc__passos button").nth(2).click(); res.push({ rota, ramo, itens: await page.$$eval("[name=orc-solucao]:checked", (l) => l.map((x) => x.value).sort()), direto: direto.texto.split("\n").filter((l) => l.startsWith("- ")).length, numero: direto.numero });
    } finally { await ctx.close(); }
  }
  r(JSON.stringify(res)); for (const x of res) { expect(x).toMatchObject({ ramo: "loja", itens: ["catalogo", "flow", "instagram", "qr", "whatsapp"], numero: WA_NUMERO }); expect(x.direto).toBeGreaterThanOrEqual(4); }
});

// ---------- Quem já é cliente e quem tem dúvidas ----------

caso("CLI-001", { cat, descricao: "'Já sou cliente' tem mensagem própria, no menu e no rodapé de todas as páginas e no contato", proc: "Ler os links [data-cliente] das cinco páginas", esperado: "Dois ou três por página, todos com a mensagem de quem já é cliente, sem falar em orçamento" }, async ({ page, r }) => {
  const res = [];
  for (const rota of ROTAS) { await abrirPagina(page, rota, DESKTOP); const l = await page.$$eval("[data-cliente]", (x) => x.map((a) => [a.textContent.replace(/\s+/g, " ").trim(), a.href])); res.push([rota, l.length]); expect(l.length, rota).toBe(rota === HOME || rota === CATALOGO ? 3 : 2); for (const [texto, href] of l) { const w = lerWhatsApp(href); expect(texto).toMatch(/^Já sou cliente/); expect(w.numero).toBe(WA_NUMERO); expect(w.texto).toContain("Já sou cliente"); expect(w.texto).not.toMatch(/orçamento/i); } }
  r(JSON.stringify(res));
});

caso("CLI-002", { cat, descricao: "Dúvidas a um toque, e ligadas ao assunto onde a dúvida nasce", proc: "Procurar links para /duvidas/ no menu e no conteúdo da inicial e do catálogo, e abrir os que apontam para uma pergunta", esperado: "No menu das duas; no conteúdo, perto de preço, de domínio e do contato; a pergunta abre" }, async ({ page, r }) => {
  const res = [];
  for (const rota of [HOME, CATALOGO]) { await abrir(page, rota, DESKTOP); const l = await page.$$eval("main a[href^='/duvidas/']", (x) => x.map((a) => a.getAttribute("href"))), menu = await page.locator(".header__nav a[href='/duvidas/']").count(); res.push([rota, menu, l]); expect(menu).toBe(1); expect(l.length).toBeGreaterThanOrEqual(2); }
  for (const href of new Set(res.flatMap((x) => x[2]).filter((h) => h.includes("#")))) { await abrir(page, href, DESKTOP); await expect(page.locator(`details${new URL(href, "http://x").hash}[open]`), href).toHaveCount(1); }
  r(JSON.stringify(res));
});
