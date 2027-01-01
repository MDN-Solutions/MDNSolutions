import AxeBuilder from "@axe-core/playwright";
import { caso, expect, abrir, larguras, semMovimento, textoSumido, VIEWPORTS, PAGINAS, HOME, CATALOGO } from "../helpers.mjs";

const cat = "Acessibilidade e movimento reduzido";
const CELULAR = { width: 390, height: 844 };
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
async function axe(page) {
  const res = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  return [...res.violations.map((v) => `${v.id} (${v.impact}, ${v.nodes.length} nó(s): ${v.nodes.slice(0, 2).map((n) => n.target.join(" ")).join("; ")})`), ...textoSumido(res)];
}

let n = 0;
const proximo = () => `A11Y-${String(++n).padStart(3, "0")}`;
for (const pg of PAGINAS) for (const vp of VIEWPORTS) {
  caso(proximo(), { cat, descricao: `${pg.nome} em ${vp.nome}: sem violações automáticas WCAG 2.2 AA (axe-core)`, proc: `Abrir ${pg.path} em ${vp.nome}, esperar a entrada e rodar o axe-core com as regras WCAG 2.0/2.1/2.2 A e AA`, esperado: "0 violações" }, async ({ page, r }) => {
    await abrir(page, pg.path, vp);
    await page.waitForTimeout(1200);
    const v = await axe(page);
    r(`${v.length} violações${v.length ? ": " + v.join(" | ") : ""}`);
    expect(v).toEqual([]);
  });
}

const estados = [
  ["A11Y-019", "Catálogo com os erros do formulário à mostra", async (page) => { await abrir(page, CATALOGO, CELULAR); await page.locator("#orcamento").scrollIntoViewIfNeeded(); await page.click("#orcamento .quote__submit"); }],
  ["A11Y-020", "Catálogo com a mensagem do pedido pronta", async (page) => { await abrir(page, CATALOGO, CELULAR); await page.fill("#f-nome", "Teste"); await page.selectOption("#f-solucao", { index: 2 }); await page.click("#orcamento .quote__submit"); }],
  ["A11Y-021", "Catálogo com o menu do celular aberto", async (page) => { await abrir(page, CATALOGO, CELULAR); await page.click(".header__menu-button"); }],
  ["A11Y-022", "Página inicial com o menu do celular aberto", async (page) => { await abrir(page, HOME, CELULAR); await page.click(".header__menu-button"); await page.waitForTimeout(500); }],
  ["A11Y-023", "Página 404", async (page) => { await abrir(page, "/nao-existe", CELULAR); }],
  ["A11Y-050", "Página inicial com 'reduzir movimento'", async (page) => { await page.emulateMedia({ reducedMotion: "reduce" }); await abrir(page, HOME, CELULAR); }]
];
for (const [id, nome, preparar] of estados) {
  caso(id, { cat, descricao: `${nome}: sem violações automáticas WCAG 2.2 AA`, proc: `Preparar o estado (${nome.toLowerCase()}) em 390×844 e rodar o axe-core`, esperado: "0 violações" }, async ({ page, r }) => {
    await preparar(page);
    await page.waitForTimeout(400);
    const v = await axe(page);
    r(`${v.length} violações${v.length ? ": " + v.join(" | ") : ""}`);
    expect(v).toEqual([]);
  });
}

for (const [id, pg] of [["A11Y-024", PAGINAS[0]], ["A11Y-025", PAGINAS[1]]]) {
  caso(id, { cat, descricao: `${pg.nome}: um único h1 e títulos sem pular níveis`, proc: "Listar h1–h6 na ordem do documento", esperado: "Exatamente um h1 e nenhum salto maior que um nível (ex.: h2 → h4)" }, async ({ page, r }) => {
    await abrir(page, pg.path, CELULAR);
    const niveis = await page.$$eval("h1, h2, h3, h4, h5, h6", (hs) => hs.map((h) => Number(h.tagName[1])));
    const saltos = niveis.filter((nv, i) => i > 0 && nv > niveis[i - 1] + 1).length;
    r(`${niveis.length} títulos (${niveis.join(",")}); h1: ${niveis.filter((x) => x === 1).length}; saltos: ${saltos}`);
    expect(niveis.filter((x) => x === 1).length).toBe(1);
    expect(saltos).toBe(0);
  });
}

for (const [id, pg] of [["A11Y-026", PAGINAS[0]], ["A11Y-027", PAGINAS[1]]]) {
  caso(id, { cat, descricao: `${pg.nome}: toda imagem tem texto alternativo definido`, proc: "Listar <img> sem atributo alt (decorativas devem ter alt vazio)", esperado: "Nenhuma imagem sem alt; imagens de conteúdo com alt descritivo" }, async ({ page, r }) => {
    await abrir(page, pg.path, CELULAR);
    const res = await page.$$eval("img", (imgs) => ({ total: imgs.length, sem: imgs.filter((i) => !i.hasAttribute("alt")).map((i) => i.getAttribute("src")), vazias: imgs.filter((i) => i.getAttribute("alt") === "").length }));
    r(`${res.total} imagens; sem alt: ${res.sem.join(", ") || "nenhuma"}; decorativas (alt vazio): ${res.vazias}`);
    expect(res.sem).toEqual([]);
  });
}

for (const [id, pg] of [["A11Y-028", PAGINAS[0]], ["A11Y-029", PAGINAS[1]]]) {
  caso(id, { cat, descricao: `${pg.nome} (390px): alvos de toque com pelo menos 24×24 px`, proc: "Medir links, botões e campos visíveis (exceto links dentro de texto corrido)", esperado: "Nenhum alvo menor que 24×24 px (WCAG 2.5.8)" }, async ({ page, r }) => {
    await abrir(page, pg.path, CELULAR);
    const res = await page.evaluate(() => {
      const alvos = [...document.querySelectorAll("a[href], button, input, select, textarea, [tabindex='0']")].filter((el) => {
        const cs = getComputedStyle(el); const b = el.getBoundingClientRect();
        return b.width > 0 && b.height > 0 && cs.visibility !== "hidden" && !el.closest(".sr-only, .visually-hidden") && !(el.tagName === "A" && cs.display === "inline" && el.parentElement.closest("p, li") && el.parentElement.textContent.trim().length > el.textContent.trim().length + 20);
      });
      const medidas = alvos.map((el) => { const b = el.getBoundingClientRect(); return { nome: (el.textContent || el.getAttribute("aria-label") || el.id).replace(/\s+/g, " ").trim().slice(0, 30), w: Math.round(b.width), h: Math.round(b.height) }; });
      return { total: medidas.length, abaixo24: medidas.filter((m) => m.w < 24 || m.h < 24), abaixo44: medidas.filter((m) => m.w < 44 || m.h < 44).length };
    });
    r(`${res.total} alvos; menores que 24 px: ${res.abaixo24.map((m) => `${m.nome} ${m.w}×${m.h}`).join(", ") || "nenhum"}; menores que 44 px (recomendação AAA): ${res.abaixo44}`);
    expect(res.abaixo24).toEqual([]);
  });
}

for (const [id, pg] of [["A11Y-030", PAGINAS[0]], ["A11Y-031", PAGINAS[1]]]) {
  caso(id, { cat, descricao: `${pg.nome}: foco do teclado sempre visível`, proc: "Apertar Tab 25 vezes e, a cada foco, ler outline e box-shadow do elemento focado", esperado: "Todos os elementos focados com indicador visível (outline ou sombra)" }, async ({ page, r }) => {
    await abrir(page, pg.path, { width: 1280, height: 800 });
    const sem = []; let total = 0;
    for (let i = 0; i < 25; i++) {
      await page.keyboard.press("Tab");
      const f = await page.evaluate(() => {
        const el = document.activeElement; if (!el || el === document.body) return null;
        const cs = getComputedStyle(el);
        const visivel = (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== "none";
        return { nome: `${el.tagName.toLowerCase()} "${(el.textContent || el.getAttribute("aria-label") || "").replace(/\s+/g, " ").trim().slice(0, 25)}"`, visivel };
      });
      if (!f) continue; total++;
      if (!f.visivel) sem.push(f.nome);
    }
    r(`${total} focos verificados; sem indicador: ${sem.join(", ") || "nenhum"}`);
    expect(sem).toEqual([]);
  });
}

for (const [id, pg] of [["A11Y-032", PAGINAS[1]], ["A11Y-033", PAGINAS[0]]]) {
  caso(id, { cat, descricao: `${pg.nome}: link 'Pular para o conteúdo' aparece ao receber foco`, proc: "Apertar Tab uma vez e medir o link focado", esperado: "Link dentro da tela, com tamanho visível" }, async ({ page, r }) => {
    await abrir(page, pg.path, CELULAR);
    await page.keyboard.press("Tab");
    const b = await page.evaluate(() => { const x = document.activeElement.getBoundingClientRect(); return { texto: document.activeElement.textContent.trim(), t: Math.round(x.top), l: Math.round(x.left), w: Math.round(x.width), h: Math.round(x.height) }; });
    r(`"${b.texto}" em (${b.l}, ${b.t}) com ${b.w}×${b.h}px`);
    expect(b.texto).toBe("Pular para o conteúdo");
    expect(b.t >= 0 && b.l >= 0 && b.w > 40 && b.h > 20).toBe(true);
  });
}

for (const [id, pg] of [["A11Y-034", PAGINAS[0]], ["A11Y-035", PAGINAS[1]]]) {
  caso(id, { cat, descricao: `${pg.nome} com 'reduzir movimento': sem animações longas ou infinitas`, pre: "Chromium com prefers-reduced-motion: reduce.", proc: "Emular reduzir movimento, abrir, rolar até o meio e contar animações rodando (infinitas ou > 1 s)", esperado: "0 animações longas ou infinitas" }, async ({ page, r }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await abrir(page, pg.path, CELULAR);
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight / 2));
    await page.waitForTimeout(600);
    const qtd = await semMovimento(page);
    r(`animações longas ou infinitas rodando: ${qtd}`);
    expect(qtd).toBe(0);
  });
}

caso("A11Y-036", { cat, descricao: "Página inicial com 'reduzir movimento': todo conteúdo com entrada animada já aparece", pre: "Chromium com prefers-reduced-motion: reduce.", proc: "Emular reduzir movimento, percorrer a página e ler a opacidade de [data-reveal]", esperado: "Todos com opacidade 1" }, async ({ page, r }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await abrir(page, HOME, CELULAR);
  await page.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise((ok) => setTimeout(ok, 40)); } });
  await page.waitForTimeout(400);
  const res = await page.$$eval("[data-reveal]", (els) => ({ total: els.length, apagados: els.filter((e) => Number(getComputedStyle(e).opacity) < 1).length }));
  r(`${res.total} elementos com entrada; com opacidade < 1: ${res.apagados}`);
  expect(res.apagados).toBe(0);
});

caso("A11Y-037", { cat, descricao: "Catálogo com 'reduzir movimento': abertura já visível sem animação", pre: "Chromium com prefers-reduced-motion: reduce.", proc: "Emular reduzir movimento, abrir e ler a opacidade de [data-enter] logo após o carregamento", esperado: "Todos com opacidade 1" }, async ({ page, r }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await abrir(page, CATALOGO, CELULAR);
  const res = await page.$$eval("[data-enter]", (els) => els.map((e) => Number(getComputedStyle(e).opacity)));
  r(`opacidades: ${res.join(", ")}`);
  expect(res.every((o) => o === 1)).toBe(true);
});

for (const [id, pg] of [["A11Y-038", PAGINAS[0]], ["A11Y-039", PAGINAS[1]]]) {
  caso(id, { cat, descricao: `${pg.nome}: idioma da página declarado como pt-BR`, proc: "Ler o atributo lang de <html>", esperado: "lang=pt-BR" }, async ({ page, r }) => {
    await abrir(page, pg.path);
    const lang = await page.getAttribute("html", "lang");
    r(`lang="${lang}"`);
    expect(lang).toBe("pt-BR");
  });
}

for (const [id, pg] of [["A11Y-040", PAGINAS[1]], ["A11Y-041", PAGINAS[0]]]) {
  caso(id, { cat, descricao: `${pg.nome}: links que abrem nova aba avisam isso`, proc: "Ler o texto acessível (inclui .sr-only/.visually-hidden) dos links com target=_blank", esperado: "Todos mencionam 'nova aba'" }, async ({ page, r }) => {
    await abrir(page, pg.path);
    const res = await page.$$eval("a[target='_blank']", (as) => ({ total: as.length, sem: as.filter((a) => !/nova aba/i.test(a.textContent + " " + (a.getAttribute("aria-label") || ""))).map((a) => a.textContent.replace(/\s+/g, " ").trim().slice(0, 40)) }));
    r(`${res.total} links em nova aba; sem aviso: ${res.sem.join(" | ") || "nenhum"}`);
    expect(res.sem).toEqual([]);
  });
}

caso("A11Y-042", { cat, descricao: "Formulário: todo campo tem rótulo ligado e os obrigatórios são marcados", proc: "Para cada campo, achar label[for=id] e ler required", esperado: "5 campos com rótulo; Nome e Solução com required" }, async ({ page, r }) => {
  await abrir(page, CATALOGO, CELULAR);
  const campos = await page.$$eval("#orcamento input, #orcamento select, #orcamento textarea", (els) => els.map((el) => ({ id: el.id, rotulo: document.querySelector(`label[for='${el.id}']`)?.textContent.replace(/\s+/g, " ").trim() || null, req: el.required })));
  r(campos.map((c) => `${c.id}: "${c.rotulo}"${c.req ? " (obrigatório)" : ""}`).join(" | "));
  expect(campos.length).toBe(5);
  expect(campos.every((c) => c.rotulo)).toBe(true);
  expect(campos.filter((c) => c.req).map((c) => c.id)).toEqual(["f-nome", "f-solucao"]);
});

caso("A11Y-043", { cat, descricao: "Formulário: mensagens de erro ligadas aos campos", proc: "Ler aria-describedby de Nome e Solução e conferir os ids", esperado: "f-nome → e-nome e f-solucao → e-solucao" }, async ({ page, r }) => {
  await abrir(page, CATALOGO, CELULAR);
  const res = await page.evaluate(() => ["f-nome", "f-solucao"].map((id) => { const d = document.getElementById(id).getAttribute("aria-describedby"); return `${id}→${d}:${!!document.getElementById(d)}`; }));
  r(res.join(", "));
  expect(res).toEqual(["f-nome→e-nome:true", "f-solucao→e-solucao:true"]);
});

caso("A11Y-044", { cat, descricao: "Formulário: avisos anunciados por região de status", proc: "Ler role e aria-live da área de status", esperado: "role=status e aria-live=polite" }, async ({ page, r }) => {
  await abrir(page, CATALOGO, CELULAR);
  const s = await page.$eval("[data-form-status]", (el) => `${el.getAttribute("role")}/${el.getAttribute("aria-live")}`);
  r(`role/aria-live: ${s}`);
  expect(s).toBe("status/polite");
});

caso("A11Y-045", { cat, descricao: "Botão de rolagem automática informa a ação certa a leitores de tela", proc: "Ler aria-label e aria-pressed antes e depois de ativar", esperado: "'Iniciar a rolagem automática'/false → 'Pausar a rolagem automática'/true" }, async ({ page, r }) => {
  await abrir(page, HOME, { width: 1280, height: 800 });
  const ler = () => page.$eval("button.autoplay", (b) => `${b.getAttribute("aria-label")}/${b.getAttribute("aria-pressed")}`);
  const antes = await ler();
  await page.click("button.autoplay");
  const depois = await ler();
  r(`antes: ${antes}; depois: ${depois}`);
  expect([antes, depois]).toEqual(["Iniciar a rolagem automática/false", "Pausar a rolagem automática/true"]);
});

for (const [id, pg] of [["A11Y-046", PAGINAS[0]], ["A11Y-047", PAGINAS[1]]]) {
  caso(id, { cat, descricao: `${pg.nome}: refluxo em 320 px (equivale a 400% de zoom em 1280 px)`, proc: "Abrir em 320×256 e comparar scrollWidth com clientWidth", esperado: "Sem rolagem lateral (WCAG 1.4.10)" }, async ({ page, r }) => {
    await abrir(page, pg.path, { width: 320, height: 256 });
    const l = await larguras(page);
    r(`scrollWidth ${l.scroll}px, clientWidth ${l.cliente}px`);
    expect(l.scroll).toBeLessThanOrEqual(l.cliente);
  });
}

for (const [id, pg] of [["A11Y-048", PAGINAS[1]], ["A11Y-049", PAGINAS[0]]]) {
  caso(id, { cat, descricao: `${pg.nome}: espaçamento de texto ampliado não quebra o layout`, proc: "Em 390px, aplicar line-height 1.5, letter-spacing 0.12em, word-spacing 0.16em e espaço de parágrafo 2em; medir rolagem lateral e botões com texto cortado", esperado: "Sem rolagem lateral e nenhum botão com texto cortado (WCAG 1.4.12)" }, async ({ page, r }) => {
    await abrir(page, pg.path, CELULAR);
    await page.addStyleTag({ content: "* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; } p { margin-bottom: 2em !important; }" });
    await page.waitForTimeout(300);
    const l = await larguras(page);
    const cortados = await page.$$eval("a.button, button, .svc", (els) => els.filter((e) => e.getBoundingClientRect().width > 0 && e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent.replace(/\s+/g, " ").trim().slice(0, 30)));
    r(`scrollWidth ${l.scroll}/${l.cliente}px; botões com texto cortado: ${cortados.join(" | ") || "nenhum"}`);
    expect(l.scroll).toBeLessThanOrEqual(l.cliente);
    expect(cortados).toEqual([]);
  });
}
