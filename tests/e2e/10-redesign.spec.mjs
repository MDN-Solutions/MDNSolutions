// Redesign (dez/2026): sistema visual compartilhado, portfólio com capturas novas, "Todas as soluções",
// faixa de projetos no hero, indicador de leitura, rolagem automática, formulário e botões flutuantes.
import { caso, expect, abrir, HOME, CATALOGO } from "../helpers.mjs";

const cat = "Redesign";
const DESKTOP = { width: 1440, height: 900 };
const NOTEBOOK = { width: 1280, height: 800 };
const BAIXA = { width: 1024, height: 768 };
const CELULAR = { width: 390, height: 844 };

const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return `rgb(${n >> 16}, ${(n >> 8) & 255}, ${n & 255})`; };

// ---------- Sistema visual ----------

caso("RED-001", { cat, descricao: "Home e catálogo usam os mesmos tokens e a mesma fonte", proc: "Abrir as duas páginas e ler --mdn-violet, --mdn-ink e a fonte do corpo", esperado: "Mesmos valores nas duas; fonte Bricolage Grotesque" }, async ({ page, r }) => {
  const ler = () => page.evaluate(() => { const cs = getComputedStyle(document.documentElement); return { violeta: cs.getPropertyValue("--mdn-violet").trim(), tinta: cs.getPropertyValue("--mdn-ink").trim(), fonte: getComputedStyle(document.body).fontFamily.split(",")[0].replace(/"/g, "") }; });
  await abrir(page, HOME, DESKTOP); const h = await ler();
  await abrir(page, CATALOGO, DESKTOP); const c = await ler();
  r(`home ${JSON.stringify(h)}; catálogo ${JSON.stringify(c)}`);
  expect(h).toEqual(c);
  expect(h.violeta).toBe("#7b3ff2");
  expect(h.fonte).toBe("Bricolage Grotesque Variable");
});

caso("RED-002", { cat, descricao: "Catálogo não carrega mais a Manrope; Space Grotesk só no título da abertura", proc: "Abrir o catálogo, listar as fontes pedidas e ler a fonte do título e do corpo", esperado: "Sem Manrope; título em Space Grotesk; corpo em Bricolage" }, async ({ page, r }) => {
  const pedidas = [];
  page.on("request", (req) => { if (req.resourceType() === "font") pedidas.push(new URL(req.url()).pathname); });
  await abrir(page, CATALOGO, DESKTOP);
  const f = await page.evaluate(() => ({ titulo: getComputedStyle(document.querySelector(".hero__title")).fontFamily, corpo: getComputedStyle(document.body).fontFamily }));
  r(`pedidas: ${[...new Set(pedidas)].join(", ")}; ${JSON.stringify(f)}`);
  expect(pedidas.some((p) => /manrope/.test(p))).toBe(false);
  expect(f.titulo).toMatch(/^"?Space Grotesk/);
  expect(f.corpo).toMatch(/Bricolage/);
});

caso("RED-003", { cat, descricao: "Ações de conversão usam o violeta da marca nas duas páginas", proc: "Ler o fundo do botão de orçamento do cabeçalho na home e no catálogo", esperado: "rgb(123, 63, 242) nos dois" }, async ({ page, r }) => {
  await abrir(page, HOME, DESKTOP);
  const h = await page.locator(".header__cta").evaluate((el) => getComputedStyle(el).backgroundColor);
  await abrir(page, CATALOGO, DESKTOP);
  const c = await page.locator(".header a.button").first().evaluate((el) => getComputedStyle(el).backgroundColor);
  r(`home ${h}; catálogo ${c}`);
  expect([h, c]).toEqual([rgb("#7b3ff2"), rgb("#7b3ff2")]);
});

// ---------- Cabeçalho ----------

caso("RED-004", { cat, descricao: "Indicador de leitura diz o que é (bug 03)", proc: "Abrir a home em 1440×900, ler o texto e a dica; rolar até a metade e ler de novo", esperado: "'0% lido' no topo, dica 'Progresso de leitura da página', valor e anel aumentam com a rolagem" }, async ({ page, r }) => {
  await abrir(page, HOME, DESKTOP);
  const box = page.locator(".header__pct");
  await expect(box).toBeVisible();
  const ler = () => box.evaluate((el) => ({ texto: el.textContent.replace(/\s+/g, " ").trim(), dica: el.getAttribute("title"), anel: getComputedStyle(el.querySelector(".header__pct-fill")).strokeDashoffset }));
  const a = await ler();
  await page.evaluate(() => scrollTo(0, (document.documentElement.scrollHeight - innerHeight) / 2));
  await page.waitForTimeout(400);
  const b = await ler();
  r(`topo: ${JSON.stringify(a)}; metade: ${JSON.stringify(b)}`);
  expect(a.texto).toBe("0% lido");
  expect(a.dica).toBe("Progresso de leitura da página");
  expect(b.texto).toMatch(/^(4[5-9]|5[0-5])% lido$/);
  expect(parseFloat(b.anel)).toBeLessThan(parseFloat(a.anel));
});

for (const vp of [BAIXA, NOTEBOOK, DESKTOP, { width: 1920, height: 1080 }]) {
  caso(`RED-005-${vp.width}`, { cat, descricao: `Cabeçalho em uma linha em ${vp.width}×${vp.height}`, proc: "Medir a altura de cada link, da marca e do botão de orçamento", esperado: "Nenhum item quebra em duas linhas" }, async ({ page, r }) => {
    await abrir(page, HOME, vp);
    // conta as linhas do texto em si (o link tem 44px de altura de toque, então a altura dele não serve)
    const alturas = await page.evaluate(() => [...document.querySelectorAll(".header__brand-name, .header__nav-link, .header__cta")].filter((el) => el.offsetParent).map((el) => {
      // só o texto visível (o aviso "abre em nova aba" é para leitores de tela e fica fora da tela)
      const topos = new Set();
      const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let n = tw.nextNode(); n; n = tw.nextNode()) {
        if (!n.textContent.trim() || n.parentElement.closest(".visually-hidden")) continue;
        const range = document.createRange(); range.selectNodeContents(n);
        for (const q of range.getClientRects()) if (q.width > 1 && q.height > 4) topos.add(Math.round(q.top / 4));
      }
      return [el.textContent.replace(/\s+/g, " ").trim().slice(0, 22), topos.size];
    }));
    r(alturas.map(([t, l]) => `${t}: ${l}`).join(" | "));
    for (const [, linhas] of alturas) expect(linhas).toBeLessThanOrEqual(1);
  });
}

// ---------- Hero ----------

caso("RED-006", { cat, descricao: "Faixa 'Projetos recentes' leva a cada case", proc: "Em 1440×900, ler os 4 links da faixa e clicar no do Tio Pet", esperado: "Links para #trio-vilela, #tio-pet, #studio-monique-marques e #make-express com miniaturas carregadas; o clique leva ao case" }, async ({ page, r }) => {
  await abrir(page, HOME, DESKTOP);
  const links = await page.locator(".hero__recent-link").evaluateAll((as) => as.map((a) => ({ href: a.getAttribute("href"), nome: a.textContent.trim(), img: a.querySelector("img").naturalWidth })));
  r(JSON.stringify(links));
  expect(links.map((l) => l.href)).toEqual(["#trio-vilela", "#tio-pet", "#studio-monique-marques", "#make-express"]);
  for (const l of links) expect(l.img).toBeGreaterThan(0);
  await page.locator('.hero__recent-link[href="#tio-pet"]').click();
  await page.waitForTimeout(1500);
  expect(page.url()).toContain("#tio-pet");
});

caso("RED-007", { cat, descricao: "Hero não passa por baixo do cabeçalho em telas baixas", proc: "Em 1024×768 e 1280×800, comparar o topo do título do hero com a base do cabeçalho", esperado: "Título abaixo do cabeçalho e prévias dos projetos visíveis nas duas telas" }, async ({ page, r }) => {
  const medir = () => page.evaluate(() => ({ cab: Math.round(document.querySelector(".header").getBoundingClientRect().bottom), rotulo: Math.round(document.querySelector(".hero__title").getBoundingClientRect().top), faixa: getComputedStyle(document.querySelector(".hero__recent")).display !== "none" }));
  await abrir(page, HOME, BAIXA); await page.waitForTimeout(500); const a = await medir();
  await abrir(page, HOME, NOTEBOOK); await page.waitForTimeout(500); const b = await medir();
  r(`1024×768 ${JSON.stringify(a)}; 1280×800 ${JSON.stringify(b)}`);
  expect(a.rotulo).toBeGreaterThanOrEqual(a.cab);
  expect(b.rotulo).toBeGreaterThanOrEqual(b.cab);
  expect([a.faixa, b.faixa]).toEqual([true, true]);
});

// ---------- Todas as soluções ----------

caso("RED-008", { cat, descricao: "'Todas as soluções' organiza os serviços em três frentes", proc: "Ler as frentes, os serviços, o benefício e o botão de cada uma", esperado: "Presença digital (4), Sistemas e gestão (5), Comunicação e conexão (5); cada uma com benefício e orçamento no WhatsApp com o assunto" }, async ({ page, r }) => {
  await abrir(page, HOME, DESKTOP);
  const grupos = await page.locator(".solution-group").evaluateAll((gs) => gs.map((g) => {
    const a = g.querySelector(".solution-group__cta");
    const u = new URL(a.href);
    return { frente: g.querySelector("h3").textContent.trim(), itens: g.querySelectorAll(".solution-group__item").length, beneficio: g.querySelector(".solution-group__benefit").textContent.trim().length > 10, host: u.host, texto: u.searchParams.get("text"), alvo: a.target, rel: a.rel };
  }));
  r(grupos.map((g) => `${g.frente}: ${g.itens} itens, "${g.texto}"`).join(" | "));
  expect(grupos.map((g) => [g.frente, g.itens])).toEqual([["Presença digital", 4], ["Sistemas e gestão", 5], ["Comunicação e conexão", 5]]);
  for (const g of grupos) {
    expect(g.beneficio).toBe(true);
    expect(g.host).toBe("wa.me");
    expect(g.texto).toMatch(/orçamento de (presença digital|sistema ou gestão|comunicação)/);
    expect(g.alvo).toBe("_blank");
    expect(g.rel).toContain("noopener");
  }
});

caso("RED-009", { cat, descricao: "Sem o montador de pedido, os botões de orçamento de cada frente voltam e abrem o WhatsApp", pre: "assets/premium/pedido.js bloqueado (como se o arquivo falhasse).", proc: "Ir até as soluções, clicar em 'Pedir orçamento' de Sistemas e gestão e ler a aba aberta (interceptada)", esperado: "Guia e folha do pedido somem, os botões aparecem e a aba abre em wa.me/5581998576040 com o texto da frente" }, async ({ page, context, r }) => {
  await page.route("**/assets/premium/pedido.js", (rota) => rota.abort());
  await abrir(page, HOME, DESKTOP);
  await page.locator("#solucoes").scrollIntoViewIfNeeded();
  await expect(page.locator("#solucoes-sistemas .solution-group__cta")).toBeVisible();
  await expect(page.locator(".guia")).toBeHidden(); await expect(page.locator(".bandeja")).toBeHidden();
  const [aba] = await Promise.all([context.waitForEvent("page"), page.locator("#solucoes-sistemas .solution-group__cta").click()]);
  await aba.waitForLoadState();
  const u = new URL(aba.url());
  r(`${u.host}${u.pathname} — "${u.searchParams.get("text")}"`);
  expect(u.host + u.pathname).toBe("wa.me/5581998576040");
  expect(u.searchParams.get("text")).toContain("sistema ou gestão");
});

caso("RED-010", { cat, descricao: "Fim do parágrafo corrido de serviços", proc: "Ler o bloco abaixo do título de Serviços", esperado: "Só o atalho 'Ver todas as soluções' para #solucoes" }, async ({ page, r }) => {
  await abrir(page, HOME, DESKTOP);
  const t = await page.locator(".services__more").evaluate((el) => ({ texto: el.textContent.replace(/\s+/g, " ").trim(), href: el.querySelector("a").getAttribute("href") }));
  r(JSON.stringify(t));
  expect(t).toEqual({ texto: "Ver todas as soluções", href: "#solucoes" });
});

// ---------- Portfólio ----------

caso("RED-011", { cat, descricao: "Capturas do portfólio nítidas em tela retina", proc: "Em 1440×900 com densidade 2, comparar a largura da imagem escolhida com a largura exibida × 2", esperado: "Os três projetos com resolução suficiente (≥ 1,9× a largura exibida)"}, async ({ browser, r }) => {
  const ctx = await browser.newContext({ viewport: DESKTOP, deviceScaleFactor: 2, reducedMotion: "reduce" });
  await ctx.route((u) => !["127.0.0.1", "localhost"].includes(u.hostname), (rt) => rt.abort());
  const page = await ctx.newPage();
  await page.goto(HOME, { waitUntil: "load" });
  const dados = await page.evaluate(async () => {
    const out = [];
    for (const id of ["trio-vilela", "tio-pet", "studio-monique-marques"]) {
      const li = document.getElementById(id); li.scrollIntoView(); await new Promise((r) => setTimeout(r, 400));
      for (const img of li.querySelectorAll("img")) {
        if (!img.complete) await img.decode().catch(() => {});
        // naturalWidth com srcset vem dividido pela densidade: a largura real do arquivo vem de uma cópia sem srcset
        const real = new Image(); real.src = img.currentSrc; await real.decode().catch(() => {});
        out.push({ id, src: img.currentSrc.split("/").pop(), natural: real.naturalWidth, exibida: Math.round(img.getBoundingClientRect().width) });
      }
    }
    return out;
  });
  await ctx.close();
  r(dados.map((d) => `${d.id} ${d.src}: ${d.natural}px para ${d.exibida}px (${(d.natural / d.exibida).toFixed(2)}×)`).join(" | "));
  for (const d of dados) expect(d.natural / d.exibida).toBeGreaterThanOrEqual(1.9);
});

caso("RED-012", { cat, descricao: "Catálogo usa as mesmas capturas, sem cópias", proc: "Listar as imagens dos projetos do catálogo e conferir que carregaram", esperado: "Todas em /assets/projects/ (exceto o MDN Flow), todas carregadas" }, async ({ page, r }) => {
  await abrir(page, CATALOGO, DESKTOP);
  await page.locator("#projetos").scrollIntoViewIfNeeded();
  const imgs = await page.locator("#projetos img").evaluateAll(async (is) => Promise.all(is.map(async (i) => { i.loading = "eager"; await i.decode().catch(() => {}); return { src: new URL(i.currentSrc || i.src).pathname, ok: i.naturalWidth > 0 }; })));
  r(imgs.map((i) => `${i.src} ${i.ok ? "ok" : "FALHOU"}`).join(" | "));
  for (const i of imgs) { expect(i.ok).toBe(true); if (!/flow/.test(i.src)) expect(i.src.startsWith("/assets/projects/")).toBe(true); }
});

// ---------- Formulário do catálogo (bugs 01 e 02) ----------

// espera a transição das bordas (160ms) terminar antes de ler as cores
const formEstado = async (page) => { await page.waitForTimeout(400); return page.evaluate(() => {
  const f = (id) => { const el = document.getElementById(id); const field = el.closest(".field"); return { invalido: el.getAttribute("aria-invalid"), estado: field.dataset.state, borda: getComputedStyle(el).borderTopWidth, cor: getComputedStyle(el).borderTopColor, erro: el.getAttribute("aria-describedby") && !document.getElementById(el.getAttribute("aria-describedby")).hidden ? document.getElementById(el.getAttribute("aria-describedby")).textContent.trim() : "", icone: !!field.querySelector(".field__error .icon") }; };
  return { nome: f("f-nome"), solucao: f("f-solucao"), status: document.querySelector("[data-form-status]").textContent };
}); };

caso("RED-013", { cat, descricao: "Envio vazio mostra o erro de cada campo (bugs 01 e 02)", proc: "Clicar em 'Preparar mensagem' sem preencher nada", esperado: "Borda de erro de 2px, ícone e mensagens 'Informe seu nome.' e 'Selecione uma solução.'; nada de 'Preencha …'" }, async ({ page, r }) => {
  await abrir(page, CATALOGO, CELULAR);
  await page.getByRole("button", { name: "Preparar mensagem" }).click();
  const e = await formEstado(page);
  r(JSON.stringify(e));
  expect([e.nome.erro, e.solucao.erro]).toEqual(["Informe seu nome.", "Selecione uma solução."]);
  expect([e.nome.borda, e.solucao.borda]).toEqual(["2px", "2px"]);
  expect([e.nome.cor, e.solucao.cor]).toEqual([rgb("#ff8f8f"), rgb("#ff8f8f")]);
  expect(e.nome.icone && e.solucao.icone).toBe(true);
  expect(e.status).toBe("Informe seu nome. Selecione uma solução.");
  expect(e.status).not.toContain("Preencha");
});

caso("RED-014", { cat, descricao: "Campo corrigido ganha estado de sucesso e o aviso acompanha", proc: "Enviar vazio, preencher o nome, depois escolher a solução", esperado: "Nome em sucesso e aviso só com 'Selecione uma solução.'; depois os dois em sucesso e aviso vazio" }, async ({ page, r }) => {
  await abrir(page, CATALOGO, CELULAR);
  await page.getByRole("button", { name: "Preparar mensagem" }).click();
  await page.fill("#f-nome", "Pessoa de Teste");
  const a = await formEstado(page);
  await page.selectOption("#f-solucao", "Landing page");
  const b = await formEstado(page);
  r(`depois do nome: ${JSON.stringify(a)}; depois da solução: ${JSON.stringify(b)}`);
  expect([a.nome.estado, a.nome.invalido, a.solucao.estado]).toEqual(["ok", "false", "error"]);
  expect(a.status).toBe("Selecione uma solução.");
  expect([b.nome.estado, b.solucao.estado, b.status]).toEqual(["ok", "ok", ""]);
  expect(b.solucao.cor).toBe(rgb("#5fd39a"));
});

caso("RED-015", { cat, descricao: "Apagar o nome depois volta ao estado de erro", proc: "Preencher tudo, enviar e então apagar o nome", esperado: "Nome volta a 'error', aviso 'Informe seu nome.' e a mensagem pronta sai de cena" }, async ({ page, r }) => {
  await abrir(page, CATALOGO, CELULAR);
  await page.fill("#f-nome", "Pessoa de Teste");
  await page.selectOption("#f-solucao", "QR Code");
  await page.getByRole("button", { name: "Preparar mensagem" }).click();
  await expect(page.locator("[data-wa-result]")).toBeVisible();
  await page.fill("#f-nome", "");
  const e = await formEstado(page);
  const resultado = await page.locator("[data-wa-result]").isVisible();
  r(`${JSON.stringify(e)}; mensagem pronta visível: ${resultado}`);
  expect([e.nome.estado, e.status, resultado]).toEqual(["error", "Informe seu nome.", false]);
});

// ---------- Botões flutuantes ----------

caso("RED-016", { cat, descricao: "Rolagem automática no celular: só o ícone, com nome acessível (bug 04)", proc: "Em 390×844, começar pelo menu, medir o botão e ler o nome acessível nos dois estados", esperado: "44×44px, nome 'Pausar…'/'Continuar a rolagem automática', fundo diferente quando rodando" }, async ({ page, r }) => {
  await abrir(page, HOME, CELULAR);
  await page.click(".header__menu-button"); await page.click("[data-fecha-menu]"); await page.waitForTimeout(400);
  const b = page.locator("button.autoplay");
  const ler = () => b.evaluate((el) => ({ w: Math.round(el.getBoundingClientRect().width), h: Math.round(el.getBoundingClientRect().height), nome: el.getAttribute("aria-label"), fundo: getComputedStyle(el).backgroundColor, rotuloVisivel: el.querySelector(".autoplay__label").getBoundingClientRect().width > 2 }));
  const a = await ler();
  await b.click(); await page.waitForTimeout(400);
  const c = await ler();
  r(`rodando ${JSON.stringify(a)}; em pausa ${JSON.stringify(c)}`);
  expect([a.w, a.h]).toEqual([44, 44]);
  expect(a.rotuloVisivel).toBe(false);
  expect([a.nome, c.nome]).toEqual(["Pausar a rolagem automática", "Continuar a rolagem automática"]);
  expect(c.fundo).not.toBe(a.fundo);
});

caso("RED-017", { cat, descricao: "Rolagem automática mantém a velocidade num aparelho lento (bug 04)", proc: "Em 390×844 com a CPU 20× mais lenta (Chrome DevTools), iniciar pelo menu e medir quanto desce em 3 s", esperado: "Pelo menos 60% da velocidade nominal (0,28 × altura da tela por segundo)" }, async ({ page, context, r }) => {
  await abrir(page, HOME, CELULAR);
  await page.click(".header__menu-button"); await page.waitForTimeout(400);
  const cdp = await context.newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 20 });
  await page.locator("[data-fecha-menu]").click();
  const y0 = await page.evaluate(() => scrollY);
  await page.waitForTimeout(3000);
  const y1 = await page.evaluate(() => scrollY);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
  const nominal = Math.min(380, Math.max(170, 844 * 0.28)) * 3;
  r(`desceu ${y1 - y0}px em 3 s com a CPU 20× mais lenta (nominal ${Math.round(nominal)}px)`);
  expect(y1 - y0).toBeGreaterThanOrEqual(nominal * 0.6);
});

caso("RED-018", { cat, descricao: "WhatsApp flutuante do catálogo no celular é só o ícone", proc: "Em 390×844, rolar até as soluções e medir o botão", esperado: "Círculo de 52px com nome acessível contendo 'WhatsApp'" }, async ({ page, r }) => {
  await abrir(page, CATALOGO, CELULAR);
  await page.locator("#solucoes").scrollIntoViewIfNeeded();
  await page.waitForTimeout(600);
  const a = page.locator(".wa-float");
  const m = await a.evaluate((el) => ({ w: Math.round(el.getBoundingClientRect().width), h: Math.round(el.getBoundingClientRect().height), raio: getComputedStyle(el).borderRadius }));
  const nome = await a.evaluate((el) => el.textContent.replace(/\s+/g, " ").trim());
  r(`${JSON.stringify(m)}; nome "${nome}"`);
  expect([m.w, m.h]).toEqual([52, 52]);
  expect(nome).toContain("WhatsApp");
});

// ---------- Catálogo ----------

caso("RED-019", { cat, descricao: "Abertura do catálogo como a original: caixa alta, esferas e anel girando", proc: "Ler text-transform do título, contar .hero__orb e as animações sem fim do anel e das esferas (a entrada deles, que acaba, é ANI-001)", esperado: "Caixa alta, 2 esferas animadas, anel com 1 animação sem fim" }, async ({ page, r }) => {
  await abrir(page, CATALOGO, DESKTOP);
  const e = await page.evaluate(() => ({ caixa: getComputedStyle(document.querySelector(".hero__title")).textTransform, esferas: document.querySelectorAll(".hero__orb").length, esferasAnimadas: [...document.querySelectorAll(".hero__orb")].filter((o) => o.getAnimations().length).length, animacoesAnel: document.querySelector(".hero__ring").getAnimations().filter((a) => a.effect.getComputedTiming().iterations === Infinity).length }));
  r(JSON.stringify(e));
  expect(e).toEqual({ caixa: "uppercase", esferas: 2, esferasAnimadas: 2, animacoesAnel: 1 });
});

// ---------- Larguras extras pedidas no briefing (320 e 430) ----------

for (const pg of [["Página inicial", HOME], ["Catálogo", CATALOGO]]) {
  for (const w of [320, 430]) {
    caso(`RED-020-${pg[1] === HOME ? "home" : "catalogo"}-${w}`, { cat, descricao: `${pg[0]} em ${w}px sem rolagem lateral`, proc: `Abrir em ${w}×800 e comparar scrollWidth com a largura da tela`, esperado: "Nenhuma sobra horizontal" }, async ({ page, r }) => {
      await abrir(page, pg[1], { width: w, height: 800 });
      await page.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += 600) { scrollTo(0, y); await new Promise((res) => setTimeout(res, 40)); } });
      const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
      r(`scrollWidth ${m.sw}, largura ${m.cw}`);
      expect(m.sw).toBeLessThanOrEqual(m.cw);
    });
  }
}

caso("RED-021", { cat, descricao: "Movimento reduzido zera as durações do sistema", proc: "Abrir a home com prefers-reduced-motion: reduce e ler --mdn-dur-base e --mdn-rise", esperado: "0ms e 0px" }, async ({ browser, r }) => {
  const ctx = await browser.newContext({ reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await page.goto(HOME);
  const v = await page.evaluate(() => { const cs = getComputedStyle(document.documentElement); return [cs.getPropertyValue("--mdn-dur-base").trim(), cs.getPropertyValue("--mdn-rise").trim()]; });
  await ctx.close();
  r(v.join(", "));
  expect(v).toEqual(["0ms", "0px"]);
});
