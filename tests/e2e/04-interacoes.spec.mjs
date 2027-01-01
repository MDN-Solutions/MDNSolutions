import { caso, expect, abrir, aguardarRolagem, linksWhatsApp, lerWhatsApp, WA_NUMERO, HOME, CATALOGO } from "../helpers.mjs";

const cat = "Interações e conversão";
const DESKTOP = { width: 1280, height: 800 };
const CELULAR = { width: 390, height: 844 };

const estado = (page) => page.evaluate(() => {
  const b = document.querySelector("button.autoplay");
  return b ? { estado: b.dataset.state, pressed: b.getAttribute("aria-pressed"), rotulo: b.textContent.replace(/\s+/g, " ").trim(), nome: b.getAttribute("aria-label"), y: Math.round(scrollY) } : null;
});
async function iniciarAutoplay(page) {
  // espera a página terminar a inicialização pesada (cena 3D, fontes) antes de tocar: sob carga da suíte paralela,
  // o clique chegava a esperar mais de 3 s pela thread principal, e a medida abaixo estourava sem defeito na rolagem
  await page.evaluate(() => new Promise((ok) => (window.requestIdleCallback ? requestIdleCallback(ok, { timeout: 3000 }) : setTimeout(ok, 300))));
  await page.locator("button.autoplay").click();
  await page.waitForFunction(() => scrollY > 120, null, { timeout: 6000 });
}

// 1. Rolagem automática da página inicial (agora opcional)
caso("INT-001", { cat, descricao: "Rolagem automática não começa sozinha", proc: "Abrir a página inicial e esperar 5 s sem tocar em nada", esperado: "scrollY continua 0 e o botão fica em 'paused'" }, async ({ page, r }) => {
  await abrir(page, HOME, DESKTOP);
  await page.waitForTimeout(5000);
  const e = await estado(page);
  r(`depois de 5 s: scrollY ${e.y}, estado ${e.estado}, aria-pressed ${e.pressed}`);
  expect(e.y).toBe(0);
  expect(e.estado).toBe("paused");
});

caso("INT-002", { cat, descricao: "Botão de rolagem automática visível e com nome claro", proc: "Abrir a página inicial e ler rótulo, aria-label e aria-pressed do botão", esperado: "Rótulo 'Rolagem automática', nome 'Iniciar a rolagem automática', aria-pressed=false" }, async ({ page, r }) => {
  await abrir(page, HOME, DESKTOP);
  await expect(page.locator("button.autoplay")).toBeVisible();
  const e = await estado(page);
  r(`rótulo "${e.rotulo}", aria-label "${e.nome}", aria-pressed ${e.pressed}`);
  expect(e.rotulo).toBe("Rolagem automática");
  expect(e.nome).toBe("Iniciar a rolagem automática");
  expect(e.pressed).toBe("false");
});

caso("INT-003", { cat, descricao: "Tocar no botão inicia a rolagem automática", proc: "Clicar no botão e medir scrollY depois de 1,5 s", esperado: "Página descendo, aria-pressed=true e rótulo 'Pausar rolagem'" }, async ({ page, r }) => {
  await abrir(page, HOME, DESKTOP);
  await page.locator("button.autoplay").click();
  // em ambiente de teste o 3D é desenhado pela CPU e pode travar a página por mais de 1 s logo depois de carregar
  const t0 = Date.now();
  await page.waitForFunction(() => scrollY > 120, null, { timeout: 5000 }).catch(() => {});
  const e = await estado(page);
  r(`scrollY ${e.y} após ${((Date.now() - t0) / 1000).toFixed(1)} s, estado ${e.estado}, aria-pressed ${e.pressed}, rótulo "${e.rotulo}"`);
  expect(e.y).toBeGreaterThan(120);
  expect([e.estado, e.pressed, e.rotulo]).toEqual(["playing", "true", "Pausar rolagem"]);
});

caso("INT-004", { cat, descricao: "Tocar de novo pausa a rolagem", proc: "Iniciar, clicar no botão outra vez e medir scrollY por 1 s", esperado: "scrollY parado e aria-pressed=false" }, async ({ page, r }) => {
  await abrir(page, HOME, DESKTOP);
  await iniciarAutoplay(page);
  await page.locator("button.autoplay").click();
  const y1 = (await estado(page)).y; await page.waitForTimeout(1000); const e = await estado(page);
  r(`scrollY ${y1} → ${e.y} em 1 s, estado ${e.estado}, aria-pressed ${e.pressed}`);
  expect(Math.abs(e.y - y1)).toBeLessThanOrEqual(2);
  expect(e.pressed).toBe("false");
});

caso("INT-005", { cat, descricao: "Botão funciona pelo teclado (Enter inicia, Espaço pausa)", proc: "Focar o botão, apertar Enter, esperar 1,2 s e apertar Espaço", esperado: "Enter inicia (playing) e Espaço pausa (paused), sem a página pular pelo Espaço" }, async ({ page, r }) => {
  await abrir(page, HOME, DESKTOP);
  await page.locator("button.autoplay").focus();
  await page.keyboard.press("Enter");
  await page.waitForTimeout(1200);
  const e1 = await estado(page);
  await page.keyboard.press("Space");
  await page.waitForTimeout(300);
  const e2 = await estado(page); await page.waitForTimeout(700); const e3 = await estado(page);
  r(`Enter → ${e1.estado} (y ${e1.y}); Espaço → ${e2.estado} (y ${e2.y} → ${e3.y})`);
  expect(e1.estado).toBe("playing");
  expect(e2.estado).toBe("paused");
  expect(Math.abs(e3.y - e2.y)).toBeLessThanOrEqual(2);
});

const interrupcoes = [
  ["INT-006", "roda do mouse", async (page) => page.mouse.wheel(0, 120)],
  ["INT-009", "toque na tela", async (page) => page.evaluate(() => document.dispatchEvent(new Event("touchstart", { bubbles: true })))],
  ["INT-012", "troca de aba (página oculta)", async (page) => page.evaluate(() => { Object.defineProperty(document, "hidden", { configurable: true, get: () => true }); document.dispatchEvent(new Event("visibilitychange")); })],
  ["INT-013", "foco movido para outro elemento (leitor de tela ou script)", async (page) => page.evaluate(() => document.querySelector(".header__brand").focus())]
];
for (const [id, como, acao] of interrupcoes) {
  caso(id, { cat, descricao: `Rolagem automática para com ${como}`, proc: `Iniciar a rolagem automática e simular ${como}`, esperado: "Estado 'paused' e página parada" }, async ({ page, r }) => {
    await abrir(page, HOME, DESKTOP);
    await iniciarAutoplay(page);
    await acao(page);
    await page.waitForTimeout(1100); // a rolagem suave termina o próprio gesto (inércia curta) antes de medir
    const e1 = await estado(page); await page.waitForTimeout(800); const e2 = await estado(page);
    r(`depois de ${como}: estado ${e1.estado}, scrollY ${e1.y} → ${e2.y} em 0,8 s`);
    expect(e1.estado).toBe("paused");
    expect(Math.abs(e2.y - e1.y)).toBeLessThanOrEqual(2);
  });
}

caso("INT-007", { cat, descricao: "Tab durante a rolagem automática para e não prende o foco", proc: "Iniciar a rolagem automática e apertar Tab", esperado: "Estado 'paused' e o foco vai para um elemento da página (não fica preso no botão)" }, async ({ page, r }) => {
  await abrir(page, HOME, DESKTOP);
  await iniciarAutoplay(page);
  await page.keyboard.press("Tab");
  await page.waitForTimeout(300);
  const e = await estado(page);
  const foco = await page.evaluate(() => { const a = document.activeElement; return a ? `${a.tagName.toLowerCase()}.${a.className}` : "nenhum"; });
  r(`estado ${e.estado}, foco em ${foco}`);
  expect(e.estado).toBe("paused");
  expect(foco).not.toContain("autoplay");
});

caso("INT-008", { cat, descricao: "Clicar num link de âncora durante a rolagem automática leva à seção", proc: "Iniciar a rolagem e clicar em Sobre no menu", esperado: "Rolagem automática pausada e #sobre no topo da tela" }, async ({ page, r }) => {
  await abrir(page, HOME, DESKTOP);
  await iniciarAutoplay(page);
  const antes = await page.evaluate(() => scrollY);
  await page.locator(".header__nav").getByRole("link", { name: "Sobre", exact: true }).click();
  await aguardarRolagem(page, { mudar: true, de: antes });
  const e = await estado(page);
  const topo = await page.evaluate(() => Math.round(document.getElementById("sobre").getBoundingClientRect().top));
  r(`estado ${e.estado}, topo de #sobre a ${topo}px`);
  expect(e.estado).toBe("paused");
  expect(topo).toBeGreaterThan(-4);
  expect(topo).toBeLessThan(480);
});

caso("INT-010", { cat, descricao: "Com 'reduzir movimento' o botão não aparece e nada rola sozinho", pre: "Chromium com prefers-reduced-motion: reduce.", proc: "Emular reduzir movimento, abrir a página e esperar 4 s", esperado: "Sem botão de rolagem automática e scrollY 0" }, async ({ page, r }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await abrir(page, HOME, DESKTOP);
  await page.waitForTimeout(4000);
  const n = await page.locator("button.autoplay").count();
  const y = await page.evaluate(() => scrollY);
  r(`botões de rolagem: ${n}, scrollY ${y}`);
  expect(n).toBe(0);
  expect(y).toBe(0);
});

caso("INT-011", { cat, descricao: "Rolagem automática para sozinha no fim da página", proc: "Ir para perto do fim, iniciar e esperar", esperado: "Estado volta a 'paused' no fim da página" }, async ({ page, r }) => {
  await abrir(page, HOME, DESKTOP);
  await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight - innerHeight - 260, behavior: "instant" }));
  await aguardarRolagem(page);
  await page.locator("button.autoplay").click();
  await page.waitForFunction(() => document.querySelector("button.autoplay").dataset.state === "paused", null, { timeout: 8000 });
  const res = await page.evaluate(() => ({ y: Math.round(scrollY), max: document.documentElement.scrollHeight - innerHeight }));
  r(`parou em scrollY ${res.y} de ${res.max}`);
  expect(res.max - res.y).toBeLessThanOrEqual(4);
});

// 2. Links de contato da página inicial
caso("INT-015", { cat, descricao: "Página inicial: todo link de WhatsApp usa o número da MDN e mensagem válida", proc: "Ler todos os links wa.me e decodificar o parâmetro text", esperado: `Número ${WA_NUMERO} em todos e texto começando com 'Olá'` }, async ({ page, r }) => {
  await abrir(page, HOME, DESKTOP);
  const links = (await linksWhatsApp(page)).map((l) => lerWhatsApp(l.href));
  r(`${links.length} links; números: ${[...new Set(links.map((l) => l.numero))].join(", ")}; textos: ${[...new Set(links.map((l) => l.texto))].join(" | ")}`);
  expect(links.length).toBeGreaterThan(0);
  expect(links.every((l) => l.numero === WA_NUMERO && /^Olá/.test(l.texto || ""))).toBe(true);
});

caso("INT-016", { cat, descricao: "Página inicial: 'Pedir orçamento' do topo abre as etapas e termina no WhatsApp com a mensagem pronta", pre: "Navegação externa interceptada: o WhatsApp real nunca é aberto.", proc: "Clicar no botão do topo, ir à revisão, tocar em 'Abrir no WhatsApp' e capturar a nova aba", esperado: "Assistente na etapa 1, sem sair da página; no fim, nova aba para wa.me com o pedido" }, async ({ page, r }) => {
  await abrir(page, HOME, DESKTOP);
  await page.locator(".header__cta").click(); await expect(page.locator("dialog.orc")).toBeVisible();
  const etapa = await page.locator(".orc__conta").textContent(), rota = new URL(page.url()).pathname;
  await page.locator(".orc__passos button").last().click();
  const [aba] = await Promise.all([page.waitForEvent("popup"), page.locator("[data-orc-abrir]").click()]);
  await aba.waitForLoadState();
  const w = lerWhatsApp(aba.url());
  r(`${etapa} em ${rota}; nova aba: ${w.host}/${w.numero}, texto "${w.texto}"; página interceptada: "${await aba.title()}"`);
  expect([etapa, rota]).toEqual(["Etapa 1 de 5", "/"]); expect(w.numero).toBe(WA_NUMERO);
  expect(w.texto).toBe("Olá! Vim pelo site da MDN Solutions e quero um orçamento.");
});

caso("INT-017", { cat, descricao: "Página inicial: links do Instagram vão para @mdnsolutions em nova aba", proc: "Ler os links para instagram.com", esperado: "Todos para https://www.instagram.com/mdnsolutions/ com target=_blank" }, async ({ page, r }) => {
  await abrir(page, HOME, DESKTOP);
  const links = await page.$$eval("a[href*='instagram.com']", (as) => as.map((a) => `${a.getAttribute("href")} ${a.target}`));
  r(`${links.length} links: ${[...new Set(links)].join(" | ")}`);
  expect(links.length).toBeGreaterThan(0);
  expect(links.every((l) => l === "https://www.instagram.com/mdnsolutions/ _blank")).toBe(true);
});

caso("INT-018", { cat, descricao: "Página inicial: links dos projetos apontam para os sites publicados", proc: "Ler os links 'Abrir o site' dos casos", esperado: "Trio Vilela, Tio Pet, Studio Monique Marques e Make Express com endereços oficiais e nova aba" }, async ({ page, r }) => {
  await abrir(page, HOME, DESKTOP);
  const links = await page.$$eval("#projetos a.case__link", (as) => as.map((a) => `${a.getAttribute("href")} ${a.target}`));
  r(links.join(" | "));
  expect(links).toEqual(["https://trio-vilela.vercel.app/ _blank", "https://tio-pet.vercel.app/ _blank", "https://www.estudiomoniquemarques.com.br/ _blank", "https://make-express.vercel.app/ _blank"]);
});

// 3. Formulário de orçamento do catálogo
async function irAoFormulario(page, vp = CELULAR) {
  await abrir(page, CATALOGO, vp);
  await page.locator("#orcamento").scrollIntoViewIfNeeded();
  await page.waitForLoadState("networkidle");
}
const lerForm = (page) => page.evaluate(() => ({
  erroNome: !document.getElementById("e-nome").hidden, erroSol: !document.getElementById("e-solucao").hidden,
  invNome: document.getElementById("f-nome").getAttribute("aria-invalid"), invSol: document.getElementById("f-solucao").getAttribute("aria-invalid"),
  foco: document.activeElement?.id || document.activeElement?.className || "", status: document.querySelector("[data-form-status]").textContent,
  resultado: !document.querySelector("[data-wa-result]").hidden, previa: document.querySelector("[data-wa-preview]").textContent,
  link: document.querySelector("[data-wa-open]").getAttribute("href")
}));
async function preencher(page, dados) {
  for (const [campo, valor] of Object.entries(dados)) {
    if (campo === "solucao") await page.selectOption("#f-solucao", valor); else await page.fill(`#f-${campo}`, valor);
  }
}
const ENVIAR = "#orcamento .quote__submit";

caso("INT-019", { cat, descricao: "Formulário vazio: mostra os dois erros e foca o primeiro campo", proc: "Tocar em 'Preparar mensagem' sem preencher nada", esperado: "Erros de Nome e Solução visíveis, aria-invalid=true nos dois e foco em Nome" }, async ({ page, r }) => {
  await irAoFormulario(page);
  await page.click(ENVIAR);
  const f = await lerForm(page);
  r(`erro Nome ${f.erroNome}, erro Solução ${f.erroSol}, aria-invalid ${f.invNome}/${f.invSol}, foco em #${f.foco}`);
  expect([f.erroNome, f.erroSol, f.invNome, f.invSol, f.foco]).toEqual([true, true, "true", "true", "f-nome"]);
});

caso("INT-020", { cat, descricao: "Formulário vazio: a área de status anuncia o que falta", proc: "Enviar vazio e ler a região role=status", esperado: "As mesmas mensagens dos campos: 'Informe seu nome. Selecione uma solução.'" }, async ({ page, r }) => {
  await irAoFormulario(page);
  await page.click(ENVIAR);
  const f = await lerForm(page);
  r(`status: "${f.status}"`);
  expect(f.status).toBe("Informe seu nome. Selecione uma solução.");
});

caso("INT-021", { cat, descricao: "Só o nome preenchido: erro apenas na solução, com foco nela", proc: "Preencher Nome e enviar", esperado: "Somente o erro de Solução e foco em #f-solucao" }, async ({ page, r }) => {
  await irAoFormulario(page);
  await preencher(page, { nome: "Maria Teste" });
  await page.click(ENVIAR);
  const f = await lerForm(page);
  r(`erro Nome ${f.erroNome}, erro Solução ${f.erroSol}, foco #${f.foco}, status "${f.status}"`);
  expect([f.erroNome, f.erroSol, f.foco]).toEqual([false, true, "f-solucao"]);
});

caso("INT-022", { cat, descricao: "Corrigir um campo apaga o erro dele na hora", proc: "Enviar vazio e depois digitar no Nome", esperado: "Erro de Nome some e aria-invalid=false; o de Solução continua" }, async ({ page, r }) => {
  await irAoFormulario(page);
  await page.click(ENVIAR);
  await page.locator("#f-nome").pressSequentially("Jo");
  const f = await lerForm(page);
  r(`erro Nome ${f.erroNome} (aria-invalid ${f.invNome}), erro Solução ${f.erroSol}`);
  expect([f.erroNome, f.invNome, f.erroSol]).toEqual([false, "false", true]);
});

const COMPLETO = { nome: "Maria Teste", empresa: "Loja Exemplo", segmento: "moda", solucao: "Catálogo ou cardápio digital", descricao: "Quero mostrar os produtos e receber pedidos." };
const MSG_COMPLETA = "Olá, vim pelo catálogo da MDN Solutions e quero um orçamento.\n\nNome: Maria Teste\nEmpresa: Loja Exemplo\nSegmento: moda\nSolução desejada: Catálogo ou cardápio digital\nDescrição: Quero mostrar os produtos e receber pedidos.";

caso("INT-023", { cat, descricao: "Pedido válido: mostra a mensagem organizada para conferir", proc: "Preencher os cinco campos (dados fictícios) e tocar em 'Preparar mensagem'", esperado: "Caixa 'Sua mensagem está pronta' com a mensagem completa e foco no título dela" }, async ({ page, r }) => {
  await irAoFormulario(page);
  await preencher(page, COMPLETO);
  await page.click(ENVIAR);
  const f = await lerForm(page);
  r(`resultado visível ${f.resultado}, foco em .${f.foco}, prévia: ${JSON.stringify(f.previa)}`);
  expect(f.resultado).toBe(true);
  expect(f.previa).toBe(MSG_COMPLETA);
  expect(f.foco).toContain("quote__result-title");
});

caso("INT-024", { cat, descricao: "Link do WhatsApp do pedido leva exatamente a mensagem mostrada", proc: "Preparar o pedido e decodificar o href de 'Abrir no WhatsApp'", esperado: `wa.me/${WA_NUMERO} e texto idêntico à prévia` }, async ({ page, r }) => {
  await irAoFormulario(page);
  await preencher(page, COMPLETO);
  await page.click(ENVIAR);
  const f = await lerForm(page);
  const w = lerWhatsApp(f.link);
  r(`href ${f.link.slice(0, 70)}…; número ${w.numero}; texto igual à prévia: ${w.texto === f.previa}`);
  expect(w.host).toBe("wa.me");
  expect(w.numero).toBe(WA_NUMERO);
  expect(w.texto).toBe(f.previa);
});

caso("INT-025", { cat, descricao: "Campos opcionais vazios não entram na mensagem", proc: "Preencher só Nome e Solução e preparar", esperado: "Mensagem sem as linhas Empresa, Segmento e Descrição" }, async ({ page, r }) => {
  await irAoFormulario(page);
  await preencher(page, { nome: "Ana", solucao: "Landing page" });
  await page.click(ENVIAR);
  const f = await lerForm(page);
  r(`prévia: ${JSON.stringify(f.previa)}`);
  expect(f.previa).toBe("Olá, vim pelo catálogo da MDN Solutions e quero um orçamento.\n\nNome: Ana\nSolução desejada: Landing page");
});

caso("INT-026", { cat, descricao: "Caracteres especiais chegam intactos ao WhatsApp", proc: "Usar &, ?, #, %, +, aspas, acentos, emoji e quebra de linha e decodificar o link", esperado: "Texto decodificado igual ao digitado" }, async ({ page, r }) => {
  await irAoFormulario(page);
  const descricao = "Preço 50% + frete? Sim & #promo \"top\" ção 🚀\nSegunda linha";
  await preencher(page, { nome: "José D'Ávila", solucao: "Outro", descricao });
  await page.click(ENVIAR);
  const f = await lerForm(page);
  const w = lerWhatsApp(f.link);
  r(`decodificado termina com: ${JSON.stringify(w.texto.slice(-60))}`);
  expect(w.texto).toContain("Nome: José D'Ávila");
  expect(w.texto.endsWith("Descrição: " + descricao)).toBe(true);
});

caso("INT-027", { cat, descricao: "Nome só com espaços conta como vazio e espaços extras são limpos", proc: "Enviar Nome '   ' e depois '  Ana   Paula  '", esperado: "1º envio: erro em Nome; 2º: mensagem com 'Nome: Ana Paula'" }, async ({ page, r }) => {
  await irAoFormulario(page);
  await preencher(page, { nome: "   ", solucao: "MDN Flow" });
  await page.click(ENVIAR);
  const f1 = await lerForm(page);
  await page.fill("#f-nome", "  Ana   Paula  ");
  await page.click(ENVIAR);
  const f2 = await lerForm(page);
  r(`1º envio: erro Nome ${f1.erroNome}; 2º: ${JSON.stringify(f2.previa.split("\n")[2])}`);
  expect(f1.erroNome).toBe(true);
  expect(f2.previa.split("\n")[2]).toBe("Nome: Ana Paula");
});

caso("INT-028", { cat, descricao: "Limites de tamanho dos campos são respeitados", proc: "Digitar 120 caracteres no Nome e 700 na Descrição", esperado: "Nome com 80 e Descrição com 600 caracteres" }, async ({ page, r }) => {
  await irAoFormulario(page);
  await page.fill("#f-nome", "n".repeat(120));
  await page.fill("#f-descricao", "d".repeat(700));
  const t = await page.evaluate(() => [document.getElementById("f-nome").value.length, document.getElementById("f-descricao").value.length]);
  r(`Nome ${t[0]}, Descrição ${t[1]} caracteres`);
  expect(t).toEqual([80, 600]);
});

caso("INT-029", { cat, descricao: "Mudar um campo depois de preparar esconde a mensagem antiga", proc: "Preparar o pedido e editar a descrição", esperado: "Caixa da mensagem pronta some (evita enviar texto desatualizado)" }, async ({ page, r }) => {
  await irAoFormulario(page);
  await preencher(page, COMPLETO);
  await page.click(ENVIAR);
  const antes = (await lerForm(page)).resultado;
  await page.locator("#f-descricao").pressSequentially(" Mais.");
  const depois = (await lerForm(page)).resultado;
  r(`mensagem visível antes ${antes}, depois de editar ${depois}`);
  expect([antes, depois]).toEqual([true, false]);
});

caso("INT-030", { cat, descricao: "'Editar pedido' volta para o formulário", proc: "Preparar o pedido e tocar em 'Editar pedido'", esperado: "Caixa escondida, campos preservados e foco em Nome" }, async ({ page, r }) => {
  await irAoFormulario(page);
  await preencher(page, COMPLETO);
  await page.click(ENVIAR);
  await page.click("[data-wa-edit]");
  const f = await lerForm(page);
  const nome = await page.inputValue("#f-nome");
  r(`resultado visível ${f.resultado}, foco #${f.foco}, Nome "${nome}"`);
  expect([f.resultado, f.foco, nome]).toEqual([false, "f-nome", "Maria Teste"]);
});

caso("INT-031", { cat, descricao: "'Abrir no WhatsApp' abre a conversa com o pedido", pre: "Navegação externa interceptada: o WhatsApp real nunca é aberto.", proc: "Preparar o pedido e tocar no link, capturando a nova aba", esperado: "Nova aba para wa.me com o texto do pedido" }, async ({ page, r, externas }) => {
  await irAoFormulario(page);
  await preencher(page, COMPLETO);
  await page.click(ENVIAR);
  const [aba] = await Promise.all([page.waitForEvent("popup"), page.click("[data-wa-open]")]);
  await aba.waitForLoadState();
  const w = lerWhatsApp(aba.url());
  r(`aba aberta em ${w.host}/${w.numero}; texto igual ao pedido: ${w.texto === MSG_COMPLETA}; requisições externas interceptadas: ${externas.length}`);
  expect(w.numero).toBe(WA_NUMERO);
  expect(w.texto).toBe(MSG_COMPLETA);
});

caso("INT-032", { cat, descricao: "Preencher e preparar o pedido não faz nenhuma requisição de rede", proc: "Com a página carregada, registrar requisições enquanto preenche e prepara a mensagem", esperado: "Zero requisições (nada sai do aparelho antes de abrir o WhatsApp)" }, async ({ page, r }) => {
  await irAoFormulario(page);
  const reqs = [];
  page.on("request", (req) => reqs.push(req.url()));
  await preencher(page, COMPLETO);
  await page.click(ENVIAR);
  await page.waitForTimeout(800);
  r(`requisições durante o uso do formulário: ${reqs.length ? reqs.join(", ") : "nenhuma"}`);
  expect(reqs).toEqual([]);
});

caso("INT-033", { cat, descricao: "Nenhum dado pessoal fica guardado no navegador", proc: "Preparar o pedido e ler localStorage, sessionStorage e cookies", esperado: "Tudo vazio" }, async ({ page, context, r }) => {
  await irAoFormulario(page);
  await preencher(page, COMPLETO);
  await page.click(ENVIAR);
  const guardado = await page.evaluate(() => ({ local: localStorage.length, sessao: sessionStorage.length, cookies: document.cookie }));
  const cookies = await context.cookies();
  r(`localStorage ${guardado.local}, sessionStorage ${guardado.sessao}, cookies ${cookies.length}`);
  expect([guardado.local, guardado.sessao, cookies.length]).toEqual([0, 0, 0]);
});

caso("INT-034", { cat, descricao: "Sem JavaScript o formulário some e os botões diretos continuam", pre: "Contexto do Chromium com JavaScript desligado.", proc: "Abrir o catálogo sem JS e medir o formulário e os links de WhatsApp", esperado: "Formulário oculto e os links diretos de WhatsApp presentes" }, async ({ browser, r }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: CELULAR });
  const page = await ctx.newPage();
  await page.goto(CATALOGO);
  const visivel = await page.locator("#orcamento").isVisible();
  const wa = (await linksWhatsApp(page)).length, linhas = await page.locator("a.svc[href^='/orcamento/#']").count();
  r(`formulário visível: ${visivel}; links de WhatsApp: ${wa}; linhas para o orçamento: ${linhas}`);
  await ctx.close();
  expect(visivel).toBe(false);
  expect(wa).toBeGreaterThanOrEqual(7); expect(linhas).toBe(13);
});

caso("INT-035", { cat, descricao: "Formulário funciona só com teclado", proc: "Focar Nome, digitar, Tab até Solução, escolher com as setas e apertar Enter num campo de texto", esperado: "Mensagem preparada sem usar o mouse" }, async ({ page, r }) => {
  await irAoFormulario(page);
  await page.focus("#f-nome");
  await page.keyboard.type("Carlos");
  await page.keyboard.press("Tab");
  const foco = await page.evaluate(() => document.activeElement.id);
  await page.selectOption("#f-solucao", { index: 1 });
  await page.focus("#f-nome");
  await page.keyboard.press("Enter");
  const f = await lerForm(page);
  r(`Tab levou a #${foco}; mensagem preparada: ${f.resultado}`);
  expect(foco).toBe("f-solucao");
  expect(f.resultado).toBe(true);
});

caso("INT-036", { cat, descricao: "Lista de soluções do formulário completa", proc: "Ler as opções do campo Solução", esperado: "Primeira opção vazia ('Escolha uma opção') e 16 soluções" }, async ({ page, r }) => {
  await irAoFormulario(page);
  const opcoes = await page.$$eval("#f-solucao option", (os) => os.map((o) => [o.value, o.textContent]));
  r(`${opcoes.length - 1} soluções: ${opcoes.slice(1).map((o) => o[1]).join(", ")}`);
  expect(opcoes[0]).toEqual(["", "Escolha uma opção"]);
  expect(opcoes.length - 1).toBe(16);
});

// 4. Botões diretos do catálogo
const areas = [
  ["INT-037", "presenca", "Presença digital", 4], ["INT-038", "sistemas", "Sistemas e gestão", 4], ["INT-039", "comunicacao", "Comunicação e conexão", 5]
];
for (const [id, area, nome, qtd] of areas) {
  caso(id, { cat, descricao: `Catálogo: linhas de "${nome}" pedem orçamento da própria solução`, proc: `Ler os links .svc de #${area}, com o id que levam para as etapas e para o endereço`, esperado: `${qtd} linhas, cada uma com o id da solução dela nos dois` }, async ({ page, r }) => {
    await abrir(page, CATALOGO, DESKTOP);
    const itens = await page.$$eval(`#${area} a.svc[data-orcamento]`, (as) => as.map((a) => ({ nome: a.querySelector(".svc__name").textContent, id: a.dataset.orcamento, linha: a.closest("[data-solucao]").dataset.solucao, href: a.getAttribute("href") })));
    r(itens.map((l) => `${l.nome} → ${l.href}`).join(" | "));
    expect(itens.length).toBe(qtd);
    for (const l of itens) expect([l.id, l.href], l.nome).toEqual([l.linha, `/orcamento/#${l.linha}`]);
  });
}

caso("INT-040", { cat, descricao: "Catálogo: botão da placa NFC leva o preço na mensagem", proc: "Decodificar o link 'Quero minha placa NFC'", esperado: "Mensagem cita placas NFC e R$ 79,90" }, async ({ page, r }) => {
  await abrir(page, CATALOGO, DESKTOP);
  const w = lerWhatsApp(await page.locator("#nfc .buy a").getAttribute("href"));
  r(`"${w.texto}"`);
  expect(w.texto).toBe("Olá, tenho interesse nas placas NFC da MDN Solutions por R$ 79,90.");
});

caso("INT-041", { cat, descricao: "Catálogo: botão do MDN Flow pede demonstração", proc: "Decodificar o link 'Solicitar demonstração'", esperado: "Mensagem pedindo demonstração do MDN Flow" }, async ({ page, r }) => {
  await abrir(page, CATALOGO, DESKTOP);
  const w = lerWhatsApp(await page.locator("#mdn-flow a.button").getAttribute("href"));
  r(`"${w.texto}"`);
  expect(w.texto).toBe("Olá, vim pelo catálogo da MDN Solutions e quero uma demonstração do MDN Flow.");
});

caso("INT-042", { cat, descricao: "Catálogo: botão flutuante do WhatsApp aparece só no meio da página", proc: "Em 390×844, ler a visibilidade no topo, em #projetos e em #contato", esperado: "Oculto no topo, visível no meio e oculto no contato" }, async ({ page, r }) => {
  await abrir(page, CATALOGO, CELULAR);
  const vis = async () => page.evaluate(() => getComputedStyle(document.querySelector(".wa-float")).visibility);
  const ir = async (id) => { await page.evaluate((alvo) => window.scrollTo({ top: document.getElementById(alvo).offsetTop, behavior: "instant" }), id); await page.waitForTimeout(900); };
  const topo = await vis();
  await ir("projetos");
  const meio = await vis();
  await ir("contato");
  const fim = await vis();
  r(`topo ${topo}, meio ${meio}, contato ${fim}`);
  expect([topo, meio, fim]).toEqual(["hidden", "visible", "hidden"]);
});

caso("INT-043", { cat, descricao: "Catálogo: todo link de WhatsApp abre em nova aba com rel=noopener", proc: "Ler target e rel dos links wa.me", esperado: "target=_blank e rel com noopener em todos" }, async ({ page, r }) => {
  await abrir(page, CATALOGO, DESKTOP);
  const links = await linksWhatsApp(page);
  const ruins = links.filter((l) => l.target !== "_blank" || !/noopener/.test(l.rel));
  r(`${links.length} links; fora do padrão: ${ruins.length}`);
  expect(links.length).toBeGreaterThanOrEqual(7);
  expect(ruins).toEqual([]);
});

caso("INT-044", { cat, descricao: "Catálogo: tocar num serviço leva o pedido certo até a conversa", pre: "Navegação externa interceptada: o WhatsApp real nunca é aberto.", proc: "Clicar em 'Landing pages', ir à revisão, abrir no WhatsApp e capturar a nova aba", esperado: "Nova aba para wa.me com o pedido de landing page" }, async ({ page, r }) => {
  await abrir(page, CATALOGO, DESKTOP);
  await page.locator("#presenca a.svc").first().click(); await expect(page.locator("dialog.orc")).toBeVisible();
  await page.locator(".orc__passos button").last().click();
  const [aba] = await Promise.all([page.waitForEvent("popup"), page.locator("[data-orc-abrir]").click()]);
  await aba.waitForLoadState();
  const w = lerWhatsApp(aba.url());
  r(`nova aba ${w.host}/${w.numero}: "${w.texto.replace(/\n/g, " / ")}"`);
  expect(w.texto).toBe("Olá! Vim pelo site da MDN Solutions e quero um orçamento.\n\nO que pode entrar no projeto:\n- Landing page");
});
