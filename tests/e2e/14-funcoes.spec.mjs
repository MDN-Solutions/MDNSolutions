// Funções do site: visor de projetos, montador de pedido, simulações (placa NFC e caixa), prévias e contato.
import { caso, expect, abrir, aguardarRolagem, lerWhatsApp, semMovimento, HOME, CATALOGO, WA_NUMERO } from "../helpers.mjs";

const cat = "Funções do site";
const DESKTOP = { width: 1440, height: 900 };
const CELULAR = { width: 390, height: 844 };
const visor = (page) => page.locator("dialog.visor");
const irPara = (page, sel) => page.evaluate(async (s) => {
  const c = window.MDNMotion?.core, el = document.querySelector(s);
  if (!(c && c.goToPanel(el, "jump"))) el.scrollIntoView({ block: "center", behavior: "instant" });
  for (let q = 0, n = 0; q < 6 && n < 200; n += 1) { await new Promise((ok) => setTimeout(ok, 40)); q = c && (c.isRunning() || Math.abs(c.state().y - window.scrollY) > 1) ? 0 : q + 1; }
}, sel);
const solucoes = async (page, rota, vp) => {
  await abrir(page, rota, vp);
  await page.locator("#solucoes").scrollIntoViewIfNeeded();
  await page.waitForFunction(() => document.querySelectorAll("[data-solucao] button").length === document.querySelectorAll("[data-solucao]").length, null, { timeout: 10000 });
};
const marcar = (page, id) => page.locator(`[data-solucao~="${id}"] button`).click();

// ---------- Visor de projetos ----------

for (const [id, rota, cartao, nome, url] of [["VIS-001", HOME, "#make-express", "Make Express", "https://make-express.vercel.app/"], ["VIS-002", CATALOGO, "[data-id='tio-pet']", "Tio Pet", "https://tio-pet.vercel.app/"]]) {
  caso(id, { cat, descricao: `Visor abre o site do projeto dentro da página (${rota === HOME ? "página inicial" : "catálogo"})`, proc: `Clicar em 'Explorar aqui' do ${nome} e ler endereço, isolamento e foco; trocar para Celular; fechar com Esc`, esperado: "Site certo num iframe isolado, foco dentro do visor, 390 px no modo Celular, e o foco volta para o botão ao fechar" }, async ({ page, r }) => {
    await abrir(page, rota, DESKTOP); await irPara(page, cartao);
    const botao = page.locator(`${cartao} :is(.case__actions, .project__actions) [data-visor]`);
    await botao.click(); await expect(visor(page)).toBeVisible();
    await expect(page.locator(".visor__site")).toHaveCount(1);
    const a = await page.evaluate(() => { const f = document.querySelector(".visor__site"); return { src: f.src, sandbox: f.getAttribute("sandbox"), nome: document.querySelector(".visor__nome").textContent, foco: document.querySelector("dialog.visor").contains(document.activeElement), largura: f.style.width }; });
    await page.locator(".visor [data-modo='celular']").click();
    // a barra de rolagem do sistema, quando ocupa lugar, fica para fora da moldura
    const barra = await page.evaluate(() => { const d = document.createElement("div"); d.style.cssText = "position:absolute;width:60px;height:60px;overflow:scroll"; document.body.append(d); const w = d.offsetWidth - d.clientWidth; d.remove(); return w; });
    await expect(page.locator(".visor__site")).toHaveCSS("width", `${390 + barra}px`);
    await page.keyboard.press("Escape"); await expect(visor(page)).toBeHidden();
    const b = await page.evaluate(() => ({ iframes: document.querySelectorAll("iframe").length, foco: document.activeElement.textContent.replace(/\s+/g, " ").trim(), trava: document.documentElement.classList.contains("com-visor") }));
    r(`${JSON.stringify(a)}; ao fechar ${JSON.stringify(b)}`);
    expect(a).toMatchObject({ src: url, nome, foco: true, largura: `${1440 + barra}px` });
    expect(a.sandbox).not.toMatch(/allow-top-navigation|allow-downloads|allow-modals/);
    expect(b).toMatchObject({ iframes: 0, trava: false }); expect(b.foco).toContain("Explorar aqui");
  });
}

caso("VIS-003", { cat, descricao: "Visor: setas passam pelos quatro projetos e dão a volta", proc: "Abrir no Trio Vilela e apertar → quatro vezes, lendo o nome e o link de nova aba", esperado: "Tio Pet, Studio Monique Marques, Make Express e Trio Vilela, com os endereços oficiais" }, async ({ page, r }) => {
  await abrir(page, HOME, DESKTOP); await irPara(page, "#trio-vilela");
  await page.locator("#trio-vilela .case__open").click(); await expect(visor(page)).toBeVisible();
  const vistos = [];
  for (const nome of ["Tio Pet", "Studio Monique Marques", "Make Express", "Trio Vilela"]) {
    await page.keyboard.press("ArrowRight"); await expect(page.locator(".visor__nome")).toHaveText(nome);
    vistos.push(`${nome}: ${await page.locator(".visor__link").getAttribute("href")}`);
    await expect(page.locator(".visor__site")).toHaveCount(1);
  }
  r(vistos.join(" | "));
  expect(vistos.map((v) => v.split(": ")[1])).toEqual(["https://tio-pet.vercel.app/", "https://www.estudiomoniquemarques.com.br/", "https://make-express.vercel.app/", "https://trio-vilela.vercel.app/"]);
});

caso("VIS-004", { cat, descricao: "Com o visor aberto a página atrás fica parada", proc: "Abrir o visor no catálogo e girar a roda sobre ele; medir a rolagem e a largura da página", esperado: "Rolagem e largura iguais às de antes" }, async ({ page, r }) => {
  await abrir(page, CATALOGO, DESKTOP); await irPara(page, "[data-id='trio-vilela']");
  const ler = () => page.evaluate(() => [Math.round(scrollY), document.documentElement.clientWidth]);
  await page.locator("[data-id='trio-vilela'] .project__open").click(); await expect(visor(page)).toBeVisible();
  const antes = await ler(); await page.mouse.move(720, 450);
  for (let i = 0; i < 6; i += 1) { await page.mouse.wheel(0, 240); await page.waitForTimeout(40); }
  await page.waitForTimeout(600); const depois = await ler();
  r(`${antes.join(" / ")} → ${depois.join(" / ")}`);
  expect(depois).toEqual(antes);
});

caso("VIS-005", { cat, descricao: "Sem internet o visor mostra a captura e avisa", proc: "Abrir a página, simular falta de rede e abrir o visor", esperado: "Captura do projeto na moldura, aviso em texto e nenhum iframe" }, async ({ page, context, r }) => {
  await abrir(page, CATALOGO, DESKTOP); await irPara(page, "[data-id='tio-pet']");
  await page.locator("[data-id='tio-pet'] .project__actions [data-visor]").hover(); await page.waitForTimeout(600); // o módulo já foi baixado
  await context.setOffline(true);
  await page.locator("[data-id='tio-pet'] .project__actions [data-visor]").click(); await expect(visor(page)).toBeVisible();
  await expect(page.locator(".visor__estado")).toHaveText("Sem internet agora: esta é a captura do site.");
  const e = await page.evaluate(() => ({ iframes: document.querySelectorAll("iframe").length, capa: document.querySelector(".visor__capa").naturalWidth }));
  await context.setOffline(false);
  r(JSON.stringify(e)); expect(e.iframes).toBe(0); expect(e.capa).toBeGreaterThan(0);
});

caso("VIS-006", { cat, descricao: "Visor: o site do cliente pede o foco ao abrir e o teclado continua no visor", pre: "Site falso no lugar do Tio Pet, que foca um botão ao carregar e de novo depois (como a abertura em vídeo da Monique).", proc: "Abrir o Tio Pet, esperar os dois pedidos de foco e apertar → e depois Esc; repetir entrando no site com Tab", esperado: "→ passa para o próximo projeto e Esc fecha; com Tab a pessoa entra no site e o foco fica lá" }, async ({ page, r }) => {
  await page.route(/^https:\/\/tio-pet\.vercel\.app\//, (rota) => rota.fulfill({ contentType: "text/html; charset=utf-8", body: "<!doctype html><html lang=pt-BR><title>Cliente</title><button id=b>Pular abertura</button><script>const f=()=>b.focus();f();setTimeout(f,500)</script></html>" }));
  await abrir(page, CATALOGO, DESKTOP); await irPara(page, "[data-id='tio-pet']");
  const botao = page.locator("[data-id='tio-pet'] .project__actions [data-visor]");
  await botao.focus(); await page.mouse.move(5, 5); await page.keyboard.press("Enter");
  await page.frameLocator(".visor__site").locator("#b").waitFor(); await page.waitForTimeout(1100);
  const foco = await page.evaluate(() => document.activeElement.tagName);
  await page.keyboard.press("ArrowRight"); await expect(page.locator(".visor__nome")).not.toHaveText("Tio Pet");
  const proximo = await page.locator(".visor__nome").textContent();
  await page.keyboard.press("Escape"); await expect(visor(page)).toBeHidden();
  // entrar no site com Tab é escolha da pessoa: o foco não volta
  await botao.focus(); await page.keyboard.press("Enter"); await page.frameLocator(".visor__site").locator("#b").waitFor(); await page.waitForTimeout(1100);
  await page.locator(".visor__fechar").focus(); await page.keyboard.press("Tab"); await page.waitForTimeout(500);
  const comTab = await page.evaluate(() => document.activeElement.tagName);
  r(`depois dos pedidos do site o foco está em ${foco}; → levou a ${proximo}; Esc fechou; com Tab o foco fica em ${comTab}`);
  expect(foco).toBe("BUTTON"); expect(comTab).toBe("IFRAME");
});

caso("VIS-007", { cat, descricao: "Visor: o site do cliente abre no tema claro, como na captura", pre: "Navegador sem emulação de tema; site falso com tema escuro automático.", proc: "Abrir o Tio Pet no visor e ler prefers-color-scheme dentro do site", esperado: "Tema claro, mesmo com a página da MDN escura" }, async ({ browser, r }) => {
  const ctx = await browser.newContext({ colorScheme: null, viewport: DESKTOP, baseURL: process.env.BASE_URL || "http://127.0.0.1:4173" }); const page = await ctx.newPage();
  await ctx.route((u) => !["127.0.0.1", "localhost"].includes(u.hostname), (rota) => rota.fulfill({ contentType: "text/html; charset=utf-8", body: "<!doctype html><html lang=pt-BR><title>Cliente</title><p>Cliente</p></html>" }));
  try {
    await page.goto(CATALOGO); await page.locator("[data-id='tio-pet'] .project__actions [data-visor]").click();
    await page.frameLocator(".visor__site").locator("p").waitFor();
    const escuro = await page.frameLocator(".visor__site").locator("html").evaluate(() => matchMedia("(prefers-color-scheme: dark)").matches);
    r(`tema escuro pedido ao site: ${escuro}`);
    expect(escuro).toBe(false);
  } finally { await ctx.close(); }
});

// ---------- Pedido ----------

caso("VIS-008", { cat, descricao: "Visor em celular de 320 px: tudo cabe e os ícones não encolhem", proc: "Em 320×568, abrir a Make Express no visor e medir os botões e os ícones", esperado: "Nada além das bordas; ícones de Computador e Celular do mesmo tamanho" }, async ({ page, r }) => {
  await abrir(page, HOME, { width: 320, height: 568 }); await irPara(page, "#make-express");
  const botao = page.locator("#make-express .button[data-visor]");
  await botao.scrollIntoViewIfNeeded(); await page.waitForTimeout(1000); // espera a entrada: antes dela o botão ainda está invisível
  await botao.click(); await expect(visor(page)).toBeVisible(); await page.waitForTimeout(900);
  const m = await page.evaluate(() => ({ icones: [...document.querySelectorAll(".visor__modos svg")].map((s) => Math.round(s.getBoundingClientRect().width)), fora: [...document.querySelectorAll("dialog.visor :is(button, a, p, h2)")].filter((e) => e.checkVisibility()).map((e) => [e.className || e.textContent.trim(), Math.round(e.getBoundingClientRect().left), Math.round(e.getBoundingClientRect().right)]).filter(([, e, d]) => e < 0 || d > innerWidth) }));
  r(JSON.stringify(m));
  expect(m.fora).toEqual([]); expect(m.icones.length).toBe(2); expect(Math.min(...m.icones)).toBeGreaterThanOrEqual(16);
});

caso("VIS-009", { cat, descricao: "Visor: a frase serve também quando o site do cliente não abre", pre: "Endereço do Tio Pet recusando a conexão.", proc: "Abrir o Tio Pet no visor com o site fora do ar e ler a frase; repetir com o site respondendo", esperado: "Nos dois casos, nenhuma afirmação de que o site está no ar, e a saída pela nova aba é dita" }, async ({ page, r }) => {
  const ditos = [];
  for (const fora of [true, false]) {
    await page.route(/^https:\/\/tio-pet\.vercel\.app\//, (rota) => (fora ? rota.abort("connectionrefused") : rota.fulfill({ contentType: "text/html; charset=utf-8", body: "<!doctype html><html lang=pt-BR><title>Tio Pet</title><h1>Site do cliente</h1></html>" })));
    await abrir(page, CATALOGO, DESKTOP); await irPara(page, "[data-id='tio-pet']");
    await page.locator("[data-id='tio-pet'] .project__actions [data-visor]").click(); await expect(visor(page)).toBeVisible();
    await expect(page.locator("dialog.visor[data-pronto]")).toHaveCount(1, { timeout: 15000 });
    ditos.push(await page.locator(".visor__estado").textContent()); await page.unrouteAll({ behavior: "ignoreErrors" });
  }
  r(ditos.join(" | ")); for (const d of ditos) { expect(d).not.toContain("no ar"); expect(d).toContain("nova aba"); }
});

caso("VIS-010", { cat, descricao: "Visor: quem comanda por voz encontra o link pelo texto que vê", proc: "Abrir cada projeto e comparar o texto visível do link com o nome acessível", esperado: "O nome começa com 'Abrir em nova aba' e diz qual é o site (WCAG 2.5.3)" }, async ({ page, r }) => {
  await abrir(page, CATALOGO, DESKTOP); await irPara(page, "[data-id='tio-pet']"); await page.locator("[data-id='tio-pet'] .project__actions [data-visor]").click(); await expect(visor(page)).toBeVisible(); const res = [];
  for (let i = 0; i < 4; i += 1) { res.push(await page.evaluate(() => { const l = document.querySelector(".visor__link"); return [l.innerText.trim(), l.getAttribute("aria-label"), document.querySelector(".visor__nome").textContent]; })); await page.keyboard.press("ArrowRight"); await expect(page.locator(".visor__nome")).not.toHaveText(res[i][2]); }
  r(JSON.stringify(res)); expect(new Set(res.map((x) => x[2])).size).toBe(4); for (const [visto, nome, projeto] of res) { expect(nome.startsWith(visto)).toBe(true); expect(nome).toContain(projeto); }
});

caso("PED-001", { cat, descricao: "Marcar soluções monta a mensagem do WhatsApp", proc: "Na página inicial, marcar Landing pages, WhatsApp e Instagram e Placas NFC, e abrir o pedido (interceptado)", esperado: `Nova aba em wa.me/${WA_NUMERO} com as três soluções, uma por linha` }, async ({ page, context, r }) => {
  await solucoes(page, HOME, DESKTOP);
  for (const id of ["landing", "whatsapp", "nfc"]) await marcar(page, id);
  await expect(page.locator(".bandeja__item")).toHaveCount(3);
  const [aba] = await Promise.all([context.waitForEvent("page"), page.locator(".bandeja__direto").click()]);
  const z = lerWhatsApp(aba.url());
  r(`${z.numero}: ${z.texto.replace(/\n/g, " ⏎ ")}`);
  expect(z.numero).toBe(WA_NUMERO);
  expect(z.texto).toBe("Olá! Vim pelo site da MDN Solutions e quero um orçamento.\n\nO que eu preciso:\n- Landing page\n- WhatsApp e Instagram\n- Placa NFC");
});

caso("PED-002", { cat, descricao: "Escolher o tipo de negócio marca um ponto de partida ajustável", proc: "Escolher 'Loja', tirar uma sugestão, trocar para 'Pet shop' e tocar de novo para desfazer", esperado: "Sugestões marcadas e o projeto do ramo oferecido; a troca substitui a sugestão; desfazer esvazia o pedido" }, async ({ page, r }) => {
  await solucoes(page, HOME, DESKTOP);
  const itens = () => page.locator(".bandeja__item > span").allTextContents();
  await page.locator('[data-negocio="loja"]').click(); await expect(page.locator(".bandeja__item")).toHaveCount(4);
  const loja = await itens(), projeto = await page.locator(".guia__projeto").textContent();
  await page.locator(".bandeja__item button").first().click(); await expect(page.locator(".bandeja__item")).toHaveCount(3);
  await page.locator('[data-negocio="pet"]').click(); await expect(page.locator(".bandeja__item").filter({ hasText: "Site profissional" })).toHaveCount(1);
  const pet = await itens();
  await page.locator('[data-negocio="pet"]').click(); await expect(page.locator(".bandeja__item")).toHaveCount(0);
  const guardado = await page.evaluate(() => sessionStorage.getItem("mdn-pedido"));
  r(`Loja: ${loja.join(", ")} (${projeto}); Pet shop: ${pet.join(", ")}; vazio guarda ${guardado}`);
  expect(loja).toEqual(["Catálogo ou cardápio digital", "MDN Flow", "WhatsApp e Instagram", "QR Code"]);
  expect(projeto).toContain("Make Express"); expect(pet).toEqual(["Site profissional", "Agendamento", "MDN Flow", "WhatsApp e Instagram"]);
  expect(guardado).toBeNull();
});

caso("PED-003", { cat, descricao: "O pedido passa da página inicial para o formulário do catálogo", proc: "Marcar 'Loja' na página inicial, ir ao formulário do catálogo e preparar a mensagem só com o nome", esperado: "As soluções aparecem no lugar da lista de uma opção, o segmento vem preenchido e a mensagem traz tudo" }, async ({ page, r }) => {
  await solucoes(page, HOME, DESKTOP);
  await page.locator('[data-negocio="loja"]').click(); await expect(page.locator(".bandeja__item")).toHaveCount(4);
  await abrir(page, CATALOGO, DESKTOP);
  await expect(page.locator(".bandeja__item")).toHaveCount(5); // no catálogo WhatsApp e Instagram são duas linhas
  await page.locator("#orcamento").scrollIntoViewIfNeeded(); await aguardarRolagem(page);
  await expect(page.locator("[data-campo-pedido]")).toBeVisible(); await expect(page.locator("[data-campo-solucao]")).toBeHidden();
  await page.fill("#f-nome", "Teste QA"); await page.locator(".quote__submit").click();
  const texto = lerWhatsApp(await page.locator(".quote__result a[href*='wa.me']").getAttribute("href")).texto;
  r(texto.replace(/\n/g, " ⏎ "));
  expect(texto).toContain("Soluções desejadas:\n- Catálogo ou cardápio digital\n- Integração com WhatsApp\n- Integração com Instagram\n- QR Code\n- MDN Flow");
  expect(texto).toContain("Loja"); expect(texto).toContain("Teste QA");
});

caso("PED-004", { cat, descricao: "Com a folha do pedido à vista nada fica por cima dela no celular", proc: "Em 390×844, marcar duas soluções no catálogo e procurar botões fixos sobre a folha", esperado: "Botão do WhatsApp e da rolagem automática escondidos; 'Pedir orçamento' e 'Enviar direto' ao alcance do dedo" }, async ({ page, r }) => {
  await solucoes(page, CATALOGO, CELULAR);
  await marcar(page, "landing"); await marcar(page, "site"); await page.waitForTimeout(900);
  const e = await page.evaluate(() => { const l = [...document.querySelectorAll(".bandeja__acoes a")], caixas = l.map((x) => x.getBoundingClientRect()); return { botoes: l.length, livre: l.every((x, i) => x.contains(document.elementFromPoint(caixas[i].x + caixas[i].width / 2, caixas[i].y + caixas[i].height / 2))), dentro: caixas.every((c) => c.left >= 0 && c.right <= innerWidth && c.bottom <= innerHeight), zap: document.querySelector(".wa-float").checkVisibility({ visibilityProperty: true }), tour: document.querySelector(".tour").checkVisibility({ visibilityProperty: true }) }; });
  r(JSON.stringify(e)); expect(e).toEqual({ botoes: 2, livre: true, dentro: true, zap: false, tour: false });
});

caso("PED-005", { cat, descricao: "Sem JavaScript ficam a lista e os links de antes", pre: "JavaScript desligado.", proc: "Abrir as duas páginas sem JS e procurar o que depende dele", esperado: "Nenhum botão sem função à vista; botões de orçamento de cada frente e links dos projetos visíveis" }, async ({ browser, r }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: DESKTOP, baseURL: process.env.BASE_URL || "http://127.0.0.1:4173" });
  try {
    const page = await ctx.newPage(), res = [];
    for (const rota of [HOME, CATALOGO]) {
      await page.goto(rota);
      const todos = await page.locator("[data-com-js]").count(); let visiveis = 0;
      for (let i = 0; i < todos; i += 1) if (await page.locator("[data-com-js]").nth(i).isVisible()) visiveis += 1;
      res.push([rota, todos, visiveis, await page.locator("a[target='_blank']:visible").count()]);
    }
    await page.goto(HOME); const convites = await page.locator(".solution-group__cta:visible").count();
    r(`${res.map((x) => `${x[0]} ${x[1]} partes com JS, ${x[2]} visíveis, ${x[3]} links externos`).join("; ")}; botões de orçamento por frente: ${convites}`);
    for (const x of res) { expect(x[1]).toBeGreaterThan(5); expect(x[2]).toBe(0); expect(x[3]).toBeGreaterThan(5); }
    expect(convites).toBe(3);
  } finally { await ctx.close(); }
});

// ---------- Simulações ----------

caso("SIM-001", { cat, descricao: "Placa NFC: cada modelo mostra e diz o que abre no celular", proc: "Encostar o celular e trocar entre Google, WhatsApp e Instagram", esperado: "A tela do celular e o texto para leitores de tela mudam com o modelo" }, async ({ page, r }) => {
  await abrir(page, CATALOGO, DESKTOP); await page.locator(".toque").scrollIntoViewIfNeeded(); await expect(page.locator(".placa")).toBeVisible();
  const res = [];
  await page.locator(".toque__acao").click();
  for (const [id, frase, tela] of [["google", "O celular abriu a tela para avaliar a empresa no Google.", ".tl--google"], ["whatsapp", "O celular abriu uma conversa no WhatsApp com a mensagem já escrita.", ".tl--whatsapp"], ["instagram", "O celular abriu o perfil da empresa no Instagram.", ".tl--instagram"]]) {
    if (id !== "google") await page.locator(`[data-modelo="${id}"]`).first().click();
    await expect(page.locator(".toque__estado")).toHaveText(frase, { timeout: 12000 }); await expect(page.locator(tela)).toBeVisible();
    res.push(`${id}: ${await page.locator(`.toque__modelos [data-modelo="${id}"]`).getAttribute("aria-pressed")}`);
  }
  r(res.join("; ")); expect(res.every((x) => x.endsWith("true"))).toBe(true);
});

caso("SIM-002", { cat, descricao: "Placa NFC: arrastar o celular até a placa também funciona", proc: "Arrastar o celular desenhado até a placa com o mouse; depois soltar no meio do caminho", esperado: "Encostando, abre a tela; soltando antes, volta ao lugar" }, async ({ page, r }) => {
  await abrir(page, CATALOGO, DESKTOP); await page.locator(".toque").scrollIntoViewIfNeeded(); await expect(page.locator(".fone")).toBeVisible(); await page.waitForTimeout(2200);
  const arrastar = async (px) => { const c = await page.locator(".fone").boundingBox(); await page.mouse.move(c.x + c.width / 2, c.y + 60); await page.mouse.down(); for (let i = 1; i <= 10; i += 1) { await page.mouse.move(c.x + c.width / 2 - (px * i) / 10, c.y + 60); await page.waitForTimeout(16); } await page.mouse.up(); return c; };
  const casa = await arrastar(40); await page.waitForTimeout(1200);
  const volta = await page.locator(".fone").boundingBox(), semToque = await page.locator(".toque__estado").textContent();
  await arrastar(260); await expect(page.locator(".toque__estado")).toHaveText(/Google/, { timeout: 8000 });
  r(`soltou no meio: voltou a ${Math.round(Math.abs(volta.x - casa.x))}px do lugar, texto "${semToque}"; encostou: "${await page.locator(".toque__estado").textContent()}"`);
  expect(Math.abs(volta.x - casa.x)).toBeLessThanOrEqual(2); expect(semToque).not.toContain("abriu");
});

caso("SIM-003", { cat, descricao: "Caixa de exemplo do MDN Flow soma certo", proc: "Abrir o caixa, registrar receitas e despesas prontas e digitadas (com vírgula, ponto e valor inválido) e tirar um lançamento", esperado: "Receitas, despesas e saldo exatos em cada passo; valor inválido é recusado com aviso" }, async ({ page, r }) => {
  await abrir(page, CATALOGO, DESKTOP); await page.locator("[data-caixa]").scrollIntoViewIfNeeded(); await page.locator("[data-caixa]").click();
  await expect(page.locator(".caixa__lista li")).toHaveCount(2, { timeout: 5000 });
  const totais = async (...v) => { for (const [k, x] of [["receitas", v[0]], ["despesas", v[1]], ["saldo", v[2]]]) await expect(page.locator(`[data-total="${k}"]`)).toHaveText(x); };
  const registrar = async (tipo, valor) => { await page.locator(".caixa__tipo label", { hasText: tipo }).click(); await page.fill(".caixa [name='valor']", valor); await page.locator(".caixa [type='submit']").click(); };
  await totais("R$ 120,00", "R$ 90,00", "R$ 30,00");
  await registrar("Receita", "1.234,56"); await totais("R$ 1.354,56", "R$ 90,00", "R$ 1.264,56");
  await registrar("Despesa", "1500"); await totais("R$ 1.354,56", "R$ 1.590,00", "-R$ 235,44");
  await registrar("Despesa", "abc"); await expect(page.locator(".caixa__erro")).toHaveText("Informe um valor, por exemplo 120,00.");
  await page.fill(".caixa [name='valor']", "0,10"); await page.locator(".caixa [type='submit']").click(); await totais("R$ 1.354,56", "R$ 1.590,10", "-R$ 235,54");
  await page.locator(".caixa__lista button").nth(1).click(); await totais("R$ 1.354,56", "R$ 90,10", "R$ 1.264,46");
  const status = await page.locator(".caixa [role='status']").textContent();
  await page.locator(".caixa__sair").click(); await expect(page.locator(".flow__figura")).toBeVisible();
  r(`somas conferidas em 6 passos; leitor de tela: "${status}"; as capturas voltaram`);
  expect(status).toContain("Saldo: R$ 1.264,46");
});

caso("SIM-004", { cat, descricao: "Movimento reduzido: as simulações funcionam sem animar", pre: "prefers-reduced-motion: reduce.", proc: "Encostar o celular na placa, abrir o caixa e abrir o visor; procurar animações em andamento", esperado: "Resultado imediato nos três e nenhuma animação longa rodando" }, async ({ page, r }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await abrir(page, CATALOGO, DESKTOP); await page.locator(".toque").scrollIntoViewIfNeeded(); await expect(page.locator(".placa")).toBeVisible();
  await page.locator('.toque__modelos [data-modelo="whatsapp"]').click();
  const nfc = await page.locator(".toque__estado").textContent();
  await page.locator("[data-caixa]").scrollIntoViewIfNeeded(); await page.locator("[data-caixa]").click(); await expect(page.locator('[data-total="saldo"]')).toHaveText("R$ 30,00");
  await page.locator("[data-id='tio-pet'] .project__actions [data-visor]").click(); await expect(visor(page)).toBeVisible();
  const n = await semMovimento(page);
  r(`placa: "${nfc}"; caixa com saldo; visor aberto; animações longas: ${n}`);
  expect(nfc).toContain("WhatsApp"); expect(n).toBe(0);
});

caso("SIM-005", { cat, descricao: "Celular pequeno: tocar no botão traz a placa para a tela", proc: "Em 320×640, deixar o botão perto do fim da tela e tocar em Encostar o celular; repetir em 390×844", esperado: "Placa e celular inteiros na tela, com o resultado escrito" }, async ({ page, r }) => {
  const res = [];
  for (const tela of [{ width: 320, height: 640 }, CELULAR]) {
    await abrir(page, CATALOGO, tela);
    await page.locator(".toque").scrollIntoViewIfNeeded(); await expect(page.locator(".placa")).toBeAttached();
    await page.evaluate(() => { const b = document.querySelector(".toque__acao").getBoundingClientRect(); window.scrollBy({ top: b.bottom - window.innerHeight + 90, behavior: "instant" }); });
    await page.locator(".toque__acao").click();
    await expect(page.locator(".toque__estado")).toHaveText(/Google/, { timeout: 12000 });
    await page.waitForTimeout(700);
    res.push(await page.evaluate(() => { const p = document.querySelector(".toque__palco").getBoundingClientRect(); return { tela: `${innerWidth}×${innerHeight}`, topo: Math.round(p.top), sobra: Math.round(innerHeight - p.bottom) }; }));
  }
  r(res.map((x) => `${x.tela}: palco começa em ${x.topo}px e termina ${x.sobra}px antes do fim da tela`).join("; "));
  for (const x of res) { expect(x.sobra).toBeGreaterThanOrEqual(0); expect(x.topo).toBeGreaterThan(60); }
});

caso("SIM-006", { cat, descricao: "Placa NFC: textos do celular desenhado com contraste suficiente", proc: "Encostar o celular nos três modelos e medir a cor de cada texto sobre o fundo dele", esperado: "Pelo menos 4,5:1 em todos" }, async ({ page, r }) => {
  await page.emulateMedia({ reducedMotion: "reduce" }); await abrir(page, CATALOGO, DESKTOP); await page.locator(".toque").scrollIntoViewIfNeeded(); await expect(page.locator(".placa")).toBeVisible(); const res = [];
  for (const id of ["google", "whatsapp", "instagram"]) {
    await page.locator(`.toque__modelos [data-modelo="${id}"]`).click(); await expect(page.locator(`.tl--${id}`)).toBeVisible();
    res.push(...await page.evaluate((modelo) => {
      const luz = (c) => { const [x, y, z] = c.match(/[\d.]+/g).slice(0, 3).map((v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }); return 0.2126 * x + 0.7152 * y + 0.0722 * z; };
      const fundo = (el) => { for (let p = el; p; p = p.parentElement) { const c = getComputedStyle(p).backgroundColor, a = c.match(/[\d.]+/g); if (a.length === 3 || Number(a[3]) === 1) return c; } return "rgb(0, 0, 0)"; };
      return [...document.querySelectorAll(".fone__app p, .fone__app p *")].filter((el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())).map((el) => { const a = luz(getComputedStyle(el).color), b = luz(fundo(el)); return [modelo, el.textContent.trim().slice(0, 24), Math.round(((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)) * 100) / 100]; });
    }, id));
  }
  r(res.map((x) => x.join(" ")).join("; ")); expect(res.length).toBeGreaterThan(7); expect(res.filter((x) => x[2] < 4.5)).toEqual([]);
});

caso("PRE-001", { cat, descricao: "Prévia das soluções acompanha a linha em foco", proc: "Em 1440×900, passar o mouse e depois o foco do teclado pelas linhas de Presença digital", esperado: "O desenho troca com a linha; em 390 px a prévia não existe na tela" }, async ({ page, r }) => {
  await solucoes(page, CATALOGO, DESKTOP);
  const desenho = () => page.evaluate(() => [...document.querySelectorAll("#presenca .previa svg")].map((s) => s.dataset.desenho).join("+"));
  const vistos = [];
  await page.locator("#presenca .svc-list").scrollIntoViewIfNeeded();
  // as linhas entram ao chegar à tela. Se o mouse chegasse antes, o Playwright esperaria a linha parar e tentaria de novo rolando a página para outro lugar
  await page.waitForFunction(() => { const l = document.querySelector("#presenca .svc-list"); return l.querySelectorAll("[data-reveal-state='hidden']").length === 0 && !l.getAnimations({ subtree: true }).some((a) => a.playState === "running"); });
  for (let i = 0; i < 4; i += 1) { await page.locator("#presenca [data-solucao]").nth(i).hover(); await page.waitForFunction((k) => document.querySelectorAll("#presenca [data-solucao]")[k].classList.contains("is-foco") && document.querySelectorAll("#presenca .previa svg").length === 1, i, { timeout: 8000 }); vistos.push(await desenho()); }
  await page.locator("#presenca .svc").first().focus();
  await expect.poll(desenho).toBe("landing"); const teclado = await desenho();
  await page.setViewportSize(CELULAR); const celular = await page.locator("#presenca .previa").isVisible();
  r(`com o mouse: ${vistos.join(", ")}; com o teclado: ${teclado}; visível no celular: ${celular}`);
  expect(vistos).toEqual(["landing", "site", "catalogo", "dominio"]); expect(celular).toBe(false);
});

caso("FUN-001", { cat, descricao: "Console limpo usando todas as funções das duas páginas", proc: "Em 1440×900, rolar cada página inteira, montar um pedido, abrir o visor, o caixa e a placa NFC, iniciar e pausar a rolagem automática", esperado: "Nenhum erro, aviso, exceção ou arquivo que falhou" }, async ({ page, r }) => {
  const ditos = [];
  page.on("pageerror", (e) => ditos.push(`exceção: ${e.message}`)); page.on("console", (m) => { if (["error", "warning"].includes(m.type())) ditos.push(`${m.type()}: ${m.text()}`); });
  page.on("response", (res) => { if (res.status() >= 400) ditos.push(`${res.status()} ${res.url()}`); });
  for (const rota of [HOME, CATALOGO]) {
    await solucoes(page, rota, DESKTOP);
    const altura = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < altura; y += 450) { await page.evaluate((v) => window.scrollTo({ top: v, behavior: "instant" }), y); await page.waitForTimeout(90); }
    await page.locator('[data-negocio="loja"]').click(); await marcar(page, "agenda"); await page.locator(".bandeja__limpar").click();
    if (rota === CATALOGO) {
      await page.locator("[data-caixa]").click(); await page.locator('[data-pronto="0"]').click(); await page.locator(".caixa__sair").click();
      await page.locator('.toque__modelos [data-modelo="whatsapp"]').click(); await expect(page.locator(".toque__estado")).toHaveText(/WhatsApp/, { timeout: 12000 });
    }
    const cartao = rota === HOME ? "#tio-pet" : "[data-id='tio-pet']";
    await irPara(page, cartao); await page.locator(`${cartao} :is(.case__actions, .project__actions) [data-visor]`).click(); await expect(visor(page)).toBeVisible();
    await page.keyboard.press("Escape"); await expect(visor(page)).toBeHidden();
    await page.locator("button.autoplay").click(); await page.waitForTimeout(1200); await page.locator("button.autoplay").click();
  }
  r(ditos.length ? [...new Set(ditos)].join(" | ") : "nada no console");
  expect(ditos).toEqual([]);
});

caso("CTT-001", { cat, descricao: "Cartão de contato e QR Code com os dados oficiais", proc: "Baixar o vCard dos dois rodapés, ler os campos e conferir o QR Code no computador e no celular", esperado: "Telefone, site e Instagram da MDN no cartão; QR Code visível só no computador" }, async ({ page, request, r }) => {
  const res = [];
  for (const rota of [HOME, CATALOGO]) {
    await abrir(page, rota, DESKTOP);
    const href = await page.locator("footer a[href$='.vcf']").getAttribute("href");
    const resposta = await request.get(href), v = (await resposta.text()).replace(/\r\n /g, "");
    const qr = page.locator("footer img[src*='qr-whatsapp']"); await qr.scrollIntoViewIfNeeded(); await page.waitForFunction(() => document.querySelector("footer img[src*='qr-whatsapp']").naturalWidth > 0, null, { timeout: 8000 });
    const computador = await qr.isVisible(); await page.setViewportSize(CELULAR); const celular = await qr.isVisible();
    res.push({ rota, status: resposta.status(), tel: /TEL[^:]*:\+5581998576040/.test(v), url: v.includes("URL:https://www.mdnsolutions.com.br/"), insta: v.includes("https://www.instagram.com/mdnsolutions/"), foto: /PHOTO;ENCODING=b;TYPE=JPEG:\/9j\//.test(v), fecha: /END:VCARD\s*$/.test(v), computador, celular });
  }
  r(JSON.stringify(res));
  for (const x of res) expect(x).toMatchObject({ status: 200, tel: true, url: true, insta: true, foto: true, fecha: true, computador: true, celular: false });
});
