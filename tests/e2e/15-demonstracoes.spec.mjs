// Página Demonstrações: bancada (personalizador), quatro exemplos, comparador e o que não pode sair do navegador.
import { caso, expect, abrir, monitorar, larguras } from "../helpers.mjs";
import { CORES, RAMOS, FIGURAS } from "../../demonstracoes/assets/js/dados.js";
import { readFile } from "node:fs/promises";

const cat = "Demonstrações";
const DEMO = "/demonstracoes/";
const DESKTOP = { width: 1440, height: 900 };
const CELULAR = { width: 390, height: 844 };
const EXEMPLOS = ["site", "catalogo", "agenda", "painel"];
const CLASSE = { site: ".ex-site", catalogo: ".ex-loja", agenda: ".ex-agenda", painel: ".ex-painel" };

const bancada = async (page, vp = DESKTOP, estado = null, rota = DEMO) => {
  if (estado) await page.addInitScript((e) => { if (!sessionStorage.getItem("mdn-demo")) sessionStorage.setItem("mdn-demo", JSON.stringify(e)); }, estado);
  await abrir(page, rota, vp);
  await page.waitForSelector("[data-bancada][data-pronta]");
};
const aba = async (page, id) => { await page.locator(`#aba-${id}`).click(); await page.waitForSelector(CLASSE[id]); };
// rádios e caixas ficam invisíveis por baixo do desenho: o clique vai no próprio controle
const marcar = (page, seletor) => page.locator(seletor).evaluate((el) => el.click());
const aviso = (page) => page.locator("[data-aviso]");

caso("DEMO-001", { cat, descricao: "Os quatro exemplos abrem pelas abas, com mouse e com o teclado", proc: "Clicar em cada aba; depois usar seta para a direita, End e Home", esperado: "Uma aba selecionada por vez, só ela no Tab, e o exemplo certo na tela" }, async ({ page, r }) => {
  await bancada(page); const vistos = [];
  for (const id of EXEMPLOS) { await aba(page, id); vistos.push(await page.evaluate(() => [...document.querySelectorAll(".aba")].map((b) => `${b.getAttribute("aria-selected")}${b.tabIndex}`).join(" "))); }
  await aba(page, "site"); await page.locator("#aba-site").focus();
  await page.keyboard.press("ArrowRight"); await page.waitForSelector(".ex-loja");
  await page.keyboard.press("End"); await page.waitForSelector(".ex-painel");
  await page.keyboard.press("Home"); await page.waitForSelector(".ex-site");
  r(vistos.join(" | "));
  vistos.forEach((v, i) => expect(v.split(" ").map((x) => x.startsWith("true"))).toEqual(EXEMPLOS.map((_, k) => k === i)));
  expect(await page.evaluate(() => document.activeElement.id)).toBe("aba-site");
});

caso("DEMO-002", { cat, descricao: "O nome digitado aparece na hora e entra sempre como texto", proc: "Escrever um nome comum e depois uma tentativa de HTML; ler marca, letreiro e endereço", esperado: "Nome em todos os lugares; a tentativa vira letras, sem criar elemento nem executar nada" }, async ({ page, r }) => {
  await bancada(page);
  await page.fill("#nome-negocio", "Ótica São João");
  const a = await page.evaluate(() => ({ marca: document.querySelector(".ex-marca").textContent, letreiro: [...document.querySelectorAll(".letreiro span")].map((s) => s.textContent).join(" "), endereco: document.querySelector(".tela__endereco").textContent }));
  await page.fill("#nome-negocio", "<img src=x onerror=f()>");
  const b = await page.evaluate(() => ({ marca: document.querySelector(".ex-marca").textContent, imagens: document.querySelectorAll("[data-rolo] img").length }));
  r(`${JSON.stringify(a)} | ${JSON.stringify(b)}`);
  expect(a).toEqual({ marca: "Ótica São João", letreiro: "ÓTICA SÃO JOÃO", endereco: "oticasaojoao.exemplo" });
  expect(b).toEqual({ marca: "<img src=x onerror=f()>", imagens: 0 });
  expect(await page.locator("#nome-negocio").getAttribute("maxlength")).toBe("26");
});

caso("DEMO-003", { cat, descricao: "O exemplo que vem no HTML é igual ao que o JavaScript desenha", proc: "Comparar a marcação de dentro da tela no HTML servido e depois de a página ligar", esperado: "Mesma marcação (fora a medida do letreiro): nada pula quando o JavaScript assume" }, async ({ page, request, r }) => {
  const html = await (await request.get(DEMO)).text();
  await bancada(page);
  const [estatico, vivo] = await page.evaluate((fonte) => {
    const doc = new DOMParser().parseFromString(fonte, "text/html");
    const limpar = (ex) => { ex = ex.cloneNode(true); ex.removeAttribute("inert"); ex.querySelector(".letreiro").removeAttribute("style"); return ex.outerHTML.replace(/>\s+</g, "><").replace(/\s+/g, " "); };
    return [limpar(doc.querySelector("[data-rolo] > .ex")), limpar(document.querySelector("[data-rolo] > .ex"))];
  }, html);
  r(`${estatico.length} e ${vivo.length} caracteres`);
  expect(estatico).toBe(vivo);
});

const luz = (hex) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const contraste = (a, b) => { const [x, y] = [luz(a), luz(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
caso("DEMO-004", { cat, descricao: "As oito cores do personalizador são legíveis", proc: "Calcular o contraste do texto sobre cada cor e da cor usada como texto nos fundos claro e escuro", esperado: "Todos com pelo menos 4,5:1" }, async ({ r }) => {
  const medidas = Object.entries(CORES).map(([id, c]) => [id, contraste(c.cor, c.sobre), contraste(c.noClaro, "#f4f4f8"), contraste(c.noEscuro, "#1c1c26")]);
  r(medidas.map(([id, ...m]) => `${id} ${m.map((x) => x.toFixed(1)).join("/")}`).join(", "));
  medidas.forEach(([, ...m]) => m.forEach((x) => expect(x).toBeGreaterThanOrEqual(4.5)));
});

caso("DEMO-005", { cat, descricao: "Cor, fundo, composição, capa, marca e partes mudam o exemplo e voltam ao começo", proc: "Trocar cada opção, ler o resultado e apertar 'Voltar ao começo'", esperado: "Cada escolha aparece no exemplo e no estado do controle; depois tudo volta ao inicial" }, async ({ page, r }) => {
  await bancada(page);
  const ler = () => page.evaluate(() => { const ex = document.querySelector(".ex"); return { ...ex.dataset, cor: ex.style.getPropertyValue("--cor").trim(), galeria: ex.querySelector("[data-parte=galeria]").hidden, rotulo: document.querySelector("[data-valor=cor]").textContent, voltar: document.querySelector("[data-restaurar]").disabled }; });
  const antes = await ler();
  for (const s of ["cor][value=verde", "tema][value=escuro", "layout][value=cartaz", "capa][value=trama", "marca][value=simbolo", "parte][value=galeria"]) await marcar(page, `input[name=${s}]`);
  const depois = await ler();
  await page.click("[data-restaurar]"); const fim = await ler();
  r(`${JSON.stringify(antes)} → ${JSON.stringify(depois)} → ${JSON.stringify(fim)}`);
  expect(depois).toEqual({ tema: "escuro", layout: "cartaz", capa: "trama", marca: "simbolo", cor: CORES.verde.cor, galeria: true, rotulo: "Verde", voltar: false });
  expect(fim).toEqual(antes);
});

for (const [id, vp] of [["DEMO-006", DESKTOP], ["DEMO-007", CELULAR], ["DEMO-008", { width: 320, height: 640 }]]) {
  caso(id, { cat, descricao: `Todos os exemplos cabem na tela deles, em computador e celular (${vp.width}px)`, proc: "Passar pelos 7 ramos, 4 exemplos, 3 composições e 2 aparelhos com um nome longo, comparando a largura do conteúdo com a da tela", esperado: "Nenhum exemplo com rolagem lateral, e a página também não" }, async ({ page, r }) => {
    await bancada(page, vp, { nome: "Restaurante Encontro Marcado" }); const estouros = []; let vistos = 0;
    for (const aparelho of ["computador", "celular"]) {
      await page.locator(`button[data-aparelho=${aparelho}]`).evaluate((b) => b.click()); await page.waitForTimeout(260);
      for (const ramo of Object.keys(RAMOS)) {
        await marcar(page, `input[name=ramo][value=${ramo}]`);
        for (const ex of EXEMPLOS) {
          await page.locator(`#aba-${ex}`).evaluate((b) => b.click()); await page.waitForSelector(CLASSE[ex]);
          for (const layout of ex === "site" ? ["letreiro", "vitrine", "cartaz"] : ["letreiro"]) {
            if (ex === "site") await marcar(page, `input[name=layout][value=${layout}]`);
            const m = await page.evaluate(() => { const rolo = document.querySelector("[data-rolo]"); return [rolo.scrollWidth - rolo.clientWidth, document.documentElement.scrollWidth - document.documentElement.clientWidth, rolo.clientWidth]; });
            vistos += 1; if (m[0] > 1 || m[1] > 1) estouros.push(`${aparelho} ${ramo} ${ex} ${layout}: ${m}`);
          }
        }
      }
    }
    r(`${vistos} combinações; estouros: ${estouros.join("; ") || "nenhum"}`);
    expect(estouros).toEqual([]);
  });
}

caso("DEMO-009", { cat, descricao: "'Computador' mostra o desenho de 1200 px reduzido e 'Celular' o de até 375 px", proc: "Em 1440 px, trocar o aparelho e medir a largura do exemplo e a da moldura", esperado: "1200 px de largura interna ocupando a moldura inteira; no celular, largura real sem redução" }, async ({ page, r }) => {
  await bancada(page);
  const medir = () => page.evaluate(() => { const rolo = document.querySelector("[data-rolo]"), v = rolo.parentElement; return { interno: rolo.offsetWidth, visto: Math.round(rolo.getBoundingClientRect().width), moldura: v.clientWidth, alto: Math.round(rolo.getBoundingClientRect().height - v.clientHeight) }; });
  const a = await medir(); await page.click("button[data-aparelho=celular]"); await page.waitForTimeout(350); const b = await medir();
  r(`${JSON.stringify(a)} | ${JSON.stringify(b)}`);
  expect(a.interno).toBe(1200); expect(Math.abs(a.visto - a.moldura)).toBeLessThanOrEqual(1); expect(Math.abs(a.alto)).toBeLessThanOrEqual(1);
  expect(b.interno).toBe(b.moldura); expect(b.interno).toBeLessThanOrEqual(375);
});

caso("DEMO-010", { cat, descricao: "Catálogo: busca sem acento, categoria, resultado vazio e volta", proc: "Buscar 'oculos', depois 'xyz', usar 'Ver tudo' e filtrar por categoria", esperado: "1 item; aviso com o termo; 6 itens; só a categoria escolhida" }, async ({ page, r }) => {
  await bancada(page, DESKTOP, { ramo: "loja", exemplo: "catalogo" });
  const nomes = () => page.$$eval(".ex-item strong", (l) => l.map((x) => x.textContent));
  await page.fill(".ex-busca input", "oculos"); const a = await nomes();
  await page.fill(".ex-busca input", "xyz"); const vazio = await page.locator(".ex-vazio").textContent();
  await page.click(".ex-vazio button"); const b = await nomes();
  await page.click(".ex-chip >> text=Roupas"); const c = await nomes();
  r(`${a} | ${vazio} | ${b.length} | ${c}`);
  expect(a).toEqual(["Óculos de sol"]); expect(vazio).toContain("xyz"); expect(b).toHaveLength(6); expect(c).toEqual(["Camiseta básica", "Boné"]);
});

for (const [id, vp] of [["DEMO-011", DESKTOP], ["DEMO-012", CELULAR]]) {
  caso(id, { cat, descricao: `Catálogo: do carrinho ao painel (${vp.width}px)`, proc: "Pôr três unidades, tentar fechar sem nome, fechar com nome e observação, ler a mensagem e abrir o painel", esperado: "Total certo, erro ligado ao campo, mensagem pronta e o pedido entre os novos do painel, sem abrir o WhatsApp" }, async ({ page, context, r }) => {
    const janelas = []; context.on("page", (p) => janelas.push(p.url()));
    await bancada(page, vp, { ramo: "loja", exemplo: "catalogo" });
    await page.locator("[data-id=i1] [data-mais]").click(); await page.locator("[data-id=i4] [data-mais]").click(); await page.locator("[data-id=i4] [data-mais]").first().click();
    if (vp === CELULAR) await page.click(".ex-barra");
    const total = await page.locator(".ex-pedido__total strong").textContent();
    await page.click(".ex-pedido [type=submit]");
    const erro = await page.evaluate(() => { const c = document.querySelector(".ex-pedido [name=quem]"), e = document.getElementById(c.getAttribute("aria-describedby")); return { invalido: c.getAttribute("aria-invalid"), foco: document.activeElement === c, texto: e.hidden ? "" : e.textContent }; });
    await page.fill(".ex-pedido [name=quem]", "Marina"); await page.fill(".ex-pedido [name=obs]", "Cor azul"); await page.click(".ex-pedido [type=submit]");
    const mensagem = await page.$$eval(".ex-balao p", (l) => l.map((x) => x.textContent.replace(/\s/g, " ")));
    await expect(aviso(page)).toContainText("O pedido chegou no painel."); await page.click(".palco__aviso button"); await page.waitForSelector(".ex-painel");
    const cartao = await page.locator(".ex-cartao[data-novo]").first().innerText();
    r(`${total}; ${JSON.stringify(erro)}; ${mensagem.join(" / ")}; ${cartao.replace(/\n/g, " ")}`);
    expect(total.replace(/\s/g, " ")).toBe("R$ 209,70"); expect(erro).toMatchObject({ invalido: "true", foco: true }); expect(erro.texto).toContain("Escreva um nome");
    expect(mensagem).toEqual(["Olá! Quero fazer este pedido:", "1x Camiseta básica: R$ 49,90", "2x Óculos de sol: R$ 159,80", "Total: R$ 209,70", "Retirar na loja", "Obs.: Cor azul", "Nome: Marina"]);
    expect(cartao).toContain("Marina"); expect(cartao).toContain("Você acabou de pedir"); expect(janelas).toEqual([]);
  });
}

caso("DEMO-013", { cat, descricao: "Agenda: marcar, não repetir o horário, remarcar, cancelar e desfazer", proc: "Marcar o segundo horário livre; ver se ele ficou ocupado; remarcar; cancelar; desfazer; abrir o painel", esperado: "Horário marcado some dos livres, remarcação troca o comprovante, desfazer traz de volta e o painel mostra" }, async ({ page, r }) => {
  await bancada(page, DESKTOP, { exemplo: "agenda" });
  const livres = () => page.$$eval(".ex-hora input:not(:disabled)", (l) => l.map((x) => x.getAttribute("aria-label")));
  await page.locator(".ex-dia input:not(:disabled)").nth(1).evaluate((e) => e.click());
  const antes = await livres(); await page.locator(".ex-hora input:not(:disabled)").nth(1).evaluate((e) => e.click());
  await page.click(".ex-resumo [type=submit]"); await expect(page.locator("#ex-erro-agenda")).toBeVisible();
  await page.fill(".ex-resumo [name=nome]", "Marina"); await page.click(".ex-resumo [type=submit]");
  await expect(page.locator(".ex-bilhete .ex-titulo")).toHaveText("Horário marcado"); const um = await page.locator(".ex-bilhete dl").innerText();
  await page.click(".ex-bilhete >> text=Marcar outro"); const depois = await livres();
  await page.locator(".ex-hora input:not(:disabled)").nth(0).evaluate((e) => e.click()); await page.fill(".ex-resumo [name=nome]", "Marina"); await page.click(".ex-resumo [type=submit]");
  await page.click(".ex-bilhete >> text=Remarcar"); await page.locator(".ex-hora input:not(:disabled)").last().evaluate((e) => e.click()); await page.click(".ex-resumo [type=submit]");
  await expect(page.locator(".ex-bilhete .ex-titulo")).toHaveText("Horário trocado"); const dois = await page.locator(".ex-bilhete dl").innerText();
  await page.click(".ex-bilhete >> text=Cancelar"); await expect(aviso(page)).toContainText("Horário cancelado."); await page.click(".palco__aviso button");
  await expect(page.locator(".ex-bilhete")).toBeVisible();
  await page.click(".ex-bilhete >> text=Ver no painel"); await page.waitForSelector(".ex-painel"); await page.click("[data-vista=agenda]");
  const meus = await page.locator(".ex-linha[data-novo]").count();
  r(`livres ${antes.length} → ${depois.length}; ${um.replace(/\n/g, " ")} → ${dois.replace(/\n/g, " ")}; no painel: ${meus}`);
  expect(depois).not.toContain(antes[1]); expect(depois).toHaveLength(antes.length - 1); expect(dois).not.toBe(um); expect(meus).toBe(2);
});

caso("DEMO-014", { cat, descricao: "Painel: avançar pedido até o caixa, cadastrar e buscar cliente, lançar valor", proc: "Aceitar, aprontar e entregar um pedido; cadastrar 'Zuleide'; buscar; lançar 1.250,50; testar valor inválido", esperado: "O valor entregue e o lançado entram no saldo; a busca acha a cliente; o erro explica o formato" }, async ({ page, r }) => {
  await bancada(page, DESKTOP, { ramo: "loja", exemplo: "painel" });
  const num = (t) => Number(t.replace(/[^\d,]/g, "").replace(",", ".")); const vista = (v) => page.click(`.ex-lateral [data-vista=${v}]`);
  await vista("caixa"); const s0 = num(await page.locator(".ex-saldo strong").textContent());
  await vista("pedidos"); const pedido = page.locator(".ex-cartao").first(), n = await pedido.getAttribute("data-pedido"), valor = num(await pedido.locator(".ex-cartao__pe b").textContent());
  for (let i = 0; i < 3; i += 1) await page.locator(`[data-pedido="${n}"] button`).click();
  await vista("caixa"); const s1 = num(await page.locator(".ex-saldo strong").textContent());
  await page.fill(".ex-ficha [name=nome]", "Venda no balcão"); await page.fill(".ex-ficha [name=valor]", "abc"); await page.click(".ex-ficha [type=submit]"); const erro = await page.locator("#ex-erro-caixa").textContent();
  await page.fill(".ex-ficha [name=valor]", "1.250,50"); await page.click(".ex-ficha [type=submit]"); const s2 = num(await page.locator(".ex-saldo strong").textContent());
  await vista("clientes"); await page.fill(".ex-ficha [name=nome]", "Zuleide"); await page.click(".ex-ficha [type=submit]"); await page.fill(".ex-busca input", "zul");
  const achados = await page.$$eval(".ex-linha b", (l) => l.map((x) => x.textContent));
  const feitos = await page.locator(".roteiro__passo[data-feito]").count();
  r(`saldo ${s0} → ${s1} (pedido de ${valor}) → ${s2}; erro: ${erro}; achados: ${achados}; roteiro: ${feitos}/3`);
  expect(s1 - s0).toBeCloseTo(valor, 2); expect(s2 - s1).toBeCloseTo(1250.5, 2); expect(erro).toContain("maior que zero"); expect(achados).toEqual(["Zuleide"]); expect(feitos).toBe(3);
});

caso("DEMO-015", { cat, descricao: "Site de exemplo: formulário valida aqui e não envia nada", proc: "Enviar vazio e depois com nome, com o rodapé na tela, contando os pedidos de rede", esperado: "Erro no campo; depois a explicação de para onde iria; nenhum pedido além dos arquivos do próprio site, que chegam com a rolagem" }, async ({ page, r }) => {
  await bancada(page); const pedidos = [], arquivo = (q) => q.method() === "GET" && ["image", "script", "stylesheet", "font"].includes(q.resourceType()) && new URL(q.url()).origin === new URL(page.url()).origin && !new URL(q.url()).search;
  page.on("request", (q) => arquivo(q) || pedidos.push(`${q.method()} ${q.url()}`)); await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  const enviar = page.locator("[data-rolo] .ex-form [type=submit]");
  await enviar.click(); await expect(page.locator("#ex-erro-nome")).toBeVisible();
  await page.fill("#ex-nome", "Marina"); await enviar.click(); const resposta = await page.locator("[data-rolo] .ex-form__resposta").textContent();
  r(`${resposta} | pedidos: ${pedidos.length}`);
  expect(resposta).toContain("Mensagem de exemplo pronta"); expect(pedidos).toEqual([]);
});

caso("DEMO-016", { cat, descricao: "Nada do que a pessoa digita sai do navegador nem vai para o endereço", proc: "Percorrer nome, pedido, agenda, cliente e caixa olhando rede, endereço e armazenamento", esperado: "Só arquivos do próprio site por GET; endereço igual; sessão guarda as escolhas visuais, sem pedidos nem clientes; nada em localStorage ou cookies" }, async ({ page, r }) => {
  const pedidos = []; page.on("request", (q) => pedidos.push([q.method(), q.url()]));
  await bancada(page, DESKTOP, { ramo: "loja" }); await page.fill("#nome-negocio", "Segredo da Nita"); await page.waitForTimeout(600);
  await aba(page, "catalogo"); await page.locator("[data-mais]").first().click(); await page.fill("[name=quem]", "Fulana de Tal"); await page.click(".ex-pedido [type=submit]");
  await aba(page, "painel"); await page.click("[data-vista=clientes]"); await page.fill(".ex-ficha [name=nome]", "Beltrano"); await page.click(".ex-ficha [type=submit]");
  const g = await page.evaluate(() => ({ sessao: Object.entries(sessionStorage).map(([k, v]) => `${k}=${v}`).join(" "), local: localStorage.length, cookies: document.cookie, url: location.href }));
  const fora = pedidos.filter(([metodo, url]) => metodo !== "GET" || !url.startsWith(new URL(page.url()).origin) || /Segredo|Fulana|Beltrano/i.test(decodeURIComponent(url)));
  r(`${pedidos.length} pedidos, ${fora.length} estranhos; ${g.sessao}`);
  expect(fora).toEqual([]); expect(g).toMatchObject({ local: 0, cookies: "" }); expect(g.url.endsWith(DEMO)).toBe(true);
  expect(g.sessao).toContain("Segredo da Nita"); expect(g.sessao).not.toMatch(/Fulana|Beltrano/);
});

caso("DEMO-017", { cat, descricao: "As escolhas voltam ao recarregar e somem numa visita nova", proc: "Mudar nome, ramo, cor e exemplo; recarregar; abrir em outra sessão", esperado: "Tudo igual na mesma aba; começo limpo na outra" }, async ({ page, browser, r }) => {
  await bancada(page); await page.fill("#nome-negocio", "Patas"); await marcar(page, "input[name=ramo][value=pet]"); await marcar(page, "input[name=cor][value=rosa]"); await aba(page, "agenda"); await page.waitForTimeout(600);
  await page.reload(); await page.waitForSelector("[data-bancada][data-pronta]");
  const ler = (p) => p.evaluate(() => [document.querySelector("#nome-negocio").value, document.querySelector("input[name=ramo]:checked").value, document.querySelector("input[name=cor]:checked").value, document.querySelector("[aria-selected=true]").dataset.exemplo, document.querySelector(".ex-marca").textContent]);
  const a = await ler(page), outro = await browser.newContext(), p2 = await outro.newPage(); await p2.goto(new URL(DEMO, page.url()).href); await p2.waitForSelector("[data-bancada][data-pronta]"); const b = await ler(p2); await outro.close();
  r(`${a} | ${b}`);
  expect(a).toEqual(["Patas", "pet", "rosa", "agenda", "Patas"]); expect(b).toEqual(["", "salao", "violeta", "site", "Seu salão"]);
});

caso("DEMO-018", { cat, descricao: "Link direto abre no exemplo certo", proc: "Abrir /demonstracoes/#agenda e trocar para #painel", esperado: "Agenda e depois painel" }, async ({ page, r }) => {
  await bancada(page, DESKTOP, null, `${DEMO}#agenda`); const a = await page.locator(".aba[aria-selected=true]").textContent();
  await page.evaluate(() => { location.hash = "painel"; }); await page.waitForSelector(".ex-painel"); const b = await page.locator(".aba[aria-selected=true]").textContent();
  r(`${a} → ${b}`); expect([a, b]).toEqual(["Agenda", "Painel"]);
});

caso("DEMO-019", { cat, descricao: "Se um exemplo não carregar, a página avisa e continua funcionando", proc: "Bloquear agenda.js, abrir a aba Agenda, desbloquear e usar 'Tentar de novo'", esperado: "Aviso com o que fazer; o site de exemplo continua na tela; a segunda tentativa abre" }, async ({ page, r }) => {
  await page.route("**/agenda.js", (rota) => rota.abort()); await bancada(page);
  await page.locator("#aba-agenda").click(); await expect(aviso(page)).toContainText("não carregou"); const texto = await aviso(page).innerText();
  await expect(page.locator(".ex-site")).toBeVisible(); await expect(page.locator("#aba-site")).toHaveAttribute("aria-selected", "true");
  r(texto.replace(/\n/g, " "));
  await page.unroute("**/agenda.js"); expect(texto).toContain("Tentar de novo");
});

caso("DEMO-020", { cat, descricao: "Clínica: sem preço e sem pedir dado de saúde", proc: "No ramo Clínica, ler o catálogo, o pedido e os campos da agenda", esperado: "Nenhum valor em reais; só nome e observação opcional" }, async ({ page, r }) => {
  await bancada(page, DESKTOP, { ramo: "saude", exemplo: "catalogo" });
  await page.locator("[data-mais]").first().click(); const texto = await page.locator(".ex-loja").innerText(), partes = await page.$$eval("[data-partes] .opcao__nome", (l) => l.map((x) => x.textContent));
  await aba(page, "agenda"); await page.locator(".ex-dia input:not(:disabled)").last().evaluate((e) => e.click()); await page.locator(".ex-hora input:not(:disabled)").first().evaluate((e) => e.click()); const campos = await page.$$eval(".ex-resumo input", (l) => l.map((x) => x.name));
  r(`preço: ${/R\$/.test(texto)}; partes: ${partes}; campos: ${campos}`);
  expect(texto).not.toMatch(/R\$/); expect(partes).not.toContain("Preços"); expect(campos).toEqual(["nome", "obs", "lembrete"]);
});

caso("DEMO-021", { cat, descricao: "Fica claro que é exemplo, em todos os lugares", proc: "Ler a introdução, o endereço da tela, a nota final e a região rolável", esperado: "'dados inventados', endereço .exemplo, 'nada é enviado' e nome acessível com 'dados inventados'" }, async ({ page, r }) => {
  await bancada(page);
  const t = await page.evaluate(() => [document.querySelector(".bancada__texto").textContent, document.querySelector(".tela__endereco").textContent, document.querySelector(".saida__nota").textContent, document.querySelector("[data-rolo]").getAttribute("aria-label")]);
  r(t.join(" | ")); expect(t[0]).toContain("dados inventados"); expect(t[1]).toMatch(/\.exemplo$/); expect(t[2]).toContain("nada é enviado"); expect(t[3]).toContain("dados inventados");
});

caso("DEMO-022", { cat, descricao: "Copiar resumo leva as escolhas visuais", proc: "Escolher vitrine, azul e um nome; copiar; ler a área de transferência", esperado: "Uma linha por escolha, sem nada técnico" }, async ({ page, context, r }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]).catch(() => {}); await bancada(page);
  await page.fill("#nome-negocio", "Salão da Praia"); await marcar(page, "input[name=layout][value=vitrine]"); await marcar(page, "input[name=cor][value=azul]");
  await page.click("[data-copiar]"); await expect(page.locator("[data-copiar]")).toHaveText("Resumo copiado"); const t = await page.evaluate(() => navigator.clipboard.readText());
  r(t.replace(/\n/g, " / "));
  expect(t.split("\n")).toEqual(["Exemplo: site (salão ou estética)", "Nome do negócio: Salão da Praia", "Cor: azul, com fundo claro", "Composição: vitrine, com objeto na capa", "Partes: serviços, galeria, perguntas e contato"]);
});

caso("DEMO-023", { cat, descricao: "Dados dos exemplos completos e coerentes", proc: "Conferir cada ramo: 6 itens com desenho existente, ação que leva a um exemplo real, dias e horários válidos", esperado: "Sete ramos sem furo" }, async ({ r }) => {
  const furos = [];
  Object.entries(RAMOS).forEach(([id, x]) => {
    if (x.catalogo.itens.length !== 6) furos.push(`${id}: ${x.catalogo.itens.length} itens`);
    x.catalogo.itens.forEach((i) => { if (!FIGURAS[i.figura]) furos.push(`${id}: sem desenho ${i.figura}`); if (!x.catalogo.semPreco && !(i.preco > 0)) furos.push(`${id}: ${i.nome} sem preço`); });
    if (!EXEMPLOS.includes(x.site.acao[1])) furos.push(`${id}: ação leva a ${x.site.acao[1]}`);
    if (!x.agenda.dias.length || x.agenda.das >= x.agenda.ate) furos.push(`${id}: agenda`);
    if (!CORES[x.cor]) furos.push(`${id}: cor`);
  });
  r(`${Object.keys(RAMOS).length} ramos; furos: ${furos.join("; ") || "nenhum"}`); expect(Object.keys(RAMOS)).toHaveLength(7); expect(furos).toEqual([]);
});

caso("DEMO-024", { cat, descricao: "Com 'reduzir movimento' a troca de exemplo e de aparelho é imediata", pre: "Chromium com prefers-reduced-motion: reduce.", proc: "Emular reduce, trocar aba e aparelho e procurar animações em andamento", esperado: "Nenhuma animação da bancada rodando" }, async ({ page, r }) => {
  await page.emulateMedia({ reducedMotion: "reduce" }); await bancada(page); await aba(page, "catalogo"); await page.locator("[data-mais]").first().click(); await page.fill("[name=quem]", "Ana"); await page.click(".ex-pedido [type=submit]");
  await expect(aviso(page)).not.toBeEmpty(); const n = await page.evaluate(() => document.getAnimations().filter((a) => a.effect.target && a.effect.target.closest("[data-bancada]") && a.animationName).length);
  r(`${n} animações`); expect(n).toBe(0);
});

caso("DEMO-025", { cat, descricao: "Agenda: o horário marcado ocupa o serviço inteiro, não só o começo", proc: "Em 28 dias, comparar os horários de 30 min sem reserva e com uma reserva de 1 hora às 10h", esperado: "Só 10h e 10h30 mudam" }, async ({ page, r }) => {
  await bancada(page);
  const mudou = await page.evaluate(async () => {
    const { horarios } = await import("/demonstracoes/assets/js/agenda.js"), agenda = { dias: [0, 1, 2, 3, 4, 5, 6], das: 8, ate: 18 }, vistos = {};
    for (let d = 1; d <= 28; d++) {
      const iso = `2030-01-${String(d).padStart(2, "0")}`, sem = horarios("salao", agenda, iso, 30), com = horarios("salao", agenda, iso, 30, [{ iso, min: 600, dura: 60 }]);
      com.forEach((x, i) => { if (x.cheio !== sem[i].cheio) vistos[x.hora] = (vistos[x.hora] || 0) + 1; });
    }
    return vistos;
  });
  r(JSON.stringify(mudou)); expect(Object.keys(mudou).sort()).toEqual(["10h", "10h30"]);
});

caso("DEMO-026", { cat, descricao: "Se a bancada não carregar, somem os controles e fica o aviso com saída", proc: "Bloquear bancada.js, abrir em 390 px e procurar controles, exemplo parado e aviso", esperado: "Nenhum controle sem função; exemplo e links de projetos e WhatsApp à vista" }, async ({ page, r }) => {
  await page.route("**/bancada.js", (rota) => rota.abort()); await abrir(page, DEMO, CELULAR); await expect(page.locator(".palco__semjs")).toBeVisible();
  const mortos = await page.locator("#bancada button, #bancada input").evaluateAll((l) => l.filter((x) => x.getBoundingClientRect().height > 0 && !x.closest("[inert]")).length), links = await page.locator(".palco__semjs a").evaluateAll((l) => l.map((a) => new URL(a.href).host + new URL(a.href).hash));
  await expect(page.locator(".ex-letreiro")).toBeVisible(); r(`controles à vista: ${mortos}; saídas: ${links.join(", ")}`); expect(mortos).toBe(0); expect(links).toHaveLength(2); expect(links[1]).toBe("wa.me");
});

caso("DEMO-027", { cat, descricao: "Agenda: para hoje não existe lembrete de um dia antes", pre: "Relógio do navegador numa quarta-feira, às 15h30.", proc: "Escolher um horário de hoje e depois de amanhã; marcar para amanhã com lembrete; remarcar para hoje", esperado: "A opção só aparece para outro dia, e o comprovante de hoje sai sem lembrete" }, async ({ page, r }) => {
  await page.clock.install({ time: new Date(2027, 0, 13, 15, 30) }); await bancada(page, DESKTOP, { exemplo: "agenda" });
  const dia = (n) => page.locator(".ex-dia input").nth(n).evaluate((e) => e.click()), hora = () => page.locator(".ex-hora input:not(:disabled)").first().evaluate((e) => e.click()), opcao = page.locator(".ex-resumo [name=lembrete]"), papel = () => page.locator(".ex-bilhete dl").innerText();
  await dia(0); await hora(); const hoje = await opcao.count(); await dia(1); await hora(); const amanha = await opcao.count();
  await page.fill(".ex-resumo [name=nome]", "Marina"); await page.click(".ex-resumo [type=submit]"); const um = await papel();
  await page.click(".ex-bilhete >> text=Remarcar"); await dia(0); await hora(); await page.click(".ex-resumo [type=submit]"); await expect(page.locator(".ex-bilhete .ex-titulo")).toHaveText("Horário trocado"); const dois = await papel();
  r(`opção para hoje: ${hoje}; para amanhã: ${amanha}; comprovante de amanhã com lembrete: ${um.includes("Um dia antes")}; de hoje: ${dois.includes("Um dia antes")}`);
  expect([hoje, amanha]).toEqual([0, 1]); expect(um).toContain("Um dia antes"); expect(dois).not.toContain("Um dia antes");
});

caso("DEMO-028", { cat, descricao: "Painel: em Próximos horários, o que não é de hoje diz o dia", pre: "Relógio do navegador numa quarta-feira e num sábado, às 15h30.", proc: "Abrir o painel nas duas datas e ler as linhas de Próximos horários e da Agenda", esperado: "Hoje sem rótulo; 'amanhã' ou 'terça 19' nos outros; na Agenda, que já separa por dia, nenhum rótulo" }, async ({ browser, r }) => {
  const saida = {};
  for (const [nome, quando, rotulo] of [["quarta", new Date(2027, 0, 13, 15, 30), "amanhã"], ["sábado", new Date(2027, 0, 16, 15, 30), "terça 19"]]) {
    const ctx = await browser.newContext({ locale: "pt-BR" }), page = await ctx.newPage(); await page.clock.install({ time: quando }); await bancada(page, DESKTOP, { exemplo: "painel" });
    const ler = () => page.$$eval(".ex-linha", (l) => l.map((x) => [parseInt(x.querySelector(".ex-linha__hora").textContent, 10), x.querySelector("small").textContent]));
    const linhas = await ler(); await page.click(".ex-lateral [data-vista=agenda]"); const agenda = await ler(); await ctx.close();
    const volta = linhas.findIndex(([h], i) => i && h < linhas[i - 1][0]); // onde a hora recua, começou outro dia
    saida[nome] = linhas.map(([h, t]) => `${h}h ${t}`).join(" | ");
    expect(volta, nome).toBeGreaterThan(0); linhas.forEach(([, t], i) => expect(t.endsWith(`, ${rotulo}`), `${nome}: ${t}`).toBe(i >= volta)); expect(agenda.filter(([, t]) => t.includes(rotulo))).toEqual([]);
  }
  r(JSON.stringify(saida));
});

// ---------- Comparador ----------

caso("CMP-001", { cat, descricao: "Comparador: escolher, tirar e estado vazio", proc: "Em 1440 px, tirar duas soluções, depois todas, e marcar uma de novo", esperado: "Colunas acompanham os botões; sem nenhuma, um aviso no lugar da tabela" }, async ({ page, r }) => {
  await bancada(page); const colunas = () => page.$$eval(".comparador__tabela thead th", (l) => l.filter((x) => !x.hidden).map((x) => x.textContent)); const b = (id) => page.locator(`[data-comparar=${id}]`);
  const a = await colunas(); await b("landing").click(); await b("sistema").click(); const c = await colunas(); await b("site").click(); await b("catalogo").click();
  await expect(page.locator("[data-vazio]")).toBeVisible(); await expect(page.locator(".comparador__tabela")).toBeHidden(); await b("sistema").click(); const d = await colunas();
  r(`${a} → ${c} → vazio → ${d}`); expect(a).toHaveLength(4); expect(c).toEqual(["Site profissional", "Catálogo digital"]); expect(d).toEqual(["Sistema personalizado"]);
});

caso("CMP-002", { cat, descricao: "Comparador no celular: duas soluções lado a lado, sem rolagem lateral", proc: "Em 390 e 320 px, medir a posição das células de um critério", esperado: "Começa com duas, na mesma linha, cada uma com o nome da solução" }, async ({ page, r }) => {
  const saida = [];
  for (const w of [390, 320]) {
    await bancada(page, { width: w, height: 800 });
    const m = await page.evaluate(() => { const l = document.querySelector(".comparador__tabela tbody tr"), c = [...l.querySelectorAll("td:not([hidden])")]; return { n: c.length, mesmaLinha: Math.abs(c[0].getBoundingClientRect().top - c[1].getBoundingClientRect().top) < 2, nome: getComputedStyle(c[0], "::before").content }; });
    saida.push(m); expect(m).toEqual({ n: 2, mesmaLinha: true, nome: '"Landing page"' }); const l = await larguras(page); expect(l.scroll).toBeLessThanOrEqual(l.cliente);
  }
  r(JSON.stringify(saida));
});

caso("CMP-003", { cat, descricao: "Comparador leva ao exemplo e aos projetos certos", proc: "Usar 'Testar uma página única' e conferir se as âncoras dos projetos existem na página inicial", esperado: "Exemplo de site em cartaz, sem galeria nem perguntas; âncoras existentes" }, async ({ page, r }) => {
  await bancada(page); await page.locator("[data-preset=landing]").click(); await page.waitForTimeout(300);
  const ex = await page.evaluate(() => ({ layout: document.querySelector(".ex").dataset.layout, some: [...document.querySelectorAll("[data-rolo] .ex [data-parte][hidden]")].map((s) => s.dataset.parte) }));
  const inicio = await readFile(new URL("../../index.html", import.meta.url), "utf8"), ancoras = await page.$$eval(".comparador__tabela a[href^='/#']", (l) => l.map((a) => a.getAttribute("href").slice(2)));
  r(`${JSON.stringify(ex)}; ${ancoras}`); expect(ex).toEqual({ layout: "cartaz", some: ["galeria", "perguntas"] }); expect(ancoras.length).toBeGreaterThanOrEqual(5); ancoras.forEach((id) => expect(inicio).toContain(`id="${id}"`));
});
