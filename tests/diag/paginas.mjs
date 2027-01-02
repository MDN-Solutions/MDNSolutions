// Diagnóstico temporário: em que lugar de que página o WebKit anda sozinho com a rolagem quando a pessoa toca na tela?
import { webkit } from "playwright";
const BASE = "http://127.0.0.1:4173", PAR = +process.env.PAR || 3, VARIANTES = (process.env.VARIANTES || "final,sem-a-regra,ancora-desligada").split(",");
const ROTAS = (process.env.ROTAS || "/,/catalogo/,/demonstracoes/,/duvidas/,/orcamento/,/criacao-de-sites-olinda-recife/,/privacidade/").split(",");
const TELAS = { computador: { viewport: { width: 1440, height: 900 } }, celular: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 } };
const CSS = { "final": "", "sem-a-regra": ".split-line-mask,[data-reveal],[data-enter]{overflow-anchor:auto !important}", "ancora-desligada": "html{overflow-anchor:none !important}" };
const b = await webkit.launch(); console.log("WebKit", b.version());
async function uma(variante, tela, rota) {
  const ctx = await b.newContext({ locale: "pt-BR", ...TELAS[tela] }); await ctx.route((u) => /^https?:$/.test(u.protocol) && u.hostname !== "127.0.0.1", (r) => r.abort());
  await ctx.addInitScript(() => { for (const t of ["click", "auxclick", "dragstart"]) addEventListener(t, (e) => { e.preventDefault(); e.stopImmediatePropagation(); }, true); });
  const page = await ctx.newPage(); page.setDefaultTimeout(25000); const saltos = [], outros = []; let passos = 0;
  try {
    await page.goto(BASE + rota); await page.waitForTimeout(rota === "/" ? 2500 : 1200);
    if (CSS[variante]) await page.addStyleTag({ content: CSS[variante] });
    const parado = () => page.evaluate(() => new Promise((ok) => { let y = window.scrollY, n = 0, total = 0; const olha = () => { if (Math.abs(window.scrollY - y) < 0.5) n++; else { n = 0; y = window.scrollY; } if (n > 8 || ++total > 240) ok(window.scrollY); else requestAnimationFrame(olha); }; requestAnimationFrame(olha); }));
    const { width: L, height: A } = TELAS[tela].viewport, passo = Math.round(A * 0.45); let fim = false;
    for (let y = passo; !fim && passos < 90; y += passo) {
      if (tela === "computador") { await page.mouse.move(L / 2, A / 2); await page.mouse.wheel(0, passo); } else await page.evaluate((v) => window.scrollTo({ top: v, behavior: "instant" }), y);
      await page.waitForTimeout([60, 350, 900][passos % 3]); await parado(); passos++;
      const s0 = await page.evaluate(() => [window.scrollY, document.documentElement.scrollHeight]);
      if (tela === "computador") await page.mouse.down(); else await page.touchscreen.tap(L / 2, A / 2);
      await page.waitForTimeout(90); const s1 = await page.evaluate(() => [window.scrollY, document.documentElement.scrollHeight]);
      if (tela === "computador") { await page.mouse.up(); }
      await page.waitForTimeout(250);
      const s2 = await page.evaluate(async () => { const a = window.scrollY, m = document.querySelector("main") || document.body; m.style.paddingBottom = m.style.paddingBottom === "1px" ? "2px" : "1px"; document.body.getBoundingClientRect(); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); return [a, window.scrollY, document.documentElement.scrollHeight]; });
      const onde = async () => page.evaluate(() => { const s = [...document.querySelectorAll("main section, main > *, header, footer")].filter((e) => { const r = e.getBoundingClientRect(); return r.top <= innerHeight / 2 && r.bottom >= innerHeight / 2 && r.height > 40; }).pop(); return s ? `${s.tagName.toLowerCase()}#${s.id || ""}.${String(s.className).split(" ")[0]}` : "?"; });
      const toque = s1[0] - s0[0], solto = s2[0] - s1[0], refluxo = s2[1] - s2[0];
      if (Math.abs(toque) > 1) saltos.push(`${Math.round(toque)}px em ${Math.round(s0[0])} (${await onde()})`);
      if (Math.abs(solto) > 1 || Math.abs(refluxo) > 1) outros.push(`${Math.round(solto)}/${Math.round(refluxo)}px em ${Math.round(s1[0])} (${await onde()})`);
      fim = s2[1] + A >= s2[2] - 4;
    }
  } catch (e) { outros.push("ERRO " + e.message.split("\n")[0]); } finally { await ctx.close(); }
  return { variante, tela, rota, passos, saltos, outros };
}
const fila = []; for (const r of ROTAS) for (const t of Object.keys(TELAS)) for (const v of VARIANTES) fila.push([v, t, r]);
const res = []; await Promise.all(Array.from({ length: PAR }, async () => { while (fila.length) { const f = fila.shift(), r = await uma(...f); res.push(r); console.log(`PAGINA ${r.rota} ${r.tela} ${r.variante}: ${r.passos} toques, ${r.saltos.length} com a página andando no toque${r.saltos.length ? " → " + r.saltos.slice(0, 8).join("; ") : ""}${r.outros.length ? ` | fora do toque ${r.outros.length}: ${r.outros.slice(0, 5).join("; ")}` : ""}`); } }));
for (const v of VARIANTES) { const d = res.filter((r) => r.variante === v); console.log(`TOTAL ${v}: ${d.reduce((s, r) => s + r.passos, 0)} toques, ${d.reduce((s, r) => s + r.saltos.length, 0)} com a página andando no toque, ${d.reduce((s, r) => s + r.outros.length, 0)} fora do toque`); }
await b.close(); process.exit(0);
