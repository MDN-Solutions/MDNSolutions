import fs from "node:fs";
import path from "node:path";
import { chromium, firefox, webkit, devices } from "@playwright/test";
import { HtmlValidate } from "html-validate";
import { caso, expect, abrir, larguras, lerWhatsApp, carregarFotosNfc, test, HOME, CATALOGO, PAGINAS, WA_NUMERO } from "../helpers.mjs";

const cat = "Compatibilidade e regressão";
const BASE = process.env.BASE_URL || "http://127.0.0.1:4173";
const RAIZ = path.resolve(new URL("../..", import.meta.url).pathname);
const CELULAR = { width: 390, height: 844 };

// 1. Motores de navegador (Chromium, Firefox e WebKit/Safari)
const motores = [["Chromium", chromium, "COMP-0"], ["Firefox", firefox, "COMP-1"], ["WebKit (Safari)", webkit, "COMP-2"]];
// As opções de abertura do playwright.config.mjs valem para qualquer motor aberto aqui. Os argumentos de lá são do Chrome, e o
// WebKit se recusa a abrir com um argumento que não conhece: por isso os outros motores recebem uma lista vazia.
async function lancar(tipo) {
  const exe = tipo === chromium && process.env.CHROME_PATH ? process.env.CHROME_PATH : tipo.executablePath();
  if (!fs.existsSync(exe)) return { erro: `executável ausente (${exe})` };
  const semRede = process.env.PROD_URL ? {} : { proxy: { server: "http://127.0.0.1:9", bypass: "127.0.0.1,localhost" } };
  try { return await tipo.launch({ timeout: 30000, ...semRede, ...(tipo !== chromium ? { args: [] } : process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}) }); }
  catch (e) { console.log(`[${tipo.name()}] não abriu: ${e.message.slice(0, 1500)}`); return { erro: e.message.split("\n")[0].slice(0, 160) }; }
}
const fluxos = [
  ["1", "página inicial carrega sem erros", async (page) => {
    const erros = []; page.on("pageerror", (e) => erros.push(e.message)); page.on("console", (m) => m.type() === "error" && erros.push(m.text()));
    const res = await page.goto(BASE + HOME, { waitUntil: "load" }); await page.waitForTimeout(800);
    const h1 = await page.locator("h1").isVisible();
    return { real: `status ${res.status()}, h1 visível ${h1}, erros: ${erros.join(" | ") || "nenhum"}`, ok: res.status() === 200 && h1 && !erros.length };
  }],
  ["2", "catálogo carrega sem erros e com as fotos NFC", async (page) => {
    const erros = []; page.on("pageerror", (e) => erros.push(e.message)); page.on("console", (m) => m.type() === "error" && erros.push(m.text()));
    const res = await page.goto(BASE + CATALOGO, { waitUntil: "load" });
    await carregarFotosNfc(page);
    const fotos = await page.$$eval(".models img", (imgs) => imgs.filter((i) => i.naturalWidth > 0).length);
    return { real: `status ${res.status()}, fotos NFC carregadas ${fotos}/3, erros: ${erros.join(" | ") || "nenhum"}`, ok: res.status() === 200 && fotos === 3 && !erros.length };
  }],
  ["3", "pedido de orçamento monta a mensagem do WhatsApp", async (page) => {
    await page.goto(BASE + CATALOGO); await page.fill("#f-nome", "Teste Motor"); await page.selectOption("#f-solucao", "MDN Flow");
    await page.click("#orcamento .quote__submit");
    const w = lerWhatsApp(await page.getAttribute("[data-wa-open]", "href"));
    return { real: `número ${w.numero}, texto: ${JSON.stringify(w.texto)}`, ok: w.numero === WA_NUMERO && w.texto.includes("Nome: Teste Motor") && w.texto.includes("Solução desejada: MDN Flow") };
  }],
  ["4", "menu do catálogo abre e fecha no celular", async (page) => {
    await page.setViewportSize(CELULAR); await page.goto(BASE + CATALOGO);
    await page.click(".header__menu-button"); const primeiro = page.locator("#menu-mobile .header__panel-link").first(); await primeiro.waitFor({ state: "visible" }); const aberto = await primeiro.isVisible();
    await page.keyboard.press("Escape"); await primeiro.waitFor({ state: "hidden" }); const fechado = !(await primeiro.isVisible());
    return { real: `abriu ${aberto}, fechou com Esc ${fechado}`, ok: aberto && fechado };
  }],
  ["5", "menu da página inicial abre e leva à seção no celular", async (page) => {
    await page.setViewportSize(CELULAR); await page.goto(BASE + HOME);
    await page.click(".header__menu-button"); await page.locator("#menu-mobile").getByRole("link", { name: "Sobre", exact: true }).click();
    await page.waitForTimeout(2500);
    const topo = await page.evaluate(() => Math.round(document.getElementById("sobre").getBoundingClientRect().top));
    return { real: `topo de #sobre a ${topo}px`, ok: topo > -4 && topo < 500 };
  }],
  ["6", "rolagem automática só começa quando a pessoa pede", async (page) => {
    await page.setViewportSize({ width: 1280, height: 800 }); await page.goto(BASE + HOME); await page.waitForTimeout(3500);
    const parado = await page.evaluate(() => scrollY);
    await page.click("button.autoplay"); await page.waitForTimeout(1500);
    const depois = await page.evaluate(() => scrollY);
    return { real: `scrollY após 3,5 s sem tocar: ${parado}; 1,5 s após tocar: ${depois}`, ok: parado === 0 && depois > 100 };
  }],
  ["7", "visor de projetos e pedido de orçamento na página inicial", async (page) => {
    const erros = []; page.on("pageerror", (e) => erros.push(e.message));
    await page.route(/^https:\/\/tio-pet\.vercel\.app\//, (rota) => rota.fulfill({ contentType: "text/html; charset=utf-8", body: "<!doctype html><html lang=pt-BR><title>Tio Pet</title><h1>Site do cliente</h1></html>" }));
    await page.setViewportSize({ width: 1280, height: 800 }); await page.goto(BASE + HOME);
    await page.evaluate(() => { const c = window.MDNMotion?.core, el = document.querySelector("#tio-pet"); if (!(c && c.goToPanel(el, "jump"))) el.scrollIntoView(); });
    await page.locator("#tio-pet .case__actions [data-visor]").click();
    await page.frameLocator(".visor__site").locator("h1").waitFor({ timeout: 15000 });
    const aberto = await page.evaluate(() => document.querySelector("dialog.visor").open);
    await page.keyboard.press("Escape"); await page.waitForFunction(() => !document.querySelector("dialog.visor").open && !document.querySelector("iframe"), null, { timeout: 8000 });
    await page.locator("#solucoes").scrollIntoViewIfNeeded(); await page.locator('[data-solucao="agenda"] button').click();
    const w = lerWhatsApp(await page.locator(".bandeja__direto").getAttribute("href", { timeout: 10000 }));
    return { real: `visor abriu ${aberto} e fechou com Esc; pedido: ${JSON.stringify(w.texto)}; erros: ${erros.join(" | ") || "nenhum"}`, ok: aberto && w.numero === WA_NUMERO && w.texto.includes("Agendamento") && !erros.length };
  }],
  ["8", "painel da rolagem automática passa de projeto e pausa", async (page) => {
    const erros = []; page.on("pageerror", (e) => erros.push(e.message));
    await page.setViewportSize({ width: 1280, height: 800 }); await page.goto(BASE + HOME);
    await page.click("button.autoplay");
    const nomes = [];
    for (const nome of ["Trio Vilela", "Tio Pet"]) {
      await page.waitForFunction((n) => document.querySelector(".tour")?.hasAttribute("data-lendo") && document.querySelector(".tour__nome").textContent === n, nome, { timeout: 20000 });
      nomes.push(nome); await page.click('.tour [data-passo="1"]');
    }
    await page.click("button.autoplay"); await page.waitForTimeout(400);
    const y = await page.evaluate(() => scrollY); await page.waitForTimeout(1200);
    const andou = Math.abs((await page.evaluate(() => scrollY)) - y), estado = await page.getAttribute("button.autoplay", "data-state");
    return { real: `parou em ${nomes.join(" e ")}; depois de pausar andou ${Math.round(andou)}px (${estado}); erros: ${erros.join(" | ") || "nenhum"}`, ok: andou < 3 && estado === "paused" && !erros.length };
  }],
  ["9", "simulações do catálogo: placa NFC e caixa de exemplo", async (page) => {
    const erros = []; page.on("pageerror", (e) => erros.push(e.message));
    await page.setViewportSize({ width: 1280, height: 800 }); await page.goto(BASE + CATALOGO);
    await page.locator("[data-caixa]").scrollIntoViewIfNeeded(); await page.locator("[data-caixa]").click();
    await page.locator('[data-total="saldo"]', { hasText: "30,00" }).waitFor({ timeout: 10000 }); // os totais contam até o valor
    const saldo = await page.locator('[data-total="saldo"]').textContent();
    await page.locator(".toque").scrollIntoViewIfNeeded(); await page.locator(".placa").waitFor({ timeout: 10000 });
    await page.locator('.toque__modelos [data-modelo="instagram"]').click();
    await page.locator(".toque__estado", { hasText: "Instagram" }).waitFor({ timeout: 15000 });
    const tela = await page.locator(".tl--instagram").waitFor({ timeout: 5000 }).then(() => true, () => false); // a tela abre 0,12 s depois do texto
    return { real: `saldo do caixa ${saldo}; placa: "${await page.locator(".toque__estado").textContent()}"; tela visível ${tela}; erros: ${erros.join(" | ") || "nenhum"}`, ok: tela && !erros.length };
  }]
];
// Páginas novas: COMP-101 a 106 (Chromium), 111 a 116 (Firefox), 121 a 126 (WebKit)
const fluxosNovos = [
  ["1", "demonstrações: nome, pedido e horário chegam ao painel", async (page) => {
    const erros = []; page.on("pageerror", (e) => erros.push(e.message)); page.on("console", (m) => m.type() === "error" && erros.push(m.text()));
    await page.setViewportSize({ width: 1280, height: 900 }); await page.goto(BASE + "/demonstracoes/"); await page.waitForSelector("[data-bancada][data-pronta]");
    await page.fill("#nome-negocio", "Ateliê da Nita"); const marca = await page.locator(".ex-marca").first().textContent();
    await page.click("#aba-catalogo"); await page.locator(".ex-loja [data-mais]").first().click(); await page.fill(".ex-pedido [name=quem]", "Marina"); await page.click(".ex-pedido [type=submit]"); await page.waitForSelector(".ex-balao");
    await page.click("#aba-agenda"); await page.locator(".ex-hora input:not(:disabled)").first().evaluate((e) => e.click()); await page.fill(".ex-resumo [name=nome]", "Marina"); await page.click(".ex-resumo [type=submit]"); await page.waitForSelector(".ex-bilhete:not([hidden])");
    await page.click("#aba-painel"); await page.waitForSelector(".ex-painel"); const pedidos = await page.locator(".ex-cartao[data-novo]").count();
    await page.click(".ex-lateral [data-vista=agenda]"); const horarios = await page.locator(".ex-linha[data-novo]").count();
    const sobra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    return { real: `marca "${marca}"; no painel: ${pedidos} pedido e ${horarios} horário; sobra lateral ${sobra}px; erros: ${erros.join(" | ") || "nenhum"}`, ok: marca === "Ateliê da Nita" && pedidos === 1 && horarios === 1 && sobra <= 0 && !erros.length };
  }],
  ["2", "dúvidas abrem e o orçamento em etapas escreve a mensagem", async (page) => {
    const erros = []; page.on("pageerror", (e) => erros.push(e.message)); page.on("console", (m) => m.type() === "error" && erros.push(m.text()));
    await page.setViewportSize(CELULAR); await page.goto(BASE + "/duvidas/");
    const duvida = page.locator("details[data-duvida]").nth(1); await duvida.locator("summary").click(); const abriu = await duvida.evaluate((d) => d.open);
    await page.locator("main a.button[data-orcamento]").click(); await page.waitForSelector("dialog.orc[open]");
    await page.locator('.orc [name="orc-ramo"][value="pet"]').evaluate((e) => e.click()); await page.locator(".orc__passos button").nth(4).click();
    const w = lerWhatsApp(await page.locator("[data-orc-abrir]").getAttribute("href", { timeout: 10000 }));
    await page.keyboard.press("Escape"); const fechou = await page.evaluate(() => !document.querySelector("dialog.orc").open);
    return { real: `dúvida abriu ${abriu}; mensagem: ${JSON.stringify(w.texto)}; fechou com Esc ${fechou}; erros: ${erros.join(" | ") || "nenhum"}`, ok: abriu && fechou && w.numero === WA_NUMERO && w.texto.includes("Meu negócio: pet shop") && !erros.length };
  }],
  ["3", "a ideia vai por link, abre igual em outra sessão e o pedido continua", async (page) => {
    const erros = [], ouvir = (p) => { p.on("pageerror", (e) => erros.push(e.message)); p.on("console", (m) => m.type() === "error" && erros.push(m.text())); }; ouvir(page);
    // a cor do botão muda numa transição de 0,2 s, que numa máquina ocupada passa de 1 s: espera ela terminar, e não um tempo fixo
    const assentar = (p) => p.waitForFunction(() => { const b = document.querySelector("[data-rolo] > .ex .ex-botao"); return !!getComputedStyle(b).backgroundColor && !b.getAnimations().length; }, null, { timeout: 10000 });
    const tocar = (p, s) => p.locator(s).evaluate((e) => e.click()), ver = async (p) => { await assentar(p); return p.evaluate(() => { const e = document.querySelector("[data-rolo] > .ex"), b = getComputedStyle(e.querySelector(".ex-botao")); return JSON.stringify([{ ...e.dataset }, e.style.getPropertyValue("--cor"), b.backgroundColor, b.color]); }); };
    await page.setViewportSize({ width: 1280, height: 900 }); await page.goto(BASE + "/demonstracoes/"); await page.waitForSelector("[data-bancada][data-pronta]");
    await page.fill("#nome-negocio", "Ateliê da Nita"); for (const s of ["ramo][value=loja", "layout][value=vitrine", "tema][value=tom", "letra][value=geometrica", "cantos][value=redondos"]) await tocar(page, `input[name=${s}]`);
    await page.fill("[data-cor-codigo]", "#0a8f6a"); await page.press("[data-cor-codigo]", "Enter"); await page.waitForTimeout(700); const meu = await ver(page);
    await page.locator(".saida [data-orcamento]").click(); await page.waitForSelector("dialog.orc[open]"); await tocar(page, "[name=orc-hoje][value=redes]"); await page.keyboard.press("Escape");
    await page.locator(".saida [data-compartilhar]").click(); await page.waitForSelector("dialog.partilha[open]"); await page.locator(".partilha__nome input").check(); const link = await page.inputValue(".partilha__link"), codigo = await page.locator(".partilha__codigo svg").count();
    const outro = await page.context().browser().newContext({ locale: "pt-BR", viewport: CELULAR }), p = await outro.newPage(); ouvir(p);
    try {
      await p.goto(link); await p.waitForSelector("[data-bancada][data-pronta]"); await p.waitForTimeout(700); const dele = await ver(p), nome = await p.inputValue("#nome-negocio");
      await p.locator(".chegada [data-orcamento]").click(); await p.waitForSelector("dialog.orc[open]"); await p.locator(".orc__passos button").last().click(); const texto = await p.inputValue(".orc__papel"), sobra = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      return { real: `${link.split("#")[1]}; igual ${dele === meu || `não: ${meu} e ${dele}`}; nome "${nome}"; QR ${codigo}; mensagem ${JSON.stringify(texto)}; sobra ${sobra}px; erros: ${erros.join(" | ") || "nenhum"}`, ok: dele === meu && nome === "Ateliê da Nita" && codigo === 1 && texto.includes("Hoje: só no Instagram ou WhatsApp") && texto.includes("Para abrir igual: ") && sobra <= 0 && !erros.length };
    } finally { await outro.close(); }
  }],
  ["4", "logo local, receber outra ideia e voltar à sua, apresentação e comparação com projeto real", async (page) => {
    page.setDefaultTimeout(15000); // se parar, o erro diz em qual passo
    const erros = []; page.on("pageerror", (e) => erros.push(e.message)); page.on("console", (m) => m.type() === "error" && erros.push(m.text()));
    const ate = (f) => page.waitForFunction(f, null, { timeout: 6000 }).catch(() => {}); // espera acontecer; se não vier, os números do fim contam o que houve
    const logoNaTela = async () => { await ate(() => parseFloat(getComputedStyle(document.querySelector("[data-rolo] .ex-marca"), "::before").width) > 30); return page.evaluate(() => parseFloat(getComputedStyle(document.querySelector("[data-rolo] .ex-marca"), "::before").width)); };
    await page.setViewportSize({ width: 1440, height: 900 }); await page.goto(BASE + "/demonstracoes/"); await page.waitForSelector("[data-bancada][data-pronta]");
    await page.setInputFiles("[data-logo-arquivo]", { name: "logo.png", mimeType: "image/png", buffer: fs.readFileSync(path.join(RAIZ, "assets/img/logo.png")) }); await page.waitForFunction(() => document.querySelector("[data-rolo] > .ex").dataset.marca === "logo" || document.querySelector("[data-logo-erro]").textContent);
    const logo = await page.evaluate(() => document.querySelector("[data-logo-erro]").textContent || (JSON.parse(sessionStorage.getItem("mdn-demo-logo") || "{}").dados || "").slice(0, 10)), largura = await logoNaTela();
    await page.evaluate(() => { location.hash = "#ideia=1&r=loja&n=Loja%20da%20Ana"; }); await page.waitForFunction(() => document.querySelector("[data-rolo] .ex-marca").textContent === "Loja da Ana"); await page.locator("[data-minha]").click(); await page.waitForFunction(() => document.querySelector("[data-rolo] > .ex").dataset.marca === "logo"); const naVolta = await logoNaTela();
    await page.locator("[data-apresentar]").click(); await page.waitForSelector(".apresenta__tela .ex-site"); await page.waitForTimeout(400); await page.locator("[data-rolo]").evaluate((e) => { e.scrollTop = 600; }); await ate(() => { const f = document.querySelector(".apresenta__tela .tela__rolo"); return f && f.scrollTop > 0; }); await page.waitForTimeout(200);
    const junto = await page.evaluate(() => { const q = (e) => e.scrollTop / Math.max(1, e.scrollHeight - e.clientHeight); return Math.abs(q(document.querySelector("[data-rolo]")) - q(document.querySelector(".apresenta__tela .tela__rolo"))); });
    await page.keyboard.press("Escape"); await page.waitForSelector(".palco > .palco__area [data-rolo]"); await ate(() => document.querySelector("[data-rolo]").scrollTop > 0); const altura = await page.locator("[data-rolo]").evaluate((e) => Math.round(e.scrollTop));
    await page.locator("[data-cotejo-quadro]").scrollIntoViewIfNeeded(); await page.waitForSelector("[data-cotejo-teste] .ex"); await page.waitForTimeout(1200); await ate(() => { const i = document.querySelector(".cotejo__real"); return i.complete && i.naturalWidth > 0; }); await page.locator('[data-cotejo-ir="100"]').click(); await ate(() => parseFloat(document.querySelector("[data-cotejo-quadro]").style.getPropertyValue("--corte")) === 100); const corte = await page.locator("[data-cotejo-quadro]").evaluate((q) => parseFloat(q.style.getPropertyValue("--corte"))), foto = await page.evaluate(() => { const i = document.querySelector(".cotejo__real"); return i.complete && i.naturalWidth > 0; });
    return { real: `logo ${logo}, ${largura}px de largura, ${naVolta}px depois de receber outra ideia e voltar; diferença de rolagem ${junto.toFixed(3)}; altura na volta ${altura}; corte ${corte}; captura carregada ${foto}; erros: ${erros.join(" | ") || "nenhum"}`, ok: logo === "data:image" && largura > 30 && Math.abs(naVolta - largura) <= 1 && junto < 0.03 && Math.abs(altura - 600) <= 2 && corte === 100 && foto && !erros.length };
  }],
  ["5", "o título que sobe linha a linha não faz a página andar debaixo do dedo", async (page) => {
    // a entrada é segurada no começo, com o título cortado pela borda de cima (é quando o navegador o escolhe como âncora), e depois termina de uma vez
    await page.setViewportSize({ width: 1440, height: 900 }); const visto = [];
    for (const [rota, titulo] of [["/demonstracoes/", "#real-titulo"], ["/catalogo/", ".nfc__title"]]) {
      let medida = [0, 0]; // título que já entrou não serve para medir: recomeça numa página nova
      for (let vez = 0; vez < 4 && medida[0] <= 5; vez++) { await page.goto(BASE + rota); await page.waitForFunction((s) => window.gsap && document.querySelector(`${s} .split-line`), titulo, { timeout: 15000 }); medida = await page.evaluate(async (s) => {
        const espera = (ms) => new Promise((ok) => setTimeout(ok, ms)), t = document.querySelector(s), meio = () => new DOMMatrix(getComputedStyle(t.querySelector(".split-line")).transform).m42;
        await document.fonts.ready; for (let h = 0, n = 0, i = 0; n < 4 && i < 50; i++, await espera(120)) { const a = document.documentElement.scrollHeight; n = a === h ? n + 1 : 0; h = a; } // altura parada
        window.gsap.globalTimeline.timeScale(0.004); window.scrollTo({ top: t.getBoundingClientRect().top + window.scrollY + t.offsetHeight * 0.3, behavior: "instant" }); await espera(900);
        const antes = window.scrollY, subindo = meio(); window.gsap.globalTimeline.timeScale(50); await espera(500);
        document.querySelector("main").style.paddingBottom = "1px"; document.body.getBoundingClientRect(); await espera(300); // o toque num botão também refaz o desenho da página
        return [Math.round(subindo), Math.round(window.scrollY - antes)];
      }, titulo); }
      visto.push([rota, ...medida]);
    }
    return { real: visto.map(([rota, subindo, andou]) => `${rota}: título a ${subindo}px do lugar, página andou ${andou}px`).join("; "), ok: visto.every(([, subindo, andou]) => subindo > 5 && Math.abs(andou) <= 1) };
  }],
  ["6", "clicar num botão de uma cena que entra ou sai da tela: o clique vale, e a página não salta", async (page) => {
    await page.setViewportSize({ width: 1440, height: 900 }); await page.goto(BASE + "/"); await page.waitForFunction(() => window.MDNLenis && window.MDNMotion.core.list.some((s) => s.pinned), null, { timeout: 20000 }); const visto = [];
    await page.evaluate(() => { window.cliques = []; addEventListener("click", (e) => { window.cliques.push(e.target); e.preventDefault(); e.stopImmediatePropagation(); }, true); });
    for (const [cena, lado, nome] of [["projects", "entra", "Abrir o site"], ["closing", "sai", "Pedir orçamento"]]) {
      await page.evaluate(([n, l]) => { const c = window.MDNMotion.core, s = c.list.find((x) => x.name === n); window.MDNLenis.scrollTo(l === "entra" ? c.start(s) - innerHeight * 0.35 : c.start(s) + c.storyLength(s) + innerHeight * 0.3, { immediate: true, force: true }); }, [cena, lado]); await page.waitForTimeout(600); let p = null;
      for (let vez = 0; vez < 20 && !p; vez++) { if (vez) await page.waitForTimeout(250); p = await page.evaluate(([n, texto]) => { window.cliques.length = 0; for (const e of window.MDNMotion.core.list.find((x) => x.name === n).el.querySelectorAll("a[href], button")) { const q = e.getBoundingClientRect(), x = q.left + q.width / 2, y = (Math.max(q.top, 88) + Math.min(q.bottom, innerHeight)) / 2; if (e.textContent.includes(texto) && e.contains(document.elementFromPoint(x, y))) { window.alvo = e; return { x, y, rolagem: scrollY }; } } return null; }, [cena, nome]); }
      if (!p) { visto.push([cena, nome, "não está na tela", 0]); continue; }
      await page.mouse.move(p.x, p.y); await page.mouse.down(); await page.waitForTimeout(90); await page.mouse.up(); await page.waitForTimeout(150);
      visto.push([cena, nome, ...await page.evaluate((antes) => [window.cliques.some((t) => window.alvo.contains(t)) ? "chegou" : "se perdeu", Math.round(window.scrollY - antes)], p.rolagem)]);
    }
    return { real: visto.map(([cena, nome, clique, andou]) => `"${nome}" (${cena}): o clique ${clique}, a página andou ${andou}px`).join("; "), ok: visto.every(([, , clique, andou]) => clique === "chegou" && Math.abs(andou) <= 2) };
  }],
  ["7", "a abertura entra e termina, e a troca de página vai e volta sem a cortina ficar presa", async (page) => {
    const erros = []; page.on("pageerror", (e) => erros.push(e.message)); await page.setViewportSize({ width: 1440, height: 900 });
    // a classe diz que o navegador sabe animar a troca; aqui se confere que ele animou mesmo, e em que sentido
    await page.addInitScript(() => addEventListener("pagereveal", (e) => { if (e.viewTransition) { const v = e.viewTransition; setTimeout(() => sessionStorage.setItem("teste-sentido", [...(v.types || [])].join() || "sem tipo")); v.ready.then(() => sessionStorage.setItem("teste-animou", "sim"), (x) => sessionStorage.setItem("teste-animou", `não: ${x.message}`)); } }));
    const lido = () => page.evaluate(() => `${sessionStorage.getItem("teste-animou")} (${sessionStorage.getItem("teste-sentido")})`);
    const presa = () => page.evaluate(() => { const c = document.querySelector(".curtain"), q = c.getBoundingClientRect(); return getComputedStyle(c).visibility === "visible" && q.bottom > 1 && q.top < innerHeight - 1; });
    const noLugar = () => page.waitForFunction(() => { const p = [...document.querySelectorAll(".sobe > span")]; return p.length > 2 && p.every((e) => { const t = getComputedStyle(e).transform; return t === "none" || Math.abs(new DOMMatrix(t).m42) < 1; }); }, null, { timeout: 10000 });
    await page.goto(BASE + "/"); await page.waitForTimeout(700); const modo = await page.evaluate(() => (document.documentElement.classList.contains("troca-nativa") ? "do navegador" : "pela cortina"));
    await page.locator(".header__nav-link", { hasText: "Soluções" }).click(); await page.waitForURL("**/catalogo/"); const entrada = await page.evaluate(() => getComputedStyle(document.querySelector(".sobe > span")).animationName); await noLugar(); await page.waitForTimeout(1300); const ida = await presa(), naIda = await lido();
    await page.goBack(); await page.waitForFunction(() => location.pathname === "/"); await noLugar(); await page.waitForTimeout(1300); const volta = await presa(), naVolta = await lido();
    await page.evaluate(() => window.scrollTo({ top: 400, behavior: "instant" })); await page.waitForTimeout(300); const responde = await page.evaluate(() => document.querySelector(".header").dataset.solid);
    return { real: `troca ${modo}; animou na ida: ${naIda}, na volta: ${naVolta}; título do catálogo com ${entrada}; cortina presa na ida: ${ida}, na volta: ${volta}; cabeçalho responde ao voltar: ${responde}; erros: ${erros.join(" | ") || "nenhum"}`, ok: entrada === "mdn-sobe" && !ida && !volta && responde === "true" && !erros.length && modo === "do navegador" && naIda === "sim (avanca)" && naVolta === "sim (volta)" }; // os três motores do CI são atuais; o plano B dos antigos é MOT-009 e ANI-012
  }],
  ["8", "descendo cada página no celular, nada fica escondido", async (page) => {
    const visto = []; await page.setViewportSize(CELULAR);
    for (const rota of ["/", "/catalogo/", "/demonstracoes/", "/duvidas/", "/criacao-de-sites-olinda-recife/", "/privacidade/"]) {
      await page.goto(BASE + rota); await page.waitForTimeout(700); const esperavam = await page.locator('[data-reveal-state="hidden"]').count();
      for (let i = 0; i < 120; i++) { const fim = await page.evaluate(() => { scrollBy({ top: innerHeight * 0.7, behavior: "instant" }); return scrollY >= document.documentElement.scrollHeight - innerHeight - 2; }); await page.waitForTimeout(150); if (fim) break; } // mais de 120 ms entre um passo e outro: mais rápido que isso, as entradas são dispensadas
      await page.waitForTimeout(1600);
      const presos = await page.evaluate(() => [...document.querySelectorAll("[data-reveal], [data-enter], [data-reveal='itens'] > *, [data-enter='itens'] > *, .sobe > span, .split-line")].filter((e) => { const c = getComputedStyle(e); return e.getClientRects().length && (Number(c.opacity) < 0.99 || (e.matches(".sobe > span, .split-line") && c.transform !== "none" && Math.abs(new DOMMatrix(c.transform).m42) > 1)); }).map((e) => String(e.className).split(" ")[0]));
      visto.push([rota, esperavam, presos, await page.locator('[data-reveal-state="shown"]').count()]);
    }
    return { real: visto.map(([rota, n, p, e]) => `${rota}: ${n} esperavam, ${e} entraram, presos ${p.length} ${p.slice(0, 4).join(", ")}`).join("; "), ok: visto.every(([, , p]) => !p.length) && visto[1][1] > 20 && visto[1][3] > 20 };
  }]
];
const numerar = (prefixo, num, nova) => (nova ? `COMP-1${prefixo.slice(-1)}${num}` : `${prefixo}${num}`.replace(/^COMP-(\d)(\d)$/, "COMP-0$1$2"));
for (const [motor, tipo, prefixo] of motores) for (const [num, nome, fluxo, nova] of [...fluxos, ...fluxosNovos.map((f) => [...f, true])]) {
  caso(numerar(prefixo, num, nova), { cat, descricao: `${motor}: ${nome}`, pre: `${motor} instalado pelo Playwright (no CI: npx playwright install --with-deps).`, proc: `Abrir o navegador ${motor} e executar o fluxo: ${nome}`, esperado: "Fluxo concluído sem erros" }, async ({ r }) => {
    const b = await lancar(tipo);
    // no CI os três motores são instalados: se um não abre, o caso falha, para a cobertura não sumir sem ninguém ver
    if (process.env.CI) expect(b.erro, `${motor} precisa abrir no CI`).toBeUndefined();
    test.skip(!!b.erro, `${motor} não abriu neste ambiente (${b.erro}); roda no CI`);
    try {
      const ctx = await b.newContext({ locale: "pt-BR" });
      // só http e https: no WebKit as imagens "blob:" da própria página também passam por aqui, e o logo não abria no teste
      await ctx.route((u) => /^https?:$/.test(u.protocol) && !["127.0.0.1", "localhost"].includes(u.hostname), (route) => route.abort());
      const page = await ctx.newPage();
      const res = await fluxo(page);
      r(`${motor} ${b.version()}: ${res.real}`);
      expect(res.ok, res.real).toBe(true);
    } finally { await b.close(); }
  });
}

// 2. Emulação de aparelhos no Chromium (tamanho, densidade, toque e user agent; não substitui o Safari real)
const aparelhos = [["iPhone 13", "COMP-031"], ["Pixel 7", "COMP-033"], ["iPad (gen 7)", "COMP-035"], ["Galaxy S9+", "COMP-037"]];
for (const [nome, base] of aparelhos) for (const [i, pg] of PAGINAS.entries()) {
  const id = `COMP-0${Number(base.slice(-2)) + i}`;
  caso(id, { cat, descricao: `${pg.nome} emulando ${nome}: sem rolagem lateral e com navegação por toque`, pre: `Chromium emulando ${nome} (viewport, densidade, toque e user agent). Não substitui o aparelho real.`, proc: "Abrir a página, medir a largura e tocar no botão de menu (ou num link do menu, quando o menu fica aberto)", esperado: "Sem rolagem lateral e menu respondendo ao toque" }, async ({ browser, r }) => {
    const { defaultBrowserType, ...opcoes } = devices[nome];
    const ctx = await browser.newContext({ ...opcoes, locale: "pt-BR" });
    await ctx.route((u) => !["127.0.0.1", "localhost"].includes(u.hostname), (route) => route.abort());
    const page = await ctx.newPage();
    try {
      await page.goto(BASE + pg.path, { waitUntil: "load" });
      const l = await larguras(page);
      const botao = page.locator(".header__menu-button");
      let menu = "menu em linha (sem botão)";
      if (await botao.isVisible()) { await botao.tap(); menu = `aria-expanded=${await botao.getAttribute("aria-expanded")} após toque`; }
      r(`${opcoes.viewport.width}×${opcoes.viewport.height} @${opcoes.deviceScaleFactor}x; scrollWidth ${l.scroll}/${l.cliente}; ${menu}`);
      expect(l.scroll).toBeLessThanOrEqual(l.cliente);
      if (menu.startsWith("aria")) expect(menu).toContain("true");
    } finally { await ctx.close(); }
  });
}

// 3. Sem JavaScript, preferências do sistema e rede lenta
caso("COMP-039", { cat, descricao: "Página inicial sem JavaScript mostra todo o conteúdo", pre: "Contexto com JavaScript desligado.", proc: "Abrir sem JS e medir a opacidade dos elementos com entrada animada e a presença das seções", esperado: "Todas as seções presentes e nenhum conteúdo invisível" }, async ({ browser, r }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: CELULAR }); const page = await ctx.newPage();
  await page.goto(BASE + HOME);
  const res = await page.evaluate(() => ({ secoes: ["projetos", "servicos", "como-funciona", "sobre", "contato"].filter((id) => document.getElementById(id)).length, ocultos: [...document.querySelectorAll("[data-reveal]")].filter((e) => Number(getComputedStyle(e).opacity) < 1).length }));
  await ctx.close();
  r(`seções presentes ${res.secoes}/5; elementos invisíveis: ${res.ocultos}`);
  expect([res.secoes, res.ocultos]).toEqual([5, 0]);
});

caso("COMP-040", { cat, descricao: "Catálogo sem JavaScript: menu em linha e fotos visíveis", pre: "Contexto com JavaScript desligado.", proc: "Abrir sem JS e ler a visibilidade dos links do menu e das fotos NFC", esperado: "Links do menu visíveis e três fotos com src" }, async ({ browser, r }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: CELULAR }); const page = await ctx.newPage();
  await page.goto(BASE + CATALOGO);
  const links = await page.locator(".header__nav-link").evaluateAll((as) => as.filter((a) => a.getBoundingClientRect().height > 0).length);
  const fotos = await page.locator(".models img").count();
  await ctx.close();
  r(`links do menu visíveis: ${links}; fotos NFC: ${fotos}`);
  expect([links, fotos]).toEqual([5, 3]); // Soluções, Projetos, Demonstrações, Sobre e Dúvidas
});

for (const [id, pg] of [["COMP-041", PAGINAS[0]], ["COMP-042", PAGINAS[1]]]) {
  caso(id, { cat, descricao: `${pg.nome} com o sistema em tema claro continua legível`, pre: "Chromium com prefers-color-scheme: light.", proc: "Emular tema claro e ler as cores de fundo e de texto do corpo", esperado: "Design escuro mantido: fundo escuro e texto claro (contraste alto)" }, async ({ page, r }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await abrir(page, pg.path, CELULAR);
    const c = await page.evaluate(() => { const cs = getComputedStyle(document.body); return { fundo: cs.backgroundColor, texto: cs.color }; });
    const lum = (rgb) => { const [r, g, b] = rgb.match(/\d+/g).slice(0, 3).map(Number).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const contraste = (Math.max(lum(c.fundo), lum(c.texto)) + 0.05) / (Math.min(lum(c.fundo), lum(c.texto)) + 0.05);
    r(`fundo ${c.fundo}, texto ${c.texto}, contraste ${contraste.toFixed(1)}:1`);
    expect(contraste).toBeGreaterThan(7);
  });
}

caso("COMP-043", { cat, descricao: "Rede lenta (perfil 3G rápido): conteúdo principal aparece em menos de 5 s", pre: "Chromium com rede emulada via DevTools: 150 ms de latência, 1,6 Mbps.", proc: "Emular a rede e medir o tempo até o h1 do catálogo e da página inicial ficarem visíveis", esperado: "Menos de 5 s em cada página" }, async ({ page, context, r }) => {
  const cdp = await context.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
  const tempos = [];
  for (const rota of [CATALOGO, HOME]) {
    const t0 = Date.now();
    await page.goto(rota, { waitUntil: "commit" });
    await page.locator("h1").waitFor({ state: "visible", timeout: 15000 });
    tempos.push(`${rota}: ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  }
  r(tempos.join(", "));
  expect(tempos.every((t) => parseFloat(t.split(": ")[1]) < 5)).toBe(true);
});

// 4. Validação de HTML (html-validate, regras de conformidade com o padrão)
const validador = new HtmlValidate({ extends: ["html-validate:standard"], rules: { "no-inline-style": "off", "void-style": "off", "attribute-boolean-style": "off", "no-trailing-whitespace": "off" } });
for (const [id, arquivo] of [["COMP-044", "index.html"], ["COMP-045", "catalogo/index.html"], ["COMP-046", "404.html"], ["COMP-047", "orcamento/index.html"]]) {
  caso(id, { cat, descricao: `HTML válido: ${arquivo}`, pre: "html-validate com o preset 'standard' (conformidade com a especificação; regras só de estilo de escrita desligadas).", proc: `Validar ${arquivo}`, esperado: "0 erros" }, async ({ r }) => {
    const rel = await validador.validateFile(path.join(RAIZ, arquivo));
    const erros = rel.results.flatMap((x) => x.messages).map((m) => `${m.ruleId} l.${m.line}: ${m.message}`);
    r(`${erros.length} erros${erros.length ? ": " + erros.slice(0, 5).join(" | ") : ""}`);
    expect(erros).toEqual([]);
  });
}

// 5. Regressão: o que já funcionava continua igual
caso("REG-001", { cat, descricao: "O catálogo continua no menu da página inicial (PR #9), agora como 'Soluções'", proc: "Ler os links do menu do topo e do painel do celular", esperado: "'Soluções' → /catalogo/ nos dois menus" }, async ({ page, r }) => {
  await abrir(page, HOME);
  const hrefs = await page.$$eval(".header__nav-link, .header__panel-link", (as) => as.filter((a) => a.textContent.trim() === "Soluções").map((a) => a.getAttribute("href")));
  r(`links 'Soluções': ${hrefs.join(", ")}`);
  expect(hrefs).toEqual(["/catalogo/", "/catalogo/"]);
});
caso("REG-002", { cat, descricao: "Catálogo mantém as conversas próprias: solução, MDN Flow e placa NFC", proc: "Decodificar os links de WhatsApp do conteúdo e procurar as três mensagens de sempre", esperado: "As três presentes, sem alteração: dizem à MDN de onde a pessoa veio" }, async ({ page, r }) => {
  await abrir(page, CATALOGO);
  const originais = ["Olá, vim pelo catálogo da MDN Solutions e quero conversar sobre uma solução.", "Olá, vim pelo catálogo da MDN Solutions e quero uma demonstração do MDN Flow.", "Olá, tenho interesse nas placas NFC da MDN Solutions por R$ 79,90."];
  const textos = new Set((await page.$$eval("main a[href*='wa.me']", (as) => as.map((a) => a.href))).map((h) => lerWhatsApp(h).texto));
  const faltam = originais.filter((o) => !textos.has(o));
  r(`${originais.length - faltam.length}/3 presentes${faltam.length ? "; faltam: " + faltam.join(", ") : ""}`);
  expect(faltam).toEqual([]);
});
caso("REG-003", { cat, descricao: "Mensagem de orçamento de quem prefere a conversa continua a mesma", proc: "Decodificar o link do WhatsApp de /orcamento/, para onde o botão do topo leva sem JavaScript", esperado: "'Olá! Conheci a MDN Solutions pelo site e gostaria de solicitar um orçamento.'" }, async ({ page, r }) => {
  await abrir(page, HOME); const destino = await page.getAttribute(".header__cta", "href");
  await abrir(page, destino);
  const w = lerWhatsApp(await page.getAttribute("main a[href*='wa.me']", "href"));
  r(`"${w.texto}"`);
  expect(w.texto).toBe("Olá! Conheci a MDN Solutions pelo site e gostaria de solicitar um orçamento.");
});
caso("REG-004", { cat, descricao: "Ordem das seções da página inicial preservada", proc: "Listar os ids das seções principais na ordem do documento", esperado: "inicio, projetos, servicos, como-funciona, mdn-flow, sobre, contato" }, async ({ page, r }) => {
  await abrir(page, HOME);
  const ids = await page.$$eval("main [id]", (els) => els.map((e) => e.id).filter((id) => ["inicio", "projetos", "servicos", "como-funciona", "mdn-flow", "sobre", "contato"].includes(id)));
  r(ids.join(", "));
  expect(ids).toEqual(["inicio", "projetos", "servicos", "como-funciona", "mdn-flow", "sobre", "contato"]);
});
caso("REG-005", { cat, descricao: "Ordem das áreas do catálogo preservada", proc: "Listar as seções principais do catálogo", esperado: "inicio, solucoes, projetos, nfc, contato" }, async ({ page, r }) => {
  await abrir(page, CATALOGO);
  const ids = await page.$$eval("main > section", (ss) => ss.map((s) => s.id));
  r(ids.join(", "));
  expect(ids).toEqual(["inicio", "solucoes", "projetos", "nfc", "contato"]);
});
caso("REG-006", { cat, descricao: "Cenas e animações da página inicial continuam ativas", proc: "Abrir no computador sem 'reduzir movimento' e ler o modo de movimento e as cenas", esperado: "html com data-scenes, window.MDNMotion definido e seções com data-scene" }, async ({ page, r }) => {
  await abrir(page, HOME, { width: 1280, height: 800 });
  const res = await page.evaluate(() => ({ cenas: document.documentElement.hasAttribute("data-scenes"), motion: typeof window.MDNMotion, total: document.querySelectorAll("[data-scene]").length }));
  r(`data-scenes ${res.cenas}, MDNMotion ${res.motion}, seções com cena ${res.total}`);
  expect(res.cenas).toBe(true);
  expect(res.motion).not.toBe("undefined");
  expect(res.total).toBeGreaterThan(3);
});
caso("REG-007", { cat, descricao: "Entradas animadas da página inicial continuam funcionando", proc: "Em 390×844, deixar #sobre abaixo da tela (antes), depois rolar através da seção e esperar as entradas terminarem", esperado: "Antes: elementos ainda escondidos (animação ativa); depois: todos com opacidade 1" }, async ({ page, r }) => {
  await abrir(page, HOME, CELULAR);
  await page.evaluate(() => { const s = document.getElementById("sobre"); window.scrollTo({ top: s.offsetTop - innerHeight * 1.5, behavior: "instant" }); });
  await page.waitForTimeout(900);
  const antes = await page.$$eval("#sobre [data-reveal]", (els) => els.map((e) => Number(getComputedStyle(e).opacity)));
  await page.evaluate(async () => { const s = document.getElementById("sobre"); for (let y = s.offsetTop - innerHeight; y <= s.offsetTop + s.offsetHeight; y += 200) { window.scrollTo({ top: y, behavior: "instant" }); await new Promise((ok) => setTimeout(ok, 120)); } });
  await page.waitForFunction(() => [...document.querySelectorAll("#sobre [data-reveal]")].every((e) => Number(getComputedStyle(e).opacity) === 1), null, { timeout: 8000 }).catch(() => {});
  const depois = await page.$$eval("#sobre [data-reveal]", (els) => els.map((e) => Number(getComputedStyle(e).opacity)));
  r(`${depois.length} elementos; opacidade antes: ${antes.map((o) => o.toFixed(2)).join(",")}; depois: ${depois.map((o) => o.toFixed(2)).join(",")}`);
  expect(antes.some((o) => o < 1)).toBe(true);
  expect(depois.every((o) => o === 1)).toBe(true);
});
caso("REG-008", { cat, descricao: "Título e descrição do catálogo dizem o que a página oferece (MDN-20)", proc: "Ler <title>, meta description e h1 do catálogo", esperado: "Título e descrição com as soluções; h1 que diz o que é e para quem; a frase da marca continua na abertura" }, async ({ page, r }) => {
  await abrir(page, CATALOGO);
  const t = await page.title(); const d = await page.getAttribute("meta[name='description']", "content");
  r(`"${t}" / "${d.slice(0, 60)}…"`);
  expect(t).toBe("Sites, sistemas, MDN Flow e placas NFC | MDN Solutions");
  expect(d).toBe("As soluções da MDN para negócios locais: landing page, site, catálogo, sistema, agenda, MDN Flow e placa NFC. Veja projetos e peça orçamento.");
  await expect(page.locator("h1")).toHaveText("Soluções digitais para negócios locais"); await expect(page.locator(".hero__title")).toContainText("Tecnologia que aproxima. Soluções que transformam.");
});
caso("REG-009", { cat, descricao: "Canonical e Open Graph da página inicial iguais aos de produção", proc: "Ler canonical, og:title, og:url e og:image", esperado: "Mesmos valores publicados" }, async ({ page, r }) => {
  await abrir(page, HOME);
  const v = await page.evaluate(() => [document.querySelector("link[rel=canonical]").href, ...["og:title", "og:url", "og:image"].map((p) => document.querySelector(`meta[property='${p}']`).content)]);
  r(v.join(" | "));
  expect(v).toEqual(["https://www.mdnsolutions.com.br/", "Criação de Sites e Sistemas em Olinda e Recife | MDN Solutions", "https://www.mdnsolutions.com.br/", "https://www.mdnsolutions.com.br/og-image.png"]);
});
caso("REG-010", { cat, descricao: "Ano do rodapé atualizado pelo script", proc: "Ler o [data-year] do rodapé da página inicial", esperado: "Ano atual" }, async ({ page, r }) => {
  await abrir(page, HOME);
  const ano = await page.textContent("[data-year]");
  r(`ano exibido ${ano}`);
  expect(ano).toBe(String(new Date().getFullYear()));
});
caso("REG-011", { cat, descricao: "Links de Trio Vilela e Tio Pet inalterados", proc: "Ler os links desses casos na página inicial", esperado: "https://trio-vilela.vercel.app/ e https://tio-pet.vercel.app/" }, async ({ page, r }) => {
  await abrir(page, HOME);
  const l = await page.$$eval("#projetos a.case__link", (as) => as.slice(0, 2).map((a) => a.getAttribute("href")));
  r(l.join(", "));
  expect(l).toEqual(["https://trio-vilela.vercel.app/", "https://tio-pet.vercel.app/"]);
});
caso("REG-012", { cat, descricao: "Botões diretos de orçamento continuam ao lado do novo formulário", proc: "Contar as linhas .svc que abrem as etapas no catálogo", esperado: "13 linhas de serviço" }, async ({ page, r }) => {
  await abrir(page, CATALOGO);
  const n = await page.locator("a.svc[data-orcamento]").count();
  r(`${n} botões de serviço`);
  expect(n).toBe(13);
});
caso("REG-013", { cat, descricao: "Catálogo sem JavaScript continua utilizável (menu em linha, links funcionando)", pre: "Contexto com JavaScript desligado.", proc: "Abrir o catálogo sem JS, clicar em 'Projetos' no menu e no atalho da placa NFC", esperado: "Endereço muda para #projetos e para #nfc" }, async ({ browser, r }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: CELULAR }); const page = await ctx.newPage();
  await page.goto(BASE + CATALOGO);
  await page.locator(".header__nav").getByRole("link", { name: "Projetos", exact: true }).click(); const a = await page.evaluate(() => location.hash);
  await page.locator(".atalhos").getByRole("link", { name: "Placa NFC" }).click(); const b = await page.evaluate(() => location.hash);
  await ctx.close();
  r(`hash após clicar: ${a}, ${b}`);
  expect([a, b]).toEqual(["#projetos", "#nfc"]);
});
