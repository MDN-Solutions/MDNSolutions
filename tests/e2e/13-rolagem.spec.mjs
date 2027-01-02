// Rolagem: apresentação automática (paradas, painel, gestos) e gestos nas cenas com estações.
import { caso, expect, abrir, aguardarRolagem, HOME, CATALOGO } from "../helpers.mjs";

const cat = "Rolagem automática e gestos";
const DESKTOP = { width: 1440, height: 900 };
const CELULAR = { width: 390, height: 844 };
const botao = (page) => page.locator("button.autoplay");
const lendo = (page, nome) => page.waitForFunction((n) => document.querySelector(".tour").hasAttribute("data-lendo") && (!n || document.querySelector(".tour__nome").textContent === n), nome, { timeout: 20000 });
const passos = async (page, vezes) => { for (let i = 0; i < vezes; i += 1) await page.locator(".tour__vel").click(); };
const estacao = (page, cena) => page.evaluate((n) => { const s = window.MDNMotion.core.list.find((x) => x.name === n); return Math.round(s.v.st * 100) / 100; }, cena);
const irEstacao = (page, cena, i) => page.evaluate(async ([n, k]) => {
  const c = window.MDNMotion.core, s = c.list.find((x) => x.name === n);
  window.scrollTo({ top: c.stationTop(s, k), behavior: "instant" });
  for (let q = 0; q < 6;) { await new Promise((ok) => setTimeout(ok, 40)); q = c.isRunning() || Math.abs(c.state().y - window.scrollY) > 1 ? 0 : q + 1; }
}, [cena, i]);

caso("ROL-001", { cat, descricao: "A apresentação para em cada projeto, com ele inteiro na tela", proc: "Em 1440×900, iniciar e ler, em cada pausa, o nome no painel e a estação do trilho", esperado: "Trio Vilela, Tio Pet, Studio Monique Marques e Make Express, na ordem, cada um na sua estação e com os botões ao alcance do mouse" }, async ({ page, r }) => {
  await abrir(page, HOME, DESKTOP);
  await passos(page, 0); await botao(page).click();
  const vistos = [];
  for (const nome of ["Trio Vilela", "Tio Pet", "Studio Monique Marques", "Make Express"]) {
    await lendo(page, nome);
    // nada por cima: o elemento no centro de cada botão é o próprio botão
    const livres = await page.evaluate((n) => { const c = [...document.querySelectorAll(".case")].find((x) => x.querySelector("h3").textContent.trim() === n); return [...c.querySelectorAll(".case__actions > *, .case__open")].map((b) => { const q = b.getBoundingClientRect(), e = document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2); return !!e && (b === e || b.contains(e)); }); }, nome);
    vistos.push([nome, await estacao(page, "projects"), livres]);
    await page.locator('.tour [data-passo="1"]').click();
  }
  r(vistos.map(([n, s, l]) => `${n}: estação ${s}, botões livres ${l.join("/")}`).join("; "));
  expect(vistos.map(([, s]) => s)).toEqual([0, 1, 2, 3]);
  for (const [n, , l] of vistos) expect(l, n).toEqual([true, true, true]);
});

caso("ROL-002", { cat, descricao: "Durante a pausa de leitura a página não gasta nenhum quadro", proc: "Iniciar, esperar a primeira pausa e contar os requestAnimationFrame por 1 s", esperado: "Motor parado e no máximo 2 quadros pedidos" }, async ({ page, r }) => {
  await page.addInitScript(() => { window.__quadros = 0; const raf = window.requestAnimationFrame; window.requestAnimationFrame = (f) => { window.__quadros += 1; return raf.call(window, f); }; });
  // pelo teclado: com o mouse, o cursor da página também se move por quadros
  await abrir(page, HOME, DESKTOP); await botao(page).focus(); await page.keyboard.press("Enter"); await lendo(page, "Trio Vilela");
  await page.waitForTimeout(2200); // o relógio do GSAP dorme 2 s depois da última animação da abertura
  const n = await page.evaluate(async () => { const a = window.__quadros; await new Promise((ok) => setTimeout(ok, 1000)); return [window.__quadros - a, window.MDNMotion.core.isRunning(), document.querySelector(".tour").hasAttribute("data-lendo")]; });
  r(`quadros em 1 s: ${n[0]}; motor rodando: ${n[1]}; ainda em pausa: ${n[2]}`);
  expect(n[1]).toBe(false); expect(n[0]).toBeLessThanOrEqual(2);
});

caso("ROL-003", { cat, descricao: "Voltar e avançar funcionam andando e em pausa", proc: "Iniciar, pausar no primeiro projeto, avançar duas vezes e voltar uma", esperado: "Tio Pet em destaque, com a apresentação ainda em pausa e o painel aberto" }, async ({ page, r }) => {
  await abrir(page, HOME, DESKTOP); await botao(page).click(); await lendo(page, "Trio Vilela");
  await botao(page).click();
  await expect(botao(page)).toHaveAttribute("aria-label", "Continuar a rolagem automática");
  for (const [d, nome] of [["1", "Tio Pet"], ["1", "Studio Monique Marques"], ["-1", "Tio Pet"]]) {
    await page.locator(`.tour [data-passo="${d}"]`).click();
    await expect(page.locator(".tour__nome")).toHaveText(nome); await aguardarRolagem(page);
  }
  const e = await page.evaluate(() => ({ estado: document.querySelector(".autoplay").dataset.state, aberto: document.querySelector(".tour").hasAttribute("data-aberto") }));
  r(`estação ${await estacao(page, "projects")}; ${JSON.stringify(e)}`);
  expect(await estacao(page, "projects")).toBe(1); expect(e).toEqual({ estado: "paused", aberto: true });
});

caso("ROL-004", { cat, descricao: "A velocidade muda e encurta a pausa de leitura", proc: "Iniciar e tocar no botão de velocidade duas vezes; ler o tempo da pausa em 1× e em 2×", esperado: "1× → 1,5× → 2× e pausa pela metade" }, async ({ page, r }) => {
  await abrir(page, HOME, DESKTOP); await botao(page).click(); await lendo(page, "Trio Vilela");
  const tempo = () => page.evaluate(() => Number.parseFloat(document.querySelector(".tour").style.getPropertyValue("--leitura")));
  const um = await tempo();
  const rotulos = [await page.locator(".tour__vel").textContent()];
  for (let i = 0; i < 2; i += 1) { await page.locator(".tour__vel").click(); rotulos.push(await page.locator(".tour__vel").textContent()); }
  await page.locator('.tour [data-passo="1"]').click(); await lendo(page, "Tio Pet"); await page.locator('.tour [data-passo="-1"]').click(); await lendo(page, "Trio Vilela");
  const dois = await tempo();
  r(`${rotulos.join(" → ")}; pausa ${um} ms → ${dois} ms`);
  expect(rotulos).toEqual(["1×", "1,5×", "2×"]); expect(Math.abs(dois - um / 2)).toBeLessThanOrEqual(2);
});

caso("ROL-005", { cat, descricao: "No celular, tocar em pausar pausa de verdade", pre: "Contexto com toque (isMobile, hasTouch), 390×844.", proc: "Começar pelo menu, esperar a página andar, tocar em pausar e medir a rolagem por 1 s", esperado: "Estado 'paused' e página parada (antes, o toque parava e o clique recomeçava)" }, async ({ browser, r }) => {
  const ctx = await browser.newContext({ viewport: CELULAR, isMobile: true, hasTouch: true, baseURL: process.env.BASE_URL || "http://127.0.0.1:4173" });
  try {
    const page = await ctx.newPage(); await page.goto(HOME); await page.waitForTimeout(600);
    await page.locator(".header__menu-button").tap(); await page.locator("[data-fecha-menu]").tap(); await page.waitForFunction(() => scrollY > 200, null, { timeout: 8000 });
    await botao(page).tap(); await page.waitForTimeout(300);
    const a = await page.evaluate(() => [document.querySelector(".autoplay").dataset.state, Math.round(scrollY)]);
    await page.waitForTimeout(1000);
    const b = await page.evaluate(() => [document.querySelector(".autoplay").dataset.state, Math.round(scrollY)]);
    r(`${a.join(" em ")} → ${b.join(" em ")}`);
    expect([a[0], b[0]]).toEqual(["paused", "paused"]); expect(Math.abs(b[1] - a[1])).toBeLessThanOrEqual(2);
  } finally { await ctx.close(); }
});

caso("ROL-006", { cat, descricao: "A apresentação existe no catálogo e termina no fim da página", proc: "Em 1440×900 e em 2×, iniciar no catálogo e pular de parada em parada até o fim", esperado: "Início, as três frentes, MDN Flow, projetos, placas NFC e orçamento; no fim, estado 'paused' e página no fim" }, async ({ page, r }) => {
  await abrir(page, CATALOGO, DESKTOP); await botao(page).click();
  const nomes = [];
  for (let i = 0; i < 12; i += 1) {
    const nome = await page.locator(".tour__nome").textContent(); nomes.push(nome);
    const proximo = page.locator('.tour [data-passo="1"]');
    if (await proximo.isDisabled()) break;
    await proximo.click(); await expect(page.locator(".tour__nome")).not.toHaveText(nome);
  }
  await expect(botao(page)).toHaveAttribute("data-state", "paused", { timeout: 20000 });
  const fim = await page.evaluate(() => Math.round(document.documentElement.scrollHeight - innerHeight - scrollY));
  r(`${nomes.join(" → ")}; faltam ${fim}px para o fim`);
  expect(nomes).toEqual(["Presença digital", "Sistemas e gestão", "MDN Flow", "Comunicação e conexão", "Projetos", "Placas NFC", "Seu orçamento", "Fim da página"]);
  expect(fim).toBeLessThanOrEqual(4);
});

caso("ROL-007", { cat, descricao: "Abrir o visor de um projeto para a apresentação", proc: "Iniciar, esperar a pausa no primeiro projeto e abrir o visor pelo teclado", esperado: "Apresentação pausada, painel recolhido e página parada atrás do visor" }, async ({ page, r }) => {
  await abrir(page, HOME, DESKTOP); await botao(page).click(); await lendo(page, "Trio Vilela");
  await page.locator("#trio-vilela .case__actions [data-visor]").click();
  await expect(page.locator("dialog.visor")).toBeVisible();
  const a = await page.evaluate(() => [document.querySelector(".autoplay").dataset.state, document.querySelector(".tour").hasAttribute("data-aberto"), Math.round(scrollY)]);
  await page.waitForTimeout(800);
  const y = await page.evaluate(() => Math.round(scrollY));
  r(`estado ${a[0]}, painel aberto ${a[1]}, rolagem ${a[2]} → ${y}`);
  expect(a.slice(0, 2)).toEqual(["paused", false]); expect(Math.abs(y - a[2])).toBeLessThanOrEqual(2);
});

caso("ROL-008", { cat, descricao: "O painel da apresentação funciona pelo teclado", proc: "Iniciar com Enter, voltar com Shift+Tab até 'Avançar' e apertar Enter", esperado: "Foco dentro do painel, apresentação continua e segue para o próximo projeto" }, async ({ page, r }) => {
  await abrir(page, HOME, DESKTOP); await botao(page).focus(); await page.keyboard.press("Enter"); await lendo(page, "Trio Vilela");
  await page.keyboard.press("Shift+Tab"); await page.keyboard.press("Shift+Tab");
  const foco = await page.evaluate(() => document.activeElement.getAttribute("aria-label"));
  await page.keyboard.press("Enter");
  await expect(page.locator(".tour__nome")).toHaveText("Tio Pet");
  const estado = await botao(page).getAttribute("data-state");
  r(`foco em "${foco}"; depois do Enter: ${await page.locator(".tour__nome").textContent()}, ${estado}`);
  expect(foco).toBe("Avançar para Tio Pet"); expect(estado).toBe("playing");
});

caso("ROL-009", { cat, descricao: "No fim da página, os botões flutuantes não cobrem texto nem link", proc: "Ir ao fim das duas páginas em 320, 390, 768, 1024 e 1440 px e cruzar a área do texto do rodapé com a dos botões", esperado: "Nenhum texto do rodapé embaixo do botão da rolagem automática ou do WhatsApp" }, async ({ page, r }) => {
  const cobertos = [];
  for (const rota of [HOME, CATALOGO]) for (const [width, height] of [[320, 640], [390, 844], [768, 1024], [1024, 768], [1440, 900]]) {
    await abrir(page, rota, { width, height });
    await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
    await page.waitForTimeout(500);
    cobertos.push(...await page.evaluate((onde) => {
      const botoes = [...document.querySelectorAll(".tour button, .wa-float")].filter((b) => b.checkVisibility({ visibilityProperty: true, opacityProperty: true })).map((b) => b.getBoundingClientRect());
      const textos = document.createTreeWalker(document.querySelector("footer"), NodeFilter.SHOW_TEXT), fora = [];
      for (let t = textos.nextNode(); t; t = textos.nextNode()) {
        if (!t.data.trim() || !t.parentElement.checkVisibility()) continue;
        const faixa = document.createRange(); faixa.selectNodeContents(t);
        for (const c of faixa.getClientRects()) if (botoes.some((b) => Math.min(b.right, c.right) - Math.max(b.left, c.left) > 1 && Math.min(b.bottom, c.bottom) - Math.max(b.top, c.top) > 1)) { fora.push(`${onde}: ${t.data.trim().slice(0, 40)}`); break; }
      }
      return fora;
    }, `${rota} ${width}px`));
  }
  r(cobertos.length ? cobertos.join("; ") : "nada coberto nas 10 combinações");
  expect(cobertos).toEqual([]);
});

// ---------- Gestos ----------

caso("GES-001", { cat, descricao: "Parar a rolagem entre dois projetos encaixa no projeto do sentido do gesto", proc: "Em Projetos, girar a roda um pouco para baixo e soltar; depois um pouco para cima", esperado: "Termina com um projeto inteiro na tela, nos dois sentidos" }, async ({ page, r }) => {
  await abrir(page, HOME, DESKTOP); await irEstacao(page, "projects", 1); await page.mouse.move(700, 450);
  const girar = async (d) => { for (let i = 0; i < 4; i += 1) { await page.mouse.wheel(0, d); await page.waitForTimeout(30); } await page.waitForTimeout(400); await aguardarRolagem(page); };
  await girar(110); const baixo = await estacao(page, "projects");
  await girar(-110); await girar(-20); const cima = await estacao(page, "projects");
  r(`para baixo: estação ${baixo}; para cima: estação ${cima}`);
  expect(baixo).toBe(2); expect(Number.isInteger(cima)).toBe(true); expect(cima).toBeLessThan(2);
});

caso("GES-002", { cat, descricao: "Arrastar o trilho com o mouse passa de projeto e não abre o visor", proc: "Em Projetos, arrastar a captura para a esquerda e soltar; depois um clique simples na captura", esperado: "Vai para o próximo projeto sem abrir nada; o clique simples continua abrindo o visor" }, async ({ page, r }) => {
  await abrir(page, HOME, DESKTOP); await irEstacao(page, "projects", 0);
  await page.mouse.move(700, 420); await page.mouse.down();
  for (let i = 1; i <= 12; i += 1) { await page.mouse.move(700 - i * 24, 420); await page.waitForTimeout(16); }
  await page.mouse.up(); await aguardarRolagem(page);
  const depois = await estacao(page, "projects"), abriu = await page.locator("dialog.visor").count();
  await page.locator("#tio-pet .case__open").click(); await expect(page.locator("dialog.visor")).toBeVisible();
  r(`estação ${depois}; visor ao arrastar: ${abriu}; no clique: ${await page.locator(".visor__nome").textContent()}`);
  expect(depois).toBe(1); expect(abriu).toBe(0);
});

caso("GES-003", { cat, descricao: "Setas do teclado passam os projetos quando Projetos está na tela", proc: "Apertar → duas vezes e ← uma vez; no topo da página, apertar →", esperado: "Studio Monique Marques, depois Tio Pet; no topo nada acontece" }, async ({ page, r }) => {
  await abrir(page, HOME, DESKTOP);
  await page.keyboard.press("ArrowRight"); await page.waitForTimeout(400); const topo = await page.evaluate(() => scrollY);
  await irEstacao(page, "projects", 0);
  const res = [];
  for (const tecla of ["ArrowRight", "ArrowRight", "ArrowLeft"]) { const de = await page.evaluate(() => scrollY); await page.keyboard.press(tecla); await aguardarRolagem(page, { mudar: true, de }); res.push(await estacao(page, "projects")); }
  r(`no topo: scrollY ${topo}; estações ${res.join(" → ")}`);
  expect(topo).toBe(0); expect(res).toEqual([1, 2, 1]);
});

caso("GES-004", { cat, descricao: "Deslizar para o lado no trackpad anda pelos projetos", proc: "Em Projetos, enviar rolagem horizontal", esperado: "O trilho avança e para num projeto inteiro" }, async ({ page, r }) => {
  await abrir(page, HOME, DESKTOP); await irEstacao(page, "projects", 0); await page.mouse.move(700, 450);
  for (let i = 0; i < 10; i += 1) { await page.mouse.wheel(60, 1); await page.waitForTimeout(20); }
  await page.waitForTimeout(400); await aguardarRolagem(page);
  const e = await estacao(page, "projects");
  r(`estação ${e}`);
  expect(e).toBeGreaterThanOrEqual(1); expect(Number.isInteger(e)).toBe(true);
});

caso("GES-005", { cat, descricao: "Os três desenhos do processo se fazem com a rolagem e voltam com ela", proc: "Ir ao fim de 'Como funciona', conferir os desenhos, voltar ao começo da cena; repetir com movimento reduzido", esperado: "No fim, as três etapas acesas e a página pronta visível; no começo, recolhida; com movimento reduzido, os três completos" }, async ({ page, r }) => {
  await abrir(page, HOME, DESKTOP);
  const ir = (q) => page.evaluate((v) => { const c = window.MDNMotion.core, s = c.list.find((x) => x.name === "process"); window.scrollTo({ top: c.start(s) + v * c.storyLength(s), behavior: "instant" }); }, q);
  const pronta = () => page.evaluate(() => getComputedStyle(document.querySelector(".process__art--pronta")).clipPath);
  await ir(0.02); await page.waitForFunction(() => window.DrawSVGPlugin, null, { timeout: 10000 }); await page.waitForTimeout(400);
  const inicio = await pronta();
  await ir(1); await page.waitForFunction(() => /-30%/.test(getComputedStyle(document.querySelector(".process__art--pronta")).clipPath.split(" ")[1] || ""), null, { timeout: 10000 });
  const fim = await pronta();
  await page.emulateMedia({ reducedMotion: "reduce" }); await abrir(page, HOME, DESKTOP);
  const parado = await page.evaluate(() => [...document.querySelectorAll(".process__art")].map((s) => [getComputedStyle(s).clipPath, Math.round(s.getBoundingClientRect().width)]));
  r(`começo: ${inicio}; fim: ${fim}; movimento reduzido: ${JSON.stringify(parado)}`);
  expect(inicio).toContain("100%"); expect(parado.every(([c, w]) => c === "none" && w > 200)).toBe(true);
});

caso("GES-006", { cat, descricao: "Clicar num botão de uma cena que ainda entra, ou já sai da tela: o clique vale e a página não salta", proc: "Em 1440×900, com cada cena fixa a um terço de tela de se prender e, depois, de sair, apertar e soltar o mouse em todo link e botão visível dela; por fim, chegar ao primeiro projeto com Tab", esperado: "Todo clique chega ao controle apertado, com a rolagem parada. Com o teclado, a página ainda leva o projeto inteiro para a tela" }, async ({ page, r }) => {
  await abrir(page, HOME, DESKTOP); await page.waitForFunction(() => window.MDNLenis && window.MDNMotion.core.list.some((s) => s.pinned));
  // os cliques são só contados: nenhuma janela abre, nenhum site de cliente é chamado
  await page.evaluate(() => { window.cliques = []; addEventListener("click", (e) => { window.cliques.push(e.target); e.preventDefault(); e.stopImmediatePropagation(); }, true); });
  const ir = async (y) => { await page.evaluate((v) => { document.activeElement.blur(); window.MDNLenis.scrollTo(v, { immediate: true, force: true }); }, y); await page.waitForTimeout(300); };
  const ponto = (i) => page.evaluate((k) => { const e = window.alvos[k], q = e.getBoundingClientRect(), x = q.left + q.width / 2, y = (Math.max(q.top, 88) + Math.min(q.bottom, innerHeight)) / 2; window.cliques.length = 0; return e.contains(document.elementFromPoint(x, y)) ? { x, y, rolagem: scrollY } : null; }, i);
  const cenas = await page.evaluate(() => { const c = window.MDNMotion.core, fim = document.documentElement.scrollHeight - innerHeight; return c.list.filter((s) => s.enabled && s.pinned).flatMap((s) => [[s.name, "entrando", c.start(s) - innerHeight * 0.35], [s.name, "saindo", c.start(s) + c.storyLength(s) + innerHeight * 0.3]]).filter(([, , y]) => y > 0 && y < fim); });
  const visto = {}, ruins = []; let total = 0;
  for (const [cena, quando, y] of cenas) {
    await ir(y); const n = await page.evaluate((nome) => { window.alvos = [...window.MDNMotion.core.list.find((s) => s.name === nome).el.querySelectorAll("a[href], button")]; return window.alvos.length; }, cena);
    for (let i = 0; i < n; i++) {
      if (!await ponto(i)) continue;
      await ir(y); const p = await ponto(i); if (!p) continue;
      await page.mouse.move(p.x, p.y); await page.mouse.down(); await page.waitForTimeout(60); await page.mouse.up(); total++; visto[`${cena} ${quando}`] = (visto[`${cena} ${quando}`] || 0) + 1;
      const v = await page.evaluate((k) => ({ certo: window.cliques.some((t) => window.alvos[k].contains(t)), rolagem: scrollY, nome: (window.alvos[k].getAttribute("aria-label") || window.alvos[k].textContent || window.alvos[k].className).trim().replace(/\s+/g, " ").slice(0, 30) }), i);
      if (!v.certo || Math.abs(v.rolagem - p.rolagem) > 2) ruins.push(`${cena} ${quando}, "${v.nome}": página andou ${Math.round(v.rolagem - p.rolagem)}px, clique ${v.certo ? "certo" : "perdido"}`);
    }
  }
  await ir(cenas.find(([c]) => c === "projects")[2]); await page.locator("#projetos .rail-nav__link").last().focus(); await page.keyboard.press("Tab");
  const teclado = await page.evaluate(() => { const c = window.MDNMotion.core; return { foco: document.activeElement.closest("[data-rail-panel]")?.id, longe: Math.round(Math.abs(scrollY - c.stationTop(c.list.find((s) => s.name === "projects"), 0))) }; });
  r(`${total} cliques (${Object.entries(visto).map(([c, n]) => `${c} ${n}`).join(", ")}); com problema: ${ruins.length}${ruins.length ? ` → ${ruins.slice(0, 6).join("; ")}` : ""}; com Tab: ${JSON.stringify(teclado)}`);
  expect(ruins).toEqual([]); expect(visto["projects entrando"]).toBeGreaterThan(2); expect(visto["closing saindo"]).toBeGreaterThan(2); expect(teclado.foco).toBe("trio-vilela"); expect(teclado.longe).toBeLessThanOrEqual(3);
});
