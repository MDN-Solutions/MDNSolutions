// Orçamento em etapas: abre em todas as páginas, nada é obrigatório, nada sai sem o toque final.
import { caso, expect, abrir, lerWhatsApp, larguras, HOME, CATALOGO, WA_NUMERO } from "../helpers.mjs";

const cat = "Orçamento em etapas";
const DESKTOP = { width: 1440, height: 900 };
const CELULAR = { width: 390, height: 844 };
const caixa = (page) => page.locator("dialog.orc");
const abrirEtapas = async (page, rota, seletor, vp = DESKTOP) => {
  await abrir(page, rota, vp);
  if (rota === "/demonstracoes/") await page.waitForSelector("[data-bancada][data-pronta]");
  await page.locator(seletor).first().evaluate((a) => { a.focus({ preventScroll: true }); a.click(); });
  await expect(caixa(page)).toBeVisible();
};
const seguir = (page) => page.locator(".orc__pe .orc__botao").click();
const marcar = (page, nome, valor) => page.locator(`[name="orc-${nome}"][value="${valor}"]`).evaluate((e) => e.click());
const texto = (page) => page.locator(".orc__papel").inputValue();
const INICIO = "Olá! Vim pelo site da MDN Solutions e quero um orçamento.";
const ONDE = [["início", HOME, ".solutions__more [data-orcamento]"], ["catálogo", CATALOGO, ".contact__actions [data-orcamento]"], ["demonstrações", "/demonstracoes/", ".proximo [data-orcamento]"], ["dúvidas", "/duvidas/", ".falta [data-orcamento]"]];

ONDE.forEach(([nome, rota, seletor], i) => caso(`ORC-00${i + 1}`, { cat, descricao: `Abre em ${nome}, prende o foco e devolve ao fechar`, proc: `Em ${rota}, tocar no link do orçamento, ler foco e título, apertar Tab 30 vezes e Esc`, esperado: "Diálogo com nome, na mesma página, foco sempre dentro dele; ao fechar, volta ao link e a página rola de novo" }, async ({ page, context, r }) => {
  const janelas = []; context.on("page", (p) => janelas.push(p.url()));
  await abrirEtapas(page, rota, seletor);
  const a = await page.evaluate(() => ({ modal: document.querySelector("dialog.orc").matches(":modal"), foco: document.activeElement.textContent, nome: document.getElementById(document.querySelector("dialog.orc").getAttribute("aria-labelledby")).textContent }));
  let fora = 0; for (let k = 0; k < 30; k += 1) { await page.keyboard.press("Tab"); fora += await page.evaluate(() => (document.activeElement === document.body || document.querySelector("dialog.orc").contains(document.activeElement) ? 0 : 1)); }
  await page.keyboard.press("Escape"); await expect(caixa(page)).toBeHidden();
  await page.waitForFunction(() => !document.documentElement.classList.contains("orc-aberto"), null, { timeout: 3000 }).catch(() => {}); // o evento close vem num passo depois
  const b = await page.evaluate(() => ({ foco: document.activeElement.matches("[data-orcamento]"), trava: document.documentElement.classList.contains("orc-aberto"), rota: location.pathname }));
  r(`${JSON.stringify(a)}; foco fora: ${fora}; ${JSON.stringify(b)}; janelas: ${janelas.length}`);
  expect(a).toEqual({ modal: true, foco: "Qual é o seu negócio?", nome: "Qual é o seu negócio?" }); expect(fora).toBe(0); expect(b).toEqual({ foco: true, trava: false, rota }); expect(janelas).toEqual([]);
}));

caso("ORC-005", { cat, descricao: "Dá para pular tudo", proc: "Abrir e tocar em 'Pular' até a revisão", esperado: "O botão diz 'Pular' enquanto nada foi respondido; a mensagem sai só com o pedido" }, async ({ page, r }) => {
  await abrirEtapas(page, "/duvidas/", ".falta [data-orcamento]"); const rotulos = [];
  for (let i = 0; i < 4; i += 1) { rotulos.push(await page.locator(".orc__pe .orc__botao").textContent()); await seguir(page); }
  const t = await texto(page); r(`${rotulos} | ${t}`); expect(rotulos).toEqual(["Pular", "Pular", "Pular", "Revisar mensagem"]); expect(t).toBe(INICIO);
});

caso("ORC-006", { cat, descricao: "Respostas viram uma mensagem organizada e codificada certo", proc: "Responder todas as etapas, com acento, & e quebra de linha no texto livre, e ler o link final", esperado: `wa.me/${WA_NUMERO} com o mesmo texto da revisão, sem perder nenhum caractere` }, async ({ page, r }) => {
  await abrirEtapas(page, HOME, ".solutions__more [data-orcamento]");
  await marcar(page, "ramo", "pet"); await marcar(page, "hoje", "papel"); await marcar(page, "hoje", "redes"); await seguir(page);
  await marcar(page, "quero", "horarios"); await seguir(page); await marcar(page, "solucao", "nfc"); await seguir(page);
  await page.fill(".orc textarea", "Banho & tosa, 100% com hora marcada.\nTenho fotos?"); await marcar(page, "prazo", "semanas"); await seguir(page);
  const t = await texto(page), link = lerWhatsApp(await page.locator("[data-orc-abrir]").getAttribute("href"));
  r(t.replace(/\n/g, " / "));
  expect(t).toBe([INICIO, "", "Meu negócio: pet shop", "Hoje: só no Instagram ou WhatsApp e caderno ou planilha", "Quero: organizar horários", "", "O que pode entrar no projeto:", "- Site profissional", "- Agendamento", "- Integração com WhatsApp", "- Placa NFC", "", "Prazo: nas próximas semanas", "Banho & tosa, 100% com hora marcada.", "Tenho fotos?"].join("\n"));
  expect(link).toEqual({ host: "wa.me", numero: WA_NUMERO, texto: t });
});

caso("ORC-007", { cat, descricao: "Voltar não perde respostas; mudar uma resposta refaz o texto; editar vale", proc: "Responder, voltar pelas etapas, editar a mensagem, sair e voltar da revisão, mudar uma resposta", esperado: "Escolhas marcadas, edição mantida até uma resposta mudar" }, async ({ page, r }) => {
  await abrirEtapas(page, "/duvidas/", ".falta [data-orcamento]");
  await marcar(page, "ramo", "loja"); await seguir(page); await marcar(page, "quero", "mostrar"); await seguir(page); await seguir(page); await page.fill(".orc textarea", "Já tenho logo."); await seguir(page);
  await page.fill(".orc__papel", "Meu texto"); await page.click("text=Voltar e mudar uma resposta"); const mantido = await page.inputValue(".orc textarea");
  await seguir(page); const editado = await texto(page), href = lerWhatsApp(await page.locator("[data-orc-abrir]").getAttribute("href")).texto;
  await page.locator(".orc__passos button").first().click(); const ramo = await page.locator("[name=orc-ramo]:checked").getAttribute("value"); await marcar(page, "ramo", "comida"); await page.locator(".orc__passos button").last().click(); const refeito = await texto(page);
  r(`${mantido} | ${editado} | ${href} | ${ramo} | ${refeito.split("\n")[2]}`);
  expect([mantido, editado, href, ramo]).toEqual(["Já tenho logo.", "Meu texto", "Meu texto", "loja"]); expect(refeito).toContain("Meu negócio: restaurante ou lanchonete"); expect(refeito).toContain("Já tenho logo.");
});

caso("ORC-008", { cat, descricao: "A sugestão ajuda, avisa que é orientação e pode ser desfeita", proc: "Responder ramo e objetivo, tirar uma sugestão, avançar e voltar", esperado: "Sugestões marcadas com etiqueta; a que saiu continua fora" }, async ({ page, r }) => {
  await abrirEtapas(page, "/duvidas/", ".falta [data-orcamento]"); await marcar(page, "ramo", "loja"); await seguir(page); await marcar(page, "quero", "controle"); await seguir(page);
  const lidas = () => page.$$eval("[name=orc-solucao]:checked", (l) => l.map((x) => x.value)); const antes = await lidas(), nota = await page.locator(".orc__corpo > .orc__nota").textContent(), etiquetas = await page.locator(".orc__opcao em").count();
  await marcar(page, "solucao", "painel"); await seguir(page); await page.click(".orc__pe .orc__simples"); const depois = await lidas();
  r(`${antes} → ${depois}; ${nota}`); expect(antes).toEqual(["catalogo", "painel", "flow"]); expect(etiquetas).toBe(3); expect(nota).toContain("não uma proposta fechada"); expect(depois).toEqual(["catalogo", "flow"]);
});

caso("ORC-009", { cat, descricao: "O pedido da página e o das etapas são o mesmo", proc: "Marcar duas soluções na página inicial, abrir as etapas, tirar uma e fechar; conferir a folha e o catálogo", esperado: "As etapas chegam com as duas; a folha e o catálogo ficam com a que sobrou" }, async ({ page, r }) => {
  await abrir(page, HOME, DESKTOP); await page.locator("#solucoes").scrollIntoViewIfNeeded(); await page.waitForFunction(() => document.querySelector("[data-solucao] button"));
  for (const id of ["site", "qr"]) await page.locator(`[data-solucao~="${id}"] button`).click();
  await page.locator(".solutions__more [data-orcamento]").click(); await expect(caixa(page)).toBeVisible(); await page.locator(".orc__passos button").nth(2).click();
  const a = await page.$$eval("[name=orc-solucao]:checked", (l) => l.map((x) => x.value)); await marcar(page, "solucao", "qr"); await page.keyboard.press("Escape");
  const folha = await page.$$eval(".bandeja__item > span", (l) => l.map((x) => x.textContent)); await page.goto(CATALOGO); await page.waitForSelector(".bandeja.is-on"); const la = await page.$$eval(".bandeja__item > span", (l) => l.map((x) => x.textContent));
  r(`${a} | ${folha} | ${la}`); expect(a).toEqual(["site", "qr"]); expect(folha).toHaveLength(1); expect(la).toEqual(["Site profissional"]);
});

caso("ORC-010", { cat, descricao: "Leva o que foi testado nas demonstrações, e dá para tirar", proc: "Personalizar o exemplo, usar 'Levar para o orçamento', ler a mensagem e desmarcar", esperado: "Ramo já marcado, preferências na mensagem; desmarcadas, somem" }, async ({ page, r }) => {
  await abrir(page, "/demonstracoes/", DESKTOP); await page.waitForSelector("[data-bancada][data-pronta]");
  await page.fill("#nome-negocio", "Patas"); await page.locator("input[name=ramo][value=pet]").evaluate((e) => e.click()); await page.locator("#aba-agenda").click(); await page.waitForSelector(".ex-agenda");
  await page.locator(".saida [data-orcamento]").click(); await expect(caixa(page)).toBeVisible(); const ramo = await page.locator("[name=orc-ramo]:checked").getAttribute("value");
  await page.locator(".orc__passos button").last().click(); const com = await texto(page); await page.locator(".orc__passos button").nth(3).click(); await marcar(page, "demo", "1"); await seguir(page); const sem = await texto(page);
  r(com.replace(/\n/g, " / ")); expect(ramo).toBe("pet"); expect(com).toContain("- Exemplo: agenda (pet shop)"); expect(com).toContain("- Nome do negócio: Patas"); expect(com).toContain("- Agendamento"); expect(sem).not.toContain("Patas");
});

caso("ORC-011", { cat, descricao: "O comparador leva a solução escolhida", proc: "Tocar em 'Pedir orçamento' do catálogo digital no comparador", esperado: "Etapas abertas com Catálogo ou cardápio digital marcado" }, async ({ page, r }) => {
  await abrirEtapas(page, "/demonstracoes/", "[data-orcamento=catalogo]"); await page.locator(".orc__passos button").nth(2).click(); const a = await page.$$eval("[name=orc-solucao]:checked", (l) => l.map((x) => x.value));
  r(String(a)); expect(a).toEqual(["catalogo"]);
});

caso("ORC-012", { cat, descricao: "Recomeçar limpa tudo", proc: "Responder, ir à revisão e tocar em 'Recomeçar'", esperado: "Primeira etapa sem nada marcado; armazenamento limpo" }, async ({ page, r }) => {
  await abrirEtapas(page, "/duvidas/", ".falta [data-orcamento]"); await marcar(page, "ramo", "loja"); await marcar(page, "hoje", "site"); await seguir(page); await seguir(page); await seguir(page); await seguir(page);
  await page.click("text=Recomeçar"); const m = await page.evaluate(() => ({ marcados: document.querySelectorAll(".orc input:checked").length, etapa: document.querySelector(".orc__conta").textContent, guardado: [sessionStorage.getItem("mdn-pedido"), sessionStorage.getItem("mdn-orcamento")] }));
  r(JSON.stringify(m)); expect(m).toEqual({ marcados: 0, etapa: "Etapa 1 de 5", guardado: [null, null] });
});

caso("ORC-013", { cat, descricao: "Sem dado pessoal obrigatório; o que é digitado não fica guardado", proc: "Ler os campos das etapas; escrever um texto; olhar o armazenamento e a rede", esperado: "Nenhum campo de nome, telefone ou e-mail, nenhum required; texto fora do armazenamento e da rede" }, async ({ page, r }) => {
  const pedidos = []; page.on("request", (q) => pedidos.push(q.url())); await abrirEtapas(page, "/duvidas/", ".falta [data-orcamento]"); const campos = [];
  for (let i = 0; i < 5; i += 1) { campos.push(...await page.$$eval(".orc input:not([type=radio]):not([type=checkbox]), .orc textarea", (l) => l.map((x) => `${x.type}${x.required ? "!" : ""}`))); if (i === 3) await page.fill(".orc textarea", "Segredo da Nita"); if (i < 4) await seguir(page); }
  const g = await page.evaluate(() => JSON.stringify({ ...sessionStorage, ...localStorage }) + document.cookie); r(`${campos} | ${g}`);
  expect(campos.join(" ")).not.toMatch(/tel|email|!/); expect(g).not.toContain("Segredo"); expect(pedidos.some((u) => decodeURIComponent(u).includes("Segredo"))).toBe(false);
});

caso("ORC-014", { cat, descricao: "A conversa só abre no toque final", proc: "Percorrer as etapas contando janelas; tocar em 'Abrir no WhatsApp'", esperado: "Nenhuma janela antes; uma depois, no número da MDN, e uma saída se ela não abrir" }, async ({ page, context, r }) => {
  await abrirEtapas(page, "/duvidas/", ".falta [data-orcamento]"); const antes = context.pages().length; for (let i = 0; i < 4; i += 1) await seguir(page); expect(context.pages().length).toBe(antes);
  const [nova] = await Promise.all([context.waitForEvent("page"), page.click("[data-orc-abrir]")]); const url = nova.url(); const dica = await page.locator(".orc [role=status]").textContent();
  r(`${url.slice(0, 60)} | ${dica}`); expect(url).toContain(`wa.me/${WA_NUMERO}`); expect(dica).toContain("(81) 99857-6040");
});

caso("ORC-015", { cat, descricao: "Se o módulo falhar, o link leva à página do orçamento, que oferece o WhatsApp", proc: "Bloquear orcamento.js, tocar no link e ler o que a página mostra", esperado: "Chega a /orcamento/ com o aviso, sem o botão das perguntas e com a conversa pronta" }, async ({ page, r }) => {
  await page.route("**/orcamento.js", (rota) => rota.abort()); await abrir(page, "/duvidas/", DESKTOP); await page.locator(".falta [data-orcamento]").click(); await page.waitForURL("**/orcamento/");
  await expect(page.locator(".pedir__falha")).toBeVisible(); await expect(page.locator("[data-orcamento-ja]")).toBeHidden();
  const l = lerWhatsApp(await page.locator("main a[href*='wa.me']").getAttribute("href")); r(JSON.stringify(l)); expect(l).toEqual({ host: "wa.me", numero: WA_NUMERO, texto: "Olá! Conheci a MDN Solutions pelo site e gostaria de solicitar um orçamento." });
});

for (const [id, vp] of [["ORC-016", CELULAR], ["ORC-017", { width: 320, height: 568 }], ["ORC-018", { width: 844, height: 390 }]]) {
  caso(id, { cat, descricao: `Etapas cabem em ${vp.width}×${vp.height}`, proc: "Passar pelas cinco etapas medindo estouro lateral, texto que passa da própria caixa e a posição do botão de seguir", esperado: "Sem rolagem lateral, com cada texto dentro da sua opção e o botão sempre na tela" }, async ({ page, r }) => {
    await abrirEtapas(page, "/duvidas/", ".falta [data-orcamento]", vp); await page.waitForTimeout(600); const ruins = []; // depois da entrada
    for (let i = 0; i < 5; i += 1) {
      const m = await page.evaluate(() => { const saiu = [...document.querySelectorAll(".orc__opcao > span")].filter((s) => { const t = document.createRange(), q = s.getBoundingClientRect(); return [...s.childNodes].some((n) => { if (n.nodeType !== 3) return false; t.selectNodeContents(n); return [...t.getClientRects()].some((l) => l.right > q.right - 3 || l.left < q.left); }); }).map((s) => s.textContent.trim()), c = document.querySelector(".orc__corpo"), b = [...document.querySelectorAll(".orc__pe .orc__botao, [data-orc-abrir]")].find((x) => x.offsetParent), q = b.getBoundingClientRect(); return { saiu, lado: c.scrollWidth - c.clientWidth, pe: b.matches("[data-orc-abrir]") || q.bottom <= innerHeight + 1, borda: q.right <= innerWidth + 1 }; });
      if (m.saiu.length || m.lado > 1 || !m.pe || !m.borda) ruins.push(`etapa ${i + 1}: ${JSON.stringify(m)}`); if (i < 4) await seguir(page);
    }
    const l = await larguras(page); r(`${ruins.join("; ") || "todas cabem"}; página ${l.scroll}/${l.cliente}`); expect(ruins).toEqual([]);
  });
}

// ---------- Data do prazo ----------
// dia no fuso do navegador, n dias a partir de hoje, como o campo de data guarda (aaaa-mm-dd)
const dia = (page, n) => page.evaluate((k) => { const d = new Date(); d.setDate(d.getDate() + k); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; }, n);
const ateDetalhes = async (page) => { await abrirEtapas(page, "/duvidas/", ".falta [data-orcamento]"); await page.locator(".orc__passos button").nth(3).click(); await marcar(page, "prazo", "data"); };
const conta = (page) => page.locator(".orc__conta").textContent();

caso("ORC-021", { cat, descricao: "Data que já passou não entra no pedido, e o campo diz por quê", proc: "Em Detalhes, escolher 'Tenho uma data', pôr 01/01/2020 e tocar em 'Revisar mensagem'; depois pôr ontem, hoje e daqui a 30 dias", esperado: "Com data vencida continua em Detalhes, com aviso ligado ao campo e foco nele; hoje e datas futuras passam e saem na mensagem" }, async ({ page, r }) => {
  await ateDetalhes(page); const campo = page.locator(".orc input[type=date]"), res = [];
  for (const valor of ["2020-01-01", await dia(page, -1)]) {
    await campo.fill(valor); await seguir(page);
    res.push(await page.evaluate(() => { const c = document.querySelector(".orc input[type=date]"), aviso = document.getElementById(c.getAttribute("aria-describedby")); return { invalido: c.getAttribute("aria-invalid"), foco: document.activeElement === c, aviso: aviso && aviso.textContent, previa: document.querySelector(".orc__linhas").textContent }; }));
    expect(await conta(page)).toBe("Etapa 4 de 5");
  }
  const mensagens = [];
  for (const n of [0, 30]) {
    const valor = await dia(page, n); await campo.fill(valor); await seguir(page); await expect(page.locator(".orc__papel")).toBeVisible();
    mensagens.push([(await texto(page)).includes(`Prazo: ${valor.split("-").reverse().join("/")}`), await page.locator("[data-orc-abrir]").getAttribute("href")]);
    await page.click("text=Voltar e mudar uma resposta");
  }
  const limpo = await campo.getAttribute("aria-invalid");
  r(`${JSON.stringify(res)}; hoje e +30 dias na mensagem: ${mensagens.map((m) => m[0])}; aria-invalid depois de corrigir: ${limpo}`);
  for (const x of res) { expect(x).toMatchObject({ invalido: "true", foco: true, aviso: "Essa data já passou. Escolha de hoje em diante." }); expect(x.previa).not.toMatch(/2020/); }
  expect(mensagens.every((m) => m[0])).toBe(true); expect(limpo).not.toBe("true");
});

caso("ORC-022", { cat, descricao: "Nenhum caminho leva a data vencida até a mensagem", proc: "Com 01/01/2020 no campo: pular pela barra de etapas, voltar uma etapa e saltar para a Revisão, fechar e abrir de novo, trocar para 'Sem pressa'", esperado: "A barra não passa de Detalhes enquanto a data estiver vencida; voltar é livre; sem 'Tenho uma data', o prazo escolhido vale" }, async ({ page, r }) => {
  await ateDetalhes(page); await page.locator(".orc input[type=date]").fill("2020-01-01"); const passos = page.locator(".orc__passos button"), vistos = [];
  await passos.nth(4).click(); vistos.push(await conta(page));
  await page.locator(".orc__pe .orc__simples").click(); vistos.push(await conta(page));
  await passos.nth(4).click(); vistos.push(await conta(page)); const aviso = await page.locator("#orc-data-erro").textContent();
  await page.keyboard.press("Escape"); await expect(caixa(page)).toBeHidden(); await page.locator(".falta [data-orcamento]").click(); await expect(caixa(page)).toBeVisible(); vistos.push(await conta(page));
  await marcar(page, "prazo", "calma"); await seguir(page); vistos.push(await conta(page)); const t = await texto(page);
  r(`${vistos.join(" → ")}; aviso: ${aviso}; ${t.replace(/\n/g, " / ")}`);
  expect(vistos).toEqual(["Etapa 4 de 5", "Etapa 3 de 5", "Etapa 4 de 5", "Etapa 4 de 5", "Etapa 5 de 5"]); expect(aviso).toContain("já passou"); expect(t).toContain("Prazo: sem pressa"); expect(t).not.toContain("2020");
});

caso("ORC-023", { cat, descricao: "Data pela metade ou com ano errado também é avisada; campo vazio continua opcional", proc: "Digitar só dia e mês pelo teclado e avançar; pôr o ano 2099; deixar vazio e avançar", esperado: "Aviso para completar; aviso para conferir o ano; vazio passa e a mensagem diz 'tenho uma data'" }, async ({ page, r }) => {
  await ateDetalhes(page); const campo = page.locator(".orc input[type=date]"), aviso = page.locator("#orc-data-erro"), ditos = [];
  await campo.focus(); await page.keyboard.type("0101"); await seguir(page); ditos.push(await aviso.textContent(), await conta(page));
  await campo.fill("2099-05-10"); await seguir(page); ditos.push(await aviso.textContent(), await conta(page));
  await campo.fill(""); await seguir(page); ditos.push(await conta(page)); const t = await texto(page);
  r(`${ditos.join(" | ")} | ${t.replace(/\n/g, " / ")}`);
  expect(ditos).toEqual(["Complete a data com dia, mês e ano.", "Etapa 4 de 5", "Confira o ano da data.", "Etapa 4 de 5", "Etapa 5 de 5"]); expect(t).toContain("Prazo: tenho uma data");
});
