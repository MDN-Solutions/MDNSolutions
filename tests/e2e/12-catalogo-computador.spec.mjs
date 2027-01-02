// Catálogo no computador: erros que só apareciam com mouse e tela larga (dezembro de 2026).
import { caso, expect, abrir, monitorar, textosSobrepostos, CATALOGO } from "../helpers.mjs";

const cat = "Catálogo no computador";
const DESKTOP = { width: 1440, height: 900 };
const TELAS = [[1024, 768], [1280, 720], [1366, 657], [1440, 900], [1920, 1080]];

for (const [i, [width, height]] of TELAS.entries()) {
  caso(`CAT-00${i + 1}`, { cat, descricao: `Nenhum texto fica por cima de outro ao rolar (${width}×${height})`, proc: "Percorrer o catálogo de cima a baixo, um quinto de tela por vez, comparando a posição de todos os textos visíveis", esperado: "Nenhum par de textos sobrepostos em nenhuma posição" }, async ({ page, r }) => {
    const m = monitorar(page); await abrir(page, CATALOGO, { width, height });
    const achados = new Set(); let paradas = 0;
    const altura = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < altura; y += Math.round(height / 5)) {
      await page.evaluate((v) => new Promise((ok) => { window.scrollTo({ top: v, behavior: "instant" }); requestAnimationFrame(() => requestAnimationFrame(ok)); }), y);
      (await textosSobrepostos(page)).forEach((x) => achados.add(x)); paradas += 1;
    }
    r(`${paradas} posições; sobrepostos: ${[...achados].slice(0, 6).join(" | ") || "nenhum"}`);
    expect([...achados]).toEqual([]); expect(m.excecoes).toEqual([]);
  });
}

caso("CAT-006", { cat, descricao: "O clique na captura do projeto faz o que o cursor promete", proc: "Em 1440×900, passar o mouse e clicar na captura dos quatro projetos publicados e na demonstração conceitual", esperado: "Nos quatro, rótulo 'Explorar' e o visor abre com o site certo; na demonstração, sem rótulo e nada acontece" }, async ({ page, r }) => {
  await abrir(page, CATALOGO, DESKTOP);
  const visto = [];
  for (const id of ["studio-monique-marques", "tio-pet", "trio-vilela", "make-express"]) {
    const captura = page.locator(`[data-id="${id}"] .project__open`);
    await captura.scrollIntoViewIfNeeded(); await captura.hover();
    await expect(page.locator(".cursor")).toHaveClass(/is-view/);
    const rotulo = await page.locator(".cursor__label").textContent();
    await captura.click();
    await expect(page.locator("dialog.visor")).toBeVisible();
    visto.push([rotulo, await page.locator(".visor__link").getAttribute("href"), await page.locator(`[data-id="${id}"] a[target="_blank"]`).getAttribute("href")]);
    await page.keyboard.press("Escape");
    await expect(page.locator("dialog.visor")).toBeHidden();
  }
  await page.locator(".mock").scrollIntoViewIfNeeded(); await page.locator(".mock").hover(); await page.waitForTimeout(300);
  const conceitual = await page.evaluate(() => document.querySelector(".cursor").className);
  await page.locator(".mock").click({ force: true }); await page.waitForTimeout(400);
  const abriu = await page.locator("dialog.visor").isVisible();
  r(`${visto.map((v) => v.slice(0, 2).join(" → ")).join(" | ")}; demonstração: "${conceitual}", abriu ${abriu}`);
  for (const [rotulo, noVisor, noCartao] of visto) { expect(rotulo).toBe("Explorar"); expect(noVisor).toBe(noCartao); }
  expect(conceitual).not.toContain("is-view"); expect(abriu).toBe(false);
});

caso("CAT-007", { cat, descricao: "Rolar com o mouse parado não deixa o rótulo do cursor preso sobre outro conteúdo", proc: "Parar o mouse sobre a captura de um projeto e rolar com a roda até sair dela", esperado: "O rótulo some assim que a captura sai de baixo do ponteiro" }, async ({ page, r }) => {
  await abrir(page, CATALOGO, DESKTOP);
  const captura = page.locator('[data-id="tio-pet"] .project__open');
  await captura.scrollIntoViewIfNeeded(); await captura.hover();
  await expect(page.locator(".cursor")).toHaveClass(/is-view/);
  for (let i = 0; i < 9; i += 1) { await page.mouse.wheel(0, 120); await page.waitForTimeout(50); }
  await expect(page.locator(".cursor")).not.toHaveClass(/is-view/, { timeout: 4000 });
  r(await page.evaluate(() => document.querySelector(".cursor").className));
});

caso("CAT-008", { cat, descricao: "A roda do mouse rola a caixa de texto cheia, e não a página", proc: "Preencher a descrição do orçamento com 30 linhas e girar a roda sobre ela; depois, com a caixa vazia, girar de novo", esperado: "Cheia: a caixa rola e a página fica; vazia: a página rola" }, async ({ page, r }) => {
  await abrir(page, CATALOGO, DESKTOP);
  const caixa = page.locator("#f-descricao");
  await caixa.fill(Array.from({ length: 30 }, (_, i) => `linha ${i + 1}`).join("\n"));
  await caixa.scrollIntoViewIfNeeded(); await caixa.hover();
  await caixa.evaluate((el) => { el.scrollTop = 0; });
  const ler = () => page.evaluate(() => [Math.round(document.querySelector("#f-descricao").scrollTop), Math.round(scrollY)]);
  await page.waitForTimeout(700);
  const antes = await ler();
  for (let i = 0; i < 3; i += 1) { await page.mouse.wheel(0, 100); await page.waitForTimeout(60); }
  await page.waitForTimeout(700);
  const cheia = await ler();
  await caixa.fill(""); await caixa.hover(); await page.waitForTimeout(300);
  const meio = await ler();
  for (let i = 0; i < 3; i += 1) { await page.mouse.wheel(0, -100); await page.waitForTimeout(60); }
  await page.waitForTimeout(900);
  const vazia = await ler();
  r(`cheia: caixa ${antes[0]} → ${cheia[0]}, página ${antes[1]} → ${cheia[1]}; vazia: página ${meio[1]} → ${vazia[1]}`);
  expect(cheia[0]).toBeGreaterThan(100); expect(Math.abs(cheia[1] - antes[1])).toBeLessThanOrEqual(2);
  expect(vazia[1]).toBeLessThan(meio[1] - 100);
});

caso("CAT-009", { cat, descricao: "Janela estreita no computador: o menu aberto alinha com o cabeçalho", proc: "Em 700, 860 e 940 px de largura, abrir o menu e comparar a borda esquerda dos links com a do logotipo", esperado: "Diferença de no máximo 2 px" }, async ({ page, r }) => {
  const res = [];
  for (const width of [700, 860, 940]) {
    await abrir(page, CATALOGO, { width, height: 760 });
    await page.locator(".header__menu-button").click();
    res.push([width, await page.evaluate(() => Math.round(Math.abs(document.querySelector(".header__panel-link").getBoundingClientRect().left - document.querySelector(".header__brand").getBoundingClientRect().left)))]);
  }
  r(res.map(([w, d]) => `${w}px: ${d}px`).join("; "));
  for (const [, d] of res) expect(d).toBeLessThanOrEqual(2);
});

for (const [id, nome, width, height] of [["CAT-010", "computador", 1280, 800], ["CAT-011", "celular", 390, 844]]) {
  caso(id, { cat, descricao: `As funções chegam sem empurrar a página (${nome})`, proc: "Medir o lugar de cada seção ao abrir, passar pela página até o fim para tudo carregar, voltar ao topo e medir de novo", esperado: "Nenhuma seção muda de lugar e o deslocamento de layout (CLS) fica abaixo de 0,02" }, async ({ page, r }) => {
    await page.addInitScript(() => { window.__cls = 0; new PerformanceObserver((l) => l.getEntries().forEach((e) => { window.__cls += e.value; })).observe({ type: "layout-shift", buffered: true }); });
    await abrir(page, CATALOGO, { width, height });
    const medir = () => page.evaluate(() => Object.fromEntries([...document.querySelectorAll("main section[id], main article[id], .area__grid, .toque, .buy, footer")].map((e, i) => { let y = 0; for (let x = e; x; x = x.offsetParent) y += x.offsetTop; return [`${e.id || e.className.split(" ")[0]}-${i}`, y]; }))); // o lugar no papel: a entrada por rolagem desloca só o desenho
    const antes = await medir();
    const altura = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < altura; y += Math.round(height * 0.7)) { await page.evaluate((v) => window.scrollTo({ top: v, behavior: "instant" }), y); await page.waitForTimeout(90); }
    await page.waitForLoadState("networkidle");
    await expect(page.locator(".placa")).toHaveCount(1); await expect(page.locator(".mais--lado")).toHaveCount(14);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" })); await page.waitForTimeout(300);
    const depois = await medir();
    const mudou = Object.keys(antes).filter((k) => Math.abs(antes[k] - depois[k]) > 2).map((k) => `${k}: ${antes[k]} → ${depois[k]}`);
    const cls = await page.evaluate(() => window.__cls);
    r(`${Object.keys(antes).length} blocos; mudaram: ${mudou.join(", ") || "nenhum"}; CLS ${cls.toFixed(4)}`);
    expect(mudou).toEqual([]); expect(cls).toBeLessThan(0.02);
  });
}
