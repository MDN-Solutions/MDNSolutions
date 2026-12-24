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
