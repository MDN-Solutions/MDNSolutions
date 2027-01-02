// O que o site mostra da MDN: a tela do MDN Flow, os logos dos clientes, os projetos do catálogo, o que anda sozinho e o alto contraste.
import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { caso, expect, abrir, HOME, CATALOGO } from "../helpers.mjs";

const cat = "Vitrine";
const raiz = path.resolve(fileURLToPath(new URL("../..", import.meta.url)));
const DESKTOP = { width: 1440, height: 900 };
const CELULAR = { width: 390, height: 844 };
const ANDAM = ".ticker__track, .hero__ring, .hero__orb";
// só as que não têm fim: a entrada do anel e das esferas acaba sozinha, e a pausa a deixa terminar
const ligadas = (page) => page.evaluate((s) => Object.fromEntries([...document.querySelectorAll(s)].map((el, i) => [`${i} ${el.className.split(" ")[0]}`, el.getAnimations().filter((a) => a.effect.getComputedTiming().iterations === Infinity).map((a) => a.playState).join(",") || "nenhuma"])), ANDAM);
const levar = (page, seletor) => page.evaluate((s) => document.querySelector(s).scrollIntoView({ block: "center", behavior: "instant" }), seletor);
const lerTotais = (texto) => [...texto.matchAll(/R\$ ([\d.]+)/g)].map((m) => Number(m[1]));

// ---------- O que anda sozinho tem como parar (WCAG 2.2.2) ----------

caso("VIT-001", { cat, descricao: "Catálogo: um botão para e devolve tudo o que anda sozinho, também pelo teclado", proc: "Em 1440 e 390 px, com a faixa na tela, focar o botão, apertar Enter e depois Espaço; ler a posição da faixa antes e depois", esperado: "Enter para faixa, anel e esferas; Espaço devolve; o nome do botão diz a próxima ação; área de toque de 44 px" }, async ({ page, r }) => {
  const visto = [];
  for (const vp of [DESKTOP, CELULAR]) {
    await abrir(page, CATALOGO, vp); await levar(page, ".faixa");
    const botao = page.locator("[data-pausa]"), x = () => page.evaluate(() => Math.round(new DOMMatrix(getComputedStyle(document.querySelector(".ticker__track")).transform).e * 10) / 10);
    await expect(botao).toHaveAccessibleName("Pausar as animações"); const area = await botao.boundingBox();
    const andou = async () => { await page.waitForTimeout(200); const a = await x(); await page.waitForTimeout(500); return Math.abs((await x()) - a) > 1; }; // 200 ms: o quadro que já estava a caminho
    expect(await andou()).toBe(true);
    await botao.focus(); await page.keyboard.press("Enter"); await expect(botao).toHaveAccessibleName("Continuar as animações");
    const parada = !(await andou()), estados = await ligadas(page);
    await page.keyboard.press("Space"); await expect(botao).toHaveAccessibleName("Pausar as animações"); const voltou = await andou();
    visto.push(`${vp.width}px: parada ${parada}; ${JSON.stringify(estados)}; voltou ${voltou}; botão ${Math.round(area.width)}×${Math.round(area.height)}`);
    expect(Object.values(estados).every((e) => e === "paused")).toBe(true); expect([parada, voltou]).toEqual([true, true]); expect(Math.min(area.width, area.height)).toBeGreaterThanOrEqual(44);
  }
  r(visto.join(" | "));
});

caso("VIT-002", { cat, descricao: "Catálogo: nada anda enquanto está fora da tela", proc: "Em 1440×900, ler as animações com a abertura na tela, ir até os projetos e voltar", esperado: "Anel e esferas andam na abertura, param nos projetos e voltam" }, async ({ page, r }) => {
  await abrir(page, CATALOGO, DESKTOP);
  await expect.poll(async () => Object.entries(await ligadas(page)).filter(([n]) => n.includes("hero")).every(([, e]) => e === "running")).toBe(true);
  const inicio = await ligadas(page); await levar(page, "#projetos-titulo");
  await expect.poll(async () => Object.values(await ligadas(page)).every((e) => e === "paused")).toBe(true); const longe = await ligadas(page);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await expect.poll(async () => Object.entries(await ligadas(page)).filter(([n]) => n.includes("hero")).every(([, e]) => e === "running")).toBe(true);
  r(`abertura ${JSON.stringify(inicio)}; projetos ${JSON.stringify(longe)}; de volta à abertura, andando`);
});

caso("VIT-003", { cat, descricao: "Sem JavaScript ou com menos movimento, nada anda e o botão não aparece", proc: "Abrir o catálogo sem JavaScript e depois com 'reduzir movimento'", esperado: "Nenhuma animação nos dois casos; botão fora da tela" }, async ({ browser, page, r }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: DESKTOP }), p = await ctx.newPage(); await p.goto(new URL(CATALOGO, process.env.BASE_URL || "http://127.0.0.1:4173").href);
  // sem JavaScript na página, o Playwright ainda lê os estilos pelo localizador
  const nomes = await p.locator(ANDAM).evaluateAll((els) => els.map((el) => getComputedStyle(el).animationName)), botao = await p.locator("[data-pausa]").isVisible(); await ctx.close();
  await page.emulateMedia({ reducedMotion: "reduce" }); await abrir(page, CATALOGO, DESKTOP);
  const reduzido = await ligadas(page), botao2 = await page.locator("[data-pausa]").isVisible();
  r(`sem JavaScript: ${nomes.join(", ")}, botão ${botao}; menos movimento: ${JSON.stringify(reduzido)}, botão ${botao2}`);
  expect(nomes.every((n) => n === "none")).toBe(true); expect(Object.values(reduzido).every((e) => e === "nenhuma")).toBe(true); expect([botao, botao2]).toEqual([false, false]);
});

// Este caso exigia os logos parados: a faixa tinha perdido a volta porque faltava um botão de pausa. O botão veio, a volta voltou (ANI-019).
caso("VIT-004", { cat, descricao: "Página inicial: quem ouve recebe cada logo uma vez; com menos movimento, eles ficam parados e inteiros", proc: "Em 320, 390, 768 e 1440 px: com movimento, contar os logos fora das cópias; com 'reduzir movimento', ler a posição, a repetição e as animações", esperado: "5 logos com nome, sem repetir; parados, todos dentro da tela" }, async ({ page, r }) => {
  const visto = [], ler = () => page.evaluate(() => { const s = document.querySelector(".clients"), imgs = [...s.querySelectorAll("img")].filter((i) => !i.closest("[aria-hidden='true']")); return { nomes: imgs.map((i) => i.alt), unicos: new Set(imgs.map((i) => i.src)).size, total: s.querySelectorAll("img").length, animacoes: s.getAnimations({ subtree: true }).length, fora: imgs.filter((i) => { const c = i.getBoundingClientRect(); return c.left < 0 || c.right > innerWidth; }).length }; });
  for (const width of [320, 390, 768, 1440]) {
    await page.emulateMedia({ reducedMotion: "no-preference" }); await abrir(page, HOME, { width, height: 900 }); await levar(page, ".clients"); await expect(page.locator("[data-esteira][data-anda]")).toBeVisible(); const anda = await ler();
    await page.emulateMedia({ reducedMotion: "reduce" }); await abrir(page, HOME, { width, height: 900 }); await levar(page, ".clients"); await page.waitForFunction(() => [...document.querySelectorAll(".clients img")].every((i) => i.complete && i.naturalWidth)); const para = await ler();
    visto.push(`${width}px: andando ${anda.nomes.length} de ${anda.total} (${anda.nomes.join(", ")}); parados ${JSON.stringify(para)}`);
    expect([anda.nomes.length, anda.unicos]).toEqual([5, 5]); expect(anda.nomes.every(Boolean)).toBe(true); expect(anda.total).toBeGreaterThan(5);
    expect([para.nomes.length, para.unicos, para.total, para.animacoes, para.fora]).toEqual([5, 5, 5, 0, 0]); expect(para.nomes.every(Boolean)).toBe(true);
  }
  r(visto.join(" | "));
});

// ---------- Projetos e produto ----------

caso("VIT-005", { cat, descricao: "Catálogo: 'Trabalhos reais' só tem sites publicados; produto próprio e demonstração ficam à parte", proc: "Ler as duas listas de projetos e os títulos delas", esperado: "4 projetos com 'Abrir o site' na primeira; MDN Flow e cadastro na segunda, com título e a etiqueta de demonstração" }, async ({ page, r }) => {
  await abrir(page, CATALOGO, DESKTOP);
  const v = await page.evaluate(() => [...document.querySelectorAll("#projetos .projects")].map((l) => ({ titulo: document.getElementById(l.getAttribute("aria-labelledby"))?.textContent || "", itens: [...l.querySelectorAll(".project")].map((a) => ({ nome: a.querySelector(".project__name").textContent, site: !!a.querySelector("a[href^='https://']"), etiqueta: a.querySelector(".tag")?.textContent || "" })) })));
  r(JSON.stringify(v));
  expect(v[0].itens.map((i) => i.nome)).toEqual(["Studio Monique Marques", "Tio Pet", "Trio Vilela", "Make Express"]); expect(v[0].itens.every((i) => i.site)).toBe(true);
  expect(v[1].titulo).toBe("Produto próprio e demonstração"); expect(v[1].itens.map((i) => i.nome)).toEqual(["MDN Flow", "Cadastro e consulta de registros"]); expect(v[1].itens.some((i) => i.site)).toBe(false); expect(v[1].itens[1].etiqueta).toContain("Demonstração conceitual");
});

caso("VIT-006", { cat, descricao: "A tela do MDN Flow mostra lançamentos, avisa que são de exemplo e os totais batem", proc: "Nas duas páginas, ler imagem, legenda e texto alternativo; somar os lançamentos de tools/flow/gerar.mjs", esperado: "Mesma imagem nas duas páginas, 'exemplo' na legenda e no texto alternativo, totais iguais à soma dos lançamentos" }, async ({ page, r }) => {
  const script = readFileSync(path.join(raiz, "tools/flow/gerar.mjs"), "utf8"), linhas = [...script.matchAll(/^ {2}\["\d\d\/\d\d", .*?"(Pendente|Realizada)", (-?\d+)\],$/gm)].map((m) => [m[1], Number(m[2])]);
  const soma = (sit, sinal) => Math.abs(linhas.filter((l) => l[0] === sit && Math.sign(l[1]) === sinal).reduce((t, l) => t + l[1], 0)), entrou = soma("Realizada", 1), saiu = soma("Realizada", -1), certos = [entrou, saiu, entrou - saiu, soma("Pendente", 1), soma("Pendente", -1)];
  const visto = [];
  for (const [rota, sel] of [[HOME, "#mdn-flow"], [CATALOGO, ".flow__figura"]]) {
    await abrir(page, rota, DESKTOP);
    const v = await page.evaluate((s) => { const f = document.querySelector(s), alt = (q) => f.querySelector(q)?.alt || ""; return { tela: f.querySelector("img[srcset*='flow-exemplo-1600']")?.getAttribute("srcset") || "", altTela: alt("img[srcset*='flow-exemplo-1600']"), altTotais: alt("img[src*='flow-exemplo-totais']"), legenda: f.querySelector("figcaption, .product__caption")?.textContent.replace(/\s+/g, " ").trim() || "" }; }, sel);
    visto.push({ rota, ...v, totais: lerTotais(v.altTotais) });
  }
  r(`${linhas.length} lançamentos; soma ${certos.join(", ")}; ${JSON.stringify(visto)}`);
  expect(linhas.length).toBe(6); const nomes = (s) => s.match(/flow-exemplo-\d+\.webp/g);
  for (const v of visto) { expect(nomes(v.tela)).toEqual(nomes(visto[0].tela)); expect(v.altTela).toContain("de exemplo"); expect(v.legenda).toContain("Os lançamentos são de exemplo"); }
  // na página inicial o recorte dos totais é enfeite sobre a mesma tela (texto alternativo vazio); no catálogo ele é lido
  expect(visto[0].altTotais).toBe(""); expect(visto[1].totais).toEqual(certos);
});

caso("VIT-007", { cat, descricao: "As imagens do MDN Flow são leves e as antigas, vazias, saíram do projeto", proc: "Pesar os arquivos de assets/flow/ e procurar os antigos", esperado: "Tela de 1600 px até 45 KB, de 900 px até 20 KB, totais até 8 KB; nenhum arquivo antigo" }, async ({ r }) => {
  const peso = (a) => statSync(path.join(raiz, "assets/flow", a)).size, v = { tela: peso("flow-exemplo-1600.webp"), media: peso("flow-exemplo-900.webp"), totais: peso("flow-exemplo-totais.webp") };
  const antigos = ["assets/flow/flow-app.webp", "assets/flow/flow-app-sm.webp", "assets/flow/flow-totais.webp", "catalogo/assets/img/flow-totais.webp", "catalogo/assets/img/portfolio/flow-800.webp", "catalogo/assets/img/portfolio/flow-1600.webp"].filter((a) => existsSync(path.join(raiz, a)));
  r(`${JSON.stringify(v)}; antigos: ${antigos.join(", ") || "nenhum"}`);
  expect(v.tela).toBeLessThan(45 * 1024); expect(v.media).toBeLessThan(20 * 1024); expect(v.totais).toBeLessThan(8 * 1024); expect(antigos).toEqual([]);
});

// ---------- Estrutura para leitor de tela ----------

caso("VIT-008", { cat, descricao: "Cada página tem um h1 e nenhum título pula nível; MDN Flow é título de seção", proc: "Ler os títulos visíveis de todas as páginas, na ordem", esperado: "1 h1 por página, nenhum salto (h2 para h4) e 'MDN Flow' como h2 na página inicial" }, async ({ page, r }) => {
  const visto = [];
  for (const rota of [HOME, CATALOGO, "/demonstracoes/", "/duvidas/", "/orcamento/"]) {
    await abrir(page, rota, DESKTOP);
    const v = await page.evaluate(() => { const t = [...document.querySelectorAll("h1, h2, h3, h4, h5, h6")].filter((h) => h.checkVisibility() && !h.closest("dialog, [aria-hidden=true]")).map((h) => [Number(h.tagName[1]), h.textContent.replace(/\s+/g, " ").trim()]); return { h1: t.filter((x) => x[0] === 1).length, saltos: t.filter((x, i) => i && x[0] > t[i - 1][0] + 1).map((x) => x[1]), flow: t.find((x) => x[1] === "MDN Flow")?.[0] }; });
    visto.push(`${rota}: ${JSON.stringify(v)}`); expect(v.h1).toBe(1); expect(v.saltos).toEqual([]); if (rota === HOME) expect(v.flow).toBe(2);
  }
  r(visto.join(" | "));
});

caso("VIT-009", { cat, descricao: "A rolagem automática fica dentro de uma região com nome", proc: "Nas páginas que têm a apresentação, procurar a caixa pela função e pelo nome", esperado: "region 'Rolagem automática' na página inicial e no catálogo, com o botão dentro" }, async ({ page, r }) => {
  const visto = [];
  for (const rota of [HOME, CATALOGO]) { await abrir(page, rota, DESKTOP); const caixa = page.getByRole("region", { name: "Rolagem automática" }); await expect(caixa).toBeVisible(); visto.push(`${rota}: ${await caixa.getByRole("button").first().isVisible()}`); expect(await caixa.getByRole("button").count()).toBeGreaterThan(0); }
  r(visto.join(" | "));
});

caso("VIT-011", { cat, descricao: "O menu marca um lugar só", proc: "No catálogo em 1440×900, ler quais links do menu estão sublinhados na abertura e em 'Nossos projetos'", esperado: "Soluções na abertura; só Projetos no trecho dos projetos" }, async ({ page, r }) => {
  await abrir(page, CATALOGO, DESKTOP);
  const marcados = () => page.evaluate(() => [...document.querySelectorAll(".header__nav-link")].filter((a) => new DOMMatrix(getComputedStyle(a, "::after").transform).a > 0.5).map((a) => a.textContent.trim()));
  await expect.poll(marcados).toEqual(["Soluções"]); await levar(page, "#projetos-titulo"); await expect.poll(marcados).toEqual(["Projetos"]); await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" })); await expect.poll(marcados).toEqual(["Soluções"]);
  r("abertura: Soluções; projetos: Projetos; de volta: Soluções");
});

// ---------- Alto contraste do sistema ----------

const cores = (page, seletor) => page.locator(seletor).evaluateAll((els) => els.filter((e) => e.checkVisibility()).map((e) => { const c = getComputedStyle(e); return { fundo: c.backgroundColor, contorno: c.outlineStyle === "none" ? "" : c.outlineColor }; }));
const diferente = (escolhido, outros) => escolhido.length > 0 && outros.length > 0 && escolhido.every((e) => outros.every((o) => e.fundo !== o.fundo || e.contorno !== o.contorno));

caso("VIT-010", { cat, descricao: "No alto contraste do sistema dá para ver o que está escolhido", pre: "Chromium com forced-colors: active.", proc: "Comparar fundo e contorno do que está marcado com o que não está: demonstrações (abas, ramo, fundo, aparelho, cor), comparador, etapas do orçamento e guia da página inicial", esperado: "Marcado sempre diferente; as 8 amostras mostram 8 cores" }, async ({ page, r }) => {
  await page.emulateMedia({ forcedColors: "active", colorScheme: "dark" });
  const v = {}, par = async (nome, sim, nao) => { v[nome] = diferente(await cores(page, sim), await cores(page, nao)); };
  await abrir(page, "/demonstracoes/", DESKTOP); await page.waitForSelector("[data-bancada][data-pronta]"); await page.mouse.move(5, 5); await page.waitForTimeout(400);
  await par("abas", ".bancada [role=tab][aria-selected=true]", ".bancada [role=tab][aria-selected=false]");
  await par("ramo", "label:has(> input[name=ramo]:checked)", "label:has(> input[name=ramo]:not(:checked))");
  await par("fundo", "label:has(> input[name=tema]:checked)", "label:has(> input[name=tema]:not(:checked))");
  await par("cor", ".opcao--cor:has(input:checked) i", ".opcao--cor:has(input:not(:checked)) i");
  const amostras = new Set((await cores(page, ".opcao--cor i")).map((c) => c.fundo)).size; v.amostras = amostras;
  await par("menu", ".header a[aria-current=page]", ".header nav a:not([aria-current])");
  await page.locator("[data-comparar=site]").click(); await page.mouse.move(5, 5); await page.waitForTimeout(400);
  await par("comparador", "[data-comparar][aria-pressed=true]", "[data-comparar][aria-pressed=false]");
  await page.locator(".header__cta").click(); await expect(page.locator("dialog.orc")).toBeVisible(); await page.locator("dialog.orc input[type=radio]").nth(1).check({ force: true }); await page.mouse.move(5, 5); await page.waitForTimeout(400);
  await par("orçamento", "dialog.orc label:has(> input[type=radio]:checked)", "dialog.orc label:has(> input[type=radio]:not(:checked))");
  await abrir(page, HOME, DESKTOP); await levar(page, "#solucoes"); await page.locator('[data-negocio="pet"]').click(); await page.mouse.move(5, 5); await page.waitForTimeout(600);
  await par("guia", "[data-negocio][aria-pressed=true]", "[data-negocio][aria-pressed=false]");
  r(JSON.stringify(v)); expect(amostras).toBe(8); expect(Object.values(v).every(Boolean)).toBe(true);
});
