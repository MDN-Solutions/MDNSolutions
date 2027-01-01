// Ideia compartilhada: o link (o que leva, o que recusa, como volta) e a continuação do pedido; personalização com contraste
// conferido; logo local; apresentação; comparação com projetos reais; passo a passo.
import AxeBuilder from "@axe-core/playwright";
import { createHash } from "node:crypto";
import { deflateSync } from "node:zlib";
import { caso, expect, test, abrir, larguras, lerWhatsApp, textoSumido, WA_NUMERO } from "../helpers.mjs";
import { CORES, RAMOS } from "../../demonstracoes/assets/js/dados.js";
import { PADRAO, escrever, ler, nomeDeLink, validar, validarCor } from "../../demonstracoes/assets/js/ideia.js";
import { contraste, leitura, paleta } from "../../demonstracoes/assets/js/visual.js";
import { matriz } from "../../demonstracoes/assets/js/qr.js";

const DEMO = "/demonstracoes/", DESKTOP = { width: 1440, height: 900 }, CELULAR = { width: 390, height: 844 };
const pronta = (page) => page.waitForSelector("[data-bancada][data-pronta]");
const bancada = async (page, vp = DESKTOP, hash = "", estado = null) => {
  if (estado) await page.addInitScript((e) => { if (!sessionStorage.getItem("mdn-demo")) sessionStorage.setItem("mdn-demo", JSON.stringify(e)); }, estado);
  await abrir(page, DEMO + hash, vp); await pronta(page);
};
const marcar = (page, seletor) => page.locator(seletor).evaluate((el) => el.click());
const partilhar = async (page) => { await page.locator(".saida [data-compartilhar]").click(); await page.waitForSelector("dialog.partilha[open]"); return page.inputValue(".partilha__link"); };
const naTela = (page) => page.evaluate(() => { const e = document.querySelector("[data-rolo] > .ex"); return { exemplo: document.querySelector(".aba[aria-selected=true]").dataset.exemplo, ramo: document.querySelector("input[name=ramo]:checked").value, nome: document.querySelector("#nome-negocio").value, ...e.dataset, cor: e.style.getPropertyValue("--cor") }; });
const faixa = (page) => page.evaluate(() => { const c = document.querySelector("[data-chegada]"); return c.hidden ? "" : c.innerText.replace(/\n+/g, " / "); });
const sessao = (page) => page.evaluate(() => ({ ...sessionStorage }));
const outraPessoa = async (browser, page, link, vp = DESKTOP) => { const ctx = await browser.newContext({ viewport: vp, locale: "pt-BR" }), p = await ctx.newPage(), erros = []; p.on("pageerror", (e) => erros.push(e.message)); await p.goto(link); await pronta(p); return { ctx, p, erros }; };
const sorte = (s) => () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };

/* ==================== O link ==================== */
const link = "Ideia compartilhada";

caso("IDE-001", { cat: link, descricao: "Ida e volta: o link devolve exatamente as escolhas", proc: "Escrever e ler 400 ideias sorteadas, com e sem nome e pedido", esperado: "Tudo igual, até 420 caracteres, sem nada além de ids, cor e nome" }, async ({ r }) => {
  const s = sorte(11), um = (l) => l[Math.floor(s() * l.length)], ruins = []; let maior = 0;
  for (let i = 0; i < 400; i += 1) {
    const ideia = validar({ ramo: um(Object.keys(RAMOS)), exemplo: um(["site", "catalogo", "agenda", "painel"]), tema: um(["claro", "tom", "escuro"]), layout: um(["letreiro", "vitrine", "cartaz"]), capa: um(["objeto", "trama", "lisa"]), letra: um(["", "moderna", "classica", "geometrica"]), cantos: um(["", "retos", "suaves", "redondos"]), marca: um(["nome", "simbolo"]), cor: um(["", "azul", "ambar", `#${Math.floor(s() * 0xffffff).toString(16).padStart(6, "0")}`]), fora: um([[], ["site.galeria"], ["site.galeria", "agenda.quem", "painel.caixa"]]) });
    const nome = um(["", "Salão da Praia", "D'Ávila & Filhos (centro)", "Ótica São João!", "100% Nita."]), pedido = um([null, { itens: ["site", "agenda", "whatsapp"], quero: ["achar"], hoje: ["redes", "papel"], prazo: "semanas" }, { itens: [], quero: ["horarios"], hoje: [], prazo: "" }]);
    const h = escrever(ideia, { nome, pedido }), v = ler(h); maior = Math.max(maior, h.length);
    if (JSON.stringify(v.ideia) !== JSON.stringify({ ...ideia, nome }) || JSON.stringify(v.pedido) !== JSON.stringify(pedido && { itens: pedido.itens, quero: pedido.quero, hoje: pedido.hoje, prazo: pedido.prazo }) || v.trocados.length || !/^#[\w=&%,.-]+$/.test(h)) ruins.push(h);
  }
  r(`400 ideias; diferentes: ${ruins.length}; maior link: ${maior}; mínimo: ${escrever(PADRAO)}`); expect(ruins).toEqual([]); expect(maior).toBeLessThan(420);
});

caso("IDE-002", { cat: link, descricao: "O que não existe nas listas vira o padrão, sem erro", proc: "Ler links com versão errada, cortados, gigantes, com HTML, com nomes do protótipo e com valores trocados", esperado: "Nunca um valor de fora das listas; o que foi trocado fica anotado" }, async ({ r }) => {
  const casos = ["#ideia=1&r=constructor&l=__proto__&t=toString", "#ideia=1&r=pet&c=javascript:alert(1)&f=%3Cb%3E", "#ideia=1&x=site.galeria,<b>,a.b,site.__proto__,constructor.x", "#ideia=1&r=pet&l=carta", "#ideia=1&n=%E0%A4%A&r=%", "#ideia=1&r=pet&r=loja&zz=1", "#ideia=1&e=site&m=logo"];
  const listas = { ramo: Object.keys(RAMOS), exemplo: ["site", "catalogo", "agenda", "painel"], tema: ["claro", "tom", "escuro"], layout: ["letreiro", "vitrine", "cartaz"], letra: ["", "moderna", "classica", "geometrica"], marca: ["nome", "simbolo"] }, ruins = [];
  const lidos = casos.map((h) => { const v = ler(h); for (const [k, l] of Object.entries(listas)) if (!l.includes(v.ideia[k])) ruins.push(`${h}: ${k}=${v.ideia[k]}`); if (v.ideia.cor && !CORES[v.ideia.cor] && !/^#[0-9a-f]{6}$/.test(v.ideia.cor)) ruins.push(`${h}: cor`); return `${v.trocados.join("+") || "nada"} trocado`; });
  const nulos = ["", "#agenda", "#ideia", "#comparar"].map(ler), erros = ["#ideia=", "#ideia=2&r=pet", `#ideia=1&n=${"A".repeat(3000)}`].map((h) => ler(h).erro);
  r(`${lidos.join(" | ")}; erros: ${erros}; partes: ${ler(casos[2]).ideia.fora}`);
  expect(ruins).toEqual([]); expect(nulos).toEqual([null, null, null, null]); expect(erros).toEqual(["versao", "versao", "grande"]); expect(ler(casos[2]).ideia.fora).toEqual(["site.galeria"]); expect(ler(casos[3]).trocados).toEqual(["layout"]);
  [null, 3, "x", [], { ramo: { a: 1 }, nome: 5, cor: ["#fff"], fora: "abc" }].forEach((lixo) => expect(validar(lixo)).toEqual(PADRAO));
});

caso("IDE-003", { cat: link, descricao: "Nome no link: só passa o que parece nome", proc: "Passar nomes comuns, código, telefone, e-mail, endereço e caracteres que invertem o texto", esperado: "Nomes iguais; o resto não entra" }, async ({ r }) => {
  const bons = ["Salão da Praia", "Barbearia 1922", "D'Ávila", "Café ☕ da Ana", "Loja (centro)", "24 Horas", "Dona Zefa – Doces", "Nº 1", "Dr. João", "S.O.S. Pet"], maus = ["<img src=x onerror=f()>", "Pix 81 99999-9999", "a@b.co", "golpe.com", "ganhe.vip", "www.golpe", "https://x", "{{7*7}}", "\uFFFD"];
  const lidos = maus.map(nomeDeLink); r(`${bons.map(nomeDeLink)} | recusados: ${lidos.filter((x) => x === "").length}/${maus.length}; com inversor: "${nomeDeLink("Nita\u202E moc")}"`);
  expect(bons.map(nomeDeLink)).toEqual(bons); expect(lidos).toEqual(maus.map(() => "")); expect(nomeDeLink("Nita\u202E\u0000 Modas")).toBe("Nita Modas"); expect(nomeDeLink("x".repeat(80))).toHaveLength(26);
});

caso("IDE-004", { cat: link, descricao: "Quem abre o link vê a mesma demonstração", proc: "Montar três ideias diferentes, copiar o link de cada uma e abrir em outra sessão", esperado: "Exemplo, ramo, cor, fundo, letra, cantos, composição, capa, marca e partes iguais; sem o nome, porque a caixa não foi marcada" }, async ({ page, browser, r }) => {
  await bancada(page); const vistos = [];
  for (const [nome, ajustes, aba] of [["Patas", ["ramo][value=pet", "layout][value=vitrine", "tema][value=tom", "cantos][value=redondos", "marca][value=simbolo"], "site"], ["Sabor", ["ramo][value=comida", "cor][value=verde", "tema][value=escuro", "letra][value=classica"], "catalogo"], ["Zé", ["ramo][value=servicos", "layout][value=cartaz", "capa][value=trama", "letra][value=moderna"], "agenda"]]) {
    await page.locator("#aba-site").click(); await page.fill("#nome-negocio", nome); for (const a of ajustes) await marcar(page, `input[name=${a}]`);
    if (aba !== "site") { await page.locator(`#aba-${aba}`).click(); await page.waitForSelector({ catalogo: "[data-rolo] .ex-loja", agenda: "[data-rolo] .ex-agenda" }[aba]); }
    const url = await partilhar(page), meu = await naTela(page); await page.keyboard.press("Escape"); const o = await outraPessoa(browser, page, url), dele = await naTela(o.p); await o.ctx.close();
    vistos.push(url.split("#")[1]); expect(dele).toEqual({ ...meu, nome: "" }); expect(o.erros).toEqual([]);
  }
  r(vistos.join(" | "));
});

for (const [id, vp] of [["IDE-005", DESKTOP], ["IDE-006", CELULAR]]) {
  caso(id, { cat: link, descricao: `Montar, compartilhar e outra pessoa continuar o pedido (${vp.width}px)`, proc: "Personalizar, responder parte do orçamento, compartilhar com o nome; em outra sessão abrir o link, tocar em 'Continuar o pedido' e ler a mensagem", esperado: "O orçamento abre na etapa seguinte, com tudo o que foi marcado, o que foi testado e o link que abre igual" }, async ({ page, browser, r }) => {
    await bancada(page, vp); await page.fill("#nome-negocio", "Patas & Cia"); await marcar(page, "input[name=ramo][value=pet]"); await marcar(page, "input[name=layout][value=vitrine]");
    await page.locator(".saida [data-orcamento]").click(); await page.waitForSelector("dialog.orc[open]"); await marcar(page, "[name=orc-hoje][value=redes]"); await page.locator(".orc__pe .orc__botao").click(); await marcar(page, "[name=orc-quero][value=horarios]"); await page.locator(".orc__pe .orc__botao").click(); await marcar(page, "[name=orc-solucao][value=nfc]"); await page.keyboard.press("Escape");
    await expect(page.locator(".saida [data-orcamento]")).toHaveText("Continuar o pedido"); await partilhar(page); await page.locator(".partilha__nome input").check(); const url = await page.inputValue(".partilha__link");
    const { ctx, p, erros } = await outraPessoa(browser, page, url, vp); const aviso = await faixa(p);
    await p.locator(".chegada [data-orcamento]").click(); await p.waitForSelector("dialog.orc[open]"); const onde = await p.locator(".orc__conta").textContent(), nota = await p.locator(".orc__retomada").textContent();
    await p.locator(".orc__passos button").last().click(); const texto = await p.inputValue(".orc__papel"), w = lerWhatsApp(await p.locator("[data-orc-abrir]").getAttribute("href")), abre = texto.match(/Para abrir igual: (\S+)/)[1];
    await p.locator(".orc__passos button").nth(2).click(); const marcados = await p.$$eval("[name=orc-solucao]:checked", (l) => l.map((x) => x.value)); await p.goto("about:blank"); await p.goto(abre); await pronta(p); const igual = await naTela(p); await ctx.close();
    r(`${aviso} | ${onde}: ${nota} | ${texto.replace(/\n+/g, " / ")}`);
    expect(aviso).toContain("4 soluções já marcadas"); expect(aviso).toContain("Continuar o pedido"); expect(onde).toBe("Etapa 4 de 5"); expect(marcados.sort()).toEqual(["agenda", "nfc", "site", "whatsapp"]);
    for (const parte of ["Meu negócio: pet shop", "Hoje: só no Instagram ou WhatsApp", "Quero: organizar horários", "- Placa NFC", "- Nome do negócio: Patas & Cia", "- Composição: vitrine, com objeto na capa"]) expect(texto).toContain(parte);
    expect(w).toEqual({ host: "wa.me", numero: WA_NUMERO, texto }); expect(abre).not.toContain("Patas"); expect(igual).toMatchObject({ ramo: "pet", layout: "vitrine" }); expect(erros).toEqual([]);
  });
}

caso("IDE-007", { cat: link, descricao: "Só vai no link o que a pessoa vê que vai", proc: "Com nome, logo, pedido no catálogo e texto no orçamento, abrir Compartilhar sem marcar nada e depois marcando o nome", esperado: "Sem o nome até marcar; logo, pedidos, cliente e textos nunca; a janela diz o que vai e o que fica" }, async ({ page, r }) => {
  await bancada(page, DESKTOP, "", { ramo: "loja", exemplo: "catalogo", nome: "Segredo da Nita" }); await page.setInputFiles("[data-logo-arquivo]", { name: "logo.png", mimeType: "image/png", buffer: comMargem([200, 30, 60]) }); await page.waitForFunction(() => document.querySelector("[data-rolo] .ex").dataset.marca === "logo");
  await page.locator("[data-rolo] [data-mais]").first().click(); await page.fill("[data-rolo] [name=quem]", "Fulana"); await page.click("[data-rolo] .ex-pedido [type=submit]");
  await page.locator(".saida [data-orcamento]").click(); await page.waitForSelector("dialog.orc[open]"); await page.locator(".orc__passos button").nth(3).click(); await page.fill(".orc textarea", "Texto particular"); await page.keyboard.press("Escape");
  const antes = await partilhar(page), dizAntes = await page.locator(".partilha__conta").innerText(); await page.locator(".partilha__nome input").check(); const depois = await page.inputValue(".partilha__link"), dizDepois = await page.locator(".partilha__conta").innerText();
  r(`${antes.split("#")[1]} → ${depois.split("#")[1]} | ${dizAntes.replace(/\n+/g, " ")}`);
  expect(decodeURIComponent(antes)).not.toMatch(/Segredo|Fulana|particular|m=logo|data:|blob:/i); expect(decodeURIComponent(depois)).toContain("Segredo da Nita"); expect(decodeURIComponent(depois)).not.toMatch(/Fulana|particular|m=logo|data:|blob:/i);
  expect(dizAntes).toContain("O nome do negócio, o logo"); expect(dizAntes).toContain("1 solução marcada"); expect(dizDepois).toContain("o nome do negócio;");
});

caso("IDE-008", { cat: link, descricao: "Copiar e mandar: o que foi copiado é o link, e o WhatsApp abre sem número", proc: "Copiar; ler a área de transferência e a resposta do botão; ler o link do WhatsApp", esperado: "Texto igual ao do campo, botão confirma, wa.me sem destinatário e só no toque" }, async ({ page, context, r }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]).catch(() => {}); const janelas = []; context.on("page", (p) => janelas.push(p.url())); await bancada(page); const url = await partilhar(page), copiar = page.locator(".partilha__copiar button");
  await copiar.click(); await expect(copiar).toHaveText("Link copiado"); const t = await page.evaluate(() => navigator.clipboard.readText()), dito = await page.locator(".partilha__dito").textContent(), w = new URL(await page.locator(".partilha__outros a").getAttribute("href"));
  await expect(copiar).toHaveText("Copiar link", { timeout: 5000 }); r(`${t} | ${dito} | ${w.host}${w.pathname}`);
  expect(t).toBe(url); expect(dito).toContain("Guarde um para você"); expect(w.host + w.pathname).toBe("wa.me/"); expect(w.searchParams.get("text")).toContain(url); expect(janelas).toEqual([]);
});

caso("IDE-009", { cat: link, descricao: "As escolhas não passam pelo servidor nem ao compartilhar nem ao abrir", proc: "Abrir um link com nome e pedido, compartilhar de novo e olhar todos os pedidos de rede", esperado: "Só GET do próprio site, nenhum com a ideia, o nome ou o pedido" }, async ({ page, r }) => {
  const pedidos = []; page.on("request", (q) => pedidos.push([q.method(), q.url()])); await bancada(page, DESKTOP, "#ideia=1&n=Segredo%20da%20Nita&r=loja&s=site,agenda"); await partilhar(page); await page.waitForTimeout(400);
  const fora = pedidos.filter(([m, u]) => m !== "GET" || !(u.startsWith(new URL(page.url()).origin) || u.startsWith("data:") || u.startsWith("blob:")) || /ideia=|Segredo/i.test(decodeURIComponent(u).split("#")[0])); r(`${pedidos.length} pedidos; estranhos: ${fora.length}`);
  expect(pedidos.length).toBeGreaterThan(10); expect(fora).toEqual([]);
});

caso("IDE-010", { cat: link, descricao: "Link quebrado explica o que houve e a página continua funcionando", proc: "Abrir links com versão errada, gigante, com HTML e cortado, e uma âncora com nome interno do JavaScript; depois usar a página", esperado: "Aviso com saída; nada executado; nome digitado aparece no exemplo; a âncora estranha abre o site de exemplo sem aviso" }, async ({ page, r }) => {
  const vistos = []; await page.addInitScript(() => { window.alert = () => { window.__alerta = true; }; });
  for (const h of ["#ideia=9&r=pet", `#ideia=1&n=${"A".repeat(2000)}`, "#ideia=1&r=%3Cscript%3Ealert(1)%3C/script%3E&n=%3Cimg%20src=x%20onerror=alert(1)%3E", "#ideia=1&r=pet&f=escuro&l=carta"]) {
    await page.goto("about:blank"); await page.evaluate(() => {}); await page.goto(DEMO + h); await pronta(page); await page.waitForTimeout(150); vistos.push(await faixa(page)); const e = await naTela(page);
    expect(await page.evaluate(() => [window.__alerta, document.querySelectorAll("[data-rolo] img, [data-rolo] script").length])).toEqual([undefined, 0]); expect(["letreiro"]).toContain(e.layout);
    await page.fill("#nome-negocio", "Teste"); await expect(page.locator("[data-rolo] .ex-marca")).toHaveText("Teste"); await page.evaluate(() => sessionStorage.clear());
  }
  await page.goto("about:blank"); await page.goto(`${DEMO}#constructor`); await pronta(page); const nome = (await naTela(page)).exemplo; await page.evaluate(() => { location.hash = "toString"; }); await page.waitForTimeout(200); vistos.push(`#constructor abre: ${nome}`); expect(nome).toBe("site"); await expect(page.locator("[data-aviso]")).toBeEmpty();
  r(vistos.join(" | ")); expect(vistos[0]).toContain("Este link não abriu a ideia"); expect(vistos[1]).toContain("Montar a minha"); expect(vistos[0]).not.toContain("orçamento"); expect(vistos[2]).toContain("ficou no padrão"); expect(vistos[3]).toContain("Pet".toLowerCase());
});

caso("IDE-011", { cat: link, descricao: "Abrir um link não apaga a ideia que já estava na aba", proc: "Montar uma ideia, abrir o link de outra pessoa na mesma aba e tocar em 'Voltar à minha'", esperado: "Aparece a recebida; depois volta tudo o que era da pessoa" }, async ({ page, r }) => {
  await bancada(page); await page.fill("#nome-negocio", "Meu Salão"); await marcar(page, "input[name=cor][value=rosa]"); await marcar(page, "input[name=layout][value=cartaz]"); await page.waitForTimeout(600); const minha = await naTela(page);
  await page.goto("/duvidas/"); await page.goto(`${DEMO}#ideia=1&r=loja&l=vitrine&n=Loja%20da%20Ana`); await pronta(page); const dela = await naTela(page), aviso = await faixa(page);
  await page.click("[data-minha]"); await expect(page.locator("#nome-negocio")).toHaveValue("Meu Salão"); const volta = await naTela(page), depois = [await faixa(page), await page.evaluate(() => location.hash), (await sessao(page))["mdn-demo-minha"]];
  r(`${JSON.stringify(minha)} → ${JSON.stringify(dela)} → ${JSON.stringify(volta)}`); expect(dela).toMatchObject({ ramo: "loja", layout: "vitrine", nome: "Loja da Ana" }); expect(aviso).toContain("Voltar à minha"); expect(volta).toEqual(minha); expect(depois).toEqual(["", "", undefined]);
});

caso("IDE-012", { cat: link, descricao: "Voltar à página: recarregar, trocar de página e voltar mantêm o que está na tela", proc: "Abrir um link; trocar de aba e recarregar; mudar o fundo; recarregar; ir a Dúvidas e voltar", esperado: "O endereço guarda o link até a primeira mudança; depois some, avisa e vale o que a pessoa fez" }, async ({ page, r }) => {
  await bancada(page, DESKTOP, "#ideia=1&r=loja&l=vitrine&n=Loja%20da%20Ana"); const h = () => page.evaluate(() => location.hash); const h0 = await h();
  await page.click("#aba-catalogo"); await page.waitForSelector("[data-rolo] .ex-loja"); const h1 = await h(); await page.reload(); await pronta(page); const a = await naTela(page);
  await marcar(page, "input[name=tema][value=escuro]"); const h2 = await h(), aviso = await faixa(page); await page.reload(); await pronta(page); const b = await naTela(page), semFaixa = await faixa(page);
  await page.goto("/duvidas/"); await page.goBack(); await pronta(page); const c = await naTela(page);
  r(`endereço: ${h0} → ${h1} → "${h2}"; ${aviso} | ${JSON.stringify(c)}`); expect(h1).toBe(h0); expect(a).toMatchObject({ exemplo: "catalogo", ramo: "loja", tema: "claro" }); expect(h2).toBe(""); expect(aviso).toContain("Esta versão agora é sua"); expect(b).toMatchObject({ tema: "escuro", nome: "Loja da Ana", exemplo: "catalogo" }); expect(semFaixa).toBe(""); expect(c).toEqual(b);
});

caso("IDE-013", { cat: link, descricao: "Outro link colado na mesma aba abre, e o botão voltar do navegador não desfaz mudanças", proc: "Trocar o endereço por outro link; mudar a cor depois de ir a uma âncora; voltar no histórico", esperado: "A segunda ideia entra; a mudança de cor continua" }, async ({ page, r }) => {
  await bancada(page, DESKTOP, "#ideia=1&r=pet"); await page.evaluate(() => { location.hash = "ideia=1&r=saude&c=verde&f=tom"; }); await expect(page.locator("input[name=ramo][value=saude]")).toBeChecked(); const a = await naTela(page);
  await page.evaluate(() => { location.hash = "comparar"; }); await marcar(page, "input[name=cor][value=azul]"); await page.goBack(); await page.waitForTimeout(400); const b = await naTela(page);
  r(`${JSON.stringify(a)} → ${JSON.stringify(b)}`); expect(a).toMatchObject({ ramo: "saude", tema: "tom", cor: CORES.verde.cor }); expect(b).toMatchObject({ ramo: "saude", cor: CORES.azul.cor });
});

caso("IDE-014", { cat: link, descricao: "Voltar ao começo limpa tudo, inclusive logo e link, e dá para desfazer", proc: "Abrir um link, pôr logo, cor própria, letra e cantos; voltar ao começo; olhar o que ficou guardado; desfazer", esperado: "Estado inicial, sem logo nem ideia guardada e endereço limpo; Desfazer traz tudo de volta" }, async ({ page, r }) => {
  await bancada(page, DESKTOP, "#ideia=1&r=loja&n=Nita"); await page.setInputFiles("[data-logo-arquivo]", { name: "l.png", mimeType: "image/png", buffer: comMargem([20, 90, 200]) }); await page.waitForFunction(() => document.querySelector("[data-rolo] .ex").dataset.marca === "logo");
  for (const s of ["letra][value=classica", "cantos][value=redondos"]) await marcar(page, `input[name=${s}]`); await page.fill("[data-cor-codigo]", "#0a8f6a"); await page.press("[data-cor-codigo]", "Enter"); const antes = await naTela(page);
  await page.click("[data-restaurar]"); await expect(page.locator("[data-aviso]")).toContainText("Tudo de volta ao começo."); const limpo = await naTela(page), g = await sessao(page), foco = await page.evaluate(() => document.activeElement.textContent), hash = await page.evaluate(() => location.hash);
  await page.keyboard.press("Enter"); await expect(page.locator("#nome-negocio")).toHaveValue("Nita"); const volta = await naTela(page); r(`${JSON.stringify(limpo)}; guardado: ${Object.keys(g)}; foco: ${foco}`);
  expect(limpo).toEqual({ exemplo: "site", ramo: "salao", nome: "", tema: "claro", layout: "letreiro", capa: "objeto", marca: "nome", cor: CORES.violeta.cor }); expect(Object.keys(g)).toEqual(["mdn-demo"]); expect(JSON.parse(g["mdn-demo"])).toMatchObject({ nome: "", cor: "", letra: "", cantos: "", marca: "nome", fora: [] }); expect([foco, hash]).toEqual(["Desfazer", ""]);
  expect(volta).toEqual(antes); await expect.poll(async () => (await sessao(page))["mdn-demo-logo"] || "").toContain("data:image/");
});

caso("IDE-015", { cat: link, descricao: "Prévia e comparação são cópias paradas: sem foco, sem ids repetidos e fora do leitor de tela", proc: "Com a comparação já montada, abrir Compartilhar na agenda com um horário escolhido e depois no site, que têm formulário; procurar ids repetidos; passar 40 Tabs", esperado: "Nenhum id repetido; o Tab nunca entra numa cópia" }, async ({ page, r }) => {
  await bancada(page, DESKTOP, "", { exemplo: "agenda", nome: "Nita" }); await page.locator("[data-cotejo-quadro]").scrollIntoViewIfNeeded(); await page.waitForSelector("[data-cotejo-teste] .ex"); await page.locator(".ex-hora input:not(:disabled)").first().evaluate((e) => e.click());
  const repetidos = [], comId = []; let dentro = 0, escondidas = [];
  for (const aba of ["agenda", "site"]) {
    await page.locator(`#aba-${aba}`).click(); await page.waitForSelector(`[data-rolo] > .ex-${aba}`); await partilhar(page); await page.waitForSelector(`.partilha__tela .ex-${aba}`); comId.push(await page.locator("[data-rolo] [id]").count());
    repetidos.push(...await page.evaluate(() => { const l = [...document.querySelectorAll("[id]")].map((e) => e.id); return l.filter((x, i) => l.indexOf(x) !== i); }));
    if (aba === "agenda") for (let i = 0; i < 40; i += 1) { await page.keyboard.press("Tab"); dentro += await page.evaluate(() => (document.activeElement.closest(".espelho") ? 1 : 0)); }
    escondidas = await page.$$eval(".espelho", (l) => l.map((e) => !!e.closest("[inert]") && !!e.closest("[aria-hidden=true]"))); await page.keyboard.press("Escape"); expect(escondidas).toEqual([true, true]);
  }
  r(`ids no exemplo: ${comId}; repetidos: ${repetidos}; foco em cópia: ${dentro}; cópias: ${escondidas.length}`); expect(Math.min(...comId)).toBeGreaterThan(0); expect(repetidos).toEqual([]); expect(dentro).toBe(0);
});

// impressões digitais de códigos gerados pelo pacote "qrcode" (Python), nível L, máscara 2, e lidos pelo zxing-cpp
const QR = [["#ideia=1&r=salao", 33, "de8da27ea99a0c520244dea7582bb73390da6fc55138f3001d193c7fc20b74b6"], ["#ideia=1&n=Patas%20%26%20Cia&r=pet&f=tom&l=vitrine&b=redondos&c=0a8f6a&s=site,agenda,whatsapp&q=horarios&h=redes&p=semanas", 49, "34f35e5685645adcd22678d53f1a1767deebff9a4bbb8bbc5eaafd814a5654bc"], [`#ideia=1&r=comida&e=catalogo&x=${Array(25).fill("site.galeria").join(",")}`, 69, "94eefd88f109b20e1bd3ecbfd763c54b6b7eca6325caf0e3345c5bce9cb89b6a"]];
caso("IDE-016", { cat: link, descricao: "O QR Code é o do link que está no campo", proc: "Comparar três códigos com os de outra ferramenta; abrir Compartilhar, marcar o nome e comparar o desenho com o link", esperado: "Módulo por módulo igual; o desenho muda junto com o link; no celular só aparece quando a pessoa pede" }, async ({ page, r }) => {
  const digital = (m) => createHash("sha256").update(m.map((l) => l.map((c) => (c ? 1 : 0)).join("")).join("\n")).digest("hex"), lados = QR.map(([h]) => matriz(`https://www.mdnsolutions.com.br${DEMO}${h}`)); expect(lados.map((m) => [m.length, digital(m)])).toEqual(QR.map(([, l, d]) => [l, d]));
  const esperado = (t) => { const m = matriz(t); let d = ""; m.forEach((l, y) => { for (let x = 0; x < l.length; x += 1) if (l[x]) { let w = 1; while (l[x + w]) w += 1; d += `M${x + 4} ${y + 4}h${w}v1h-${w}z`; x += w; } }); return d; }, desenho = () => page.locator(".partilha__codigo path").getAttribute("d");
  await bancada(page, DESKTOP, "", { nome: "Nita" }); const a = await partilhar(page); await expect.poll(desenho).toBe(esperado(a)); await page.locator(".partilha__nome input").check(); const b = await page.inputValue(".partilha__link"); await expect.poll(desenho).toBe(esperado(b)); await page.keyboard.press("Escape");
  await page.setViewportSize(CELULAR); await partilhar(page); const antes = await page.locator(".partilha__codigo").isVisible(); await page.click(".partilha__ver"); await expect(page.locator(".partilha__codigo svg")).toBeVisible(); r(`lados ${lados.map((m) => m.length)}; no celular antes de pedir: ${antes}`); expect(a).not.toBe(b); expect(antes).toBe(false);
});

caso("IDE-017", { cat: link, descricao: "Sem armazenamento no navegador, abrir e compartilhar continuam funcionando", pre: "sessionStorage bloqueado (lança erro ao ler e gravar).", proc: "Abrir um link, mudar uma cor, compartilhar e levar ao orçamento", esperado: "Ideia aplicada, link novo com a cor, orçamento aberto, sem exceção" }, async ({ page, r }) => {
  const erros = []; page.on("pageerror", (e) => erros.push(e.message)); await page.addInitScript(() => { Object.defineProperty(window, "sessionStorage", { get() { throw new DOMException("bloqueado", "SecurityError"); } }); });
  await bancada(page, DESKTOP, "#ideia=1&r=pet&l=cartaz"); const a = await naTela(page); await marcar(page, "input[name=cor][value=rosa]"); const nota = await page.locator("[data-guardado]").textContent(), url = await partilhar(page); await page.keyboard.press("Escape"); await page.locator(".saida [data-orcamento]").click(); await page.waitForSelector("dialog.orc[open]");
  r(`${JSON.stringify(a)}; ${nota}; ${url.split("#")[1]}; erros: ${erros.join(" | ") || "nenhum"}`); expect(a).toMatchObject({ ramo: "pet", layout: "cartaz" }); expect(nota).toBe("Vale até recarregar"); expect(url).toContain("c=rosa"); expect(erros).toEqual([]);
});

// a pessoa tem uma ideia na aba e abre a de outra: nada do que ela montou pode se perder nem se misturar
const daAna = "#ideia=1&r=loja&l=vitrine&n=Loja%20da%20Ana&s=agenda", colar = (page, hash) => page.evaluate((h) => { location.hash = h; }, hash);
caso("IDE-018", { cat: link, descricao: "Com uma ideia recebida na tela, voltar ao começo limpa também a que esperava, e 'Desfazer' devolve as duas", proc: "Em 1440 e 390 px: montar uma ideia com logo e nome e, com o cursor ainda no nome, abrir o link de outra pessoa; voltar ao começo; olhar o que ficou na aba; desfazer; tocar em 'Voltar à minha'", esperado: "Limpa: nada guardado e nenhuma faixa. Desfeita: a recebida, com o que veio marcado, e 'Voltar à minha' traz nome, cantos e logo" }, async ({ page, r }) => {
  const vistos = [];
  for (const vp of [DESKTOP, CELULAR]) {
    await bancada(page, vp); await page.evaluate(() => sessionStorage.clear()); await page.reload(); await pronta(page); await porLogo(page, "l.png", comMargem([20, 90, 200])); await marcar(page, "input[name=cantos][value=redondos]"); await page.click("#nome-negocio"); await page.keyboard.type("Meu Salão"); await page.waitForTimeout(600); const minha = await naTela(page), { prop } = await verLogo(page);
    await colar(page, daAna); await expect(page.locator("[data-rolo] .ex-marca")).toHaveText("Loja da Ana"); const campo = await page.inputValue("#nome-negocio"), dela = await naTela(page); await expect.poll(() => faixa(page)).toContain("Voltar à minha"); const recebida = await faixa(page);
    await page.click("[data-restaurar]"); await expect(page.locator("[data-aviso]")).toContainText("Tudo de volta ao começo."); const guardado = await sessao(page), limpa = [Object.keys(guardado), JSON.stringify(guardado).includes("Salão"), await faixa(page)];
    await page.getByRole("button", { name: "Desfazer" }).click(); await expect(page.locator("[data-rolo] .ex-marca")).toHaveText("Loja da Ana"); const desfeita = await naTela(page), faixaDeVolta = await faixa(page);
    vistos.push(`${vp.width}px: campo ${campo}; ${recebida}; limpa: ${JSON.stringify(limpa)}; desfeita: ${faixaDeVolta}`); expect(campo).toBe("Loja da Ana"); expect(recebida).toContain("Você recebeu uma ideia"); expect(limpa).toEqual([["mdn-demo"], false, ""]); expect(desfeita).toEqual(dela); expect(faixaDeVolta).toContain("Continuar o pedido"); expect(faixaDeVolta).toContain("Voltar à minha");
    await page.click("[data-minha]"); await expect(page.locator("#nome-negocio")).toHaveValue("Meu Salão"); expect(await naTela(page)).toEqual(minha); expect(await verLogo(page)).toMatchObject({ marca: "logo", prop }); expect(await faixa(page)).toBe("");
  }
  r(vistos.join(" | "));
});

caso("IDE-019", { cat: link, descricao: "Dois links seguidos não tomam o lugar da ideia da pessoa, nem o logo posto numa recebida", proc: "Montar uma ideia com logo; abrir dois links, um depois do outro: colando na mesma página, trocando de página, e voltando pelo menu, com outra aba do exemplo aberta, antes do segundo; pôr outro logo no segundo; tocar em 'Voltar à minha'", esperado: "Nas três vezes volta a ideia da pessoa, com o logo dela" }, async ({ page, r }) => {
  const vistos = [];
  for (const jeito of ["colando", "trocando de página", "voltando pelo menu"]) {
    await bancada(page); await page.evaluate(() => sessionStorage.clear()); await page.reload(); await pronta(page); await porLogo(page, "l.png", comMargem([20, 90, 200])); await page.fill("#nome-negocio", "Meu Salão"); await page.waitForTimeout(600); const minha = await naTela(page), { prop } = await verLogo(page);
    for (const h of [daAna, "#ideia=1&r=pet&f=escuro&n=Patas"]) {
      if (jeito === "voltando pelo menu" && h !== daAna) { await page.goto("/duvidas/"); await page.goto(DEMO); await pronta(page); await page.locator("#aba-catalogo").click(); await page.waitForSelector("[data-rolo] > .ex-loja"); await page.locator("#aba-site").click(); await page.waitForSelector("[data-rolo] > .ex-site"); }
      if (jeito !== "trocando de página") await colar(page, h); else { await page.goto("/duvidas/"); await page.goto(DEMO + h); await pronta(page); }
      await expect(page.locator("[data-rolo] .ex-marca")).toHaveText(h === daAna ? "Loja da Ana" : "Patas");
    }
    await porLogo(page, "outro.png", png(90, 90, () => [200, 30, 30, 255])); const outro = (await verLogo(page)).prop; await page.click("[data-minha]"); await expect(page.locator("#nome-negocio")).not.toHaveValue("Patas"); const volta = await naTela(page), logo = await verLogo(page);
    vistos.push(`${jeito}: ${volta.nome}, logo ${logo.prop} (o outro era ${outro})`); expect(volta).toEqual(minha); expect(logo.prop).toBe(prop); expect(outro).not.toBe(prop);
  }
  r(vistos.join("; "));
});

caso("IDE-020", { cat: link, descricao: "'Montar a minha' começa do zero, e dá para voltar atrás sem perder o que veio marcado", proc: "Sem nada montado, abrir um link com uma solução marcada; tocar em 'Montar a minha'; desfazer; levar para o orçamento", esperado: "Página do começo e sem faixa; depois a ideia recebida de volta, e o orçamento com a solução que veio no link" }, async ({ page, r }) => {
  await bancada(page, DESKTOP, daAna); await expect.poll(() => faixa(page)).toContain("Montar a minha"); const dela = await naTela(page);
  await page.click("[data-minha]"); await expect(page.locator("#nome-negocio")).toHaveValue(""); const zero = [await naTela(page), await faixa(page), await page.locator(".saida [data-orcamento]").textContent()];
  await page.getByRole("button", { name: "Desfazer" }).click(); await expect(page.locator("#nome-negocio")).toHaveValue("Loja da Ana"); const volta = await naTela(page), convite = await page.locator(".saida [data-orcamento]").textContent();
  await page.locator(".saida [data-orcamento]").click(); await page.waitForSelector("dialog.orc[open]"); const itens = await page.evaluate(() => JSON.parse(sessionStorage.getItem("mdn-pedido") || "{}").itens);
  r(`${JSON.stringify(zero)}; ${convite}; no orçamento: ${itens}`); expect(zero[0]).toMatchObject({ ramo: "salao", nome: "", layout: "letreiro" }); expect(zero.slice(1)).toEqual(["", "Levar para o orçamento"]); expect(volta).toEqual(dela); expect(convite).toBe("Continuar o pedido"); expect(itens).toEqual(["agenda"]);
});

caso("IDE-021", { cat: link, descricao: "Sair e voltar pelo menu, ou mudar algo e recarregar, não esconde o caminho de volta para a própria ideia", proc: "Montar uma ideia; abrir o link de outra pessoa; ir a Dúvidas e voltar por /demonstracoes/ sem o link; mudar o fundo e recarregar; tocar em 'Voltar à minha'; recarregar. Em 1440 e 390 px, medindo se a página pula", esperado: "A faixa diz que a ideia está guardada até a pessoa escolher; some depois de voltar; a página não pula" }, async ({ page, r }) => {
  const vistos = []; await page.addInitScript(() => { window.__pulos = 0; new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!e.hadRecentInput) window.__pulos += e.value; })).observe({ type: "layout-shift", buffered: true }); });
  for (const vp of [DESKTOP, CELULAR]) {
    await bancada(page, vp); await page.evaluate(() => sessionStorage.clear()); await page.reload(); await pronta(page); await page.fill("#nome-negocio", "Meu Salão"); await marcar(page, "input[name=layout][value=cartaz]"); await page.waitForTimeout(600); const minha = await naTela(page);
    await page.goto("/duvidas/"); await page.goto(DEMO + daAna); await pronta(page); await page.goto("/duvidas/"); await page.goto(DEMO); await pronta(page); await page.waitForTimeout(500); const voltou = await faixa(page), pulo = await page.evaluate(() => window.__pulos); await expect(page.locator("#nome-negocio")).toHaveValue("Loja da Ana");
    await marcar(page, "input[name=tema][value=escuro]"); await page.waitForTimeout(200); await page.reload(); await pronta(page); const recarregou = await faixa(page), convite = await page.locator("[data-convite]").isVisible();
    await page.click("[data-minha]"); await expect(page.locator("#nome-negocio")).toHaveValue("Meu Salão"); const volta = await naTela(page); await page.reload(); await pronta(page); const fim = await faixa(page);
    vistos.push(`${vp.width}px: ${voltou}; pulo ${pulo.toFixed(3)}`); for (const f of [voltou, recarregou]) { expect(f).toContain("A sua ideia está guardada"); expect(f).toContain("Voltar à minha"); expect(f).not.toContain("Você recebeu"); } expect(convite).toBe(false); expect(volta).toEqual(minha); expect(fim).toBe(""); expect(pulo).toBeLessThan(0.05);
  }
  r(vistos.join(" | "));
});

caso("IDE-022", { cat: link, descricao: "Um link quebrado não mexe no que a pessoa já montou", proc: "Montar uma ideia; abrir um link de outra versão na mesma aba; tocar no botão da faixa. Repetir com uma ideia recebida na tela e a da pessoa guardada", esperado: "O aviso diz que nada mudou; o botão só fecha o aviso; com a ideia da pessoa guardada, volta a faixa que leva até ela" }, async ({ page, r }) => {
  await bancada(page); await page.fill("#nome-negocio", "Meu Salão"); await page.waitForTimeout(600); const minha = await naTela(page);
  await colar(page, "#ideia=9&r=pet"); await expect.poll(() => faixa(page)).toContain("Este link não abriu a ideia"); const aviso = await faixa(page); await page.click("[data-minha]"); await page.waitForTimeout(300); const depois = [await naTela(page), await faixa(page), await page.evaluate(() => [document.activeElement.id, location.hash])];
  await colar(page, daAna); await expect(page.locator("[data-rolo] .ex-marca")).toHaveText("Loja da Ana"); const dela = await naTela(page); await colar(page, "#ideia=9&r=pet"); await expect.poll(() => faixa(page)).toContain("Este link não abriu a ideia"); await page.click("[data-minha]"); await page.waitForTimeout(300); const comGuardada = [await naTela(page), await faixa(page)];
  r(`${aviso} → ${JSON.stringify(depois.slice(1))}; com uma guardada: ${comGuardada[1]}`); expect(aviso).toContain("continua"); expect(aviso).not.toContain("monte a sua"); expect(depois).toEqual([minha, "", ["nome-negocio", ""]]); expect(comGuardada[0]).toEqual(dela); expect(comGuardada[1]).toContain("A sua ideia está guardada"); expect(comGuardada[1]).toContain("Voltar à minha");
});

caso("IDE-023", { cat: link, descricao: "Com internet lenta, a conferência atrasada de um link não escreve por cima do que a faixa já diz", pre: "O arquivo que confere as soluções (pedido.js) leva 1,5 s.", proc: "Abrir um link com solução marcada e, antes de a conferência chegar, mudar o fundo; repetir abrindo outro link, quebrado; repetir tocando em 'Montar a minha'", esperado: "Depois da resposta: 'Esta versão agora é sua', o aviso do link quebrado e a faixa fechada; o convite do orçamento conta a solução nos dois primeiros" }, async ({ browser, r }) => {
  const vistos = [], base = test.info().project.use.baseURL;
  for (const agir of [(p) => marcar(p, "input[name=tema][value=escuro]"), (p) => colar(p, "#ideia=9&r=pet"), (p) => p.click("[data-minha]")]) {
    const ctx = await browser.newContext({ viewport: DESKTOP, locale: "pt-BR" }), p = await ctx.newPage(); let pedidos = 0; await p.route("**/assets/premium/pedido.js", async (rota) => { pedidos += 1; await new Promise((ok) => setTimeout(ok, 1500)); await rota.continue(); });
    await p.goto(base + DEMO + daAna); await pronta(p); const primeira = await faixa(p); await agir(p); await p.waitForTimeout(2400); vistos.push([primeira, await faixa(p), await p.locator(".saida [data-orcamento]").textContent(), pedidos]); await ctx.close();
  }
  r(vistos.map((v) => v.join(" → ")).join(" | ")); expect(vistos.every((v) => v[0].includes("Você recebeu uma ideia") && v[0].includes("Site de loja") && v[3] > 0)).toBe(true);
  expect(vistos[0][1]).toMatch(/Esta versão agora é sua.*O link que você recebeu continua como era/); expect(vistos[1][1]).toMatch(/Este link não abriu a ideia.*O que já estava aqui continua igual/); expect(vistos[2][1]).toBe(""); expect(vistos.map((v) => v[2])).toEqual(["Continuar o pedido", "Continuar o pedido", "Levar para o orçamento"]);
});

caso("IDE-024", { cat: link, descricao: "O endereço e a tela nunca mostram ideias diferentes, nem com voltar e avançar do navegador", proc: "Abrir dois links seguidos; voltar e avançar; sair da página e voltar; ir a uma seção, mudar a cor e voltar; recarregar", esperado: "Voltar e avançar trocam a ideia junto com o endereço; depois de uma mudança, ela fica e o endereço perde o link antigo; um horário marcado não se perde ao ir a uma seção e voltar" }, async ({ page, r }) => {
  const ver = () => page.evaluate(() => [document.querySelector("#nome-negocio").value, document.querySelector("[data-rolo] .ex-marca").textContent, decodeURIComponent((location.hash.match(/n=([^&]+)/) || [])[1] || location.hash)]), vistos = [], olhar = async (q) => { await page.waitForTimeout(450); vistos.push([q, ...await ver()]); };
  await bancada(page, DESKTOP, daAna); await colar(page, "#ideia=1&r=pet&f=escuro&n=Patas"); await olhar("segundo"); await page.goBack(); await olhar("voltar"); await page.goForward(); await olhar("avançar");
  await page.goto("/duvidas/"); await page.goBack(); await pronta(page); await olhar("de Dúvidas"); await page.goBack(); await olhar("voltar de novo"); await page.goForward(); await olhar("avançar de novo");
  await page.locator("#aba-agenda").click(); await page.waitForSelector("[data-rolo] > .ex-agenda"); await page.locator(".ex-hora input:not(:disabled)").first().evaluate((e) => e.click()); await colar(page, "#comparar"); await page.goBack(); await page.waitForTimeout(450); const marcados = await page.locator(".ex-hora input:checked").count();
  await colar(page, "#comparar"); await marcar(page, "input[name=cor][value=azul]"); await page.goBack(); await page.waitForTimeout(450); const mudada = [await naTela(page), await page.evaluate(() => location.hash)], novo = await partilhar(page); await page.keyboard.press("Escape"); await page.reload(); await pronta(page); const depois = await naTela(page);
  r(`${vistos.map((v) => v.join(": ")).join(" | ")}; horário: ${marcados}; mudada: ${mudada[0].cor}, endereço "${mudada[1]}"`);
  expect(vistos.map((v) => v.slice(1))).toEqual(["Patas", "Loja da Ana", "Patas", "Patas", "Loja da Ana", "Patas"].map((n) => [n, n, n])); expect(marcados).toBe(1); expect(mudada).toMatchObject([{ ramo: "pet", nome: "Patas", cor: CORES.azul.cor }, ""]); expect(novo).toContain("c=azul"); expect(depois).toMatchObject({ ramo: "pet", nome: "Patas", cor: CORES.azul.cor });
});

caso("IDE-025", { cat: link, descricao: "Soluções e respostas que não existem não entram na conta nem no pedido", proc: "Abrir um link com um id certo e outros inventados em soluções, objetivos, atendimento e prazo; ler a faixa; continuar até a mensagem", esperado: "A faixa conta 1; o orçamento guarda só o que existe; a mensagem não traz nada inventado" }, async ({ page, r }) => {
  await bancada(page, DESKTOP, "#ideia=1&r=pet&n=Patas&s=agenda,inventada,gratis&q=horarios,ricos&h=redes,fax&p=ontem"); await expect.poll(() => faixa(page)).toContain("1 solução já marcada"); const aviso = await faixa(page);
  await page.locator(".chegada [data-orcamento]").click(); await page.waitForSelector("dialog.orc[open]"); const g = await sessao(page), guardado = [JSON.parse(g["mdn-pedido"]).itens, JSON.parse(g["mdn-orcamento"])]; await page.locator(".orc__passos button").last().click(); const texto = await page.inputValue(".orc__papel");
  r(`${aviso} | ${JSON.stringify(guardado)} | ${texto.replace(/\n+/g, " / ")}`); expect(guardado).toEqual([["agenda"], { hoje: ["redes"], quero: ["horarios"], prazo: "" }]); expect(texto).toContain("Quero: organizar horários"); expect(texto).not.toMatch(/undefined|inventada|gratis|ricos|fax|ontem/i);
});

/* ==================== Personalização e contraste ==================== */
const pers = "Personalização e contraste";
const nivel = (n) => Array.from({ length: n }, (_, i) => Math.round((i * 255) / (n - 1)).toString(16).padStart(2, "0"));

caso("PER-001", { cat: pers, descricao: "Qualquer cor continua legível em qualquer fundo", proc: "Calcular os três pares de texto para 4.096 cores, três fundos e duas composições (24.576 combinações)", esperado: "Todos com pelo menos 4,5:1" }, async ({ r }) => {
  let menor = [99], n = 0; const v = nivel(16);
  for (const a of v) for (const b of v) for (const c of v) for (const tema of ["claro", "tom", "escuro"]) for (const layout of ["letreiro", "cartaz"]) { const cor = `#${a}${b}${c}`; n += 1; for (const p of leitura({ cor, tema, layout, exemplo: "site", ramo: "salao" }).pares) if (p.razao < menor[0]) menor = [p.razao, cor, tema, layout, p.nome]; }
  r(`${n} combinações; menor: ${menor[0].toFixed(2)} (${menor.slice(1).join(", ")})`); expect(menor[0]).toBeGreaterThanOrEqual(4.5);
});

// lê as cores como o navegador as pinta: texto e fundo passam por um canvas de 1 ponto
const pintadas = (page, pares) => page.evaluate((lista) => {
  const c = document.createElement("canvas").getContext("2d", { willReadFrequently: true }), hex = (cor) => { c.clearRect(0, 0, 1, 1); c.fillStyle = cor; c.fillRect(0, 0, 1, 1); return `#${[...c.getImageData(0, 0, 1, 1).data.slice(0, 3)].map((x) => x.toString(16).padStart(2, "0")).join("")}`; };
  return lista.map(([texto, fundo]) => { const t = document.querySelector(`[data-rolo] ${texto}`), f = document.querySelector(`[data-rolo] ${fundo}`) || t; return [hex(getComputedStyle(t).color), hex(getComputedStyle(f).backgroundColor)]; });
}, pares);
caso("PER-002", { cat: pers, descricao: "O contraste mostrado é o que aparece na tela", proc: "Com dez cores difíceis em três fundos e três composições, ler as cores pintadas do botão, do link e do texto de apoio e comparar com a conta", esperado: "Pelo menos 4,45:1 na tela (arredondamento do navegador) e o fundo igual ao calculado" }, async ({ page, r }) => {
  await bancada(page, DESKTOP); await page.addStyleTag({ content: "[data-rolo] * , [data-rolo] .ex { transition: none !important; }" }); const cores = ["#ffff00", "#ffffff", "#000000", "#808080", "#ff6a00", "#0a8f6a", "#e4002b", "#9adbe8", "#767676", "#7f3fbf"], ruins = []; let menor = 99, desvio = 0;
  const canal = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  for (const cor of cores) for (const tema of ["claro", "tom", "escuro"]) for (const layout of ["letreiro", "vitrine", "cartaz"]) {
    await marcar(page, `input[name=tema][value=${tema}]`); await marcar(page, `input[name=layout][value=${layout}]`); await page.fill("[data-cor-codigo]", cor); await page.press("[data-cor-codigo]", "Enter");
    const [botao, linkSecao, apoio, tela] = await pintadas(page, [[".ex-capa .ex-botao", ".ex-capa .ex-botao"], [".ex-form__resposta", ".ex"], [".ex-servicos span", ".ex"], [".ex", ".ex"]]), p = paleta({ cor, tema, layout, exemplo: "site", ramo: "salao" });
    for (const [nome, par] of [["botão", botao], ["link", linkSecao], ["apoio", apoio]]) { const c = contraste(...par); menor = Math.min(menor, c); if (c < 4.45) ruins.push(`${cor} ${tema} ${layout} ${nome}: ${c.toFixed(2)}`); }
    const d = Math.max(...canal(tela[1]).map((x, i) => Math.abs(x - canal(p.fundos[0])[i]))); desvio = Math.max(desvio, d);
  }
  r(`${cores.length * 9} telas; menor contraste ${menor.toFixed(2)}; maior desvio do fundo: ${desvio}/255; ruins: ${ruins.join("; ") || "nenhum"}`); expect(ruins).toEqual([]); expect(desvio).toBeLessThanOrEqual(2);
});

caso("PER-003", { cat: pers, descricao: "Código da cor: aceita os formatos comuns e explica quando não é cor", proc: "Digitar '#1467C8', '18c', 'azul' e 'zzz'; corrigir; escolher uma cor pronta", esperado: "Cor aplicada; 'zzz' avisa sem mexer no exemplo; o aviso some ao corrigir" }, async ({ page, r }) => {
  await bancada(page); const campo = page.locator("[data-cor-codigo]"), por = async (t) => { await campo.fill(t); await campo.press("Enter"); return page.evaluate(() => [document.querySelector("[data-rolo] .ex").style.getPropertyValue("--cor"), document.querySelector("[data-valor=cor]").textContent, document.querySelector("[data-cor-codigo]").getAttribute("aria-invalid"), document.querySelector("#cor-erro").textContent]); };
  const v = [await por("#0A8F6A"), await por("18c"), await por("zzz"), await por("azul")]; await marcar(page, "input[name=cor][value=rosa]"); const fim = await campo.inputValue(); r(JSON.stringify(v));
  expect(v.map((x) => x[0])).toEqual(["#0a8f6a", "#1188cc", "#1188cc", CORES.azul.cor]); expect(v[0][1]).toBe("Sua cor"); expect(v[2].slice(2)).toEqual(["true", expect.stringContaining("não é uma cor")]); expect(v[3].slice(1)).toEqual(["Azul", null, ""]); expect(fim).toBe(CORES.rosa.cor.toUpperCase()); expect([validarCor("#7B3FF2"), validarCor("constructor"), validarCor("12345")]).toEqual(["violeta", "", ""]);
});

caso("PER-004", { cat: pers, descricao: "Letra e cantos mudam o exemplo e acompanham a composição quando a pessoa não escolheu", proc: "Trocar letra e cantos em cada composição lendo fonte e raio; desfazer escolhendo os da composição", esperado: "A escolha vale em todas; sem escolha, vale a da composição" }, async ({ page, r }) => {
  await bancada(page); const ler2 = () => page.evaluate(() => { const e = document.querySelector("[data-rolo] .ex"); return `${getComputedStyle(e.querySelector(".ex-servicos .ex-titulo")).fontFamily.split(",")[0].replace(/["']/g, "").split(" ")[0]} ${getComputedStyle(e.querySelector(".ex-capa .ex-botao")).borderRadius} ${document.querySelector("input[name=letra]:checked").value}/${document.querySelector("input[name=cantos]:checked").value}`; }), v = [];
  await page.addStyleTag({ content: "[data-rolo] .ex-botao { transition: none !important; }" });
  for (const l of ["letreiro", "vitrine", "cartaz"]) { await marcar(page, `input[name=layout][value=${l}]`); v.push(await ler2()); }
  await marcar(page, "input[name=letra][value=classica]"); await marcar(page, "input[name=cantos][value=redondos]"); v.push(await ler2()); await marcar(page, "input[name=layout][value=letreiro]"); v.push(await ler2());
  await marcar(page, "input[name=letra][value=moderna]"); await marcar(page, "input[name=cantos][value=suaves]"); await marcar(page, "input[name=layout][value=vitrine]"); v.push(await ler2()); r(v.join(" | "));
  expect(v).toEqual(["Bricolage 14px moderna/suaves", "Gilda 2px classica/retos", "Space 0px geometrica/retos", "Gilda 26px classica/redondos", "Gilda 26px classica/redondos", "Gilda 2px classica/retos"]);
});

for (const [id, vp] of [["PER-005", DESKTOP], ["PER-006", CELULAR]]) {
  caso(id, { cat: pers, descricao: `Todos os controles são alcançáveis (${vp.width}px)`, proc: "Abrir cada gaveta (computador) ou ferramenta (celular) e procurar os controles à vista", esperado: "Os nove grupos aparecem, cada um no seu lugar, e a página não ganha rolagem lateral" }, async ({ page, r }) => {
    await bancada(page, vp); const vistos = new Set(), botoes = page.locator(vp === DESKTOP ? ".gaveta" : ".ferramenta"), n = await botoes.count();
    for (let i = 0; i < n; i += 1) { await botoes.nth(i).click(); (await page.$$eval(".painel--ajustes [data-grupo]", (l) => l.filter((x) => x.getBoundingClientRect().height > 0).map((x) => x.dataset.grupo))).forEach((x) => vistos.add(x)); expect(await botoes.nth(i).getAttribute("aria-pressed")).toBe("true"); }
    const l = await larguras(page); r(`${n} botões; grupos: ${[...vistos]}; largura ${l.scroll}/${l.cliente}`); expect([...vistos].sort()).toEqual(["cantos", "capa", "cor", "layout", "leitura", "letra", "marca", "partes", "tema"]); expect(l.scroll).toBeLessThanOrEqual(l.cliente);
  });
}

caso("PER-007", { cat: pers, descricao: "Na capa do celular, a frase nunca encosta no objeto, e a cedilha do nome não encosta na frase", proc: "Em 320, 360, 375 e 412 px, passar pelos sete ramos com as três letras, medindo do fim de cada linha ao primeiro ponto pintado do objeto; escrever um nome com Ç", esperado: "Pelo menos 5 px em todas as 84 combinações; com Ç na última linha, o nome abre espaço embaixo" }, async ({ browser, r }) => {
  const ruins = []; let n = 0, menor = 999, cauda = [];
  for (const width of [320, 360, 375, 412]) {
    const ctx = await browser.newContext({ viewport: { width, height: 800 }, isMobile: true, hasTouch: true, locale: "pt-BR" }), page = await ctx.newPage(); await page.goto(`${test.info().project.use.baseURL}${DEMO}`); await pronta(page);
    await page.evaluate(() => Promise.all(['800 28px "Bricolage Grotesque Variable"', '400 28px "Gilda Display"', '700 28px "Space Grotesk"'].map((f) => document.fonts.load(f))));
    for (const letra of ["moderna", "classica", "geometrica"]) for (const ramo of Object.keys(RAMOS)) {
      await marcar(page, `input[name=letra][value=${letra}]`); await marcar(page, `input[name=ramo][value=${ramo}]`); await page.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))));
      const vao = await page.evaluate(async (qual) => {
        window.pontos = window.pontos || {}; if (!window.pontos[qual]) { const i = new Image(); i.src = `/assets/img/objetos/${qual}.webp`; await i.decode(); const c = document.createElement("canvas"); c.width = c.height = 210; const x = c.getContext("2d"); x.drawImage(i, 0, 0, 210, 210); window.pontos[qual] = x.getImageData(0, 0, 210, 210).data; }
        const d = window.pontos[qual], o = document.querySelector("[data-rolo] .ex-capa .ex-objeto").getBoundingClientRect(), texto = document.createRange(); texto.selectNodeContents(document.querySelector("[data-rolo] .ex-capa__frase")); let v = 999;
        for (const l of texto.getClientRects()) for (let y = l.top + l.height * 0.22; y < l.bottom - l.height * 0.2; y += 2) { const linha = Math.floor(((y - o.top) / o.height) * 210); if (linha < 0 || linha > 209) continue; for (let u = 0; u < 210; u += 1) if (d[(linha * 210 + u) * 4 + 3] > 110) { v = Math.min(v, o.left + (u / 210) * o.width - l.right); break; } }
        return Math.round(v);
      }, ramo); n += 1; menor = Math.min(menor, vao); if (vao < 5) ruins.push(`${width} ${letra} ${ramo}: ${vao}px`);
    }
    if (width === 375) for (const nome of ["Casa Graça", "Casa Lima"]) { await page.fill("#nome-negocio", nome); cauda.push(await page.locator("[data-rolo] .ex-letreiro").evaluate((e) => parseFloat(getComputedStyle(e).paddingBottom) > 5)); }
    await ctx.close();
  }
  r(`${n} combinações; menor distância ${menor}px; espaço com Ç: ${cauda[0]}, sem: ${cauda[1]}`); expect(ruins).toEqual([]); expect(n).toBe(84); expect(cauda).toEqual([true, false]);
});

/* ==================== Logo ==================== */
const lg = "Logo local e temporário";
// PNG de verdade, montado aqui: fn(x, y) → [r, g, b, a]
function png(w, h, fn) {
  const tabela = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; }), crc = (b) => { let c = 0xffffffff; for (const x of b) c = tabela[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const parte = (tipo, dados) => { const corpo = Buffer.concat([Buffer.from(tipo), dados]), t = Buffer.alloc(4), s = Buffer.alloc(4); t.writeUInt32BE(dados.length); s.writeUInt32BE(crc(corpo)); return Buffer.concat([t, corpo, s]); };
  const cab = Buffer.alloc(13); cab.writeUInt32BE(w, 0); cab.writeUInt32BE(h, 4); cab.set([8, 6, 0, 0, 0], 8);
  const linhas = fn ? Buffer.concat(Array.from({ length: h }, (_, y) => Buffer.from([0, ...Array.from({ length: w }, (_, x) => fn(x, y)).flat()]))) : Buffer.alloc(0);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), parte("IHDR", cab), parte("IDAT", deflateSync(linhas)), parte("IEND", Buffer.alloc(0))]);
}
// desenho no meio de uma margem transparente
const comMargem = (cor) => png(300, 200, (x, y) => (x > 60 && x < 240 && y > 70 && y < 130 ? [...cor, 255] : [0, 0, 0, 0]));
const porLogo = async (page, name, buffer, mimeType = "image/png") => { await page.setInputFiles("[data-logo-arquivo]", { name, mimeType, buffer }); await page.waitForFunction(() => !document.querySelector("[data-logo]").hasAttribute("aria-busy")); };
const verLogo = (page) => page.evaluate(() => { const e = document.querySelector("[data-rolo] .ex"); return { marca: e.dataset.marca, prop: e.style.getPropertyValue("--logo-prop"), placa: e.style.getPropertyValue("--placa"), erro: document.querySelector("[data-logo-erro]").textContent }; });

caso("LOG-001", { cat: lg, descricao: "O logo aparece no exemplo sem sair do aparelho nem levar dados escondidos", proc: "Escolher um JPG com texto nos metadados e um PNG com margem vazia; olhar rede, armazenamento e exemplo; recarregar; abrir em outra sessão", esperado: "Margem cortada, metadados fora, nenhum envio, guardado só nesta aba" }, async ({ page, browser, r }) => {
  await bancada(page); const pedidos = []; page.on("request", (q) => pedidos.push([q.method(), q.url()]));
  const jpg = Buffer.from(await page.evaluate(() => { const c = document.createElement("canvas"); c.width = 400; c.height = 200; const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, 400, 200); x.fillStyle = "#c02040"; x.fillRect(60, 60, 280, 80); return c.toDataURL("image/jpeg", 0.9).split(",")[1]; }), "base64"), segredo = Buffer.from("Exif\0\0SEGREDO-GPS-8.01S"), app1 = Buffer.concat([Buffer.from([0xff, 0xe1, 0, segredo.length + 2]), segredo]);
  await porLogo(page, "foto.jpg", Buffer.concat([jpg.subarray(0, 2), app1, jpg.subarray(2)]), "image/jpeg"); const a = await verLogo(page), g = JSON.parse((await sessao(page))["mdn-demo-logo"]), limpo = !Buffer.from(g.dados.split(",")[1], "base64").toString("latin1").includes("SEGREDO");
  await porLogo(page, "logo.png", comMargem([20, 60, 200])); const b = await verLogo(page), texto = await page.locator("[data-rolo] .ex-marca").textContent(); await page.reload(); await pronta(page); const c = await verLogo(page);
  const outro = await browser.newContext(), p2 = await outro.newPage(); await p2.goto(new URL(DEMO, page.url()).href); await pronta(p2); const d = await verLogo(p2); await outro.close(); const fora = pedidos.filter(([m, u]) => m !== "GET" || !(u.startsWith(new URL(page.url()).origin) || /^(blob|data):/.test(u)));
  r(`${JSON.stringify([a, b, c, d])}; metadados fora: ${limpo}; pedidos estranhos: ${fora.length}; localStorage: ${await page.evaluate(() => localStorage.length)}`);
  expect(a).toMatchObject({ marca: "logo", erro: "" }); expect(limpo).toBe(true); expect(g.solido).toBe(true); expect(Number(b.prop)).toBeCloseTo(179 / 59, 1); expect(texto).toBe("Seu salão"); expect(c).toEqual(b); expect(d.marca).toBe("nome"); expect(fora).toEqual([]); expect(await page.evaluate(() => localStorage.length)).toBe(0);
});

caso("LOG-002", { cat: lg, descricao: "Arquivo que não serve explica por quê e não mexe no exemplo", proc: "Escolher SVG com script, página disfarçada de PNG, imagem de 12000×9000, imagem vazia e arquivo de 6 MB", esperado: "Cinco avisos diferentes, sem executar nada e sem travar; depois um PNG bom entra" }, async ({ page, r }) => {
  await bancada(page); await marcar(page, "input[name=marca][value=logo]"); const casos = [["logo.svg", Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" onload="window.__x=1"><script>window.__x=1</script></svg>'), "image/svg+xml"], ["falso.png", Buffer.from("<html><script>window.__x=1</script>".repeat(9))], ["gigante.png", png(12000, 9000)], ["vazio.png", png(40, 40, () => [0, 0, 0, 0])], ["pesado.png", Buffer.alloc(6 * 1024 * 1024, 7)]], v = [];
  for (const [nome, b, tipo] of casos) { await porLogo(page, nome, b, tipo); const e = await verLogo(page); v.push(e.erro); expect(e.marca).toBe("nome"); } await porLogo(page, "bom.png", comMargem([200, 40, 60])); const bom = await verLogo(page);
  r(v.join(" | ")); expect(new Set(v).size).toBe(5); [/SVG/, /não é uma imagem/, /12000 × 9000/, /vazia/, /5 MB/].forEach((x, i) => expect(v[i]).toMatch(x)); expect(bom).toMatchObject({ marca: "logo", erro: "" }); expect(await page.evaluate(() => window.__x)).toBeUndefined();
});

caso("LOG-003", { cat: lg, descricao: "Placa automática quando o logo some no fundo, cor do logo, tirar e desfazer", proc: "Pôr logo branco no fundo claro e no escuro, e preto no escuro; usar a cor de um logo; tirar; desfazer", esperado: "Placa só onde falta contraste; cor aplicada; tirar limpa a aba; desfazer traz de volta" }, async ({ page, r }) => {
  await bancada(page); await page.click("[data-abre=marca]"); await marcar(page, "input[name=marca][value=logo]"); const v = [];
  for (const [cor, tema] of [[[255, 255, 255], "claro"], [[255, 255, 255], "escuro"], [[12, 12, 16], "escuro"], [[12, 12, 16], "claro"]]) { await marcar(page, `input[name=tema][value=${tema}]`); await porLogo(page, "l.png", comMargem(cor)); v.push((await verLogo(page)).placa); }
  await porLogo(page, "l.png", comMargem([10, 143, 106])); await page.click("[data-logo-cor]"); const cor = await page.evaluate(() => document.querySelector("[data-rolo] .ex").style.getPropertyValue("--cor")); await page.click("[data-logo-tirar]"); await expect(page.locator("[data-aviso]")).toContainText("Logo retirado."); const sem = [(await verLogo(page)).marca, (await sessao(page))["mdn-demo-logo"]];
  await page.locator("[data-aviso] button").click(); await expect.poll(async () => (await verLogo(page)).marca).toBe("logo"); await expect.poll(async () => !!(await sessao(page))["mdn-demo-logo"]).toBe(true); r(`placas: ${v}; cor: ${cor}; tirado: ${sem}`);
  expect(v).toEqual(["#17161c", "", "#ffffff", ""]); expect(cor).toBe("#0a8f6a"); expect(sem).toEqual(["nome", undefined]);
});

caso("LOG-004", { cat: lg, descricao: "O logo tem tamanho em todos os exemplos, e a amostra do painel usa o mesmo fundo", proc: "Pôr um logo largo, um quadrado e um alto; em cada um, medir a marca nos quatro exemplos, em computador e celular; comparar o fundo da amostra com o do topo do exemplo", esperado: "Sempre com largura e altura, dentro da tela e com até 230×42 px; amostra com a cor que fica atrás do logo" }, async ({ page, r }) => {
  await bancada(page); await marcar(page, "input[name=marca][value=logo]"); const ruins = [], medidas = [];
  for (const [nome, w, h] of [["largo", 400, 50], ["quadrado", 150, 150], ["alto", 50, 150]]) {
    await porLogo(page, `${nome}.png`, png(w, h, (x, y) => (x < 3 && y < 3 ? [0, 0, 0, 0] : [10, 60, 40, 255])));
    for (const ap of ["computador", "celular"]) {
      const b = page.locator(`button[data-aparelho=${ap}]`); if ((await b.getAttribute("aria-pressed")) !== "true") { await b.click(); await page.waitForTimeout(300); }
      for (const aba of ["site", "catalogo", "agenda", "painel"]) {
        await page.locator(`#aba-${aba}`).click(); await page.waitForSelector(`[data-rolo] > .ex-${{ site: "site", catalogo: "loja", agenda: "agenda", painel: "painel" }[aba]}`);
        const m = await page.evaluate(() => { const e = document.querySelector("[data-rolo] .ex-marca"), b = getComputedStyle(e, "::before"); return [parseFloat(b.width), parseFloat(b.height), e.getBoundingClientRect().right <= document.querySelector("[data-rolo]").getBoundingClientRect().right + 1]; });
        medidas.push(`${nome} ${aba} ${Math.round(m[0])}×${Math.round(m[1])}`); if (!(m[0] >= 13 && m[0] <= 230.5 && m[1] >= 41 && m[1] <= 42.5 && m[2])) ruins.push(`${nome}/${ap}/${aba}: ${m}`);
      }
    }
  }
  await page.locator("#aba-site").click(); await page.waitForSelector("[data-rolo] > .ex-site"); const fundos = [];
  for (const [tema, layout] of [["claro", "letreiro"], ["escuro", "vitrine"], ["claro", "cartaz"]]) { await marcar(page, `input[name=tema][value=${tema}]`); await marcar(page, `input[name=layout][value=${layout}]`); await page.waitForTimeout(350); fundos.push(await page.evaluate(() => {
    const x = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true }), cor = (c) => { x.clearRect(0, 0, 1, 1); x.fillStyle = c; x.fillRect(0, 0, 1, 1); return [...x.getImageData(0, 0, 1, 1).data]; }; // qualquer formato de cor vira RGB
    const ex = document.querySelector("[data-rolo] > .ex"), atras = cor(ex.style.getPropertyValue("--placa") || getComputedStyle(ex.querySelector(".ex-topo")).backgroundColor), amostra = cor(getComputedStyle(document.querySelector("[data-logo-amostra]")).backgroundColor);
    return Math.max(...amostra.map((v, n) => Math.abs(v - atras[n])));
  })); }
  r(`${medidas.join("; ")}; diferença do fundo da amostra: ${fundos.map((x) => x.toFixed(1)).join(", ")}`); expect(ruins).toEqual([]); expect(medidas.length).toBe(24); expect(Math.max(...fundos)).toBeLessThan(2.5);
});

/* ==================== Apresentação ==================== */
const apr = "Apresentação";
caso("APR-001", { cat: apr, descricao: "Apresentar amplia o mesmo exemplo, sem perder pedido nem rolagem, e volta com Esc", proc: "Rolar o site, apresentar, ir ao catálogo, pôr um item, voltar ao site, rolar e sair com Esc; abrir o catálogo", esperado: "Tela cheia com as mesmas abas; na saída tudo volta ao lugar, com a rolagem, o pedido e o foco no botão" }, async ({ page, r }) => {
  await bancada(page, DESKTOP, "", { ramo: "loja" }); const rolo = page.locator("[data-rolo]"); await rolo.evaluate((e) => { e.scrollTop = 320; }); const alto = await page.evaluate(() => document.documentElement.scrollHeight);
  await page.click("[data-apresentar]"); await page.waitForSelector("dialog.apresenta[open]"); await page.waitForTimeout(500); const d = await page.evaluate(() => { const c = document.querySelector("dialog.apresenta"), q = c.getBoundingClientRect(); return { cobre: q.width === innerWidth && q.height === innerHeight, modal: c.matches(":modal"), y: document.querySelector("[data-rolo]").scrollTop, pagina: document.documentElement.scrollHeight, abas: c.querySelectorAll(".aba").length }; });
  await page.click("#aba-catalogo"); await page.locator("[data-rolo] [data-mais]").first().click(); await page.click("#aba-site"); await page.waitForSelector("[data-rolo] .ex-site"); await rolo.evaluate((e) => { e.scrollTop = 500; }); await page.waitForTimeout(150);
  await page.keyboard.press("Escape"); await page.waitForSelector(".palco > .palco__area [data-rolo]"); const f = await page.evaluate(() => ({ noLugar: !!document.querySelector(".palco > .palco__area [data-rolo]") && !!document.querySelector(".palco > .palco__barra .aba"), y: document.querySelector("[data-rolo]").scrollTop, pagina: document.documentElement.scrollHeight, foco: document.activeElement.matches("[data-apresentar]"), trava: document.documentElement.classList.contains("janela-aberta") }));
  await page.click("#aba-catalogo"); const conta = await page.locator("[data-rolo] .ex-pedido__lista .ex-qtd span").first().textContent();
  r(`${JSON.stringify(d)}; ${JSON.stringify(f)}; no pedido: ${conta}`); expect(d).toEqual({ cobre: true, modal: true, y: 320, pagina: alto, abas: 4 }); expect(f).toEqual({ noLugar: true, y: 500, pagina: alto, foco: true, trava: false }); expect(conta).toBe("1");
});

caso("APR-002", { cat: apr, descricao: "O celular ao lado acompanha a rolagem e as escolhas, e pode ser desligado", proc: "Em 1440 px, apresentar, rolar a tela grande, trocar de exemplo, desligar o celular e passar para 'Celular'", esperado: "Espelho parado, na mesma altura relativa; sem ele, a tela grande usa o espaço todo" }, async ({ page, r }) => {
  await bancada(page, DESKTOP, "", { ramo: "pet", nome: "Patas" }); await page.click("[data-apresentar]"); await page.waitForSelector(".apresenta__tela .ex-site"); const medir = () => page.evaluate(() => { const g = document.querySelector("[data-rolo]"), f = document.querySelector(".apresenta__tela .tela__rolo"), q = (e) => e.scrollTop / Math.max(1, e.scrollHeight - e.clientHeight); return { grande: q(g), fone: f ? q(f) : null, largura: Math.round(document.querySelector("#tela").getBoundingClientRect().width), marca: f ? f.querySelector(".ex-marca").textContent : "" }; });
  await page.locator("[data-rolo]").evaluate((e) => { e.scrollTop = e.scrollHeight / 3; }); await page.waitForTimeout(200); const a = await medir(); await page.click("#aba-agenda"); await page.waitForSelector(".apresenta__tela .ex-agenda"); await page.click(".apresenta__par"); await page.waitForTimeout(200); const b = await medir(); await page.click(".apresenta__par"); await page.click("button[data-aparelho=celular]"); await page.waitForTimeout(500); const c = await page.evaluate(() => [document.querySelector(".apresenta__tela").childElementCount, document.querySelector(".apresenta__par").hidden, document.querySelector("#tela").dataset.aparelho]);
  r(`${JSON.stringify(a)} | ${JSON.stringify(b)} | ${c}`); expect(a.grande).toBeGreaterThan(0.1); expect(Math.abs(a.grande - a.fone)).toBeLessThan(0.02); expect(a.marca).toBe("Patas"); expect(b.fone).toBeNull(); expect(b.largura).toBeGreaterThan(a.largura + 300); expect(c).toEqual([0, true, "celular"]);
});

caso("APR-003", { cat: apr, descricao: "Compartilhar e pedir orçamento de dentro da apresentação", proc: "Apresentar, compartilhar, fechar com Esc, levar para o orçamento", esperado: "A janela de compartilhar abre por cima e fecha sozinha; o orçamento abre com a apresentação já fechada" }, async ({ page, r }) => {
  await bancada(page, DESKTOP, "", { nome: "Nita" }); await page.click("[data-apresentar]"); await page.waitForSelector("dialog.apresenta[open]"); await page.locator(".apresenta__acoes >> text=Compartilhar").click(); await page.waitForSelector("dialog.partilha[open]"); await page.keyboard.press("Escape"); await expect(page.locator("dialog.partilha")).toBeHidden(); const a = await page.evaluate(() => [document.querySelector("dialog.apresenta").open, document.activeElement.textContent.trim(), document.documentElement.classList.contains("janela-aberta")]);
  await page.locator(".apresenta__acoes .button--action").click(); await page.waitForSelector("dialog.orc[open]"); const b = await page.evaluate(() => [document.querySelector("dialog.apresenta").open, !!document.querySelector(".palco > .palco__area"), document.querySelector("[name=orc-ramo]:checked").value]); r(`${a} | ${b}`); expect(a).toEqual([true, "Compartilhar", true]); expect(b).toEqual([false, true, "salao"]);
});

/* ==================== Comparação com projetos reais ==================== */
const rea = "Comparação com projetos reais";
const ateReal = async (page) => { await page.locator("[data-cotejo-quadro]").scrollIntoViewIfNeeded(); await page.waitForSelector("[data-cotejo-teste] .ex"); };
caso("REA-001", { cat: rea, descricao: "Cada ramo encontra um projeto real, e onde não há a página diz", proc: "Passar pelos sete ramos lendo a nota, a imagem e o link do projeto", esperado: "Projeto do mesmo ramo em quatro; nos outros três, o texto avisa que é de outro ramo; todo link leva a um projeto da página inicial" }, async ({ page, request, r }) => {
  const inicio = await (await request.get("/")).text(); await bancada(page); await ateReal(page); const v = {};
  for (const ramo of Object.keys(RAMOS)) { await marcar(page, `input[name=ramo][value=${ramo}]`); await expect(page.locator("[data-cotejo-teste] .ex-marca")).toHaveText(RAMOS[ramo].nome); v[ramo] = await page.evaluate(() => ({ nota: document.querySelector("[data-cotejo-nota]").textContent, href: document.querySelector("[data-cotejo-nota] a").getAttribute("href"), alt: document.querySelector("[data-cotejo-real]").alt, marcado: document.querySelector(".feito[aria-pressed=true]").dataset.projeto })); }
  r(Object.entries(v).map(([k, x]) => `${k}: ${x.marcado}`).join(", ")); expect(Object.fromEntries(Object.entries(v).map(([k, x]) => [k, x.marcado]))).toEqual({ salao: "monique", loja: "makeexpress", comida: "makeexpress", pet: "tiopet", eventos: "trio", saude: "monique", servicos: "tiopet" });
  for (const [ramo, x] of Object.entries(v)) { expect(x.nota.includes("Ainda não há aqui")).toBe(["comida", "saude", "servicos"].includes(ramo)); expect(inicio).toContain(`id="${x.href.slice(2)}"`); expect(x.alt).toContain("captura do site publicado"); }
});

caso("REA-002", { cat: rea, descricao: "Dá para comparar com o mouse, com os botões e com o teclado", proc: "Arrastar no quadro, tocar em 'O seu teste' e 'Projeto real', usar as setas no controle e escolher outro projeto", esperado: "O corte acompanha; o controle diz quanto aparece de cada um; o projeto escolhido fica" }, async ({ page, r }) => {
  await bancada(page); await ateReal(page); await page.waitForTimeout(1100); const quadro = page.locator("[data-cotejo-quadro]"), corte = () => quadro.evaluate((q) => parseFloat(q.style.getPropertyValue("--corte"))), v = [await corte()], q = await quadro.boundingBox();
  await page.mouse.move(q.x + q.width * 0.5, q.y + 200); await page.mouse.down(); await page.mouse.move(q.x + q.width * 0.8, q.y + 220, { steps: 5 }); await page.mouse.up(); v.push(await corte()); await page.mouse.move(q.x + 40, q.y + 100); v.push(await corte());
  await page.click('[data-cotejo-ir="0"]'); v.push(await corte()); await page.click('[data-cotejo-ir="100"]'); v.push(await corte()); await page.locator("[data-cotejo-corte]").focus(); await page.keyboard.press("ArrowLeft"); await page.keyboard.press("ArrowLeft"); v.push(await corte()); const fala = await page.locator("[data-cotejo-corte]").getAttribute("aria-valuetext");
  await page.click(".feito[data-projeto=trio]"); const nota = await page.locator("[data-cotejo-nota]").textContent(); await marcar(page, "input[name=cor][value=verde]"); await page.waitForTimeout(400); const depois = await page.locator(".feito[aria-pressed=true]").getAttribute("data-projeto"); r(`${v.map((x) => x.toFixed(0))}; ${fala}; ${nota}`);
  expect(v[0]).toBe(50); expect(Math.abs(v[1] - 80)).toBeLessThan(1.5); expect(v[2]).toBe(v[1]); expect(v.slice(3)).toEqual([0, 100, 98]); expect(fala).toBe("Só o seu teste"); expect(nota).toContain("Trio Vilela"); expect(depois).toBe("trio");
});

caso("REA-003", { cat: rea, descricao: "O quadro mostra o teste da pessoa e só baixa a captura grande quando chega perto", proc: "Contar as capturas grandes baixadas na abertura (as miniaturas são 'lazy', e a distância é decisão do navegador); personalizar; ir até o quadro; mudar o nome", esperado: "Nenhuma captura grande na abertura; o espelho com o nome e a cor da pessoa, atualizado depois da mudança" }, async ({ page, r }) => {
  const imagens = []; page.on("request", (q) => /assets\/projects\/.+-(390|780|960|1600)\.webp/.test(q.url()) && imagens.push(q.url().split("/").pop())); await bancada(page); await page.waitForTimeout(800); const antes = imagens.length; await page.fill("#nome-negocio", "Nita Modas"); await page.fill("[data-cor-codigo]", "#0a8f6a"); await page.press("[data-cor-codigo]", "Enter"); await ateReal(page);
  const ver = () => page.evaluate(() => [document.querySelector("[data-cotejo-teste] .ex-marca").textContent, document.querySelector("[data-cotejo-teste] .ex").style.getPropertyValue("--cor")]); const a = await ver(); await page.locator("#nome-negocio").evaluate((c) => { c.value = "Ana"; c.dispatchEvent(new Event("input", { bubbles: true })); }); await expect.poll(async () => (await ver())[0], { timeout: 4000 }).toBe("Ana");
  r(`na abertura: ${antes}; depois: ${imagens.join(", ")}; ${a}`); expect(antes).toBe(0); expect(await page.$$eval(".feito img", (l) => l.map((i) => i.loading))).toEqual(["lazy", "lazy", "lazy", "lazy"]); expect(a).toEqual(["Nita Modas", "#0a8f6a"]); expect(imagens.some((x) => /monique-desktop-(960|1600)/.test(x))).toBe(true);
});

/* ==================== Passo a passo ==================== */
const gui = "Passo a passo";
for (const [id, vp] of [["GUI-001", DESKTOP], ["GUI-002", CELULAR]]) {
  caso(id, { cat: gui, descricao: `Quatro passos, cada um ao lado do que explica (${vp.width}px)`, proc: "Aceitar o convite, conferir balão e parte à vista em cada passo, voltar um, digitar no nome com o balão aberto e concluir", esperado: "Balão inteiro na tela, parte da vez destacada, página usável o tempo todo; no fim o convite vira 'Rever os 4 passos'" }, async ({ page, r }) => {
    await bancada(page, vp); const convite = await page.locator("[data-convite]").textContent(); await page.click("[data-guia]"); const v = [];
    for (let i = 0; i < 4; i += 1) {
      await page.waitForFunction((n) => document.querySelector(".passeio__conta")?.textContent === `Passo ${n} de 4`, i + 1); await page.waitForTimeout(700);
      v.push(await page.evaluate(() => { const b = document.querySelector(".passeio").getBoundingClientRect(), a = document.querySelector("[data-guiado]"), q = a.getBoundingClientRect(); return { cabe: b.left >= 0 && b.right <= innerWidth && b.top >= 0 && b.bottom <= innerHeight, parte: a.classList[a.classList.length - 1], avista: q.bottom > 80 && q.top < innerHeight - 40, foco: document.activeElement.className }; }));
      if (i === 0) { await page.fill("#nome-negocio", "Nita"); await expect(page.locator("[data-rolo] .ex-marca")).toHaveText("Nita"); }
      if (i === 1) { await page.click(".passeio__simples"); await expect(page.locator(".passeio__conta")).toHaveText("Passo 1 de 4"); await page.click(".passeio__botao"); await expect(page.locator(".passeio__conta")).toHaveText("Passo 2 de 4"); }
      await page.click(".passeio__botao");
    }
    const fim = await page.evaluate(() => [!!document.querySelector(".passeio, [data-guiado]"), document.querySelector("[data-convite]").textContent, document.activeElement.className]); r(`${convite} | ${JSON.stringify(v)} | ${fim}`);
    expect(convite).toBe("Primeira vez aqui? Veja em 4 passos"); expect(v.map((x) => x.parte)).toEqual(["painel--negocio", "painel--ajustes", "palco__area", "saida"]); v.forEach((x) => expect(x).toMatchObject({ cabe: true, avista: true, foco: "passeio__titulo" })); expect(fim).toEqual([false, "Rever os 4 passos", "saida"]);
  });
}
caso("GUI-003", { cat: gui, descricao: "Esc fecha o passo a passo, e quem recebeu uma ideia não vê o convite de novato", proc: "Abrir e apertar Esc; depois abrir um link de ideia", esperado: "Fecha sem mexer em nada; com ideia recebida, a faixa ocupa o lugar do convite" }, async ({ page, r }) => {
  await bancada(page); await page.click("[data-guia]"); await page.waitForSelector(".passeio"); await page.keyboard.press("Escape"); const a = await page.locator(".passeio").count(), e = await naTela(page); await page.goto("about:blank"); await page.goto(`${DEMO}#ideia=1&r=pet`); await pronta(page); const b = [await page.locator("[data-convite]").isVisible(), await page.locator("[data-chegada]").isVisible()]; r(`balões: ${a}; ${b}`); expect(a).toBe(0); expect(e.ramo).toBe("salao"); expect(b).toEqual([false, true]);
});

/* ==================== Estados, peso, tela e acessibilidade ==================== */
const est = "Estados e desempenho";
caso("EST-001", { cat: est, descricao: "Se uma parte não baixar, a página avisa e 'Tentar de novo' funciona", proc: "Cortar a rede para compartilhar, apresentar e agenda; tentar; devolver a rede e tentar de novo", esperado: "Aviso com saída em cada uma; na segunda tentativa abre" }, async ({ page, r }) => {
  let cortar = true; await page.route(/(partilha|apresentar|agenda)\.js/, (rota) => (cortar ? rota.abort() : rota.continue())); await bancada(page); const v = [];
  for (const [alvo, pronto] of [["[data-compartilhar]", "dialog.partilha[open]"], ["[data-apresentar]", "dialog.apresenta[open]"], ["#aba-agenda", "[data-rolo] .ex-agenda"]]) { cortar = true; await page.locator(alvo).first().click(); await expect(page.locator("[data-aviso]")).toContainText("não carregou"); v.push(await page.locator("[data-aviso]").innerText()); cortar = false; await page.locator("[data-aviso] button").click(); await page.waitForSelector(pronto); await page.keyboard.press("Escape"); await page.waitForTimeout(150); }
  r(v.map((x) => x.replace(/\n/g, " ")).join(" | ")); expect(v).toHaveLength(3);
});

caso("EST-003", { cat: est, descricao: "Tocar na aba que já está aberta não apaga o que foi marcado nela", proc: "Na agenda, marcar um horário e escrever o nome; rolar; tocar de novo em Agenda; abrir o link /demonstracoes/#agenda na mesma página", esperado: "Horário e nome continuam; a tela volta ao alto" }, async ({ page, r }) => {
  await bancada(page, DESKTOP, "#agenda"); await page.waitForSelector("[data-rolo] > .ex-agenda"); await page.locator(".ex-hora input:not(:disabled)").first().evaluate((e) => e.click()); await page.fill("[data-rolo] [name=nome]", "Marina"); await page.locator("[data-rolo]").evaluate((e) => { e.scrollTop = 200; });
  const ver = () => page.evaluate(() => [document.querySelectorAll(".ex-hora input:checked").length, (document.querySelector("[data-rolo] [name=nome]") || {}).value, document.querySelector("[data-rolo]").scrollTop]); const rolada = (await ver())[2];
  await page.locator("#aba-agenda").click(); await expect.poll(async () => (await ver())[2]).toBe(0); const a = await ver(); await colar(page, "#comparar"); await colar(page, "#agenda"); await page.waitForTimeout(400); const b = await ver();
  r(`rolagem ${rolada} → ${a[2]}; ${JSON.stringify(a)}; ${JSON.stringify(b)}`); expect(rolada).toBeGreaterThan(20); expect(a).toEqual([1, "Marina", 0]); expect(b.slice(0, 2)).toEqual([1, "Marina"]);
});

caso("EST-004", { cat: est, descricao: "O aviso com 'Desfazer' ou 'Tentar de novo' nasce à vista, em qualquer tela", proc: "Em celular baixo, pequeno, deitado e computador: com o arquivo cortado, tocar em 'Compartilhar'; tocar em 'Voltar ao começo' e em seguida em 'Apresentar'; ver onde o aviso aparece e se algo o cobre", esperado: "Inteiro dentro da janela, com o botão por cima de tudo e sem tapar as ações da apresentação; 'Desfazer' funciona" }, async ({ browser, r }) => {
  const base = test.info().project.use.baseURL, vistos = [], ruins = [];
  for (const [w, h] of [[390, 664], [320, 568], [844, 390], [1440, 900]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, locale: "pt-BR", isMobile: w < 900, hasTouch: w < 900 }), p = await ctx.newPage(); await p.route(/partilha\.js/, (rota) => rota.abort()); await p.goto(base + DEMO); await pronta(p); await p.fill("#nome-negocio", "Nita"); await p.waitForTimeout(600);
    const onde = async (nome) => { await p.waitForTimeout(550); const v = await p.evaluate(() => { const a = document.querySelector("[data-aviso]").getBoundingClientRect(), b = document.querySelector("[data-aviso] button").getBoundingClientRect(), e = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); const acoes = document.querySelector("dialog[open] .apresenta__acoes"), q = acoes && acoes.getBoundingClientRect(); return [Math.round(a.top), Math.round(a.bottom), a.top >= 0 && a.bottom <= innerHeight && a.left >= 0 && a.right <= innerWidth && !(q && a.bottom > q.top && a.top < q.bottom && a.right > q.left && a.left < q.right), !!e && !!e.closest("[data-aviso]")]; }); vistos.push(`${w}×${h} ${nome}: ${v}`); if (!v[2] || !v[3]) ruins.push(vistos[vistos.length - 1]); };
    for (const [nome, alvo] of [["compartilhar", ".saida [data-compartilhar]"], ["voltar ao começo", "[data-restaurar]"]]) { await p.locator(alvo).evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" })); await p.waitForTimeout(250); await p.locator(alvo).click(); await onde(nome); }
    await p.locator("[data-apresentar]").evaluate((e) => e.click()); await p.waitForSelector("dialog.apresenta[open]"); await onde("apresentando"); await p.locator("[data-aviso] button").click(); await expect(p.locator("#nome-negocio")).toHaveValue("Nita"); await ctx.close();
  }
  r(vistos.join("; ")); expect(ruins).toEqual([]);
});

caso("EST-005", { cat: est, descricao: "Outra ideia chega com uma janela aberta: a janela fecha e a faixa aparece", proc: "Em 390 e 1440 px, com Compartilhar, a apresentação, o orçamento ou o passo a passo abertos, abrir outro link na mesma aba", esperado: "Nada aberto falando da ideia de antes, a faixa à vista, a tela de volta ao lugar e, ao tocar em 'Voltar à minha', o que já estava marcado no orçamento" }, async ({ browser, r }) => {
  test.slow(); // abre a página muitas vezes: numa máquina ocupada passa de 1 minuto
  const base = test.info().project.use.baseURL, vistos = [], ruins = [];
  const janelas = { ...JANELAS, orçamento: [, async (p) => { await p.locator(".saida [data-orcamento]").click(); await p.waitForSelector("dialog.orc[open]"); await p.locator("[name=orc-hoje][value=redes]").evaluate((e) => e.click()); }], "passo a passo": [, async (p) => { await p.click("[data-guia]"); await p.waitForSelector(".passeio"); }] };
  for (const vp of [CELULAR, DESKTOP]) for (const nome of ["partilha", "apresenta", "orçamento", "passo a passo"]) {
    const ctx = await browser.newContext({ viewport: vp, locale: "pt-BR" }), p = await ctx.newPage(); await p.goto(base + DEMO); await pronta(p); await p.fill("#nome-negocio", "Nita"); await p.waitForTimeout(600); await janelas[nome][1](p); await p.waitForTimeout(400);
    await p.evaluate(() => { location.hash = "#ideia=1&r=loja&n=Loja%20da%20Ana"; }); await expect(p.locator("[data-rolo] .ex-marca").first()).toHaveText("Loja da Ana"); await p.waitForTimeout(900);
    const v = await p.evaluate(() => { const f = document.querySelector("[data-chegada]").getBoundingClientRect(), e = document.elementFromPoint(f.left + 24, f.top + 24); return { abertas: document.querySelectorAll("dialog[open], .passeio").length, faixa: f.top >= 0 && f.bottom <= innerHeight && !!e && !!e.closest("[data-chegada]"), tela: !!document.querySelector(".palco > .palco__area [data-rolo]"), presa: /janela-aberta|orc-aberto|lenis-stopped/.test(document.documentElement.className) }; });
    if (v.abertas || !v.faixa || !v.tela || v.presa) { ruins.push(`${vp.width} ${nome}: ${JSON.stringify(v)}`); await ctx.close(); continue; }
    if (nome === "orçamento") { await p.locator("[data-minha]").click(); await expect(p.locator("#nome-negocio")).toHaveValue("Nita"); await p.locator(".saida [data-orcamento]").click(); await p.waitForSelector("dialog.orc[open]"); await p.locator(".orc__passos button").last().click(); v.marcado = (await p.inputValue(".orc__papel")).includes("Hoje: só no Instagram ou WhatsApp"); }
    else { await p.locator(".saida [data-compartilhar]").click(); await p.waitForSelector("dialog.partilha[open]"); v.link = /[&]r=loja/.test(await p.inputValue(".partilha__link")); }
    vistos.push(`${vp.width} ${nome}: ${JSON.stringify(v)}`); if (v.marcado === false || v.link === false) ruins.push(vistos[vistos.length - 1]); await ctx.close();
  }
  r(vistos.join("; ")); expect(ruins).toEqual([]);
});

caso("EST-006", { cat: est, descricao: "Girar o celular ou mudar o tamanho da janela com algo aberto: o desenho acompanha", proc: "Abrir Compartilhar e a apresentação num tamanho e mudar para outro, nos dois sentidos; medir se cada cópia do exemplo enche a moldura", esperado: "Cópia do tamanho da moldura (até 1 px), sem sobra lateral, e o QR Code só fica sozinho à vista em tela larga" }, async ({ browser, r }) => {
  const base = test.info().project.use.baseURL, vistos = [], ruins = [];
  const voltas = [["partilha", [844, 390], [390, 844]], ["partilha", [390, 844], [844, 390]], ["partilha", [1440, 900], [700, 900]], ["apresenta", [844, 390], [390, 844]], ["apresenta", [390, 844], [844, 390]], ["apresenta", [1600, 1000], [1300, 700]]];
  for (const [nome, de, para] of voltas) {
    const toque = de[0] < 900, ctx = await browser.newContext({ viewport: { width: de[0], height: de[1] }, locale: "pt-BR", isMobile: toque, hasTouch: toque }), p = await ctx.newPage(); await p.goto(base + DEMO); await pronta(p); await JANELAS[nome][1](p); await p.waitForTimeout(500);
    await p.setViewportSize({ width: para[0], height: para[1] }); await p.waitForTimeout(700);
    const v = await p.evaluate(() => { const d = document.querySelector("dialog[open]"), folgas = [...d.querySelectorAll(".tela__rolo")].filter((e) => e.checkVisibility()).map((e) => { const a = e.getBoundingClientRect(), b = e.parentElement.getBoundingClientRect(); return [Math.round(a.width - b.width), Math.round(a.height - b.height)]; }), qr = d.querySelector(".partilha__codigo"); return { folgas, sobra: document.documentElement.scrollWidth - document.documentElement.clientWidth, qr: qr ? qr.checkVisibility() : null, larga: matchMedia("(width >= 52em)").matches }; });
    const linha = `${nome} ${de.join("×")} → ${para.join("×")}: ${JSON.stringify(v)}`; vistos.push(linha); if (!v.folgas.length || v.folgas.flat().some((x) => Math.abs(x) > 1) || v.sobra > 0 || (v.qr !== null && v.qr !== v.larga)) ruins.push(linha); await ctx.close();
  }
  r(vistos.join("; ")); expect(ruins).toEqual([]);
});

caso("EST-002", { cat: est, descricao: "Na abertura só desce o que a bancada usa", proc: "Listar os arquivos pedidos ao abrir em 390 px", esperado: "Compartilhar, apresentar, passo a passo, logo, comparação, QR e orçamento ficam para quando alguém usar" }, async ({ page, r }) => {
  const nomes = []; page.on("request", (q) => nomes.push(new URL(q.url()).pathname.split("/").pop())); await bancada(page, CELULAR); await page.waitForTimeout(900); const cedo = nomes.filter((n) => /^(partilha|apresentar|guia|logo|real|qr|espelho|orcamento|pedido)\.js$|^(janelas|orcamento)\.css$|gilda/.test(n)); r(`${nomes.length} arquivos; antes da hora: ${cedo.join(", ") || "nenhum"}`); expect(cedo).toEqual([]); expect(nomes.length).toBeLessThanOrEqual(46);
});

const JANELAS = {
  partilha: ["", async (p) => { await p.locator(".saida [data-compartilhar]").evaluate((e) => e.click()); await p.waitForSelector(".partilha__tela .ex"); }, "dialog.partilha", [".partilha__fechar"]],
  apresenta: ["", async (p) => { await p.locator("[data-apresentar]").evaluate((e) => e.click()); await p.waitForSelector("dialog.apresenta[open]"); }, "dialog.apresenta", [".apresenta__fechar", ".apresenta__acoes .button--action", "#aba-painel"]],
  chegada: ["#ideia=1&r=servicos&f=tom&l=vitrine&c=b8471d&s=site,agenda,whatsapp", async () => {}, ".chegada", []],
};
for (const [i, [w, h]] of [[320, 568], [390, 844], [844, 390], [768, 1024], [1024, 768], [1920, 1080]].entries()) {
  caso(`EST-01${i}`, { cat: est, descricao: `Compartilhar, apresentar e ideia recebida cabem em ${w}×${h}`, proc: "Abrir cada uma com nome e ramo longos e medir estouro e botões", esperado: "Nada passa das bordas e os botões principais ficam na tela" }, async ({ browser, page, r }) => {
    const ruins = [];
    for (const [nome, [hash, preparar, caixa, botoes]] of Object.entries(JANELAS)) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, locale: "pt-BR", isMobile: w < 900, hasTouch: w < 900 }), p = await ctx.newPage(); await p.addInitScript((tem) => { if (!tem && !sessionStorage.getItem("mdn-demo")) sessionStorage.setItem("mdn-demo", JSON.stringify({ nome: "Restaurante Encontro Bom", ramo: "comida" })); }, !!hash); await p.goto(new URL(DEMO + hash, process.env.BASE_URL || "http://127.0.0.1:4173").href); await pronta(p); await preparar(p); await p.waitForTimeout(600);
      const m = await p.evaluate(([s, l]) => { const c = document.querySelector(s), fora = [...c.querySelectorAll("button, a, p, h2, h3, dd, small, input")].filter((e) => !e.closest("[inert], [data-rolo]") && !e.matches(".visually-hidden, .visually-hidden *") && e.getBoundingClientRect().width > 1 && (e.getBoundingClientRect().right > innerWidth + 1 || e.getBoundingClientRect().left < -1 || (e.tagName !== "INPUT" && getComputedStyle(e).display !== "inline" && e.scrollWidth > e.clientWidth + 1))).map((e) => e.className || e.tagName); return { lado: document.documentElement.scrollWidth - document.documentElement.clientWidth, fora, somem: l.filter((b) => { const q = document.querySelector(b).getBoundingClientRect(); return q.width === 0 || q.bottom > innerHeight + 1 || q.top < -1; }) }; }, [caixa, botoes]);
      if (m.lado > 0 || m.fora.length || m.somem.length) ruins.push(`${nome}: ${JSON.stringify(m)}`); await ctx.close();
    }
    r(ruins.join("; ") || "tudo cabe"); expect(ruins).toEqual([]);
  });
}

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
// a resposta de um botão ("Link copiado") dura 2,6 s; aqui ela fica, para dar tempo de medir
const segurar = (p) => p.evaluate(() => { const antes = window.setTimeout; window.setTimeout = (f, t, ...a) => (t === 2600 ? 0 : antes(f, t, ...a)); });
const ESTADOS = [
  ["ideia recebida", "#ideia=1&r=pet&f=tom&c=0a8f6a&s=site,agenda", async () => {}],
  ["compartilhar, com nome e link copiado", "", async (p) => { await segurar(p); await p.fill("#nome-negocio", "Nita"); await JANELAS.partilha[1](p); await p.locator(".partilha__nome input").check(); await p.locator(".partilha__copiar button").click(); await p.waitForSelector(".partilha__copiar [data-resposta]"); }],
  ["apresentação", "", JANELAS.apresenta[1]],
  ["passo a passo", "", async (p) => { await p.click("[data-guia]"); await p.waitForSelector(".passeio"); await p.click(".passeio__botao"); }],
  ["cor clara com aviso de código errado e resumo copiado", "", async (p) => { await segurar(p); await p.locator("[data-copiar]").click(); await p.waitForSelector("[data-copiar][data-resposta]"); await p.fill("[data-cor-codigo]", "#ffe600"); await p.press("[data-cor-codigo]", "Enter"); await marcar(p, "input[name=tema][value=tom]"); await p.fill("[data-cor-codigo]", "zzz"); await p.press("[data-cor-codigo]", "Enter"); }],
  ["logo escolhido, com a cor dele aplicada", "", async (p) => { await segurar(p); await marcar(p, "input[name=marca][value=logo]"); await porLogo(p, "l.png", comMargem([10, 143, 106])); await p.locator(p.viewportSize().width > 1000 ? "[data-abre=marca]" : "button[data-ferramenta=marca]").click(); await p.locator("[data-logo-cor]").click(); await p.waitForSelector("[data-logo-cor][data-resposta]"); }],
  ["comparação com projeto real", "", async (p) => { await ateReal(p); await p.waitForTimeout(1000); }],
];
let n = 0;
for (const [nome, hash, preparar] of ESTADOS) for (const vp of [CELULAR, DESKTOP]) {
  n += 1;
  caso(`EST-0${19 + n}`, { cat: "Acessibilidade e movimento reduzido", descricao: `Demonstrações, ${nome} (${vp.width}px): sem violações automáticas WCAG 2.2 AA`, proc: "Preparar o estado e rodar o axe-core com as regras A e AA", esperado: "0 violações" }, async ({ page, r }) => {
    await bancada(page, vp, hash); await preparar(page); await page.waitForTimeout(700); const res = await new AxeBuilder({ page }).withTags(TAGS).analyze(), ruins = textoSumido(res);
    for (const v of res.violations) { const nos = []; for (const alvo of v.nodes.map((x) => x.target.join(" "))) { if (v.id === "target-size") { await page.locator(alvo).first().evaluate((e) => e.scrollIntoView({ block: "center" })); if (!(await new AxeBuilder({ page }).include(alvo).withRules(["target-size"]).analyze()).violations.length) continue; } nos.push(alvo); } if (nos.length) ruins.push(`${v.id} (${nos.slice(0, 3).join("; ")})`); }
    r(ruins.join(" | ") || "0 violações"); expect(ruins).toEqual([]);
  });
}

caso("EST-041", { cat: "Acessibilidade e movimento reduzido", descricao: "Com o mouse em cima, pressionado ou com foco, nenhum texto fica ilegível", proc: "Na bancada (cor clara), em Compartilhar, na apresentação e nas etapas 1 e 5 do orçamento, forçar hover, active e focus-visible em todos os controles e medir o contraste", esperado: "Contraste de 4,5:1 ou mais em todos, e nenhum texto da cor do fundo" }, async ({ browser, r }) => {
  test.slow(); // abre a página muitas vezes: numa máquina ocupada passa de 1 minuto
  const base = test.info().project.use.baseURL, ruins = []; let controles = 0, mudaram = 0;
  const cenas = [["bancada", "#ideia=1&r=pet&c=ffe600&f=tom&l=cartaz&s=site", async () => {}], ["compartilhar", "", async (p) => { await partilhar(p); }], ["apresentação", "", async (p) => { await p.click("[data-apresentar]"); await p.waitForSelector("dialog.apresenta[open]"); }], ...[1, 5].map((n) => [`orçamento ${n}`, "", async (p) => { await p.locator(".saida [data-orcamento]").click(); await p.waitForSelector("dialog.orc[open]"); await p.locator(".orc__passos button").nth(n - 1).click(); }])];
  for (const [nome, hash, preparar] of cenas) {
    const ctx = await browser.newContext({ viewport: DESKTOP, locale: "pt-BR", reducedMotion: "reduce" }), p = await ctx.newPage(); await p.goto(base + DEMO + hash); await pronta(p); await preparar(p); await p.waitForTimeout(600);
    const s = await ctx.newCDPSession(p), quais = "a[href], button, label, summary, input, textarea", cores = () => p.$$eval(quais, (l) => l.map((e) => { const x = getComputedStyle(e); return x.color + x.backgroundColor + x.borderColor + x.textDecorationColor; })); await s.send("DOM.enable"); await s.send("CSS.enable"); const { root } = await s.send("DOM.getDocument", { depth: 0 }), { nodeIds } = await s.send("DOM.querySelectorAll", { nodeId: root.nodeId, selector: quais }), antes = await cores(); controles += nodeIds.length;
    for (const forcar of [["hover"], ["hover", "active"], ["focus", "focus-visible"]]) {
      for (const nodeId of nodeIds) await s.send("CSS.forcePseudoState", { nodeId, forcedPseudoClasses: forcar }); await p.waitForTimeout(350); mudaram += (await cores()).filter((x, i) => x !== antes[i]).length;
      const res = await new AxeBuilder({ page: p }).withRules(["color-contrast"]).analyze(); ruins.push(...[...res.violations.flatMap((v) => v.nodes.map((x) => x.target.join(" "))), ...textoSumido(res)].map((x) => `${nome}, ${forcar.join("+")}: ${x}`));
    }
    await ctx.close();
  }
  r(`${controles} controles, ${mudaram} mudanças de cor; ${ruins.join(" | ") || "todos legíveis"}`); expect(mudaram).toBeGreaterThan(100); expect(ruins).toEqual([]);
});

caso("EST-042", { cat: "Acessibilidade e movimento reduzido", descricao: "Texto selecionado continua legível em todas as superfícies", proc: "No início, em Dúvidas, em Demonstrações (com cor clara) e na revisão do orçamento, ler a cor de seleção de cada texto sobre o fundo dele", esperado: "4,5:1 ou mais em todos" }, async ({ page, r }) => {
  const medir = () => page.evaluate(() => {
    const x = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true }), rgba = (c) => { x.clearRect(0, 0, 1, 1); x.fillStyle = c; x.fillRect(0, 0, 1, 1); const d = x.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; }, por = (f, t) => [0, 1, 2].map((i) => f[i] * f[3] + t[i] * (1 - f[3]));
    const luz = (c) => { const [r1, g, b] = c.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)); return 0.2126 * r1 + 0.7152 * g + 0.0722 * b; }, razao = (m, n) => { const [p, q] = [luz(m), luz(n)].sort((i, j) => j - i); return (p + 0.05) / (q + 0.05); };
    const fundo = (e) => { const l = []; for (let n = e; n; n = n.parentElement) { const c = rgba(getComputedStyle(n).backgroundColor); if (c[3] > 0) l.push(c); if (c[3] > 0.99) break; } return l.reverse().reduce((b, c) => por(c, b), [6, 6, 10]); };
    return [...document.querySelectorAll("p, h1, h2, h3, h4, li, td, th, a, button, label, textarea, small, strong, dd, dt")].filter((e) => (e.textContent.trim() || e.value) && e.checkVisibility() && !e.closest("[inert]")).map((e) => { const s = getComputedStyle(e, "::selection"), f = por(rgba(s.backgroundColor), fundo(e)); return [razao(por(rgba(s.color), f), f), `${e.tagName}.${e.className}`]; }).sort((i, j) => i[0] - j[0]);
  });
  const vistos = []; for (const [nome, ir] of [["início", () => abrir(page, "/", DESKTOP)], ["dúvidas", () => abrir(page, "/duvidas/", DESKTOP)], ["demonstrações", () => bancada(page, DESKTOP, "#ideia=1&r=pet&c=ffe600&f=claro")], ["revisão", async () => { await page.locator(".saida [data-orcamento]").click(); await page.waitForSelector("dialog.orc[open]"); await page.locator(".orc__passos button").last().click(); await page.waitForSelector(".orc__papel"); }]]) { await ir(); const l = await medir(); vistos.push([nome, l.length, +l[0][0].toFixed(2), l[0][1]]); }
  r(vistos.map((v) => `${v[0]}: ${v[1]} textos, pior ${v[2]}:1 (${v[3]})`).join("; ")); expect(vistos.every((v) => v[1] > 20 && v[2] >= 4.5)).toBe(true);
});

caso("EST-040", { cat: "Acessibilidade e movimento reduzido", descricao: "Com 'reduzir movimento', as partes novas aparecem sem animação", pre: "Chromium com prefers-reduced-motion: reduce.", proc: "Emular reduce, abrir compartilhar, apresentar, passo a passo e a comparação e procurar animações; no celular, andar os 4 passos medindo a rolagem", esperado: "Nenhuma animação em andamento, o corte já no meio e a página indo de uma vez a cada passo" }, async ({ page, r }) => {
  await page.emulateMedia({ reducedMotion: "reduce" }); await bancada(page); const v = {}, rodando = () => page.evaluate(() => document.getAnimations().filter((a) => a.effect.target && a.effect.target.closest("dialog, .passeio, .palco, .cotejo") && a.playState === "running" && a.effect.getTiming().duration > 1).length);
  await partilhar(page); v.partilha = await rodando(); await page.keyboard.press("Escape"); await page.click("[data-apresentar]"); await page.waitForSelector("dialog.apresenta[open]"); v.apresenta = await rodando(); await page.keyboard.press("Escape"); await page.click("[data-guia]"); await page.waitForSelector(".passeio"); v.passeio = await rodando(); await page.keyboard.press("Escape"); await ateReal(page); await page.waitForTimeout(300); v.cotejo = await rodando(); const corte = await page.locator("[data-cotejo-quadro]").evaluate((q) => q.style.getPropertyValue("--corte")); r(`${JSON.stringify(v)}; corte ${corte}`); expect(Object.values(v)).toEqual([0, 0, 0, 0]); expect(corte).toBe("50%");
  await page.setViewportSize(CELULAR); await page.evaluate(() => scrollTo(0, 0)); await page.click("[data-guia]"); await page.waitForSelector(".passeio"); const alturas = [];
  for (let i = 0; i < 3; i += 1) alturas.push(await page.evaluate(async () => { const antes = scrollY; document.querySelector(".passeio__botao").click(); await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))); const logo = Math.round(scrollY); await new Promise((ok) => setTimeout(ok, 700)); return [Math.round(antes), logo, Math.round(scrollY)]; }));
  r(`${JSON.stringify(v)}; corte ${corte}; rolagem [antes, logo, depois]: ${JSON.stringify(alturas)}`); expect(alturas.every(([, logo, fim]) => Math.abs(logo - fim) <= 1)).toBe(true); expect(alturas.some(([antes, , fim]) => Math.abs(fim - antes) > 100)).toBe(true);
});
