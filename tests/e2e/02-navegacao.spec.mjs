import { caso, expect, abrir, aguardarRolagem, HOME, CATALOGO } from "../helpers.mjs";

const cat = "Navegação";
const DESKTOP = { width: 1280, height: 800 };
const CELULAR = { width: 390, height: 844 };

async function posicaoDoAlvo(page, id) {
  return page.evaluate((alvo) => {
    const el = document.getElementById(alvo);
    if (!el) return null;
    // Projetos espera embaixo do hero e o trilho dele começa antes: o que a pessoa vê é o palco preso à tela
    const palco = document.documentElement.dataset.scenes === "pin" && el.hasAttribute("data-lead") ? el.querySelector("[data-pinbox]") : null;
    const box = (palco || el).getBoundingClientRect();
    return { topo: Math.round(box.top), fim: Math.round(box.bottom), altura: innerHeight, hash: location.hash, y: Math.round(scrollY) };
  }, id);
}

const visivelNoTopo = (p) => p && p.topo > -4 && p.topo < p.altura * 0.6;

// 1. Menu principal da página inicial (computador). Os cinco itens são os mesmos em todas as páginas (21-partes-e-contato)
const menuHome = [["NAV-001", "Projetos", "projetos"], ["NAV-005", "Sobre", "sobre"]];
for (const [id, nome, alvo] of menuHome) {
  caso(id, { cat, descricao: `Página inicial: link "${nome}" do menu leva à seção`, proc: `Em ${DESKTOP.width}×${DESKTOP.height}, clicar em "${nome}" no menu do topo e esperar a rolagem parar`, esperado: `A seção #${alvo} começa no terço superior da tela e o endereço termina em #${alvo}` }, async ({ page, r }) => {
    await abrir(page, HOME, DESKTOP);
    await page.locator(".header__nav").getByRole("link", { name: nome, exact: true }).click();
    await aguardarRolagem(page, { mudar: true, de: 0 });
    const p = await posicaoDoAlvo(page, alvo);
    r(`topo da seção a ${p.topo}px (tela de ${p.altura}px), scrollY ${p.y}, hash ${p.hash}`);
    expect(p.hash).toBe(`#${alvo}`);
    expect(visivelNoTopo(p)).toBe(true);
  });
}

for (const [id, nome, rota] of [["NAV-002", "Demonstrações", "/demonstracoes/"], ["NAV-003", "Soluções", "/catalogo/"], ["NAV-006", "Dúvidas", "/duvidas/"]]) {
  caso(id, { cat, descricao: `Página inicial: link "${nome}" do menu abre a página`, proc: `Em ${DESKTOP.width}×${DESKTOP.height}, clicar em "${nome}" no menu do topo`, esperado: `Endereço ${rota}, com o item marcado no menu de lá` }, async ({ page, r }) => {
    await abrir(page, HOME, DESKTOP);
    // espera a navegação junto com o clique (esperar depois deixava uma corrida com o carregamento da outra página)
    await Promise.all([page.waitForURL(`**${rota}`, { waitUntil: "domcontentloaded" }), page.locator(".header__nav").getByRole("link", { name: nome, exact: true }).click()]);
    const marcado = await page.locator('.header__nav-link[aria-current="page"]').textContent();
    r(`url ${new URL(page.url()).pathname}, título "${await page.title()}", marcado: ${marcado}`);
    expect(new URL(page.url()).pathname).toBe(rota); expect(marcado).toBe(nome);
  });
}

// "Como funciona" saiu do menu do topo para dar lugar a Demonstrações; o caminho agora é o rodapé
caso("NAV-004", { cat, descricao: 'Página inicial: link "Como funciona" do rodapé leva à seção', proc: `Em ${DESKTOP.width}×${DESKTOP.height}, ir ao fim da página, clicar em "Como funciona" no rodapé e esperar a rolagem parar`, esperado: "A seção #como-funciona começa no terço superior da tela e o endereço termina em #como-funciona" }, async ({ page, r }) => {
  await abrir(page, HOME, DESKTOP);
  await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
  await aguardarRolagem(page);
  const de = await page.evaluate(() => window.scrollY);
  await page.locator(".footer").getByRole("link", { name: "Como funciona", exact: true }).click();
  await aguardarRolagem(page, { mudar: true, de });
  const p = await posicaoDoAlvo(page, "como-funciona");
  r(`topo da seção a ${p.topo}px (tela de ${p.altura}px), scrollY ${p.y}, hash ${p.hash}`);
  expect(p.hash).toBe("#como-funciona");
  expect(visivelNoTopo(p)).toBe(true);
});

// 2. Menu da página inicial no celular
caso("NAV-007", { cat, descricao: "Página inicial (celular): botão abre o menu", proc: "Em 390×844, tocar no botão de menu", esperado: "aria-expanded passa a true e os 5 links do painel ficam visíveis" }, async ({ page, r }) => {
  await abrir(page, HOME, CELULAR);
  const botao = page.locator(".header__menu-button");
  await botao.click();
  const links = page.locator("#menu-mobile .header__panel-link");
  await expect(links.first()).toBeVisible();
  const visiveis = await links.evaluateAll((as) => as.filter((a) => a.getBoundingClientRect().height > 0).length);
  r(`aria-expanded=${await botao.getAttribute("aria-expanded")}, links visíveis: ${visiveis}`);
  expect(await botao.getAttribute("aria-expanded")).toBe("true");
  expect(visiveis).toBe(5);
});

caso("NAV-008", { cat, descricao: "Página inicial (celular): link do menu fecha o painel e leva à seção", proc: "Em 390×844, abrir o menu e tocar em Sobre", esperado: "Menu fechado (aria-expanded=false) e seção #sobre no topo da tela" }, async ({ page, r }) => {
  await abrir(page, HOME, CELULAR);
  await page.locator(".header__menu-button").click();
  await page.locator("#menu-mobile").getByRole("link", { name: "Sobre", exact: true }).click();
  await aguardarRolagem(page, { mudar: true, de: 0 });
  const p = await posicaoDoAlvo(page, "sobre");
  const expandido = await page.locator(".header__menu-button").getAttribute("aria-expanded");
  r(`aria-expanded=${expandido}, topo de #sobre a ${p.topo}px, hash ${p.hash}`);
  expect(expandido).toBe("false");
  expect(visivelNoTopo(p)).toBe(true);
});

caso("NAV-009", { cat, descricao: "Página inicial (celular): Esc fecha o menu e devolve o foco ao botão", proc: "Em 390×844, abrir o menu pelo teclado e apertar Esc", esperado: "Menu fechado e foco no botão de menu" }, async ({ page, r }) => {
  await abrir(page, HOME, CELULAR);
  const botao = page.locator(".header__menu-button");
  await botao.focus();
  await page.keyboard.press("Enter");
  await expect(botao).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Escape");
  const foco = await page.evaluate(() => document.activeElement?.className || "");
  r(`aria-expanded=${await botao.getAttribute("aria-expanded")}, foco em .${foco}`);
  await expect(botao).toHaveAttribute("aria-expanded", "false");
  expect(foco).toContain("header__menu-button");
});

caso("NAV-010", { cat, descricao: 'Página inicial (celular): "Soluções" no menu abre o catálogo', proc: "Em 390×844, abrir o menu e tocar em Soluções", esperado: "Endereço /catalogo/" }, async ({ page, r }) => {
  await abrir(page, HOME, CELULAR);
  await page.locator(".header__menu-button").click();
  await page.locator("#menu-mobile").getByRole("link", { name: "Soluções", exact: true }).click();
  await page.waitForURL("**/catalogo/");
  r(`url ${new URL(page.url()).pathname}`);
  expect(new URL(page.url()).pathname).toBe("/catalogo/");
});

caso("NAV-011", { cat, descricao: "Página inicial: marca no topo volta ao início", proc: "Rolar até #contato e clicar na marca MDN Solutions no topo", esperado: "Volta para #inicio (scrollY perto de 0)" }, async ({ page, r }) => {
  await abrir(page, HOME, DESKTOP);
  await page.goto(HOME + "#contato");
  await aguardarRolagem(page);
  await page.locator(".header__brand").click();
  const y = await aguardarRolagem(page);
  r(`scrollY depois do clique: ${y}, hash ${await page.evaluate(() => location.hash)}`);
  expect(y).toBeLessThan(40);
});

for (const [id, rota, nome] of [["NAV-012", HOME, "Página inicial"], ["NAV-027", CATALOGO, "Catálogo"]]) {
  caso(id, { cat, descricao: `${nome}: todo link interno (#) aponta para um elemento que existe`, proc: "Listar todos os href que começam com # e procurar o id correspondente", esperado: "Nenhum alvo ausente" }, async ({ page, r }) => {
    await abrir(page, rota, DESKTOP);
    const res = await page.evaluate(() => {
      const hrefs = [...document.querySelectorAll("a[href^='#']")].map((a) => a.getAttribute("href")).filter((h) => h.length > 1);
      return { total: hrefs.length, ausentes: [...new Set(hrefs)].filter((h) => !document.getElementById(decodeURIComponent(h.slice(1)))) };
    });
    r(`${res.total} links internos, alvos ausentes: ${res.ausentes.join(", ") || "nenhum"}`);
    expect(res.ausentes).toEqual([]);
  });
}

caso("NAV-013", { cat, descricao: "Página inicial: links do rodapé levam a destinos válidos", proc: "Ler os links de navegação do rodapé e conferir alvo (#id) ou rota (GET)", esperado: "Oito links (incluindo o catálogo, a página de Olinda e Recife e o orçamento), todos válidos" }, async ({ page, request, r }) => {
  await abrir(page, HOME, DESKTOP);
  const hrefs = await page.$$eval("footer nav a", (as) => as.map((a) => a.getAttribute("href")));
  const ok = [];
  for (const h of hrefs) ok.push(h.startsWith("#") ? await page.evaluate((id) => !!document.getElementById(id), h.slice(1)) : (await request.get(h)).status() === 200);
  r(`links: ${hrefs.join(", ")}; válidos: ${ok.filter(Boolean).length}/${hrefs.length}`);
  expect(hrefs).toHaveLength(8); for (const h of ["/catalogo/", "/criacao-de-sites-olinda-recife/", "/orcamento/"]) expect(hrefs).toContain(h);
  expect(ok.every(Boolean)).toBe(true);
});

caso("NAV-014", { cat, descricao: 'Página inicial: "Ver todas as soluções" leva à seção e dela ao catálogo', proc: "Em Serviços, clicar em 'Ver todas as soluções'; em #solucoes, clicar no link do catálogo", esperado: "Chega a #solucoes na home e depois abre /catalogo/#solucoes com a seção no topo" }, async ({ page, r }) => {
  await abrir(page, HOME, DESKTOP);
  await page.goto(`${HOME}#servicos`);
  await aguardarRolagem(page, { mudar: true, de: 0 });
  const atalho = page.locator(".services__more-link");
  let antes = "";
  for (let i = 0; i < 30; i++) { const b = JSON.stringify(await atalho.boundingBox()); if (b === antes) break; antes = b; await page.waitForTimeout(150); }
  await atalho.click();
  await aguardarRolagem(page);
  const naHome = await posicaoDoAlvo(page, "solucoes");
  await Promise.all([page.waitForURL("**/catalogo/#solucoes", { timeout: 15000 }), page.locator(".solutions__more a[href='/catalogo/#solucoes']").click()]);
  await aguardarRolagem(page);
  const p = await posicaoDoAlvo(page, "solucoes");
  r(`home: #solucoes a ${naHome.topo}px; catálogo: url ${new URL(page.url()).pathname}${p.hash}, topo de #solucoes a ${p.topo}px`);
  expect(visivelNoTopo(naHome)).toBe(true);
  expect(visivelNoTopo(p)).toBe(true);
});

caso("NAV-015", { cat, descricao: "Página inicial: link 'Pular para o conteúdo' funciona", proc: "Apertar Tab uma vez e Enter", esperado: "Primeiro Tab foca o link de pular; Enter leva o foco a #conteudo" }, async ({ page, r }) => {
  await abrir(page, HOME, DESKTOP);
  await page.keyboard.press("Tab");
  const primeiro = await page.evaluate(() => document.activeElement?.textContent.trim());
  await page.keyboard.press("Enter");
  const foco = await page.evaluate(() => document.activeElement?.id);
  r(`primeiro foco: "${primeiro}", foco após Enter: #${foco}`);
  expect(primeiro).toBe("Pular para o conteúdo");
  expect(foco).toBe("conteudo");
});

caso("NAV-016", { cat, descricao: "Voltar do navegador retorna da página do catálogo para a inicial", proc: "Abrir a inicial, clicar em Soluções e usar o botão Voltar", esperado: "Endereço volta para /" }, async ({ page, r }) => {
  await abrir(page, HOME, DESKTOP);
  // espera a navegação junto com o clique (esperar depois deixava uma corrida com o carregamento do catálogo)
  await Promise.all([page.waitForURL("**/catalogo/", { waitUntil: "domcontentloaded" }), page.locator(".header__nav").getByRole("link", { name: "Soluções", exact: true }).click()]);
  await page.goBack();
  r(`url após voltar: ${new URL(page.url()).pathname}`);
  expect(new URL(page.url()).pathname).toBe("/");
});

// 3. Catálogo: o menu é o de todas as páginas; as partes dele têm atalhos na abertura
const destinosCatalogo = [
  ["NAV-018", ".hero__actions", "Ver as soluções", "solucoes"], ["NAV-019", ".header__nav", "Projetos", "projetos"],
  ["NAV-020", ".atalhos", "Placa NFC por R$ 79,90", "nfc"], ["NAV-021", ".atalhos", "Sistemas e gestão", "sistemas"]
];
for (const [id, onde, nome, alvo] of destinosCatalogo) {
  caso(id, { cat, descricao: `Catálogo: "${nome}" leva à seção`, proc: `Em 1280×800, clicar em "${nome}" (${onde})`, esperado: `Seção #${alvo} visível no topo da tela` }, async ({ page, r }) => {
    await abrir(page, CATALOGO, DESKTOP);
    const antes = await page.evaluate(() => scrollY);
    await page.locator(onde).getByRole("link", { name: nome }).click();
    await aguardarRolagem(page, { mudar: true, de: antes });
    const p = await posicaoDoAlvo(page, alvo);
    r(`topo de #${alvo} a ${p.topo}px, scrollY ${p.y}, hash ${p.hash}`);
    expect(p.hash).toBe(`#${alvo}`);
    expect(visivelNoTopo(p)).toBe(true);
  });
}

caso("NAV-017", { cat, descricao: 'Catálogo: "Início" leva à página inicial, e não ao topo do catálogo', proc: "Em 1280×800, ler o destino de todo link chamado Início e clicar no da trilha", esperado: "Todos para /; abre a página inicial" }, async ({ page, r }) => {
  await abrir(page, CATALOGO, DESKTOP);
  const hrefs = await page.$$eval("a", (l) => l.filter((a) => a.textContent.trim() === "Início").map((a) => a.getAttribute("href")));
  await Promise.all([page.waitForURL((u) => u.pathname === "/", { waitUntil: "domcontentloaded" }), page.locator(".trilha a").first().click()]);
  r(`destinos: ${hrefs.join(", ")}; abriu ${new URL(page.url()).pathname}`);
  expect(hrefs.length).toBeGreaterThan(0); expect([...new Set(hrefs)]).toEqual(["/"]);
});

caso("NAV-022", { cat, descricao: "Catálogo (celular): botão Menu abre e fecha", proc: "Em 390×844, tocar em Menu duas vezes", esperado: "aria-expanded alterna true → false e o menu aparece e some" }, async ({ page, r }) => {
  await abrir(page, CATALOGO, CELULAR);
  const botao = page.locator(".header__menu-button");
  const link = page.locator("#menu-mobile .header__panel-link").first();
  await botao.click(); await expect(link).toBeVisible(); const e1 = await botao.getAttribute("aria-expanded");
  await botao.click(); await expect(link).toBeHidden(); const e2 = await botao.getAttribute("aria-expanded"); // some depois da transição
  r(`após 1º toque: aria-expanded=${e1}, links à vista; após 2º: aria-expanded=${e2}, links fora`);
  expect([e1, e2]).toEqual(["true", "false"]);
});

caso("NAV-023", { cat, descricao: "Catálogo (celular): link do menu fecha o menu e leva à seção", proc: "Em 390×844, abrir o menu e tocar em Projetos", esperado: "Menu fechado e #projetos do catálogo no topo" }, async ({ page, r }) => {
  await abrir(page, CATALOGO, CELULAR);
  await page.locator(".header__menu-button").click();
  await page.locator("#menu-mobile").getByRole("link", { name: "Projetos", exact: true }).click();
  await aguardarRolagem(page, { mudar: true, de: 0 });
  const p = await posicaoDoAlvo(page, "projetos");
  const e = await page.locator(".header__menu-button").getAttribute("aria-expanded");
  r(`aria-expanded=${e}, topo de #projetos a ${p.topo}px`);
  expect(e).toBe("false");
  expect(visivelNoTopo(p)).toBe(true);
});

caso("NAV-024", { cat, descricao: "Catálogo (celular): Esc fecha o menu e devolve o foco", proc: "Em 390×844, abrir o menu pelo teclado e apertar Esc", esperado: "Menu fechado e foco no botão Menu" }, async ({ page, r }) => {
  await abrir(page, CATALOGO, CELULAR);
  const botao = page.locator(".header__menu-button");
  await botao.focus();
  await page.keyboard.press("Enter");
  await expect(botao).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Escape");
  const foco = await page.evaluate(() => document.activeElement?.matches(".header__menu-button"));
  r(`aria-expanded=${await botao.getAttribute("aria-expanded")}, foco no botão: ${foco}`);
  await expect(botao).toHaveAttribute("aria-expanded", "false");
  expect(foco).toBe(true);
});

for (const [id, seletor, descricao] of [["NAV-025", ".header__brand", "marca no topo"], ["NAV-026", ".footer__brand", "marca no rodapé"]]) {
  caso(id, { cat, descricao: `Catálogo: ${descricao} volta para a página inicial`, proc: `Clicar em ${seletor}`, esperado: "Endereço / com título da página inicial" }, async ({ page, r }) => {
    await abrir(page, CATALOGO, DESKTOP);
    await page.locator(seletor).first().click();
    await page.waitForURL((u) => u.pathname === "/");
    r(`url ${new URL(page.url()).pathname}, título "${await page.title()}"`);
    expect(await page.title()).toContain("Criação de Sites");
  });
}

caso("NAV-028", { cat, descricao: "Catálogo: 'Pular para o conteúdo' é o primeiro foco e leva a #conteudo", proc: "Tab e Enter", esperado: "Primeiro foco no link de pular; após Enter, #conteudo no topo" }, async ({ page, r }) => {
  await abrir(page, CATALOGO, DESKTOP);
  await page.keyboard.press("Tab");
  const primeiro = await page.evaluate(() => document.activeElement?.textContent.trim());
  await page.keyboard.press("Enter");
  await aguardarRolagem(page);
  const hash = await page.evaluate(() => location.hash);
  r(`primeiro foco "${primeiro}", hash ${hash}`);
  expect(primeiro).toBe("Pular para o conteúdo");
  expect(hash).toBe("#conteudo");
});

caso("NAV-029", { cat, descricao: "Catálogo: o menu marca a seção atual (aria-current)", proc: "Rolar até #projetos e ler aria-current dos links do menu", esperado: '"Soluções" como página atual e "Projetos" como lugar atual; no topo, só a página' }, async ({ page, r }) => {
  await abrir(page, CATALOGO, DESKTOP);
  const atuais = () => page.$$eval(".header__nav [aria-current]", (as) => as.map((a) => `${a.textContent.trim()}=${a.getAttribute("aria-current")}`));
  const topo = await atuais();
  await page.evaluate(() => document.getElementById("projetos").scrollIntoView());
  await aguardarRolagem(page);
  await page.waitForTimeout(300);
  const la = await atuais();
  r(`no topo: ${topo.join(", ") || "nenhum"}; em Projetos: ${la.join(", ") || "nenhum"}`);
  expect(topo).toEqual(["Soluções=page"]); expect(la).toEqual(["Soluções=page", "Projetos=location"]);
});

const atalhos = [
  ["NAV-030", "Ver sites que já fizemos", "projetos"], ["NAV-031", "Produtos NFC", "nfc"], ["NAV-032", "Ver recursos", "mdn-flow"]
];
for (const [id, nome, alvo] of atalhos) {
  caso(id, { cat, descricao: `Catálogo: atalho "${nome}" leva a #${alvo}`, proc: `Clicar no link "${nome}"`, esperado: `#${alvo} visível no topo da tela` }, async ({ page, r }) => {
    await abrir(page, CATALOGO, DESKTOP);
    const link = page.locator(`a[href='#${alvo}']`).filter({ hasText: nome }).first();
    await link.scrollIntoViewIfNeeded();
    await aguardarRolagem(page);
    const antes = await page.evaluate(() => scrollY);
    await link.click();
    await aguardarRolagem(page, { mudar: true, de: antes });
    const p = await posicaoDoAlvo(page, alvo);
    r(`topo de #${alvo} a ${p.topo}px, hash ${p.hash}`);
    expect(visivelNoTopo(p)).toBe(true);
  });
}

for (const [id, rota, alvo, nome] of [["NAV-033", CATALOGO + "#nfc", "nfc", "Catálogo"], ["NAV-034", HOME + "#contato", "contato", "Página inicial"]]) {
  caso(id, { cat, descricao: `${nome}: endereço com âncora (${rota}) abre na seção certa`, proc: `Abrir ${rota} direto, em 390×844`, esperado: `#${alvo} visível, sem ficar escondida sob o cabeçalho` }, async ({ page, r }) => {
    await page.setViewportSize(CELULAR);
    await page.goto(rota, { waitUntil: "load" });
    await aguardarRolagem(page);
    const p = await posicaoDoAlvo(page, alvo);
    const header = await page.evaluate(() => Math.round((document.querySelector("header")?.getBoundingClientRect().bottom) || 0));
    r(`topo de #${alvo} a ${p.topo}px, base do cabeçalho em ${header}px, scrollY ${p.y}`);
    expect(p.y).toBeGreaterThan(0);
    expect(p.topo).toBeGreaterThanOrEqual(header - 2);
    expect(p.topo).toBeLessThan(p.altura * 0.6);
  });
}

caso("NAV-036", { cat, descricao: "Endereço com âncora acerta o lugar mesmo se um título mudar de altura no caminho", pre: "Simula a fonte que chega com a página já rolando até a âncora.", proc: "Abrir /#contato, /#sobre e /catalogo/#nfc direto, no celular e no computador, e aumentar um título acima em 60 px assim que a rolagem começa", esperado: "A seção termina no lugar em que o próprio navegador a poria (até 4 px)" }, async ({ page, r }) => {
  const res = [];
  await page.addInitScript(() => window.addEventListener("scroll", () => { document.querySelector("#solucoes h2").style.paddingBottom = "60px"; }, { once: true }));
  for (const tela of [CELULAR, { width: 1440, height: 900 }]) for (const [rota, alvo] of [[HOME, "contato"], [HOME, "sobre"], [CATALOGO, "nfc"]]) {
    await page.setViewportSize(tela);
    await page.goto("about:blank"); await page.goto(`${rota}#${alvo}`, { waitUntil: "load" }); await aguardarRolagem(page);
    const [topo, certo, mudou] = await page.evaluate((id) => { const el = document.getElementById(id), y = window.scrollY, a = el.getBoundingClientRect().top; el.scrollIntoView({ block: "start", behavior: "instant" }); const b = el.getBoundingClientRect().top; window.scrollTo({ top: y, behavior: "instant" }); return [Math.round(a), Math.round(b), document.querySelector("#solucoes h2").style.paddingBottom]; }, alvo);
    res.push({ onde: `${tela.width}px ${rota}#${alvo}`, topo, certo, mudou });
  }
  r(res.map((x) => `${x.onde}: ${x.topo}px (certo ${x.certo})`).join("; "));
  for (const x of res) { expect(x.mudou, x.onde).toBe("60px"); expect(Math.abs(x.topo - x.certo), x.onde).toBeLessThanOrEqual(4); }
});

caso("NAV-035", { cat, descricao: "Celular: ida e volta entre página inicial e catálogo pelos menus", proc: "Em 390×844: inicial → menu → Soluções → marca MDN → inicial", esperado: "Os dois trajetos funcionam e terminam em /" }, async ({ page, r }) => {
  await abrir(page, HOME, CELULAR);
  await page.locator(".header__menu-button").click();
  await page.locator("#menu-mobile").getByRole("link", { name: "Soluções", exact: true }).click();
  await page.waitForURL("**/catalogo/");
  await page.locator(".header__brand").click();
  await page.waitForURL((u) => u.pathname === "/");
  r(`trajeto: / → /catalogo/ → ${new URL(page.url()).pathname}`);
  expect(new URL(page.url()).pathname).toBe("/");
});

caso("NAV-037", { cat, descricao: "Celular: com o menu aberto, os botões flutuantes saem da frente", proc: "Em 320×568 e 390×844, nas duas páginas, rolar até o meio, abrir o menu e depois fechar; deitado (740×360), procurar botões fixos", esperado: "Botão do WhatsApp escondido com o menu aberto e de volta quando ele fecha; deitado, nenhum botão fixo (o orçamento está no cabeçalho)" }, async ({ page, r }) => {
  const visiveis = () => page.evaluate(() => [...document.querySelectorAll("button.autoplay, .wa-float")].filter((e) => e.checkVisibility({ visibilityProperty: true, opacityProperty: true })).map((e) => e.className.split(" ")[0]));
  const linhas = [];
  for (const tela of [{ width: 320, height: 568 }, CELULAR, { width: 740, height: 360 }]) for (const rota of [HOME, CATALOGO]) {
    await abrir(page, rota, tela);
    await page.evaluate((s) => document.querySelector(s).scrollIntoView({ block: "start", behavior: "instant" }), rota === HOME ? "#como-funciona" : "#projetos"); await page.waitForTimeout(600);
    const menu = page.locator("header button[aria-expanded]").first();
    const antes = await visiveis();
    const tocar = () => menu.evaluate((b) => b.click()); // o click() do Playwright rola a página antes de clicar no cabeçalho fixo
    await tocar(); await page.waitForTimeout(500); const aberto = await visiveis();
    await tocar(); await page.waitForTimeout(500); const fechado = await visiveis();
    linhas.push(`${tela.width}px ${rota}: ${antes.join("+")} → [${aberto.join("+")}] → ${fechado.join("+")}`);
    expect(antes, `${tela.width}px ${rota}`).toEqual(tela.width < 640 ? ["wa-float"] : []); expect(aberto, `${tela.width}px ${rota}`).toEqual([]); expect(fechado, rota).toEqual(antes);
  }
  r(linhas.join("; "));
});
