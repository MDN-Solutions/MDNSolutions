import fs from "node:fs";
import { caso, expect, abrir, monitorar, PROD, HOME, CATALOGO, test } from "../helpers.mjs";

const cat = "HTTP, domínios e rotas";
const dimensoes = (buf) => {
  if (buf.slice(1, 4).toString() === "PNG") return { tipo: "png", w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    for (let i = 2; i < buf.length;) {
      const marker = buf[i + 1];
      const len = buf.readUInt16BE(i + 2);
      if (marker >= 0xc0 && marker <= 0xc3) return { tipo: "jpeg", h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) };
      i += 2 + len;
    }
  }
  return { tipo: "?", w: 0, h: 0 };
};

const simples = [
  ["HTTP-001", "Página inicial responde 200 com HTML", HOME, "text/html"],
  ["HTTP-002", "/index.html responde 200 com HTML", "/index.html", "text/html"],
  ["HTTP-003", "Catálogo (/catalogo/) responde 200 com HTML", CATALOGO, "text/html"],
  ["HTTP-005", "/catalogo/index.html responde 200 com HTML", "/catalogo/index.html", "text/html"],
  ["HTTP-008", "robots.txt responde 200 como texto", "/robots.txt", "text/plain"],
  ["HTTP-009", "sitemap.xml responde 200 como XML", "/sitemap.xml", "xml"],
  ["HTTP-014", "favicon.ico responde 200", "/assets/img/favicon.ico", "image/x-icon"],
  ["HTTP-015", "favicon-64.png responde 200", "/assets/img/favicon-64.png", "image/png"],
  ["HTTP-016", "apple-touch-icon.png responde 200", "/assets/img/apple-touch-icon.png", "image/png"]
];
for (const [id, descricao, rota, tipo] of simples) {
  caso(id, { cat, descricao, proc: `GET ${rota}`, esperado: `Status 200 e Content-Type com "${tipo}"` }, async ({ request, r }) => {
    const res = await request.get(rota);
    r(`status ${res.status()}, ${res.headers()["content-type"]}, ${(await res.body()).length} bytes`);
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toContain(tipo);
  });
}

caso("HTTP-004", { cat, descricao: "/catalogo sem barra final carrega o catálogo com CSS, JS, fontes e imagens", proc: "Abrir /catalogo (sem barra), como a Vercel serve, e registrar respostas com erro", esperado: "Status 200, nenhum recurso com 404 e folha de estilo do catálogo aplicada" }, async ({ page, r }) => {
  const m = monitorar(page);
  const res = await abrir(page, "/catalogo", { width: 390, height: 844 });
  const estilo = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  r(`status ${res.status()}, falhas: ${m.falhas.length ? m.falhas.join(" | ") : "nenhuma"}, fundo do body ${estilo}`);
  expect(res.status()).toBe(200);
  expect(m.falhas).toEqual([]);
  expect(estilo).toBe("rgb(7, 7, 11)"); // --mdn-ink (tokens compartilhados)
});

caso("HTTP-006", { cat, descricao: "Rota inexistente responde 404 com página própria", proc: "GET /pagina-que-nao-existe", esperado: "Status 404 e título 'Página não encontrada | MDN Solutions'" }, async ({ page, r }) => {
  const res = await abrir(page, "/pagina-que-nao-existe");
  const titulo = await page.title();
  r(`status ${res.status()}, título "${titulo}"`);
  expect(res.status()).toBe(404);
  expect(titulo).toBe("Página não encontrada | MDN Solutions");
});

caso("HTTP-007", { cat, descricao: "Links da página 404 levam a rotas válidas", proc: "Abrir uma rota inexistente e requisitar cada link da página", esperado: "Os links '/', '/catalogo/' e '/duvidas/' respondem 200" }, async ({ page, request, r }) => {
  await abrir(page, "/nao-existe/talvez");
  const hrefs = await page.$$eval("main a", (as) => as.map((a) => a.getAttribute("href")));
  const status = [];
  for (const h of hrefs) status.push(`${h} → ${(await request.get(h)).status()}`);
  r(status.join(", "));
  expect(hrefs).toEqual(["/", "/catalogo/", "/duvidas/"]);
  expect(status.every((s) => s.endsWith("200"))).toBe(true);
});

caso("HTTP-010", { cat, descricao: "Cada endereço do sitemap existe no site", proc: "Ler <loc> do sitemap.xml e requisitar o caminho de cada um localmente", esperado: "Todos respondem 200" }, async ({ request, r }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  const status = [];
  for (const loc of locs) status.push(`${new URL(loc).pathname} → ${(await request.get(new URL(loc).pathname)).status()}`);
  r(`${locs.length} endereços: ${status.join(", ")}`);
  expect(locs.length).toBeGreaterThanOrEqual(2);
  expect(status.every((s) => s.endsWith("200"))).toBe(true);
});

const imagens = [
  ["HTTP-011", "Imagem de compartilhamento da página inicial existe com 1200×630", "/og-image.png", 1200, 630],
  ["HTTP-012", "Logo usado nos dados estruturados existe (512×512)", "/assets/img/logo.png", 512, 512],
  ["HTTP-013", "Imagem de compartilhamento do catálogo existe com 1200×630", "/catalogo/assets/img/og-catalogo.jpg", 1200, 630]
];
for (const [id, descricao, rota, w, h] of imagens) {
  caso(id, { cat, descricao, proc: `GET ${rota} e ler as dimensões do arquivo`, esperado: `Status 200 e imagem de ${w}×${h}` }, async ({ request, r }) => {
    const res = await request.get(rota);
    const d = dimensoes(await res.body());
    r(`status ${res.status()}, ${d.tipo} ${d.w}×${d.h}`);
    expect(res.status()).toBe(200);
    expect([d.w, d.h]).toEqual([w, h]);
  });
}

const cabecalhos = [
  ["HTTP-017", "Cabeçalho X-Content-Type-Options: nosniff", "/", "x-content-type-options", /^nosniff$/],
  ["HTTP-018", "Cabeçalho Referrer-Policy definido", "/catalogo/", "referrer-policy", /^strict-origin-when-cross-origin$/],
  ["HTTP-019", "Cabeçalho Permissions-Policy bloqueia câmera, microfone e localização", "/", "permissions-policy", /camera=\(\).*microphone=\(\).*geolocation=\(\)/],
  ["HTTP-020", "Cabeçalho X-Frame-Options: SAMEORIGIN", "/", "x-frame-options", /^SAMEORIGIN$/],
  ["HTTP-021", "Fontes da página inicial com cache longo e imutável", "/assets/fonts/" + fs.readdirSync(new URL("../../assets/fonts/", import.meta.url)).find((f) => f.endsWith(".woff2")), "cache-control", /max-age=31536000.*immutable/],
  ["HTTP-022", "Fonte compartilhada (home e catálogo) com cache longo e imutável", "/assets/fonts/bricolage-grotesque-latin.woff2", "cache-control", /max-age=31536000.*immutable/],
  ["HTTP-023", "Imagens do catálogo com cache de 7 dias", "/catalogo/assets/img/nfc/google.webp", "cache-control", /max-age=604800/]
];
for (const [id, descricao, rota, nome, padrao] of cabecalhos) {
  caso(id, { cat, descricao, pre: "Servidor local aplicando os cabeçalhos de vercel.json (emulação; conferir na prévia da Vercel).", proc: `GET ${rota} e ler o cabeçalho ${nome}`, esperado: `${nome} corresponde a ${padrao}` }, async ({ request, r }) => {
    const res = await request.get(rota);
    r(`status ${res.status()}, ${nome}: ${res.headers()[nome] ?? "(ausente)"}`);
    expect(res.status()).toBe(200);
    expect(res.headers()[nome] || "").toMatch(padrao);
  });
}

caso("HTTP-024", { cat, descricao: "Arquivos de QA e desenvolvimento ficam fora do site publicado", proc: "Ler .vercelignore e requisitar /tests/package.json, /docs/qa/ e /.github/", esperado: ".vercelignore lista tests, docs e .github; as três rotas respondem 404" }, async ({ request, r }) => {
  const ignore = fs.readFileSync(new URL("../../.vercelignore", import.meta.url), "utf8");
  const rotas = ["/tests/package.json", "/docs/qa/", "/.github/workflows/qa.yml"];
  const status = [];
  for (const rota of rotas) status.push(`${rota} → ${(await request.get(rota)).status()}`);
  r(`.vercelignore: ${ignore.split("\n").filter((l) => l && !l.startsWith("#")).join(", ")}; ${status.join(", ")}`);
  for (const item of ["tests", "docs", ".github"]) expect(ignore).toContain(item);
  expect(status.every((s) => s.endsWith("404"))).toBe(true);
});

// Produção: só leitura (GET). Rodam quando PROD_URL está definido (CI ou máquina com internet).
const motivoProd = "sem acesso de rede ao domínio de produção neste ambiente; o caso roda no CI com PROD_URL (ver resultado manual pela Vercel, quando houver)";
const prod = [
  ["HTTP-025", "Produção: página inicial responde 200", "/", 200],
  ["HTTP-026", "Produção: catálogo responde 200", "/catalogo/", 200],
  ["HTTP-028", "Produção: og-image.png responde 200", "/og-image.png", 200],
  ["HTTP-029", "Produção: logo.png dos dados estruturados responde 200", "/assets/img/logo.png", 200],
  ["HTTP-030", "Produção: rota inexistente responde 404", "/pagina-que-nao-existe", 404],
  ["HTTP-035", "Produção: robots.txt responde 200", "/robots.txt", 200],
  ["HTTP-036", "Produção: sitemap.xml responde 200", "/sitemap.xml", 200]
];
for (const [id, descricao, rota, esperado] of prod) {
  caso(id, { cat, descricao, pre: "Acesso à internet; PROD_URL=https://www.mdnsolutions.com.br. Somente leitura.", proc: `GET ${rota} em produção`, esperado: `Status ${esperado}` }, async ({ request, r }) => {
    test.skip(!PROD, motivoProd);
    const res = await request.get(PROD + rota, { maxRedirects: 0 });
    r(`status ${res.status()}`);
    expect(res.status()).toBe(esperado);
  });
}

// O visor mostra o site do cliente ao vivo: se um deles sair do ar ou passar a recusar o quadro, a verificação semanal avisa
caso("HTTP-037", { cat, descricao: "Produção: os quatro projetos abrem e aceitam ser mostrados no visor", pre: "Acesso à internet; PROD_URL definido. Uma visita por site, somente leitura.", proc: "Ler no catálogo publicado o endereço de cada projeto, abrir cada um com GET e ler os cabeçalhos", esperado: "Status 200 nos quatro; nenhum X-Frame-Options nem frame-ancestors que impeça o visor" }, async ({ request, r }) => {
  test.skip(!PROD, motivoProd);
  const html = await (await request.get(PROD + "/catalogo/")).text(), res = [];
  const sites = [...new Set([...html.matchAll(/<article[^>]*data-project[\s\S]*?<\/article>/g)].map((m) => (m[0].match(/href="(https:\/\/[^"]+)"/) || [])[1]).filter(Boolean))];
  for (const url of sites) { const res1 = await request.get(url), h = res1.headers(); res.push({ url, status: res1.status(), trava: [h["x-frame-options"], (h["content-security-policy"] || "").match(/frame-ancestors[^;]*/)?.[0]].filter(Boolean).join(" ") }); }
  r(JSON.stringify(res)); expect(res).toHaveLength(4); for (const x of res) { expect(x.status).toBe(200); expect(x.trava).toBe(""); }
});

caso("HTTP-027", { cat, descricao: "Produção: /catalogo sem barra carrega o CSS do catálogo", pre: "Acesso à internet; PROD_URL definido. Somente leitura.", proc: "Abrir PROD/catalogo e registrar respostas com erro", esperado: "Nenhum recurso com 404" }, async ({ page, r }) => {
  test.skip(!PROD, motivoProd);
  const m = monitorar(page);
  await page.goto(PROD + "/catalogo", { waitUntil: "load" });
  r(`falhas: ${m.falhas.join(" | ") || "nenhuma"}`);
  expect(m.falhas).toEqual([]);
});

caso("HTTP-031", { cat, descricao: "Produção: página 404 oferece caminho de volta", pre: "Acesso à internet; PROD_URL definido. Somente leitura.", proc: "Abrir PROD/pagina-que-nao-existe e procurar links para / e /catalogo/", esperado: "Página com os dois links" }, async ({ page, r }) => {
  test.skip(!PROD, motivoProd);
  await page.goto(PROD + "/pagina-que-nao-existe");
  const hrefs = await page.$$eval("a", (as) => as.map((a) => a.getAttribute("href")));
  r(`links: ${hrefs.join(", ") || "nenhum"}`);
  expect(hrefs).toEqual(expect.arrayContaining(["/", "/catalogo/"]));
});

caso("HTTP-032", { cat, descricao: "Produção: domínio sem www leva ao endereço com www", pre: "Acesso à internet; PROD_URL definido. Somente leitura.", proc: "GET https://mdnsolutions.com.br/ sem seguir redirecionamento", esperado: "Redirecionamento 307/308 para https://www.mdnsolutions.com.br/" }, async ({ request, r }) => {
  test.skip(!PROD, motivoProd);
  const res = await request.get("https://mdnsolutions.com.br/", { maxRedirects: 0 });
  r(`status ${res.status()}, location ${res.headers().location}`);
  expect([301, 307, 308]).toContain(res.status());
  expect(res.headers().location).toMatch(/^https:\/\/www\.mdnsolutions\.com\.br\/?$/);
});

caso("HTTP-033", { cat, descricao: "Produção: http:// redireciona para https://", pre: "Acesso à internet; PROD_URL definido. Somente leitura.", proc: "GET http://www.mdnsolutions.com.br/ sem seguir redirecionamento", esperado: "Redirecionamento para https" }, async ({ request, r }) => {
  test.skip(!PROD, motivoProd);
  const res = await request.get("http://www.mdnsolutions.com.br/", { maxRedirects: 0 });
  r(`status ${res.status()}, location ${res.headers().location}`);
  expect([301, 307, 308]).toContain(res.status());
  expect(res.headers().location).toMatch(/^https:\/\//);
});

caso("HTTP-034", { cat, descricao: "Produção: HSTS ativo", pre: "Acesso à internet; PROD_URL definido. Somente leitura.", proc: "GET / em produção e ler Strict-Transport-Security", esperado: "max-age de pelo menos 1 ano" }, async ({ request, r }) => {
  test.skip(!PROD, motivoProd);
  const res = await request.get(PROD + "/");
  const hsts = res.headers()["strict-transport-security"] || "";
  r(`strict-transport-security: ${hsts || "(ausente)"}`);
  expect(Number((hsts.match(/max-age=(\d+)/) || [])[1] || 0)).toBeGreaterThanOrEqual(31536000);
});
