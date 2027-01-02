// Política de conteúdo (CSP), cabeçalhos, automações do GitHub e o vigia do site.
import { execFile, spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import http from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { caso, expect, abrir, test, HOME, CATALOGO } from "../helpers.mjs";

const cat = "Segurança e operação";
const raiz = path.resolve(fileURLToPath(new URL("../..", import.meta.url)));
const DESKTOP = { width: 1440, height: 900 };
const CELULAR = { width: 390, height: 844 };
const PAGINAS = [HOME, CATALOGO, "/demonstracoes/", "/duvidas/", "/orcamento/", "/criacao-de-sites-olinda-recife/", "/privacidade/", "/pagina-que-nao-existe"];
const config = () => JSON.parse(readFileSync(path.join(raiz, "vercel.json"), "utf8"));
const politicaEm = (pasta) => JSON.parse(readFileSync(path.join(pasta, "vercel.json"), "utf8")).headers.flatMap((regra) => regra.headers).find((h) => h.key === "Content-Security-Policy").value;
const rodar = (arquivo, args = [], cwd = raiz, env = {}) => { const p = spawnSync("node", [arquivo, ...args], { cwd, encoding: "utf8", env: { ...process.env, ...env } }); return { codigo: p.status, saida: `${p.stdout}${p.stderr}`.trim() }; };
// guarda cada bloqueio da política desde o começo da página, em todas as que o contexto abrir
const vigiar = async (context) => { const lista = []; await context.exposeFunction("__bloqueio", (x) => lista.push(x)); await context.addInitScript(() => document.addEventListener("securitypolicyviolation", (e) => window.__bloqueio(`${location.pathname}: ${e.effectiveDirective} ${e.blockedURI} ${e.sample || ""}`))); return lista; };
const copia = () => { const pasta = mkdtempSync(path.join(tmpdir(), "mdn-")), ignorar = new Set([".git", "node_modules", "docs", "tests", "projects", "fonts"]); cpSync(raiz, pasta, { recursive: true, filter: (o) => !ignorar.has(path.basename(o)) }); return pasta; };

caso("SEG-001", { cat, descricao: "Política de conteúdo em dia com os scripts do HTML e com os sites do visor", proc: "node tools/seguranca/csp.mjs --ver", esperado: "Sai com 0: nenhum script ou projeto ficou de fora" }, async ({ r }) => {
  const v = rodar("tools/seguranca/csp.mjs", ["--ver"]); r(v.saida); expect(v.codigo).toBe(0);
});

caso("SEG-002", { cat, descricao: "Cabeçalhos de segurança em todas as páginas e na 404; a política não pesa nos arquivos", proc: "GET em 8 páginas, num script, numa folha de estilo, numa imagem, numa fonte e num SVG", esperado: "Páginas e SVG com CSP (sem 'unsafe-eval' nem script solto) e COOP; todos com nosniff, Referrer-Policy, Permissions-Policy e X-Frame-Options; script, estilo, imagem e fonte sem a CSP, que não age neles" }, async ({ request, r }) => {
  const faltas = [], sobras = [], so = ["content-security-policy", "cross-origin-opener-policy"], geral = ["x-content-type-options", "referrer-policy", "permissions-policy", "x-frame-options"];
  for (const rota of [...PAGINAS, "/catalogo", "/assets/img/qr-whatsapp.svg"]) { const h = (await request.get(rota)).headers(); for (const k of [...so, ...geral]) if (!h[k]) faltas.push(`${rota} ${k}`); }
  for (const rota of ["/assets/premium/funcoes.js", "/css/inicio.css", "/assets/img/logo-256.webp", "/assets/fonts/bricolage-grotesque-latin.woff2"]) { const resposta = await request.get(rota), h = resposta.headers(); expect(resposta.status(), rota).toBe(200); for (const k of geral) if (!h[k]) faltas.push(`${rota} ${k}`); for (const k of so) if (h[k]) sobras.push(`${rota} ${k}`); }
  const politica = politicaEm(raiz), scripts = politica.match(/script-src ([^;]*)/)[1]; r(`faltas: ${faltas.join(", ") || "nenhuma"}; sobras: ${sobras.join(", ") || "nenhuma"}; script-src ${scripts.split(" ").length} itens`);
  expect(faltas).toEqual([]); expect(sobras).toEqual([]); expect(scripts).not.toMatch(/unsafe|\*|https?:/); for (const d of ["default-src 'self'", "object-src 'none'", "base-uri 'none'", "frame-ancestors 'self'"]) expect(politica).toContain(d);
});

caso("SEG-003", { cat, descricao: "Com a política ligada, todas as funções do site seguem trabalhando", proc: "Abrir as 8 páginas até o fim em 1440 e 390 px; usar orçamento, visor com site de cliente, placa NFC, caixa do MDN Flow, demonstração com logo, compartilhar com QR Code e apresentação", esperado: "Nenhum bloqueio e cada função com o resultado esperado" }, async ({ page, context, r }) => {
  test.slow(); const bloqueios = await vigiar(context), feito = [];
  for (const vp of [DESKTOP, CELULAR]) for (const rota of PAGINAS) { await abrir(page, rota, vp); await page.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight) { window.scrollTo(0, y); await new Promise((ok) => setTimeout(ok, 50)); } }); }
  await abrir(page, HOME, DESKTOP); await page.locator("#tio-pet .case__actions [data-visor]").click(); await expect(page.locator(".visor__site")).toBeAttached(); await expect(page.locator(".visor[data-pronto], dialog[data-pronto]")).toBeVisible({ timeout: 15000 }); feito.push("visor");
  await abrir(page, CATALOGO, DESKTOP); await page.locator("[data-caixa]").first().click(); await expect(page.locator("dialog[open] .caixa__prontos, .caixa__prontos").first()).toBeVisible(); await page.keyboard.press("Escape"); feito.push("caixa");
  await page.evaluate(() => document.querySelector("#toque-titulo").scrollIntoView({ block: "center", behavior: "instant" })); await page.getByRole("button", { name: "Encostar o celular" }).click(); await page.waitForTimeout(900); feito.push("placa");
  await page.locator(".header__cta").click(); await expect(page.locator("dialog.orc")).toBeVisible(); await page.keyboard.press("Escape"); feito.push("orçamento");
  await abrir(page, "/demonstracoes/", DESKTOP); await page.waitForSelector("[data-bancada][data-pronta]"); await page.setInputFiles("[data-logo-arquivo]", path.join(raiz, "assets/img/logo.png")); await page.waitForFunction(() => document.querySelector("[data-rolo] > .ex").dataset.marca === "logo"); feito.push("logo");
  await page.locator(".saida [data-compartilhar]").click(); await expect(page.locator(".partilha__codigo svg")).toBeVisible(); await page.keyboard.press("Escape"); feito.push("QR Code"); await page.locator("[data-apresentar]").click(); await expect(page.locator(".apresenta__tela .ex-site")).toBeVisible(); await page.keyboard.press("Escape"); feito.push("apresentação");
  r(`${feito.join(", ")}; bloqueios: ${bloqueios.join(" | ") || "nenhum"}`); expect(bloqueios).toEqual([]);
});

caso("SEG-004", { cat, descricao: "A política segura o que não é do site: script injetado, script de fora, atributo de evento e quadro desconhecido", proc: "Inserir os quatro na página inicial e ver o que roda", esperado: "Nada roda e os quatro aparecem como bloqueados" }, async ({ page, context, r }) => {
  const bloqueios = await vigiar(context); await abrir(page, HOME, DESKTOP);
  await page.evaluate(() => { const por = (tag, x) => document.body.append(Object.assign(document.createElement(tag), x)); por("script", { textContent: "window.__entrou = 'inline'" }); por("script", { src: "https://exemplo.invalid/ladrao.js" }); const d = document.createElement("div"); d.innerHTML = '<img src="/nao-existe.png" onerror="window.__entrou = \'atributo\'">'; document.body.append(d); por("iframe", { src: "https://exemplo.invalid/" }); });
  await expect.poll(() => bloqueios.length, { timeout: 8000 }).toBeGreaterThanOrEqual(4); const entrou = await page.evaluate(() => window.__entrou || ""); r(`rodou: ${entrou || "nada"}; ${bloqueios.join(" | ")}`);
  expect(entrou).toBe(""); for (const d of ["script-src-elem", "script-src-attr", "frame-src"]) expect(bloqueios.some((b) => b.includes(d)), d).toBe(true);
});

caso("SEG-005", { cat, descricao: "Projeto novo no visor e medição ligada entram na política sozinhos; código em atributo é recusado", pre: "Cópias do site em pasta temporária.", proc: "Numa cópia, somar um cartão com outro site e um id de medição; noutra, pôr onclick no HTML; rodar o gerador", esperado: "O endereço entra em frame-src e o Umami em connect-src; na outra, o gerador para e diz onde está" }, async ({ r }) => {
  const a = copia(), b = copia();
  try {
    const inicial = path.join(a, "index.html"); writeFileSync(inicial, readFileSync(inicial, "utf8").replace('<li class="case" id="trio-vilela"', '<li class="case" id="novo" data-project><a href="https://cliente-novo.com.br/inicio">Abrir o site</a></li><li class="case" id="trio-vilela"'));
    const dados = path.join(a, "tools/partes/dados.mjs"); writeFileSync(dados, readFileSync(dados, "utf8").replace('medicao = ""', 'medicao = "0f8fad5b-d9cb-469f-a165-70867728950e"')); const v1 = rodar("tools/seguranca/csp.mjs", [], a), p = politicaEm(a);
    const outra = path.join(b, "duvidas/index.html"); writeFileSync(outra, readFileSync(outra, "utf8").replace("<main", '<main onclick="x()"')); const v2 = rodar("tools/seguranca/csp.mjs", [], b);
    r(`${v1.saida}; frame-src ${p.match(/frame-src ([^;]*)/)[1]}; connect-src ${p.match(/connect-src ([^;]*)/)[1]}; recusado: ${(v2.saida.match(/Passe para um arquivo \.js: [^\n]*/) || [""])[0]}`);
    expect(v1.codigo).toBe(0); expect(p).toMatch(/frame-src [^;]*https:\/\/cliente-novo\.com\.br/); expect(p).toContain("connect-src 'self' https://gateway.umami.is"); expect(v2.codigo).toBe(1); expect(v2.saida).toContain("duvidas/index.html");
  } finally { rmSync(a, { recursive: true, force: true }); rmSync(b, { recursive: true, force: true }); }
});

caso("SEG-006", { cat, descricao: "Enter no nome do negócio não recarrega a página nem põe o nome no endereço, mesmo sem o script", pre: "Na segunda volta, bancada.js cortado.", proc: "Escrever o nome e apertar Enter, com e sem o script", esperado: "Mesmo endereço nas duas, sem ?nome=" }, async ({ page, r }) => {
  const visto = [];
  for (const corte of [false, true]) { if (corte) await page.route("**/bancada.js", (x) => x.abort()); await abrir(page, "/demonstracoes/", DESKTOP); if (corte) await page.evaluate(() => document.documentElement.classList.add("com-funcoes")); else await page.waitForSelector("[data-bancada][data-pronta]"); await page.locator("#nome-negocio").fill("Nome Secreto"); await page.locator("#nome-negocio").press("Enter"); await page.waitForTimeout(500); visto.push(`${new URL(page.url()).pathname}${new URL(page.url()).search} (${await page.inputValue("#nome-negocio")})`); }
  r(visto.join("; ")); expect(visto).toEqual(["/demonstracoes/ (Nome Secreto)", "/demonstracoes/ (Nome Secreto)"]);
});

caso("SEG-007", { cat, descricao: "O endereço da Vercel leva ao domínio da MDN", proc: "Ler os redirecionamentos de vercel.json", esperado: "mdnsolutions.vercel.app, com qualquer caminho, vai em definitivo para www.mdnsolutions.com.br; prévias ficam como estão" }, async ({ r }) => {
  const [um, ...resto] = config().redirects; r(JSON.stringify(um)); expect(resto).toEqual([]); expect(um).toEqual({ source: "/:path*", has: [{ type: "host", value: "mdnsolutions.vercel.app" }], destination: "https://www.mdnsolutions.com.br/:path*", permanent: true });
});

caso("SEG-008", { cat, descricao: "Automações do GitHub: ações fixadas por versão exata e permissões mínimas", proc: "Ler os arquivos de .github/workflows", esperado: "Todo 'uses' com o hash de 40 caracteres e a versão ao lado; permissões declaradas; nenhum pull_request_target; só o vigia escreve, e só avisos" }, async ({ r }) => {
  const pasta = path.join(raiz, ".github/workflows"), arquivos = readdirSync(pasta), ruins = [], escreve = [];
  for (const a of arquivos) { const t = readFileSync(path.join(pasta, a), "utf8"); for (const m of t.matchAll(/uses: (\S+)(.*)/g)) if (!/@[0-9a-f]{40}$/.test(m[1]) || !/# v\d/.test(m[2])) ruins.push(`${a}: ${m[1]}`); if (!/^permissions:\n {2}contents: read/m.test(t)) ruins.push(`${a}: permissões`); if (/pull_request_target/.test(t)) ruins.push(`${a}: pull_request_target`); for (const m of t.matchAll(/^ +([a-z-]+): write/gm)) escreve.push(`${a}: ${m[1]}`); }
  r(`${arquivos.join(", ")}; problemas: ${ruins.join(", ") || "nenhum"}; escreve: ${escreve.join(", ")}`); expect(ruins).toEqual([]); expect(escreve).toEqual(["vigia.yml: issues"]);
});

// ---------- Vigia ----------

// site de mentira: responde tudo, menos o que o caso mandar
const comSite = async (responder, usar) => { const s = http.createServer((q, a) => { const [codigo, corpo] = responder(q.url); if (codigo === 0) { q.socket.destroy(); return; } a.writeHead(codigo, { "Content-Type": "text/html" }); a.end(corpo); }); await new Promise((ok) => s.listen(0, "127.0.0.1", ok)); try { return await usar(`http://127.0.0.1:${s.address().port}`); } finally { s.closeAllConnections(); s.close(); } };
const olhar = (site) => new Promise((ok) => { execFile("node", ["tools/vigia/olhar.mjs"], { cwd: raiz, env: { ...process.env, SITE: site, ESPERA: "0" } }, (e, saida) => ok({ codigo: e ? e.code : 0, saida })); });
const BOA = "<html><footer>MDN Solutions</footer></html>";

caso("VIG-001", { cat, descricao: "Vigia: site no ar não gera aviso, e as páginas do sitemap são todas conferidas", proc: "Rodar contra um servidor que responde tudo", esperado: "Sai com 0 e lista as 7 páginas" }, async ({ r }) => {
  const v = await comSite(() => [200, BOA], olhar), total = (v.saida.match(/✓/g) || []).length; r(`código ${v.codigo}; ${total} páginas`); expect(v.codigo).toBe(0); expect(total).toBe((readFileSync(path.join(raiz, "sitemap.xml"), "utf8").match(/<loc>/g) || []).length);
});

caso("VIG-002", { cat, descricao: "Vigia: página com erro, página cortada e site fora do ar geram aviso que diz o que houve", proc: "Rodar com /catalogo/ em erro 500, com a inicial pela metade e com o servidor recusando a conexão", esperado: "Sai com 1 nos três e nomeia a página e o motivo" }, async ({ r }) => {
  const erro = await comSite((u) => (u === "/catalogo/" ? [500, ""] : [200, BOA]), olhar), cortada = await comSite((u) => (u === "/" ? [200, "<html>MDN Solutions"] : [200, BOA]), olhar), fora = await comSite(() => [0], olhar);
  r([erro, cortada, fora].map((v) => `${v.codigo}: ${v.saida.split("\n").filter((l) => l.startsWith("- "))[0]}`).join(" | ")); expect([erro.codigo, cortada.codigo, fora.codigo]).toEqual([1, 1, 1]); expect(erro.saida).toMatch(/- http\S+\/catalogo\/: respondeu 500/); expect(cortada.saida).toMatch(/- http[^/]+\/\/[^/]+\/: veio incompleta/); expect(fora.saida).toContain("não abriu");
});

caso("VIG-003", { cat, descricao: "Vigia: uma oscilação não vira aviso", proc: "Rodar contra um servidor em que a primeira tentativa de cada página falha", esperado: "Sai com 0: a segunda tentativa vale" }, async ({ r }) => {
  const vistas = new Set(), v = await comSite((u) => { if (vistas.has(u)) return [200, BOA]; vistas.add(u); return [503, ""]; }, olhar); r(`código ${v.codigo}`); expect(v.codigo).toBe(0);
});

// ---------- Peso da página inicial e geradores ----------

caso("PES-001", { cat, descricao: "Página inicial com até três folhas de estilo, e a folha única em dia com os arquivos de css/", proc: "node tools/css/juntar.mjs --ver; contar as folhas no HTML", esperado: "Sai com 0; tokens, partes e inicio.css" }, async ({ page, r }) => {
  const v = rodar("tools/css/juntar.mjs", ["--ver"]); await abrir(page, HOME, DESKTOP); const folhas = await page.$$eval("link[rel=stylesheet]", (l) => l.map((x) => new URL(x.href).pathname)); r(`${v.saida} ${folhas.join(", ")}`);
  expect(v.codigo).toBe(0); expect(folhas.slice(0, 3)).toEqual(["/assets/shared/tokens.css", "/assets/shared/partes.css", "/css/inicio.css"]); expect(folhas.filter((f) => f.startsWith("/css/"))).toEqual(["/css/inicio.css"]);
});

caso("PES-002", { cat, descricao: "Nenhum logo de cliente passa de 32 KB", proc: "Pesar os arquivos de assets/clients/ e conferir que cada um é usado", esperado: "Todos abaixo de 32 KB e citados na página inicial" }, async ({ r }) => {
  const pasta = path.join(raiz, "assets/clients"), pesos = readdirSync(pasta).map((a) => [a, readFileSync(path.join(pasta, a)).length]), html = readFileSync(path.join(raiz, "index.html"), "utf8"); r(pesos.map(([a, p]) => `${a} ${(p / 1024).toFixed(1)} KB`).join(", "));
  for (const [a, p] of pesos) { expect(p, a).toBeLessThan(32 * 1024); expect(html).toContain(`assets/clients/${a}`); }
});

caso("PES-003", { cat, descricao: "Um comando confere tudo o que é gerado", proc: "node tools/atualizar.mjs --ver; numa cópia, mudar um estilo e rodar de novo", esperado: "Sai com 0 no projeto; na cópia, sai com 1 e diz qual gerador rodar" }, async ({ r }) => {
  const certo = rodar("tools/atualizar.mjs", ["--ver"]), pasta = copia(); let atrasado;
  try { const f = path.join(pasta, "css/base.css"); writeFileSync(f, `${readFileSync(f, "utf8")}\n.novo { color: red; }\n`); atrasado = rodar("tools/atualizar.mjs", ["--ver"], pasta); } finally { rmSync(pasta, { recursive: true, force: true }); }
  r(`projeto: ${certo.codigo}; cópia: ${atrasado.codigo}, ${atrasado.saida.split("\n").filter((l) => l.startsWith("✘")).join(" ")}`); expect(certo.codigo).toBe(0); expect(atrasado.codigo).toBe(1); expect(atrasado.saida).toContain("✘ tools/css/juntar.mjs: Desatualizado");
});

// Este caso exigia o título SEM animação, para o LCP não atrasar. A medida mostrou que o atraso vinha do parágrafo, que começava
// transparente; o título não custava nada. Agora ele confere as duas coisas: o título entra, e o maior conteúdo pinta junto com a página.
caso("PES-004", { cat, descricao: "A abertura animada não atrasa o maior conteúdo pintado (LCP)", pre: "Movimento ligado.", proc: "Nas sete páginas, em 390 e 1440 px, comparar a hora do LCP com a da primeira pintura; no catálogo, conferir que o título tem entrada", esperado: "LCP a menos de 150 ms da primeira pintura quando ele é texto; título do catálogo com entrada" }, async ({ page, r }) => {
  test.slow(); const visto = []; await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => { window.__lcp = []; if (!window.PerformanceObserver?.supportedEntryTypes?.includes("largest-contentful-paint")) return; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lcp.push({ quem: e.element?.className || e.element?.tagName || "", texto: !e.url, t: e.startTime }); }).observe({ type: "largest-contentful-paint", buffered: true }); });
  for (const vp of [CELULAR, DESKTOP]) for (const rota of [HOME, CATALOGO, "/demonstracoes/", "/duvidas/", "/orcamento/", "/criacao-de-sites-olinda-recife/", "/privacidade/"]) {
    await page.setViewportSize(vp); await page.goto(rota); const entra = rota === CATALOGO ? await page.evaluate(() => [...document.querySelectorAll(".hero__title .sobe > span")].filter((e) => getComputedStyle(e).animationName === "mdn-sobe").length) : null; await page.waitForTimeout(1300);
    const v = await page.evaluate(() => ({ lcp: window.__lcp.filter((x) => x.texto).at(-1), fcp: performance.getEntriesByName("first-contentful-paint")[0]?.startTime })); const atraso = v.lcp && v.fcp ? Math.round(v.lcp.t - v.fcp) : null;
    visto.push(`${vp.width} ${rota} +${atraso ?? "?"} ms (${String(v.lcp?.quem).slice(0, 24)})`); if (entra !== null) expect(entra, "palavras do título com entrada").toBe(6); if (atraso !== null) expect(atraso, `${vp.width} ${rota}`).toBeLessThan(150);
  }
  r(visto.join("; "));
});
