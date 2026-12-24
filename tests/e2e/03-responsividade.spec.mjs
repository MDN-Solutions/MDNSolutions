import { caso, expect, abrir, larguras, conteudoCortado, VIEWPORTS, PAGINAS, CATALOGO, HOME } from "../helpers.mjs";

const cat = "Responsividade";
let n = 0;
const proximo = () => `RESP-${String(++n).padStart(3, "0")}`;

// A. Sem rolagem lateral (9 tamanhos × 2 páginas)
for (const pg of PAGINAS) for (const vp of VIEWPORTS) {
  caso(proximo(), { cat, descricao: `${pg.nome} em ${vp.nome}: sem rolagem lateral`, proc: `Abrir ${pg.path} em ${vp.nome} e comparar scrollWidth com clientWidth`, esperado: "scrollWidth ≤ clientWidth" }, async ({ page, r }) => {
    await abrir(page, pg.path, vp);
    await page.waitForTimeout(400);
    const l = await larguras(page);
    r(`scrollWidth ${l.scroll}px, clientWidth ${l.cliente}px`);
    expect(l.scroll).toBeLessThanOrEqual(l.cliente);
  });
}

// B. Nenhum conteúdo cortado nas laterais, da primeira à última tela (9 × 2)
async function nadaCortado(page, pg, vp, r) {
  await abrir(page, pg.path, vp);
  const altura = await page.evaluate(() => document.documentElement.scrollHeight);
  const cortados = new Set();
  let telas = 0;
  for (let y = 0; y < altura; y += Math.round(vp.height * 0.9)) {
    await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y);
    await page.waitForTimeout(140);
    // .flow--shot: a tela do MDN Flow sangra pela borda de propósito ("o palco corta o que sobra", css/scenes/flow.css)
    for (const item of await conteudoCortado(page, { soNaTela: true, permitidos: [".flow--shot"] })) cortados.add(item);
    telas++;
  }
  r(`${telas} telas verificadas (altura ${altura}px); cortados: ${[...cortados].slice(0, 6).join(" | ") || "nenhum"}`);
  expect([...cortados]).toEqual([]);
}
for (const pg of PAGINAS) for (const vp of VIEWPORTS) {
  caso(proximo(), { cat, descricao: `${pg.nome} em ${vp.nome}: nenhum texto, imagem ou botão passa das bordas da tela`, proc: `Percorrer ${pg.path} de cima a baixo, uma tela por vez, procurando elementos com conteúdo além das bordas da tela (inclusive o que um overflow: hidden esconderia; exceto carrossel com rolagem própria, faixa animada de logos, trilho horizontal movido pela rolagem e a tela do MDN Flow, que sangra pela borda de propósito)`, esperado: "Nenhum elemento cortado em nenhuma posição da rolagem" }, async ({ page, r }) => {
    await nadaCortado(page, pg, vp, r);
  });
}

// C. Primeira tela com título e uma ação (9 × 2)
for (const pg of PAGINAS) for (const vp of VIEWPORTS) {
  caso(proximo(), { cat, descricao: `${pg.nome} em ${vp.nome}: a primeira tela mostra o título e um botão de ação`, proc: `Abrir ${pg.path} em ${vp.nome}, esperar a entrada e medir o h1 e os botões dentro da primeira tela`, esperado: "h1 inteiro na tela e ao menos um botão principal visível sem rolar" }, async ({ page, r }) => {
    await abrir(page, pg.path, vp);
    await page.waitForTimeout(1400);
    const res = await page.evaluate(() => {
      const h1 = document.querySelector("h1").getBoundingClientRect();
      const botoes = [...document.querySelectorAll("main a.button, main .button, .header__cta, .site-nav__cta")]
        .filter((b) => { const x = b.getBoundingClientRect(); const cs = getComputedStyle(b); return x.height > 0 && x.top >= 0 && x.bottom <= innerHeight && cs.visibility !== "hidden" && Number(cs.opacity) > 0.5; })
        .map((b) => b.textContent.replace(/\s+/g, " ").trim());
      return { h1: [Math.round(h1.top), Math.round(h1.bottom)], altura: innerHeight, botoes };
    });
    r(`h1 de ${res.h1[0]} a ${res.h1[1]}px (tela ${res.altura}px); botões visíveis: ${res.botoes.slice(0, 3).join(" | ") || "nenhum"}`);
    expect(res.h1[0]).toBeGreaterThanOrEqual(0);
    expect(res.h1[1]).toBeLessThanOrEqual(res.altura);
    expect(res.botoes.length).toBeGreaterThan(0);
  });
}

// D. Casos específicos
caso("RESP-055", { cat, descricao: "Catálogo (celular): os três modelos NFC ficam acessíveis no carrossel", proc: "Em 390×844, rolar o carrossel de modelos até o fim", esperado: "Carrossel com rolagem horizontal própria e o 3º modelo (Instagram) visível no fim" }, async ({ page, r }) => {
  await abrir(page, CATALOGO, { width: 390, height: 844 });
  const lista = page.locator(".models");
  await lista.scrollIntoViewIfNeeded();
  const info = await lista.evaluate((el) => { el.scrollTo({ left: el.scrollWidth, behavior: "instant" }); return { sw: el.scrollWidth, cw: el.clientWidth, snap: getComputedStyle(el).scrollSnapType }; });
  await page.waitForTimeout(300);
  const ultimo = await page.locator(".models li").nth(2).evaluate((li) => { const b = li.getBoundingClientRect(); return { esq: Math.round(b.left), dir: Math.round(b.right), vw: innerWidth }; });
  r(`scrollWidth ${info.sw} > clientWidth ${info.cw}, scroll-snap "${info.snap}"; 3º modelo de ${ultimo.esq} a ${ultimo.dir}px (tela ${ultimo.vw}px)`);
  expect(info.sw).toBeGreaterThan(info.cw);
  expect(ultimo.esq).toBeGreaterThanOrEqual(0);
  expect(ultimo.dir).toBeLessThanOrEqual(ultimo.vw);
});

caso("RESP-056", { cat, descricao: "Catálogo (computador): os três modelos NFC aparecem lado a lado", proc: "Em 1440×900, medir a posição dos três cartões", esperado: "Mesmo topo para os três e nenhum fora da tela" }, async ({ page, r }) => {
  await abrir(page, CATALOGO, { width: 1440, height: 900 });
  const caixas = await page.locator(".models li").evaluateAll((lis) => lis.map((li) => { const b = li.getBoundingClientRect(); return [Math.round(b.top + scrollY), Math.round(b.left), Math.round(b.right)]; }));
  r(`cartões (topo, esquerda, direita): ${caixas.map((c) => c.join("/")).join(" | ")}`);
  expect(new Set(caixas.map((c) => c[0])).size).toBe(1);
  expect(caixas.every((c) => c[2] <= 1440)).toBe(true);
});

for (const [id, vp, colunas] of [["RESP-057", { width: 360, height: 800 }, 1], ["RESP-058", { width: 768, height: 1024 }, 2]]) {
  caso(id, { cat, descricao: `Catálogo em ${vp.width}px: formulário de orçamento em ${colunas} coluna(s)`, proc: `Em ${vp.width}×${vp.height}, comparar a posição dos campos Nome e Solução`, esperado: colunas === 1 ? "Solução abaixo de Nome" : "Nome e Solução na mesma linha" }, async ({ page, r }) => {
    await abrir(page, CATALOGO, vp);
    const [nome, sol] = await Promise.all(["#f-nome", "#f-solucao"].map((s) => page.locator(s).boundingBox()));
    r(`Nome em y=${Math.round(nome.y)}, Solução em y=${Math.round(sol.y)}; larguras ${Math.round(nome.width)} e ${Math.round(sol.width)}px`);
    if (colunas === 1) expect(sol.y).toBeGreaterThan(nome.y + nome.height); else expect(Math.abs(sol.y - nome.y)).toBeLessThan(2);
  });
}

for (const [id, pg] of [["RESP-059", PAGINAS[0]], ["RESP-060", PAGINAS[1]]]) {
  caso(id, { cat, descricao: `${pg.nome} (390px): nenhuma imagem distorcida`, proc: "Percorrer a página para carregar as imagens e comparar a proporção da caixa de layout (sem as inclinações 3D decorativas) com a do arquivo, quando object-fit é fill", esperado: "Diferença de proporção abaixo de 3% em todas as imagens esticáveis" }, async ({ page, r }) => {
    await abrir(page, pg.path, { width: 390, height: 844 });
    await page.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += 700) { window.scrollTo(0, y); await new Promise((ok) => setTimeout(ok, 60)); } });
    await page.waitForTimeout(500);
    const res = await page.evaluate(() => [...document.images].filter((img) => img.complete && img.naturalWidth && img.getBoundingClientRect().width > 0).map((img) => {
      const fit = getComputedStyle(img).objectFit; // caixa de layout (sem transformações 3D de propósito)
      const dif = Math.abs(img.offsetWidth / img.offsetHeight - img.naturalWidth / img.naturalHeight) / (img.naturalWidth / img.naturalHeight);
      return { src: img.currentSrc.split("/").pop(), fit, dif };
    }));
    const esticadas = res.filter((i) => (i.fit === "fill" || i.fit === "") && i.dif > 0.03);
    r(`${res.length} imagens medidas; distorcidas: ${esticadas.map((i) => `${i.src} (${(i.dif * 100).toFixed(1)}%)`).join(", ") || "nenhuma"}`);
    expect(esticadas).toEqual([]);
  });
}

for (const [id, pg, minimo] of [["RESP-061", PAGINAS[0], 12], ["RESP-062", PAGINAS[1], 14]]) {
  caso(id, { cat, descricao: `${pg.nome} (360px): texto visível com pelo menos ${minimo}px`, proc: "Listar o tamanho de fonte de todo texto visível", esperado: `Nenhum texto menor que ${minimo}px` }, async ({ page, r }) => {
    await abrir(page, pg.path, { width: 360, height: 800 });
    const res = await page.evaluate(() => {
      const pequenos = new Map(); let menor = 99;
      for (const el of document.body.querySelectorAll("*")) {
        if (el.closest("[aria-hidden='true'], .sr-only, .visually-hidden, svg, script, style")) continue;
        if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
        const cs = getComputedStyle(el); if (cs.display === "none" || cs.visibility === "hidden") continue;
        const fs = parseFloat(cs.fontSize); menor = Math.min(menor, fs);
        if (fs < 14) pequenos.set(`${el.tagName.toLowerCase()}.${[...el.classList][0] || ""} ${fs}px`, true);
      }
      return { menor, pequenos: [...pequenos.keys()] };
    });
    r(`menor fonte ${res.menor}px; abaixo de 14px: ${res.pequenos.slice(0, 8).join(", ") || "nenhum"}`);
    expect(res.menor).toBeGreaterThanOrEqual(minimo);
  });
}

// Celular de 320 px: aparelho pequeno ou com o zoom do sistema ligado
for (const [id, pg] of [["RESP-063", PAGINAS[0]], ["RESP-064", PAGINAS[1]]]) {
  caso(id, { cat, descricao: `${pg.nome} em 320×568: nenhum texto, imagem ou botão passa das bordas da tela`, proc: `Percorrer ${pg.path} de cima a baixo em 320×568, uma tela por vez, procurando conteúdo além das bordas`, esperado: "Nenhum elemento de conteúdo com mais de 1px fora da tela" }, async ({ page, r }) => {
    await nadaCortado(page, pg, { width: 320, height: 568 }, r);
  });
}
