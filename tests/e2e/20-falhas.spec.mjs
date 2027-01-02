// Falhas de rede: um arquivo que não chega nunca deixa um botão morto nem perde o que a pessoa escreveu.
import { caso, expect, abrir, lerWhatsApp, CATALOGO, WA_NUMERO } from "../helpers.mjs";

const cat = "Falhas de rede";
const DESKTOP = { width: 1440, height: 900 };
const CELULAR = { width: 390, height: 844 };
const cortar = (page, padrao) => page.route(padrao, (rota) => rota.abort("connectionreset"));

caso("FAL-001", { cat, descricao: "Catálogo sem o script: o formulário sai e diz por onde seguir", pre: "catalogo/assets/js/catalogo.js cortado.", proc: "Abrir o catálogo no celular e no computador e procurar o formulário e o aviso", esperado: "Nenhum campo nem botão de enviar à vista; aviso com o orçamento em etapas, que abre, e o botão do WhatsApp logo acima" }, async ({ page, r }) => {
  await cortar(page, "**/catalogo/assets/js/catalogo.js"); const res = [];
  for (const vp of [CELULAR, DESKTOP]) {
    await abrir(page, CATALOGO, vp); await page.locator("#contato").scrollIntoViewIfNeeded();
    res.push({ campos: await page.locator("#contato :is(input, select, textarea, button[type=submit]):visible").count(), aviso: (await page.locator(".quote__falha").innerText()).replace(/\s+/g, " "), zap: await page.locator("#contato .contact__actions a[href*='wa.me']").isVisible() });
  }
  await page.locator(".quote__falha [data-orcamento]").click(); await expect(page.locator("dialog.orc")).toBeVisible();
  r(`${JSON.stringify(res)}; o assistente abriu`);
  for (const x of res) { expect(x).toMatchObject({ campos: 0, zap: true }); expect(x.aviso).toContain("não carregou"); }
});

caso("FAL-002", { cat, descricao: "Catálogo com o script atrasado: o que foi digitado antes não se perde", pre: "catalogo.js chega 2,5 s depois da página.", proc: "Preencher nome, solução e descrição antes de o script chegar, tentar enviar com Enter e, depois, pelo botão", esperado: "Antes do script nada é enviado; depois, a mensagem sai com tudo o que foi digitado" }, async ({ page, context, r }) => {
  const janelas = []; context.on("page", (p) => janelas.push(p.url()));
  await page.route("**/catalogo/assets/js/catalogo.js", async (rota) => { await new Promise((ok) => setTimeout(ok, 2500)); await rota.continue(); });
  await page.setViewportSize(DESKTOP); await page.goto(CATALOGO, { waitUntil: "commit" }); await page.waitForSelector("#f-descricao");
  const cedo = await page.locator(".quote__submit").isDisabled();
  await page.fill("#f-nome", "Teste QA"); await page.selectOption("#f-solucao", "Landing page"); await page.fill("#f-descricao", "Site & catálogo até março."); await page.locator("#f-nome").press("Enter"); await page.waitForTimeout(300);
  const antes = janelas.length, ficou = new URL(page.url()).pathname;
  await expect(page.locator(".quote__submit")).toBeEnabled({ timeout: 10000 }); await page.locator(".quote__submit").click(); await expect(page.locator("[data-wa-result]")).toBeVisible();
  const w = lerWhatsApp(await page.locator("[data-wa-open]").getAttribute("href"));
  r(`botão travado até o script: ${cedo}; janelas antes: ${antes}; página: ${ficou}; ${w.texto.replace(/\n/g, " / ")}`);
  expect([cedo, antes, ficou, w.numero]).toEqual([true, 0, CATALOGO, WA_NUMERO]); for (const parte of ["Nome: Teste QA", "Solução desejada: Landing page", "Descrição: Site & catálogo até março."]) expect(w.texto).toContain(parte);
});

caso("FAL-003", { cat, descricao: "Simulações sem o módulo: avisam, sem botão morto", pre: "nfc.js e caixa.js cortados; depois, só o GSAP cortado.", proc: "Chegar à placa NFC e tocar em 'Testar com valores de exemplo'; procurar botões sem efeito e ler os avisos", esperado: "Placa: o aviso entra no lugar dos botões. Caixa: o aviso aparece ao lado do botão. As duas seções continuam com o texto e a captura" }, async ({ page, r }) => {
  const res = [];
  for (const caminho of ["**/assets/premium/{nfc,caixa}.js", "**/assets/vendor/gsap.min.js"]) {
    await cortar(page, caminho); await abrir(page, CATALOGO, DESKTOP);
    await page.locator(".toque").scrollIntoViewIfNeeded(); await expect(page.locator(".toque__estado")).toContainText("não carregou", { timeout: 10000 });
    const botoes = await page.locator(".toque button:visible").count();
    await page.locator("[data-caixa]").scrollIntoViewIfNeeded(); await page.locator("[data-caixa]").click(); await page.waitForTimeout(900);
    const caixa = await page.evaluate(() => ({ aviso: document.querySelector(".aviso-falha")?.textContent || "", papel: document.querySelector(".aviso-falha")?.getAttribute("role") || "", abriu: !!document.querySelector(".caixa"), captura: !!document.querySelector(".flow__figura img") }));
    res.push({ caminho, botoes, ...caixa }); await page.unrouteAll({ behavior: "ignoreErrors" });
  }
  r(JSON.stringify(res));
  expect(res[0]).toMatchObject({ botoes: 0, papel: "status", abriu: false, captura: true }); expect(res[0].aviso).toContain("não carregou");
  expect(res[1]).toMatchObject({ botoes: 0, abriu: true }); // o caixa funciona sem animação; a placa depende do GSAP e avisa
});

caso("FAL-004", { cat, descricao: "Comparação com projeto real: o lado escolhido não volta sozinho para o meio", proc: "Com menos da metade do quadro na tela, tocar em 'O seu teste'; trazer o quadro inteiro para a tela e esperar. Repetir arrastando", esperado: "O corte continua onde a pessoa deixou; sem mexer, a chegada o leva ao meio (50%)" }, async ({ page, r }) => {
  const corte = () => page.evaluate(() => parseFloat(document.querySelector("[data-cotejo-quadro]").style.getPropertyValue("--corte"))), visto = [];
  for (const acao of ["nenhuma", "botão", "arrastar"]) {
    await abrir(page, "/demonstracoes/", DESKTOP); await page.waitForSelector("[data-bancada][data-pronta]");
    // só a ponta de cima do quadro: a demonstração da chegada ainda não começou
    await page.evaluate(() => { const q = document.querySelector("[data-cotejo-quadro]"); window.scrollTo({ top: q.getBoundingClientRect().top + scrollY - innerHeight + q.offsetHeight * 0.3, behavior: "instant" }); }); await page.waitForSelector("[data-cotejo-teste] .ex"); await page.waitForTimeout(400);
    if (acao === "botão") await page.evaluate(() => document.querySelector('[data-cotejo-ir="100"]').click());
    if (acao === "arrastar") { const q = await page.locator("[data-cotejo-quadro]").boundingBox(); await page.mouse.move(q.x + q.width * 0.5, q.y + 60); await page.mouse.down(); await page.mouse.move(q.x + q.width * 0.8, q.y + 60, { steps: 4 }); await page.mouse.up(); }
    await page.evaluate(() => document.querySelector("[data-cotejo-quadro]").scrollIntoView({ block: "center", behavior: "instant" })); await page.waitForTimeout(700); visto.push([acao, Math.round(await corte())]);
  }
  r(visto.map(([a, c]) => `${a}: ${c}%`).join("; ")); expect(visto).toEqual([["nenhuma", 50], ["botão", 100], ["arrastar", 80]]);
});

caso("FAL-005", { cat, descricao: "Comparação com projeto real: um aviso atrasado da chegada não desfaz a escolha", proc: "Segurar o aviso do navegador de que o quadro chegou à tela, tocar em 'O seu teste' e só então entregar o aviso, como acontece num aparelho lento; repetir sem tocar", esperado: "Com o toque, o corte fica em 100%; sem ele, a chegada o leva ao meio (50%)" }, async ({ page, r }) => {
  // disconnect() não cancela um aviso que já está na fila: se um quadro demorado cai entre apertar e soltar o botão, ele chega depois do clique
  await page.addInitScript(() => { const IO = window.IntersectionObserver; window.IntersectionObserver = class extends IO { constructor(f, o) { const chegada = !!o && o.threshold === 0.45; super(chegada ? () => {} : f, o); if (chegada) window.avisar = () => f([{ isIntersecting: true }], this); } }; });
  const visto = [];
  for (const toca of [false, true]) {
    await abrir(page, "/demonstracoes/", DESKTOP); await page.waitForSelector("[data-bancada][data-pronta]");
    await page.evaluate(() => document.querySelector("[data-cotejo-quadro]").scrollIntoView({ block: "center", behavior: "instant" })); await page.waitForSelector("[data-cotejo-teste] .ex");
    if (toca) await page.locator('[data-cotejo-ir="100"]').click();
    visto.push(await page.evaluate(() => { window.avisar(); return parseFloat(document.querySelector("[data-cotejo-quadro]").style.getPropertyValue("--corte")); }));
  }
  r(`sem tocar: ${visto[0]}%; depois de tocar: ${visto[1]}%`); expect(visto).toEqual([50, 100]);
});
