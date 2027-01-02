// Animações: o que entra, o que anda sozinho, a troca de página e o que acontece quando algo falha.
// O inventário de cada animação, com o teste dela, está em docs/mapa-animacoes.md.
import { caso, expect, abrir, test, HOME, CATALOGO } from "../helpers.mjs";

const cat = "Animações";
const DESKTOP = { width: 1440, height: 900 }, CELULAR = { width: 390, height: 844 };
const TODAS = [HOME, CATALOGO, "/demonstracoes/", "/duvidas/", "/orcamento/", "/criacao-de-sites-olinda-recife/", "/privacidade/", "/404.html"];
// o que pode não ter fim, e só porque tem botão de pausa por perto
const SEM_FIM = ["mdn-ticker", "ring", "drift", "clients-volta"];

// anota cada animação CSS que começa: [nome, quem, pseudo]
const anotar = (page) => page.addInitScript(() => {
  window.__ini = [];
  const nome = (e) => `${e.tagName.toLowerCase()}.${String(e.className.baseVal ?? e.className).split(" ")[0]}`;
  // transição num bloco que ainda espera a rolagem: esconder na carga tem de ser seco
  window.__transicoes = 0; addEventListener("transitionrun", (e) => { if (e.target.matches?.('[data-reveal-state="hidden"]')) window.__transicoes += 1; }, true);
  addEventListener("animationstart", (e) => { e.target.__n = e.target.__n || (window.__c = (window.__c || 0) + 1); window.__ini.push([e.animationName, nome(e.target), e.pseudoElement, e.target.__n]); }, true);
});
// a cada quadro dos primeiros 9 s, onde está cada elemento do seletor e até onde a cortina já liberou a tela
const gravar = (page, seletor) => page.addInitScript((s) => {
  window.__quadros = [];
  const passo = () => {
    const els = [...document.querySelectorAll(s)], c = document.querySelector(".curtain");
    if (els.length) {
      const nativa = getComputedStyle(document.documentElement, "::view-transition-group(cortina)").transform, css = c && getComputedStyle(c);
      const livre = nativa && nativa !== "none" ? innerHeight + new DOMMatrix(nativa).f : css && css.visibility === "visible" ? c.getBoundingClientRect().bottom : 0;
      window.__quadros.push({ t: performance.now(), y: els.map((e) => Math.round(new DOMMatrix(getComputedStyle(e).transform).f)), livre: Math.round(livre) });
    }
    if (performance.now() < 9000) requestAnimationFrame(passo);
  };
  requestAnimationFrame(passo);
}, seletor);
const assentou = (page) => page.waitForFunction(() => window.__quadros?.length > 5 && window.__quadros.at(-1).y.every((y) => y === 0));
// desce a página inteira, aos saltos, e espera as últimas entradas. A pausa entre um salto e outro passa dos 120 ms que js/main.js
// usa para reconhecer quem desce correndo (ANI-027): sem ela as entradas não aconteceriam
const descer = async (page, passo = 0.6) => {
  for (let i = 0; i < 120; i += 1) {
    const fim = await page.evaluate((p) => { scrollBy({ top: innerHeight * p, behavior: "instant" }); return scrollY >= document.documentElement.scrollHeight - innerHeight - 2; }, passo);
    await page.waitForTimeout(150);
    if (fim) break;
  }
  await page.waitForTimeout(1700);
};
// o que ainda está escondido, apagado ou fora do lugar. As cenas fixas da inicial (data-pin) são conduzidas pela rolagem: têm testes próprios
const presos = (page) => page.evaluate(() => [...document.querySelectorAll("[data-reveal], [data-enter], [data-reveal='itens'] > *, [data-enter='itens'] > *, [data-descobre], .sobe > span, .split-line")].filter((e) => {
  const c = getComputedStyle(e);
  if (!e.getClientRects().length || (document.documentElement.dataset.scenes === "pin" && e.closest("[data-pin]"))) return false;
  return Number(c.opacity) < 0.99 || (c.clipPath !== "none" && c.clipPath.includes("100%")) || (e.matches(".sobe > span, .split-line") && Math.abs(new DOMMatrix(c.transform).f) > 1);
}).map((e) => `${e.tagName.toLowerCase()}.${String(e.className).split(" ")[0]}`));
const cortina = (page) => page.evaluate(() => { const c = document.querySelector(".curtain"), r = c.getBoundingClientRect(); return getComputedStyle(c).visibility === "visible" && r.bottom > 1 && r.top < innerHeight - 1; });
// a página de orçamento abre as etapas sozinha, por cima do resto
const fecharEtapas = async (page) => { await page.locator("dialog[open]").waitFor(); await page.waitForTimeout(400); await page.keyboard.press("Escape"); await expect(page.locator("dialog[open]")).toHaveCount(0); await page.waitForTimeout(300); };
const erros = (page) => { const lista = []; page.on("pageerror", (e) => lista.push(e.message)); page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) lista.push(m.text().slice(0, 160)); }); return lista; };

// ---------- 1. Ligam, aparecem e não travam ----------

caso("ANI-001", { cat, descricao: "Toda página liga a abertura e deixa prontas as entradas por rolagem", proc: "Nas oito páginas, em 1440 e 390 px, anotar as animações que começam na carga e contar o que espera a rolagem", esperado: "Todas têm abertura; as que têm conteúdo abaixo da dobra têm entradas esperando; nenhum erro no console" }, async ({ page, r }) => {
  test.slow(); await anotar(page); const falhas = erros(page), visto = [];
  for (const vp of [DESKTOP, CELULAR]) for (const rota of TODAS) {
    await page.setViewportSize(vp); await page.goto(rota); await page.waitForTimeout(900);
    const v = await page.evaluate(() => ({ transicoes: window.__transicoes, abertura: window.__ini.filter(([n]) => /^(mdn-(entra|acende|sobe)|hero-)/.test(n)).length, esperando: document.querySelectorAll('[data-reveal-state="hidden"]').length, abaixo: [...document.querySelectorAll("[data-reveal]")].filter((e) => e.getBoundingClientRect().top >= innerHeight && !(document.documentElement.dataset.scenes === "pin" && e.closest("[data-pin]"))).length }));
    visto.push(`${vp.width} ${rota} ${v.abertura}/${v.esperando}`);
    expect(v.abertura, `${rota}: abertura`).toBeGreaterThan(2); expect(v.esperando, `${rota}: esperando a rolagem`).toBe(v.abaixo); expect(v.transicoes, `${rota}: blocos apagando na carga`).toBe(0);
  }
  r(`abertura/esperando: ${visto.join("; ")}; erros: ${falhas.join(" | ") || "nenhum"}`); expect(falhas).toEqual([]);
});

for (const [id, vp] of [["ANI-002", DESKTOP], ["ANI-003", CELULAR]]) caso(id, { cat, descricao: `Descendo até o fim, nada fica escondido nem parado no meio (${vp.width} px)`, proc: "Nas oito páginas, rolar até o fim e procurar elemento apagado, recortado, fora do lugar ou com animação de entrada ainda correndo", esperado: "Nenhum; nenhum erro no console" }, async ({ page, r }) => {
  test.setTimeout(240_000); const falhas = erros(page), visto = [];
  for (const rota of TODAS) {
    await page.setViewportSize(vp); await page.goto(rota); await page.waitForTimeout(700); if (rota === "/orcamento/") await fecharEtapas(page);
    const esperavam = await page.locator('[data-reveal-state="hidden"]').count(); await descer(page);
    const sobra = await page.locator('[data-reveal-state="hidden"]').count(), ruins = await presos(page);
    const correndo = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running" && /^(mdn-|carta|celular|esfera|anel|piso|chega)/.test(a.animationName || "") && a.effect.getComputedTiming().iterations !== Infinity).map((a) => a.animationName));
    visto.push(`${rota} ${esperavam} entradas`); expect(sobra, `${rota}: escondidos`).toBe(0); expect(ruins, rota).toEqual([]); expect(correndo, rota).toEqual([]);
  }
  r(`${visto.join("; ")}; erros: ${falhas.join(" | ") || "nenhum"}`); expect(falhas).toEqual([]);
});

caso("ANI-004", { cat, descricao: "Catálogo: o título entra palavra por palavra, na ordem de leitura, e termina no lugar", proc: "Abrir o catálogo em 1440 e 390 px, anotar a posição de cada palavra a cada quadro e ler o título pela árvore de acessibilidade", esperado: "As seis palavras começam escondidas embaixo da linha, chegam uma depois da outra em menos de 2 s e param em 0; quem ouve recebe a frase inteira uma vez" }, async ({ page, r }) => {
  await gravar(page, ".hero__title .sobe > span"); const visto = [];
  for (const vp of [DESKTOP, CELULAR]) {
    await page.setViewportSize(vp); await page.goto(CATALOGO); await assentou(page);
    const q = await page.evaluate(() => window.__quadros), chegou = q[0].y.map((_, i) => q.find((x) => x.y[i] <= 1)?.t ?? Infinity);
    visto.push(`${vp.width}px: no começo ${q[0].y.join(", ")}; chegaram em ${chegou.map((t) => Math.round(t - q[0].t)).join(", ")} ms`);
    expect(q[0].y.length).toBe(6); expect(Math.min(...q[0].y)).toBeGreaterThan(20); expect(q.at(-1).y.every((y) => y === 0)).toBe(true);
    expect([...chegou].sort((a, b) => a - b)).toEqual(chegou); expect(chegou.at(-1) - q[0].t).toBeLessThan(2000);
    const esperas = await page.locator(".hero__title .sobe > span").evaluateAll((l) => l.map((e) => parseFloat(getComputedStyle(e).animationDelay))); expect(esperas.every((d, i) => !i || d > esperas[i - 1]), `uma por vez: ${esperas}`).toBe(true);
  }
  const ouve = await page.locator(".hero__title").evaluate((p) => [...p.children].filter((c) => c.getAttribute("aria-hidden") !== "true").map((c) => c.textContent).join(""));
  r(`${visto.join(" | ")} | quem ouve: "${ouve}"`); expect(ouve).toBe("Tecnologia que aproxima. Soluções que transformam.");
});

caso("ANI-005", { cat, descricao: "Catálogo: cada linha de solução entra uma vez, na ordem, quando chega à tela", proc: "Descer até a primeira lista e anotar o estado, a ordem e a espera de cada linha", esperado: "Escondidas antes; depois, todas visíveis, com espera crescente e uma entrada por linha" }, async ({ page, r }) => {
  await anotar(page); await abrir(page, CATALOGO, DESKTOP); const linhas = page.locator("#presenca .svc-list > li");
  const antes = await linhas.evaluateAll((l) => l.map((e) => `${e.dataset.revealState}/${getComputedStyle(e).opacity}`)); expect(antes.every((x) => x === "hidden/0")).toBe(true);
  await page.locator("#presenca .svc-list").evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" })); await page.waitForTimeout(1700);
  const v = await linhas.evaluateAll((l) => l.map((e) => ({ estado: e.dataset.revealState, op: getComputedStyle(e).opacity, espera: Number((e.style.getPropertyValue("--reveal-delay").match(/\* (\d+)/) || [0, 0])[1]) }))), vezes = await page.evaluate(() => { const n = {}; window.__ini.filter(([a, e, p]) => a === "mdn-chega" && e === "li." && !p).forEach(([, , , id]) => { n[id] = (n[id] || 0) + 1; }); return Object.values(n); });
  r(`antes ${antes.join(", ")}; depois ${v.map((x) => `${x.estado} +${x.espera}`).join(", ")}; entradas por linha: ${vezes.join(", ")}`);
  expect(v.every((x) => x.estado === "shown" && x.op === "1")).toBe(true); expect(v.map((x) => x.espera)).toEqual([...v.map((x) => x.espera)].sort((a, b) => a - b)); expect(v.at(-1).espera).toBeGreaterThan(v[0].espera); expect(vezes.every((n) => n === 1)).toBe(true);
});

caso("ANI-006", { cat, descricao: "Cartões de projeto: o cartão sobe, a tela se descobre de cima para baixo e o celular pousa", proc: "Em 1440 e 390 px, levar o primeiro cartão à tela, ler o recorte da imagem no meio e no fim", esperado: "No meio, a imagem está parcialmente recortada; no fim, inteira, opaca e carregada" }, async ({ page, r }) => {
  await anotar(page); const visto = [];
  for (const vp of [DESKTOP, CELULAR]) {
    await abrir(page, CATALOGO, vp); const img = page.locator(".projects > li").first().locator(".project__media > img");
    await page.evaluate(() => { const i = document.querySelector(".projects > li .project__media > img"); window.__r = []; const p = () => { window.__r.push(getComputedStyle(i).clipPath); if (window.__r.length < 400) requestAnimationFrame(p); }; document.querySelector(".projects > li").scrollIntoView({ block: "center", behavior: "instant" }); p(); });
    await page.waitForTimeout(2000); const rec = await page.evaluate(() => window.__r), meio = rec.filter((c) => /inset\(0(px|%)? 0(px|%)? [1-9][\d.]*%/.test(c)).length, nomes = new Set((await page.evaluate(() => window.__ini)).map(([n]) => n));
    const fim = await img.evaluate((i) => ({ clip: getComputedStyle(i).clipPath, op: getComputedStyle(i.closest("li")).opacity, larga: i.naturalWidth }));
    visto.push(`${vp.width}px: ${meio} quadros recortados; no fim ${JSON.stringify(fim)}`); expect(meio).toBeGreaterThan(3); expect([fim.clip, fim.op]).toEqual(["none", "1"]); expect(fim.larga).toBeGreaterThan(0);
    for (const n of ["mdn-cartao", "mdn-descobre", "celular-pousa"]) expect(nomes.has(n), n).toBe(true);
  }
  r(visto.join(" | "));
});

// ---------- 2. Só quando precisa ----------

caso("ANI-007", { cat, descricao: "O que já está na tela ao abrir não some para depois entrar", proc: "Nas oito páginas, em 1440 px, ler o estado do que está na primeira tela logo depois da carga", esperado: "Nenhum elemento da primeira tela com entrada por rolagem pendente" }, async ({ page, r }) => {
  const ruins = [];
  for (const rota of TODAS) { await page.setViewportSize(DESKTOP); await page.goto(rota); ruins.push(...(await page.evaluate(() => [...document.querySelectorAll('[data-reveal-state="hidden"]')].filter((e) => e.getBoundingClientRect().top < innerHeight * 0.98).map((e) => e.className))).map((c) => `${rota} ${c}`)); }
  r(`pendentes na primeira tela: ${ruins.join(", ") || "nenhum"}`); expect(ruins).toEqual([]);
});

caso("ANI-008", { cat, descricao: "Parada, a página não trabalha: nada é escrito, e o que anda sozinho para fora da tela", proc: "No catálogo e na inicial, no meio da página e sem mexer em nada por 1,5 s, contar mudanças de estilo escritas por script e animações sem fim ainda andando", esperado: "Zero escritas e zero animações sem fim andando" }, async ({ page, r }) => {
  const visto = [];
  for (const [rota, onde] of [[CATALOGO, "#sistemas"], [HOME, "#sobre"]]) {
    await abrir(page, rota, DESKTOP); await page.locator(onde).evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" })); await page.waitForTimeout(3200);
    const v = await page.evaluate(async () => { let n = 0; const o = new MutationObserver((l) => { n += l.length; }); o.observe(document.documentElement, { attributes: true, attributeFilter: ["style", "class"], subtree: true }); await new Promise((ok) => setTimeout(ok, 1500)); o.disconnect(); return { escritas: n, andando: document.getAnimations().filter((a) => a.playState === "running" && a.effect.getComputedTiming().iterations === Infinity).map((a) => a.animationName) }; });
    visto.push(`${rota}${onde}: ${v.escritas} escritas, andando: ${v.andando.join(", ") || "nada"}`); expect(v.escritas).toBe(0); expect(v.andando).toEqual([]);
  }
  r(visto.join(" | "));
});

caso("ANI-009", { cat, descricao: "Subir e descer de novo não repete as entradas, e só anda sem fim o que tem botão de pausa", proc: "No catálogo e na inicial, descer, subir e descer; contar quantas vezes cada entrada começou e listar as animações sem fim", esperado: "Uma vez cada; sem fim, só as faixas, o anel e as esferas, com o botão de pausa na página" }, async ({ page, r }) => {
  test.slow(); await anotar(page); const visto = [];
  for (const rota of [CATALOGO, HOME]) {
    await abrir(page, rota, CELULAR); await descer(page, 0.9); await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" })); await page.waitForTimeout(500); await descer(page, 0.9);
    const v = await page.evaluate(() => { const n = {}; window.__ini.filter(([a]) => /^(mdn-(entra|sobe|acende|chega|cartao|descobre|titulo|risco)|carta|celular)/.test(a)).forEach(([a, , p, id]) => { const k = `${a}#${id}${p}`; n[k] = (n[k] || 0) + 1; }); return { entradas: Object.keys(n).length, repetidas: Object.entries(n).filter(([, x]) => x > 1).map(([k]) => k), semFim: [...new Set(document.getAnimations().filter((a) => a.effect.getComputedTiming().iterations === Infinity).map((a) => a.animationName))], pausa: document.querySelectorAll("[data-pausa]").length }; });
    visto.push(`${rota}: ${v.entradas} entradas, repetidas ${v.repetidas.length}, sem fim ${v.semFim.join(", ")}, botões de pausa ${v.pausa}`);
    expect(v.entradas).toBeGreaterThan(rota === HOME ? 8 : 40); expect(v.repetidas).toEqual([]); expect(v.semFim.filter((n) => !SEM_FIM.includes(n))).toEqual([]); expect(v.pausa).toBe(1);
  }
  r(visto.join(" | "));
});

// ---------- 3. Troca de página ----------

caso("ANI-010", { cat, descricao: "Quem chega ao catálogo pelo site vê o título entrar: ele não acontece atrás da cortina", pre: "Até 24/12/2026 a abertura começava com a tela coberta, e quem vinha da inicial quase não a via.", proc: "Da inicial, clicar em Soluções no menu; quando a cortina libera a altura do título, ver onde está a última palavra", esperado: "A última palavra ainda está subindo; depois chega a 0" }, async ({ page, r }) => {
  await gravar(page, ".hero__title .sobe > span"); await abrir(page, HOME, DESKTOP); await page.waitForTimeout(600);
  await page.locator(".header__nav-link", { hasText: "Soluções" }).click(); await page.waitForURL("**/catalogo/"); await assentou(page);
  const v = await page.evaluate(() => { const c = document.querySelector(".hero__title").getBoundingClientRect(), meio = c.top + c.height / 2, coberta = window.__quadros.some((q) => q.livre > meio), q = window.__quadros.filter((x) => x.livre <= meio).find((x, i, l) => !coberta || x.t > window.__quadros.findLast((y) => y.livre > meio).t); return { coberta, y: q.y, fim: window.__quadros.at(-1).y, modo: document.documentElement.className.includes("troca-nativa") ? "nativa" : "cortina" }; });
  r(`troca ${v.modo}; cobriu o título: ${v.coberta}; na hora em que ele apareceu: ${v.y.join(", ")}; no fim: ${v.fim.join(", ")}`); expect(v.coberta).toBe(true); expect(v.y.at(-1)).toBeGreaterThan(20); expect(v.fim.every((y) => y === 0)).toBe(true);
});

caso("ANI-011", { cat, descricao: "O clique responde na hora com um fio de luz, a cortina passa de uma vez só e, ao voltar, desce; com a rede lenta, ela cobre a espera", pre: "Navegador com transição entre páginas (View Transitions). Achado em 02/01/2027: a cortina começava a subir no clique e congelava com 3% a 22% da altura, de 0,2 a 1,1 s, enquanto o navegador preparava a página.", proc: "Clicar num link do menu e medir o fio de luz e a altura da cortina quando a página antiga é trocada; ler o tipo da transição na ida e na volta. Depois, atrasar a resposta da página em 2,4 s e olhar a cortina no meio da espera", esperado: "Fio visível já no primeiro quadro (mais de 10% da largura); nenhum pedaço de cortina parado na página antiga; ida 'avanca', volta 'volta'; na espera longa a cortina cobre a tela e se abre quando a página chega; no fim está fora" }, async ({ page, r }) => {
  await page.addInitScript(() => {
    addEventListener("pagereveal", (e) => { const t = e.viewTransition; window.__vt = { houve: !!t }; if (t) { setTimeout(() => { window.__vt.tipos = [...(t.types || [])]; window.__vt.de = document.documentElement.style.getPropertyValue("--de"); window.__vt.guardado = sessionStorage.getItem("mdn-cortina"); }); t.finished.then(() => { window.__vt.acabou = true; }); } });
    addEventListener("pageswap", () => { const c = document.querySelector(".curtain").getBoundingClientRect(); sessionStorage.setItem("teste-altura", (c.top / c.height).toFixed(3)); });
    addEventListener("click", () => { const t0 = performance.now();
      // logo que o clique acaba de ser tratado, sem esperar quadro: numa máquina ocupada a página pode trocar antes do segundo
      setTimeout(() => { const f = getComputedStyle(document.body, "::after"); sessionStorage.setItem("teste-fio", f.content === "none" ? "0" : String(Math.round(new DOMMatrix(f.transform).a * 100))); });
      sessionStorage.removeItem("teste-cobriu"); const k = () => { if (document.querySelector(".curtain").getBoundingClientRect().top <= 1) sessionStorage.setItem("teste-cobriu", String(Math.round(performance.now() - t0))); else requestAnimationFrame(k); }; requestAnimationFrame(k); }, true);
  });
  await abrir(page, HOME, DESKTOP); const nativa = await page.evaluate(() => document.documentElement.classList.contains("troca-nativa")); test.skip(!nativa, "este navegador não anima a troca entre páginas");
  const chegou = async (rota) => { await page.waitForFunction((x) => location.pathname === x && window.__vt?.acabou, rota); return page.evaluate(() => ({ ...window.__vt, fio: Number(sessionStorage.getItem("teste-fio")), altura: Number(sessionStorage.getItem("teste-altura")), cobriu: sessionStorage.getItem("teste-cobriu") })); };
  await page.waitForTimeout(1200); await page.locator(".header__nav-link", { hasText: "Soluções" }).click(); const ida = await chegou("/catalogo/"), fim = await cortina(page);
  await page.goBack(); const volta = await chegou("/"), fim2 = await cortina(page);
  await page.route("**/duvidas/", async (q) => { await new Promise((ok) => setTimeout(ok, 2400)); await q.continue(); });
  await page.locator(".header__nav-link", { hasText: "Dúvidas" }).click(); const lenta = await chegou("/duvidas/"), fim3 = await cortina(page);
  r(`fio com ${ida.fio}% da largura no instante do clique; na troca a cortina estava a ${Math.round((1 - ida.altura) * 100)}% da tela; ida ${ida.tipos}, volta ${volta.tipos}; rede lenta: a cortina cobriu a tela ${lenta.cobriu} ms depois do clique e recomeçou de ${lenta.de}; na tela depois: ${fim}, ${fim2}, ${fim3}`);
  expect(ida.fio).toBeGreaterThan(10); expect(ida.altura, "pedaço de cortina parado na página antiga").toBeGreaterThan(0.99); expect(ida.tipos).toEqual(["avanca"]); expect(ida.guardado).toBe(null); expect(volta.tipos).toEqual(["volta"]);
  expect(ida.cobriu, "página rápida não precisa da espera").toBe(null); expect(Number(lenta.cobriu)).toBeGreaterThan(300); expect(Number(lenta.cobriu)).toBeLessThan(1900); expect(Number(lenta.de)).toBeLessThan(0.02); expect([fim, fim2, fim3]).toEqual([false, false, false]);
});

caso("ANI-012", { cat, descricao: "Sem transição nativa, a cortina cobre a tela antes de trocar e se abre na página seguinte, também nas páginas de apoio", pre: "Chromium com a transição nativa desligada: o caminho dos navegadores antigos (Chrome antes do 126, Safari antes do 18.2, Firefox antes do 162).", proc: "Ir da inicial à página de privacidade pelo rodapé e de lá às dúvidas pelo menu", esperado: "Cobre antes de trocar; a seguinte abre coberta e termina livre; nenhuma página fica de fora" }, async ({ page, r }) => {
  await page.addInitScript(() => { delete window.CSSViewTransitionRule; }); await abrir(page, HOME, DESKTOP); const visto = [];
  for (const [alvo, destino] of [[".footer__legais a", "/privacidade/"], [".header__nav-link[href='/duvidas/']", "/duvidas/"]]) {
    const link = page.locator(alvo).first(); await link.scrollIntoViewIfNeeded(); await page.waitForTimeout(900); await link.click();
    await page.waitForFunction(() => document.documentElement.classList.contains("curtain-out") && Math.abs(document.querySelector(".curtain").getBoundingClientRect().top) < 3, null, { timeout: 3000 });
    await page.waitForURL(`**${destino}`); const chegou = await page.evaluate(() => document.documentElement.className); await page.waitForTimeout(1300); const presa = await cortina(page);
    visto.push(`${destino}: cobriu antes; chegou com "${chegou.match(/curtain-in/) ? "curtain-in" : ""}"; na tela depois: ${presa}`); expect(chegou).toContain("curtain-in"); expect(chegou).not.toContain("troca-nativa"); expect(presa).toBe(false);
  }
  r(visto.join(" | "));
});

caso("ANI-013", { cat, descricao: "A cortina nunca fica presa: arquivo para baixar, clique com Ctrl, clique duplo e navegação que não acontece", pre: "Até 01/01/2027, \"Salvar na agenda\" cobria a tela e a cortina não saía mais.", proc: "Nas sete páginas, clicar em Salvar na agenda; na inicial, clicar com Ctrl, clicar duas vezes e clicar num endereço que não devolve página (204), adiantando o relógio", esperado: "Tela livre em todos os casos" }, async ({ page, context, r }) => {
  test.slow(); const visto = [];
  for (const rota of TODAS.slice(0, 7)) { await page.setViewportSize(DESKTOP); await page.goto(rota); await page.waitForTimeout(300); if (rota === "/orcamento/") await fecharEtapas(page); const baixou = page.waitForEvent("download", { timeout: 5000 }); await page.locator(".footer a[href$='.vcf']").click(); await baixou; await page.waitForTimeout(800); const presa = await cortina(page); visto.push(`${rota} ${presa}`); expect(presa, rota).toBe(false); }
  await page.goto(HOME); const nova = context.waitForEvent("page"); await page.locator(".header__nav-link", { hasText: "Soluções" }).click({ modifiers: ["ControlOrMeta"] }); await (await nova).close(); const ctrl = await cortina(page);
  await page.locator(".header__nav-link", { hasText: "Dúvidas" }).dblclick(); await page.waitForURL("**/duvidas/"); await page.waitForTimeout(1600); const duplo = await cortina(page);
  await page.goto(HOME); await page.clock.install(); await page.route("**/demonstracoes/", (q) => q.fulfill({ status: 204 })); await page.locator(".header__nav-link", { hasText: "Demonstrações" }).click({ noWaitAfter: true }); await page.clock.runFor(600); const subiu = await page.evaluate(() => document.documentElement.classList.contains("curtain-out")); await page.clock.runFor(12_000); const soltou = await page.evaluate(() => document.documentElement.classList.contains("curtain-out"));
  r(`agenda: ${visto.join(", ")}; Ctrl ${ctrl}; clique duplo ${duplo}; sem página do outro lado: subiu ${subiu}, ainda presa depois de 12 s ${soltou}`); expect([ctrl, duplo, subiu, soltou]).toEqual([false, false, true, false]);
});

caso("ANI-014", { cat, descricao: "Ir e voltar não perde clique, menu, filtro nem o lugar da rolagem", proc: "Da inicial ao catálogo, descer, abrir e fechar um projeto, voltar, abrir o menu pelo teclado, avançar e usar o filtro", esperado: "Tudo responde; ao avançar, o catálogo está onde foi deixado" }, async ({ page, r }) => {
  test.slow(); const falhas = erros(page); await abrir(page, HOME, CELULAR); await page.click(".header__menu-button"); await page.locator("#menu-mobile").getByRole("link", { name: "Soluções" }).click(); await page.waitForURL("**/catalogo/"); await page.waitForTimeout(1200);
  await page.locator(".project").first().evaluate((e) => e.scrollIntoView({ block: "start", behavior: "instant" })); await page.waitForTimeout(1500); const lugar = await page.evaluate(() => Math.round(scrollY));
  await page.locator(".project [data-visor].button").first().click(); await expect(page.locator("dialog[open]")).toBeVisible(); await page.keyboard.press("Escape"); await expect(page.locator("dialog[open]")).toHaveCount(0);
  await page.goBack(); await page.waitForFunction(() => location.pathname === "/"); await page.waitForTimeout(1200); await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" })); await page.waitForTimeout(300); await page.locator(".header__menu-button").focus(); await page.keyboard.press("Enter"); const menu = await page.locator(".header__menu-button").getAttribute("aria-expanded"); await page.keyboard.press("Escape");
  await page.goForward(); await page.waitForURL("**/catalogo/"); await page.waitForTimeout(1500); const depois = await page.evaluate(() => Math.round(scrollY));
  await page.locator(".guia").evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" })); const b = page.locator("[data-negocio='salao']"); await expect(page.locator(".mais").first()).toBeAttached(); await b.click(); const marcadas = await page.locator(".svc-list > li.is-on").count();
  r(`projeto abriu e fechou; menu ao voltar: ${menu}; rolagem ${lugar} → ${depois}; filtro marcou ${marcadas}; erros: ${falhas.join(" | ") || "nenhum"}`); expect(menu).toBe("true"); expect(Math.abs(depois - lugar)).toBeLessThan(40); expect(marcadas).toBeGreaterThan(0); expect(falhas).toEqual([]);
});

// ---------- 4. Catálogo: filtro, atalho e luz ----------

caso("ANI-015", { cat, descricao: "\"Qual é o seu negócio?\": as soluções acendem uma depois da outra, a dica aparece e desmarcar apaga", proc: "Escolher Salão ou estética, ler a ordem das linhas marcadas, a dica e o pedido; escolher de novo", esperado: "Linhas marcadas com ordem 0, 1, 2…, fundo cheio no fim; dica anunciada; segundo toque desmarca o ramo" }, async ({ page, r }) => {
  await abrir(page, CATALOGO, DESKTOP); await page.locator(".guia").evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" })); await expect(page.locator(".mais").first()).toBeAttached(); const b = page.locator("[data-negocio='salao']"); await b.click(); await page.waitForTimeout(1100);
  const v = await page.evaluate(() => ({ ordem: [...document.querySelectorAll(".svc-list > li.is-on")].map((l) => Number(l.style.getPropertyValue("--ordem"))), cheio: [...document.querySelectorAll(".svc-list > li.is-on")].every((l) => getComputedStyle(l).backgroundSize === "100% 100%"), dica: document.querySelector(".guia__dica").textContent, pedido: document.querySelector(".bandeja__n").textContent })), on = await b.getAttribute("aria-pressed");
  await b.click(); const off = await b.getAttribute("aria-pressed"), dica2 = await page.locator(".guia__dica").textContent();
  r(`ordem ${v.ordem.join(", ")}; fundo cheio ${v.cheio}; dica "${v.dica}"; no pedido ${v.pedido}; botão ${on} → ${off}`); expect([...v.ordem].sort((x, y) => x - y)).toEqual(v.ordem.map((_, i) => i)); expect(v.ordem.length).toBeGreaterThan(1); expect(v.cheio).toBe(true); expect(v.dica).toContain("ponto de partida"); expect([on, off, dica2]).toEqual(["true", "false", ""]);
});

caso("ANI-016", { cat, descricao: "Atalho de categoria: leva ao lugar certo e o título de destino acusa a chegada, uma vez", proc: "Clicar em Sistemas e gestão na abertura, esperar chegar e ler o sinal", esperado: "O título aparece logo abaixo do cabeçalho, ganha o traço de luz e o perde sozinho" }, async ({ page, r }) => {
  await abrir(page, CATALOGO, DESKTOP); await page.waitForTimeout(900); await page.locator(".atalhos a[href='#sistemas']").click(); await page.waitForFunction(() => document.querySelector("#sistemas .area__head[data-destaque]"), null, { timeout: 5000 });
  const topo = await page.locator("#sistemas .area__head").evaluate((e) => Math.round(e.getBoundingClientRect().top)), nome = await page.locator("#sistemas .area__head").evaluate((e) => getComputedStyle(e, "::after").animationName); await page.waitForTimeout(1700); const sobrou = await page.locator("[data-destaque]").count();
  r(`título a ${topo}px do topo; traço ${nome}; sinais que sobraram ${sobrou}`); expect(topo).toBeGreaterThan(60); expect(topo).toBeLessThan(260); expect(nome).toBe("mdn-risco"); expect(sobrou).toBe(0);
});

caso("ANI-017", { cat, descricao: "A luz dos cartões e a cena da abertura seguem o mouse; no toque, nem existem", proc: "Com mouse, passar por um cartão e pela abertura; repetir num contexto de toque", esperado: "Com mouse, --mx/--my mudam com a posição e a cena muda de ângulo; no toque, nenhum elemento de luz e nenhum cursor" }, async ({ page, browser, r }) => {
  await abrir(page, CATALOGO, DESKTOP); await page.mouse.move(200, 300); await page.mouse.move(1200, 700, { steps: 6 }); await page.waitForTimeout(900); const cena = await page.locator("[data-olhar]").evaluate((e) => [Number(getComputedStyle(e).getPropertyValue("--olhar-x")), getComputedStyle(e).perspectiveOrigin]);
  const cartao = page.locator(".project").first(); await cartao.evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" })); await page.waitForTimeout(1500); const c = await cartao.boundingBox(), ler = () => cartao.evaluate((e) => [e.style.getPropertyValue("--mx"), e.style.getPropertyValue("--my"), getComputedStyle(e.querySelector(".luz"), "::before").opacity]);
  await page.mouse.move(c.x + 60, c.y + 60); await page.waitForTimeout(500); const a = await ler(); await page.mouse.move(c.x + 300, c.y + 200); await page.waitForTimeout(500); const b = await ler();
  const ctx = await browser.newContext({ viewport: CELULAR, hasTouch: true, isMobile: true }), p = await ctx.newPage(); await p.goto(new URL(CATALOGO, page.url()).href); await p.waitForTimeout(700); const toque = await p.evaluate(() => document.querySelectorAll(".luz, .cursor").length); await ctx.close();
  r(`cena ${cena.join(" / ")}; luz ${a.join(", ")} → ${b.join(", ")}; no toque: ${toque} elementos`); expect(cena[0]).toBeGreaterThan(0.3); expect(a[0]).toBe("60px"); expect(b.slice(0, 2)).toEqual(["300px", "200px"]); expect(Number(b[2])).toBeGreaterThan(0.9); expect(toque).toBe(0);
});

// ---------- 5. Página inicial ----------

caso("ANI-018", { cat, descricao: "Inicial: o título sobe linha a linha, \"sob medida\" é sublinhado e o indicador de rolagem descansa em menos de 5 s", proc: "Abrir a inicial em 1440 px e anotar as linhas a cada quadro; ler o sublinhado, as voltas do indicador e o que acontece com ele ao rolar", esperado: "Três linhas chegam na ordem e param em 0, sem piscar; o indicador dá 3 voltas e some quando a página rola" }, async ({ page, r }) => {
  await gravar(page, "#hero-title .sobe > span"); await anotar(page); await page.setViewportSize(DESKTOP); await page.goto(HOME); await assentou(page); await page.waitForTimeout(900);
  const v = await page.evaluate(() => { const q = window.__quadros, chegou = q[0].y.map((_, i) => q.find((x) => x.y[i] <= 1)?.t - q[0].t), cue = document.querySelector(".hero__role"), a = getComputedStyle(cue, "::after"); return { comeco: q[0].y, chegou: chegou.map(Math.round), piscou: q.some((x, i) => i && x.y.some((y, k) => y > q[i - 1].y[k] + 1)), traco: window.__ini.some(([n, , p]) => n === "hero-mede" && p === "::after"), voltas: Number(a.animationIterationCount), dura: parseFloat(a.animationDuration) }; });
  await page.mouse.move(700, 400); await page.mouse.wheel(0, 500); await page.waitForTimeout(900); const rolou = await page.locator(".hero__role").evaluate((e) => Number(getComputedStyle(e).opacity));
  r(`começo ${v.comeco.join(", ")}; chegaram em ${v.chegou.join(", ")} ms; piscou ${v.piscou}; sublinhado ${v.traco}; indicador ${v.voltas} × ${v.dura} s, opacidade ao rolar ${rolou}`);
  expect(v.comeco.every((y) => y > 30)).toBe(true); expect(v.chegou).toEqual([...v.chegou].sort((a, b) => a - b)); expect(v.piscou).toBe(false); expect(v.traco).toBe(true); expect(v.voltas * v.dura).toBeLessThan(5); expect(rolou).toBe(0);
});

caso("ANI-019", { cat, descricao: "Logos dos clientes: dão a volta sem emenda, e param com o mouse em cima, com o botão (também pelo teclado) e fora da tela", pre: "WCAG 2.2.2: o que anda mais de 5 s precisa de um jeito de parar.", proc: "Em 1440 e 390 px, medir a faixa andando; passar o mouse; apertar Enter no botão; sair da tela", esperado: "Anda; para nos três casos; a cópia começa exatamente onde a lista termina; botão com 44 px e nome que diz a próxima ação" }, async ({ page, r }) => {
  const visto = [], x = () => page.evaluate(() => new DOMMatrix(getComputedStyle(document.querySelector(".clients__track")).transform).e), andou = async () => { await page.waitForTimeout(150); const a = await x(); await page.waitForTimeout(450); return Math.abs((await x()) - a) > 2; };
  for (const vp of [DESKTOP, CELULAR]) {
    await abrir(page, HOME, vp); await page.locator(".clients").evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" })); await expect(page.locator("[data-esteira][data-anda]")).toBeVisible(); await page.mouse.move(5, 5);
    const botao = page.locator(".clients [data-pausa]"), area = await botao.boundingBox(), livre = await andou();
    const emenda = await page.evaluate(() => { const [a, b] = document.querySelectorAll(".clients__lista"), t = document.querySelector(".clients__track"); return { folga: Math.round((b.getBoundingClientRect().left - a.getBoundingClientRect().left - Number(getComputedStyle(t).getPropertyValue("--volta"))) * 10) / 10, cobre: t.scrollWidth - Number(getComputedStyle(t).getPropertyValue("--volta")) >= innerWidth }; });
    let mouse = null; if (vp === DESKTOP) { const c = await page.locator(".clients__janela").boundingBox(); await page.mouse.move(c.x + 500, c.y + 40); mouse = await andou(); await page.mouse.move(5, 5); }
    await expect(botao).toHaveAccessibleName("Pausar os logos"); await botao.focus(); await page.keyboard.press("Enter"); await expect(botao).toHaveAccessibleName("Continuar os logos"); const pausada = await andou(); await page.keyboard.press("Enter"); const voltou = await andou();
    await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" })); await page.waitForTimeout(300); const longe = await page.evaluate(() => document.querySelector(".clients__track").getAnimations()[0].playState);
    visto.push(`${vp.width}px: anda ${livre}, com o mouse ${mouse}, pausada ${pausada}, voltou ${voltou}, fora da tela ${longe}, emenda ${emenda.folga}px, botão ${Math.round(area.width)}×${Math.round(area.height)}`);
    expect([livre, pausada, voltou, longe]).toEqual([true, false, true, "paused"]); if (vp === DESKTOP) expect(mouse).toBe(false); expect(Math.abs(emenda.folga)).toBeLessThan(0.6); expect(emenda.cobre).toBe(true); expect(Math.min(area.width, area.height)).toBeGreaterThanOrEqual(44);
  }
  r(visto.join(" | "));
});

// ---------- 6. Quando algo falta ----------

caso("ANI-020", { cat, descricao: "Sem JavaScript, todo o conteúdo está à vista em todas as páginas", pre: "JavaScript desligado.", proc: "Abrir as oito páginas e procurar conteúdo apagado, recortado ou fora do lugar", esperado: "Nenhum; a abertura em CSS roda e termina; os logos ficam parados" }, async ({ browser, r, page }) => {
  test.slow(); const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: DESKTOP }), p = await ctx.newPage(), ruins = [], base = new URL(process.env.BASE_URL || "http://127.0.0.1:4173");
  for (const rota of TODAS) {
    await p.goto(new URL(rota, base).href); await p.waitForTimeout(2400);
    const v = await p.locator("[data-reveal], [data-enter], [data-reveal='itens'] > *, [data-enter='itens'] > *, .sobe > span, .clients__item").evaluateAll((l) => l.filter((e) => { const c = getComputedStyle(e); return c.display !== "none" && c.visibility !== "hidden" && (Number(c.opacity) < 0.99 || !["none", "matrix(1, 0, 0, 1, 0, 0)"].includes(c.transform) && e.matches(".sobe > span")); }).map((e) => e.className || e.tagName)); ruins.push(...v.map((c) => `${rota} ${c}`));
  }
  await ctx.close(); r(`fora do lugar: ${ruins.join(", ") || "nada"}`); expect(ruins).toEqual([]);
});

caso("ANI-021", { cat, descricao: "Um arquivo de script que não chega não esconde nada", proc: "No catálogo e na inicial, barrar um de cada vez: main.js, gsap, SplitText, lenis, premium.js e funcoes.js; descer até o fim", esperado: "Nada apagado nem recortado, em nenhum caso; títulos legíveis" }, async ({ browser, r, page }) => {
  test.setTimeout(240_000); const ruins = [], base = new URL(process.env.BASE_URL || "http://127.0.0.1:4173");
  for (const arquivo of ["js/main.js", "gsap.min.js", "SplitText.min.js", "lenis.min.js", "premium.js", "funcoes.js"]) for (const rota of [CATALOGO, HOME]) {
    const ctx = await browser.newContext({ viewport: CELULAR }), p = await ctx.newPage(); await p.route(`**/${arquivo}`, (q) => q.abort()); await p.goto(new URL(rota, base).href); await p.waitForTimeout(600); await descer(p, 0.9); ruins.push(...(await presos(p)).map((x) => `sem ${arquivo} em ${rota}: ${x}`)); await ctx.close();
  }
  r(`12 combinações; presos: ${ruins.join(", ") || "nenhum"}`); expect(ruins).toEqual([]);
});

caso("ANI-022", { cat, descricao: "Com \"reduzir movimento\" nada se move e nada falta, inclusive ligando a opção com a página aberta", pre: "prefers-reduced-motion: reduce.", proc: "Nas oito páginas, listar animações e conteúdo apagado; trocar de página; no catálogo, ligar a opção no meio da visita", esperado: "Nenhuma animação de entrada ou sem fim, nenhuma cortina, conteúdo inteiro" }, async ({ page, r }) => {
  test.slow(); await page.emulateMedia({ reducedMotion: "reduce" }); const visto = []; await page.addInitScript(() => addEventListener("pagereveal", (e) => { window.__vt = !!e.viewTransition; }));
  for (const rota of TODAS) { await page.setViewportSize(DESKTOP); await page.goto(rota); await page.waitForTimeout(250); const n = await page.evaluate(() => document.getAnimations().filter((a) => a.animationName && a.playState === "running").map((a) => a.animationName)), ruins = await presos(page); visto.push(...n.map((x) => `${rota} ${x}`), ...ruins.map((x) => `${rota} ${x}`)); }
  await page.goto(HOME); await page.locator(".header__nav-link", { hasText: "Soluções" }).click(); await page.waitForURL("**/catalogo/"); const troca = await page.evaluate(() => [!!window.__vt, document.documentElement.className.match(/curtain|chegou|troca-nativa/)?.[0] || ""]);
  await page.emulateMedia({ reducedMotion: "no-preference" }); await page.goto(CATALOGO); await page.waitForTimeout(300); const esperavam = await page.locator('[data-reveal-state="hidden"]').count(); await page.emulateMedia({ reducedMotion: "reduce" }); await page.waitForTimeout(300); const sobram = await presos(page);
  r(`movendo ou apagado: ${visto.join(", ") || "nada"}; transição ${troca[0]}, classe "${troca[1]}"; ligada no meio: ${esperavam} esperavam, ${sobram.length} ficaram presos`); expect(visto).toEqual([]); expect(troca).toEqual([false, ""]); expect(esperavam).toBeGreaterThan(20); expect(sobram).toEqual([]);
});

// ---------- 7. Convivência e medida ----------

caso("ANI-023", { cat, descricao: "Cada biblioteca entra uma vez, e ninguém disputa a mesma propriedade do mesmo elemento", proc: "No catálogo e na inicial, listar os scripts e, durante a descida, procurar duas animações correndo na mesma propriedade do mesmo elemento", esperado: "Sem arquivo repetido, uma versão do GSAP, nenhuma disputa, nenhum tween vivo no fim" }, async ({ page, r }) => {
  test.slow(); const visto = [];
  for (const rota of [CATALOGO, HOME]) {
    await abrir(page, rota, DESKTOP); const brigas = new Set();
    for (let i = 0; i < 40; i += 1) {
      const fim = await page.evaluate(() => { scrollBy({ top: innerHeight * 0.5, behavior: "instant" }); return scrollY >= document.documentElement.scrollHeight - innerHeight - 2; }); await page.waitForTimeout(150);
      (await page.evaluate(() => { const v = new Map(), ruins = []; document.getAnimations().filter((a) => a.playState === "running" && a.effect.target).forEach((a) => a.effect.getKeyframes().forEach((k) => Object.keys(k).filter((p) => !["offset", "easing", "composite", "computedOffset"].includes(p)).forEach((p) => { const e = a.effect.target; if (!v.has(e)) v.set(e, {}); const c = `${a.effect.pseudoElement || ""}${p}`, quem = a.animationName || a.transitionProperty || "script"; if (v.get(e)[c] && v.get(e)[c] !== quem) ruins.push(`${e.className}: ${c} (${v.get(e)[c]} e ${quem})`); v.get(e)[c] = quem; }))); return ruins; })).forEach((b) => brigas.add(b)); if (fim) break;
    }
    await page.waitForTimeout(2500); const v = await page.evaluate(() => { const s = performance.getEntriesByType("resource").filter((x) => /\.js(\?|$)/.test(x.name)).map((x) => new URL(x.name).pathname); return { repetidos: s.filter((x, i) => s.indexOf(x) !== i), gsap: window.gsap?.version, tweens: window.gsap?.globalTimeline.getChildren(true, true, false).filter((t) => t.isActive()).length }; });
    visto.push(`${rota}: repetidos ${v.repetidos.join(", ") || "nenhum"}, gsap ${v.gsap}, tweens vivos ${v.tweens}, disputas ${[...brigas].join("; ") || "nenhuma"}`); expect(v.repetidos).toEqual([]); expect(v.tweens).toBe(0); expect([...brigas]).toEqual([]);
  }
  r(visto.join(" | "));
});

caso("ANI-024", { cat, descricao: "No celular as entradas são mais curtas e andam menos que no computador", proc: "Ler as medidas de movimento em 1440 e 390 px", esperado: "Duração, intervalo e distância menores no celular; tudo abaixo de 1 s" }, async ({ page, r }) => {
  const ler = async (vp) => { await abrir(page, CATALOGO, vp); return page.evaluate(() => { const c = getComputedStyle(document.documentElement); return ["--mdn-dur-slow", "--mdn-dur-cena", "--mdn-dur-troca", "--mdn-stagger", "--mdn-rise"].map((n) => parseFloat(c.getPropertyValue(n))); }); };
  const pc = await ler(DESKTOP), cel = await ler(CELULAR); r(`computador ${pc.join(", ")}; celular ${cel.join(", ")}`); pc.forEach((v, i) => { expect(cel[i]).toBeLessThan(v); expect(v).toBeLessThan(1000); });
});

caso("ANI-025", { cat, descricao: "Botões respondem com brilho e ícone, e a área de clique não sai do lugar", proc: "Em cada tipo de botão cheio do catálogo, passar o mouse, apertar e ler o brilho, o ícone e a caixa do botão", esperado: "O brilho atravessa; o ícone anda; entre apertar e soltar a caixa muda no máximo 2 px" }, async ({ page, r }) => {
  await abrir(page, CATALOGO, DESKTOP); await page.waitForTimeout(1200); const visto = [];
  for (const s of [".hero__actions .button--primary", ".header__cta"]) {
    const b = page.locator(s).first(), c = await b.boundingBox(); await page.mouse.move(c.x + c.width / 2, c.y + c.height / 2); await page.waitForTimeout(300); const brilho = await b.evaluate((e) => getComputedStyle(e, "::before").translate), icone = await b.evaluate((e) => e.querySelector(".icon") ? getComputedStyle(e.querySelector(".icon")).translate : "sem ícone"); await page.waitForTimeout(700); const antes = await b.boundingBox();
    await page.mouse.down(); await page.waitForTimeout(200); const apertado = await b.boundingBox(); await page.mouse.move(5, 500); await page.mouse.up(); const mudou = Math.max(Math.abs(apertado.x - antes.x), Math.abs(apertado.y - antes.y));
    visto.push(`${s}: brilho ${brilho}, ícone ${icone}, caixa andou ${mudou.toFixed(1)}px`); expect(brilho).not.toBe("-130%"); if (icone !== "sem ícone") expect(icone).not.toBe("none"); expect(mudou).toBeLessThanOrEqual(2.5);
  }
  r(visto.join(" | "));
});

caso("ANI-026", { cat, descricao: "Detalhes que respondem: sublinhado dos links, pergunta que desliza, números que contam, anel do contato e o nome na cortina", proc: "Passar o mouse num link do rodapé; abrir uma pergunta na página de Olinda e Recife; no celular, chegar aos números e ao contato da inicial; segurar a cortina com uma navegação que não acontece", esperado: "O sublinhado cresce; a altura passa por valores do meio; os números terminam no valor escrito; o anel dá 2 voltas; o nome respira depois de 1 s" }, async ({ page, r }) => {
  await abrir(page, "/criacao-de-sites-olinda-recife/", DESKTOP); const link = page.locator(".footer__link").first(); await link.scrollIntoViewIfNeeded(); await page.waitForTimeout(1200); const larg = () => link.evaluate((e) => getComputedStyle(e).backgroundSize); await page.mouse.move(5, 300); await page.waitForTimeout(400); const antes = await larg(); await link.hover(); await page.waitForTimeout(500); const depois = await larg();
  const pergunta = page.locator("#ver-antes"); await pergunta.evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" })); await page.waitForTimeout(1200);
  const alturas = await pergunta.evaluate(async (e) => { const l = [Math.round(e.getBoundingClientRect().height)]; e.querySelector("summary").click(); const fim = performance.now() + 700; while (performance.now() < fim) { await new Promise(requestAnimationFrame); l.push(Math.round(e.getBoundingClientRect().height)); } return l; }), meio = new Set(alturas.filter((a) => a > alturas[0] + 1 && a < alturas.at(-1) - 1)).size, sabe = await page.evaluate(() => CSS.supports("interpolate-size", "allow-keywords") && CSS.supports("selector(::details-content)"));
  await anotar(page); await abrir(page, HOME, CELULAR); const escritos = await page.locator(".process__number").evaluateAll((l) => l.map((e) => e.dataset.final)); await descer(page, 0.5); const contados = await page.locator(".process__number").allTextContents(), anel = await page.evaluate(() => window.__ini.filter(([n]) => n === "m-ring").length), voltas = await page.locator(".contact__actions .button--action").evaluate((e) => getComputedStyle(e).animationIterationCount);
  await page.goto("/duvidas/"); await page.route("**/privacidade/", (q) => q.fulfill({ status: 204 })); await page.locator(".footer__legais a").click({ noWaitAfter: true }); await page.waitForTimeout(1800); const nome = await page.locator(".curtain__mark").evaluate((e) => [getComputedStyle(e).animationName, Number(getComputedStyle(e).opacity) < 0.92]);
  r(`sublinhado ${antes} → ${depois}; pergunta ${alturas[0]} → ${alturas.at(-1)}px com ${meio} alturas no meio (navegador anima: ${sabe}); números ${contados.join(", ")}; anel ${anel} (${voltas} voltas); nome ${nome.join(", ")}`);
  expect(antes).toMatch(/^0px/); expect(depois).toMatch(/^100%/); if (sabe) expect(meio).toBeGreaterThan(2); expect(contados.map((x) => x.trim())).toEqual(escritos); expect([anel, voltas]).toEqual([1, "2"]); expect(nome).toEqual(["mdn-cortina-espera", true]);
});

caso("ANI-027", { cat, descricao: "Quem desce correndo encontra o conteúdo no lugar; quem desce lendo vê as entradas", proc: "No catálogo, em 1440 e 390 px, descer a página inteira a 3,4 px por ms e, a cada quadro, procurar blocos apagados na parte de cima da tela; recarregar e descer três telas a 0,7 px por ms, contando os blocos no meio da entrada", esperado: "Correndo, depois da primeira tela nada está apagado; lendo, as entradas acontecem; no fim, nada escondido nos dois casos" }, async ({ page, r }) => {
  test.slow(); const visto = [];
  // rola no compasso do relógio e conta os quadros em que um bloco da zona de leitura ainda está entrando. Só valem os blocos depois da
  // segunda tela (a primeira é a que mostra que há pressa), e uma parada da máquina no meio anula a medida, que então se repete
  const rolar = (vel, telas) => page.evaluate(([v, n]) => new Promise((ok) => {
    const fim = Math.min(document.documentElement.scrollHeight - innerHeight, innerHeight * n), ini = performance.now(), nomes = new Set(); let ant = ini, pausa = 0, quadros = 0, apagados = 0;
    const passo = (t) => {
      pausa = Math.max(pausa, t - ant); ant = t; const y = Math.max(0, Math.min(fim, (t - ini) * v)); quadros += 1;
      const a = [...document.querySelectorAll("[data-reveal]:not([data-reveal='itens']), [data-item]")].filter((e) => { const c = e.getBoundingClientRect(); return c.top + scrollY > innerHeight * 2.5 && c.top < innerHeight * 0.7 && c.bottom > 0 && c.left < innerWidth && c.right > 0 && c.height > 0 && Number(getComputedStyle(e).opacity) < 0.9; });
      if (a.length) { apagados += 1; a.forEach((e) => nomes.add(String(e.className).split(" ")[0] || e.tagName)); }
      scrollTo({ top: y, behavior: "instant" }); if (y < fim) requestAnimationFrame(passo); else ok({ quadros, apagados, pausa: Math.round(pausa), nomes: [...nomes].slice(0, 6) });
    };
    requestAnimationFrame(passo);
  }), [vel, telas]);
  for (const vp of [DESKTOP, CELULAR]) {
    let correndo, sobra;
    for (let vez = 0; vez < 4; vez += 1) { await abrir(page, CATALOGO, vp); await page.waitForTimeout(1200); correndo = await rolar(3.4, 99); await page.waitForTimeout(1600); sobra = await presos(page); if (correndo.pausa < 100) break; }
    await anotar(page); await abrir(page, CATALOGO, vp); await page.waitForTimeout(1200); const antes = await page.evaluate(() => window.__ini.length); await rolar(0.7, 3); await page.waitForTimeout(400); const entradas = await page.evaluate((n) => window.__ini.slice(n).filter(([x]) => x.startsWith("mdn-")).length, antes);
    visto.push(`${vp.width}: correndo ${correndo.apagados} de ${correndo.quadros} quadros com bloco apagado (${correndo.nomes.join(", ") || "nenhum"}; maior pausa ${correndo.pausa} ms), sobra ${sobra.length}; lendo ${entradas} entradas`);
    expect(sobra).toEqual([]); expect(entradas).toBeGreaterThan(5); expect(correndo.quadros).toBeGreaterThan(20); expect(correndo.apagados, correndo.nomes.join(", ")).toBeLessThanOrEqual(Math.ceil(correndo.quadros * (correndo.pausa < 100 ? 0.03 : 0.25)));
  }
  r(visto.join(" | "));
});

caso("ANI-028", { cat, descricao: "O clique num link que ainda está entrando chega ao link: entre apertar e soltar, nada anda", pre: "Achado na conferência com mouse de verdade, em 02/01/2027: o bloco subia por baixo do ponteiro, e o link dos últimos 8% da tela, ainda por entrar, pulava 18 px ao receber foco.", proc: "No catálogo e na página de Olinda e Recife, trazer um link à tela, apertar no meio dele 120 ms depois, segurar 160 ms e soltar; no cartão, o mesmo com o botão Explorar; e com o link na faixa de baixo, antes de ele entrar. Depois, ver se a entrada terminou", esperado: "O clique chega ao alvo em todos, o alvo anda no máximo 2 px enquanto o botão está apertado e o que entrava termina de entrar depois de soltar" }, async ({ page, r }) => {
  const OLINDA = "/criacao-de-sites-olinda-recife/", TODAS_RESPOSTAS = "[data-reveal] a[href='/duvidas/']", VALOR = ".section-head__desc:not(.section-head__teste) a", visto = [];
  const casos = [[CATALOGO, VALOR, 0.8], [CATALOGO, ".section-head__teste a", 0.8], [CATALOGO, ".projects [data-visor]", 0.72], [OLINDA, TODAS_RESPOSTAS, 0.8], [CATALOGO, VALOR, 0.97], [OLINDA, TODAS_RESPOSTAS, 0.97]];
  test.slow(); await page.setViewportSize(DESKTOP);
  for (const [rota, seletor, altura] of casos) {
    await abrir(page, rota, DESKTOP); await page.waitForTimeout(900);
    await page.evaluate(() => { window.__cliques = []; addEventListener("click", (e) => { window.__cliques.push(e.target); e.preventDefault(); e.stopImmediatePropagation(); }, true); });
    const alvo = page.locator(seletor).first(), onde = () => alvo.evaluate((e) => { const c = e.getClientRects()[0]; return { x: c.left + c.width / 2, y: c.top + c.height / 2 }; }), estado = () => alvo.evaluate((e) => e.closest("[data-reveal]").dataset.revealState);
    await alvo.evaluate((e, a) => scrollTo({ top: e.getBoundingClientRect().top + scrollY - innerHeight * a, behavior: "instant" }), altura); await page.waitForTimeout(120);
    const e = await estado(), a = await onde(); await page.mouse.move(a.x, a.y); await page.mouse.down(); const b = await onde(); await page.waitForTimeout(160); const c = await onde(); await page.mouse.up(); await page.waitForTimeout(60);
    const chegou = await alvo.evaluate((x) => window.__cliques.some((t) => x.contains(t))); await page.waitForTimeout(1800); const d = await onde(), fim = await alvo.evaluate((x) => Number(getComputedStyle(x.closest("[data-reveal]")).opacity));
    visto.push({ alvo: `${seletor.slice(0, 30)} a ${altura * 100}%`, estado: e, esperado: altura > 0.92 ? "hidden" : "shown", chegou, aoApertar: +Math.abs(b.y - a.y).toFixed(1), apertado: +Math.abs(c.y - b.y).toFixed(1), depois: +Math.abs(d.y - c.y).toFixed(1), fim });
  }
  r(visto.map((v) => `${v.alvo} (${v.estado}): clique ${v.chegou ? "chegou" : "PERDIDO"}, andou ${v.apertado}px apertado e ${v.depois}px depois`).join(" | "));
  // o que já entrava pode andar entre a medida e o aperto (o teste leva alguns ms para chegar lá); o que esperava, não
  for (const v of visto) { expect(v.estado, `${v.alvo}: estado ao apertar`).toBe(v.esperado); expect(v.chegou, `${v.alvo}: clique`).toBe(true); expect(v.fim, v.alvo).toBe(1); expect(v.apertado, v.alvo).toBeLessThanOrEqual(2); if (v.estado === "hidden") expect(v.aoApertar, v.alvo).toBeLessThanOrEqual(2); }
});

caso("ANI-029", { cat, descricao: "Pelo teclado, o que recebe o foco já está inteiro: o bloco não aparece, some e entra de novo", pre: "Achado em 02/01/2027, percorrendo as páginas com Tab.", proc: "No catálogo (1440 e 390 px), em Dúvidas e em Olinda e Recife, ir de Tab em Tab até o fim e, por 450 ms depois de cada um, acompanhar a opacidade do bloco que recebeu o foco", esperado: "Nenhum bloco que espera a rolagem fica abaixo de 99% com o foco dentro; no fim, nada escondido" }, async ({ page, r }) => {
  test.slow(); const visto = [], ruins = [];
  for (const [rota, vp] of [[CATALOGO, DESKTOP], [CATALOGO, CELULAR], ["/duvidas/", DESKTOP], ["/criacao-de-sites-olinda-recife/", DESKTOP]]) {
    await abrir(page, rota, vp); await page.waitForTimeout(1500); let paradas = 0, blocos = 0, antes = "";
    for (let i = 0; i < 130; i += 1) {
      await page.keyboard.press("Tab");
      const v = await page.evaluate(async () => {
        const e = document.activeElement; if (!e || e === document.body) return null; const bloco = e.closest("[data-reveal]"), onde = (e.textContent || e.getAttribute("aria-label") || e.name || "").trim().slice(0, 30), id = `${onde} ${Math.round(e.getBoundingClientRect().left)} ${[...document.querySelectorAll("a, button, input, select, textarea, summary, [tabindex]")].indexOf(e)}`;
        window.__vistos = window.__vistos || new WeakSet(); if (!bloco || window.__vistos.has(bloco)) return { id, menor: 1, onde }; window.__vistos.add(bloco); // só a primeira parada de cada bloco
        let menor = 1; const t0 = performance.now(); while (performance.now() - t0 < 450) { await new Promise(requestAnimationFrame); let o = 1; for (let x = e; x && x !== bloco.parentElement; x = x.parentElement) o *= Number(getComputedStyle(x).opacity); menor = Math.min(menor, o); } return { id, menor, onde, bloco: true };
      });
      if (!v || v.id === antes) break; antes = v.id; paradas += 1; if (v.bloco) blocos += 1; if (v.menor < 0.99) ruins.push(`${rota} ${vp.width}: ${v.onde} ${v.menor.toFixed(2)}`);
    }
    await descer(page); visto.push(`${rota} ${vp.width}: ${paradas} paradas, ${blocos} blocos acompanhados, presos ${(await presos(page)).length}`);
  }
  r(`${visto.join("; ")}; apagados com o foco: ${ruins.length ? ruins.slice(0, 8).join(", ") : "nenhum"}`); expect(ruins).toEqual([]); for (const v of visto) expect(v).toMatch(/presos 0$/);
});

caso("ANI-030", { cat, descricao: "Cartões de projeto respondem ao foco do teclado e ao toque sem deslocar o alvo", proc: "No catálogo, focar o botão de abrir do primeiro projeto, verificar a profundidade visual; pressionar o cartão com o ponteiro; por fim ligar reduzir movimento", esperado: "O foco revela borda, sombra e aproximação da imagem; pressionar reduz levemente a escala sem deslocamento; com reduzir movimento, a imagem fica parada" }, async ({ page, r }) => {
  await abrir(page, CATALOGO, DESKTOP);
  const card = page.locator(".project").first(), abrirProjeto = card.locator(".project__open");
  await card.scrollIntoViewIfNeeded();
  await abrirProjeto.focus();
  const foco = await card.evaluate((e) => ({
    outline: getComputedStyle(e).outlineStyle,
    sombra: getComputedStyle(e).boxShadow,
    imagem: new DOMMatrix(getComputedStyle(e.querySelector(".project__media > img")).transform).a,
  }));
  const imagemFocada = foco.imagem;
  expect(foco.outline).toBe("solid");
  expect(foco.sombra).not.toBe("none");
  expect(imagemFocada).toBeGreaterThan(1);

  const caixa = await card.boundingBox();
  await page.mouse.move(caixa.x + caixa.width / 2, caixa.y + caixa.height / 2);
  await page.waitForTimeout(180);
  const bordaEmRepouso = await card.evaluate((e) => getComputedStyle(e).borderTopColor);
  const antesPressionar = await card.boundingBox();
  await page.mouse.down();
  await page.waitForTimeout(50);
  const pressionado = await card.evaluate((e) => ({
    borda: getComputedStyle(e).borderTopColor,
    sombra: getComputedStyle(e).boxShadow,
  }));
  const durantePressionar = await card.boundingBox();
  await page.mouse.up();
  const deslocamento = Math.max(
    Math.abs(durantePressionar.x - antesPressionar.x),
    Math.abs(durantePressionar.y - antesPressionar.y),
    Math.abs(durantePressionar.width - antesPressionar.width),
    Math.abs(durantePressionar.height - antesPressionar.height),
  );
  expect(pressionado.borda).not.toBe(bordaEmRepouso);
  expect(pressionado.sombra).not.toBe("none");
  expect(deslocamento).toBeLessThanOrEqual(1);

  await page.emulateMedia({ reducedMotion: "reduce" });
  const calmo = await card.evaluate((e) => ({
    imagem: getComputedStyle(e.querySelector(".project__media > img")).transform,
  }));
  expect(calmo.imagem).toBe("none");
  r(`foco: outline ${foco.outline}, sombra ativa, imagem ×${imagemFocada.toFixed(3)}; pressionado: feedback visual, deslocamento ${deslocamento.toFixed(2)}px; movimento reduzido: imagem ${calmo.imagem}`);
});
