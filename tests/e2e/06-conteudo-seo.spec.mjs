import fs from "node:fs";
import { caso, expect, abrir, carregarFotosNfc, test, PROD, WA_NUMERO, HOME, CATALOGO, PAGINAS, NOVAS } from "../helpers.mjs";

const catC = "Conteúdo, imagens e assets";
const catS = "SEO e metadados";
const RAIZ = new URL("../../", import.meta.url);
const CELULAR = { width: 390, height: 844 };

// ---------- Conteúdo ----------
caso("CONT-001", { cat: catC, descricao: "NFC: exatamente três modelos, na ordem Google Avaliações, WhatsApp e Instagram", proc: "Ler os nomes dos modelos na seção NFC", esperado: "['Google Avaliações', 'WhatsApp', 'Instagram']" }, async ({ page, r }) => {
  await abrir(page, CATALOGO, CELULAR);
  const nomes = await page.$$eval(".models .model__name", (hs) => hs.map((h) => h.textContent.trim()));
  r(nomes.join(", "));
  expect(nomes).toEqual(["Google Avaliações", "WhatsApp", "Instagram"]);
});

caso("CONT-002", { cat: catC, descricao: "NFC: cada modelo mostra a foto oficial correspondente", proc: "Rolar até NFC, passar pelos três modelos do carrossel e ler src e carregamento de cada imagem", esperado: "google.webp, whatsapp.webp e instagram.webp carregadas (naturalWidth > 0)" }, async ({ page, r }) => {
  await abrir(page, CATALOGO, CELULAR);
  await carregarFotosNfc(page);
  const fotos = await page.$$eval(".models .model img", (imgs) => imgs.map((i) => `${new URL(i.currentSrc).pathname} ${i.naturalWidth}×${i.naturalHeight}`));
  r(fotos.join(" | "));
  expect(fotos.map((f) => f.split(" ")[0])).toEqual(["/catalogo/assets/img/nfc/google.webp", "/catalogo/assets/img/nfc/whatsapp.webp", "/catalogo/assets/img/nfc/instagram.webp"]);
  expect(fotos.every((f) => !f.endsWith(" 0×0"))).toBe(true);
});

caso("CONT-003", { cat: catC, descricao: "NFC: nenhum espaço reservado 'a inserir' no catálogo", proc: "Procurar 'a inserir' e .model__photo--pending no HTML", esperado: "Nenhuma ocorrência" }, async ({ page, r }) => {
  await abrir(page, CATALOGO, CELULAR);
  const res = await page.evaluate(() => ({ texto: (document.body.innerText.match(/a inserir/gi) || []).length, slots: document.querySelectorAll(".model__photo--pending").length }));
  r(`'a inserir': ${res.texto}; espaços reservados: ${res.slots}`);
  expect([res.texto, res.slots]).toEqual([0, 0]);
});

caso("CONT-004", { cat: catC, descricao: "NFC: fotos exibidas sem distorção (proporção preservada)", proc: "Ler object-fit e comparar a proporção da área desenhada com a do arquivo", esperado: "object-fit: contain nas três (a foto inteira aparece, sem esticar)" }, async ({ page, r }) => {
  await abrir(page, CATALOGO, { width: 1440, height: 900 });
  await carregarFotosNfc(page);
  const res = await page.$$eval(".models img", (imgs) => imgs.map((i) => ({ fit: getComputedStyle(i).objectFit, arquivo: (i.naturalWidth / i.naturalHeight).toFixed(3), caixa: (i.offsetWidth / i.offsetHeight).toFixed(3) })));
  r(res.map((x) => `fit ${x.fit}, arquivo ${x.arquivo}, caixa ${x.caixa}`).join(" | "));
  expect(res.every((x) => x.fit === "contain")).toBe(true);
});

caso("CONT-005", { cat: catC, descricao: "NFC: texto alternativo de cada foto descreve o modelo", proc: "Ler o alt das três fotos", esperado: "Três alts diferentes, cada um citando o seu modelo" }, async ({ page, r }) => {
  await abrir(page, CATALOGO, CELULAR);
  const alts = await page.$$eval(".models img", (imgs) => imgs.map((i) => i.alt));
  r(alts.join(" | "));
  expect(new Set(alts).size).toBe(3);
  ["Google", "WhatsApp", "Instagram"].forEach((m, i) => expect(alts[i]).toContain(m));
});

caso("CONT-006", { cat: catC, descricao: "NFC: preço R$ 79,90 sem alteração", proc: "Ler o preço exibido na seção NFC", esperado: "R$ 79,90" }, async ({ page, r }) => {
  await abrir(page, CATALOGO, CELULAR);
  const preco = await page.textContent("#nfc .price__value");
  r(`preço exibido: ${preco}`);
  expect(preco.trim()).toBe("R$ 79,90");
});

async function projetos(page) {
  await abrir(page, HOME, { width: 1280, height: 800 });
  const home = await page.$$eval("#projetos .case", (cs) => cs.map((c) => ({ nome: c.querySelector(".case__title")?.textContent.replace(/\s+/g, " ").trim(), cat: c.querySelector(".case__kicker")?.textContent.trim(), url: c.querySelector("a.case__link")?.getAttribute("href") })));
  await abrir(page, CATALOGO, { width: 1280, height: 800 });
  const cat = await page.$$eval(".project", (ps) => ps.map((p) => ({ nome: p.querySelector(".project__name").textContent.trim(), cat: p.querySelector(".project__cat").textContent.trim(), url: p.querySelector("a[target='_blank']")?.getAttribute("href") || null })));
  return { home, cat };
}

caso("CONT-007", { cat: catC, descricao: "Projetos: endereços iguais na página inicial e no catálogo", proc: "Comparar os links de Trio Vilela, Tio Pet, Studio Monique Marques e Make Express nas duas páginas", esperado: "Mesmo endereço para cada projeto nas duas páginas" }, async ({ page, r }) => {
  const { home, cat } = await projetos(page);
  const pares = home.map((h) => ({ nome: h.nome, home: h.url, catalogo: cat.find((c) => c.nome === h.nome)?.url }));
  r(pares.map((p) => `${p.nome}: ${p.home} | ${p.catalogo}`).join(" ; "));
  expect(pares.length).toBe(4);
  expect(pares.every((p) => p.home === p.catalogo)).toBe(true);
});

caso("CONT-008", { cat: catC, descricao: "Studio Monique Marques: endereço oficial com domínio próprio nas duas páginas", proc: "Ler o link do projeto na página inicial e no catálogo", esperado: "https://www.estudiomoniquemarques.com.br/ nas duas" }, async ({ page, r }) => {
  const { home, cat } = await projetos(page);
  const h = home.find((p) => p.nome === "Studio Monique Marques")?.url;
  const c = cat.find((p) => p.nome === "Studio Monique Marques")?.url;
  r(`página inicial: ${h}; catálogo: ${c}`);
  expect([h, c]).toEqual(["https://www.estudiomoniquemarques.com.br/", "https://www.estudiomoniquemarques.com.br/"]);
});

caso("CONT-009", { cat: catC, descricao: "Studio Monique Marques: situação atualizada na página inicial", proc: "Ler o campo 'Estado' do caso na página inicial", esperado: "Sem 'Em desenvolvimento'; 'No ar, com domínio próprio'" }, async ({ page, r }) => {
  await abrir(page, HOME, { width: 1280, height: 800 });
  const estado = await page.evaluate(() => [...document.querySelectorAll("#projetos .case")].find((c) => /Monique/.test(c.textContent)).querySelector("dl").innerText.replace(/\s+/g, " "));
  r(estado);
  expect(estado).not.toContain("Em desenvolvimento");
  expect(estado).toContain("No ar, com domínio próprio");
});

caso("CONT-010", { cat: catC, descricao: "Projetos: categorias iguais nas duas páginas", proc: "Comparar a categoria de cada projeto na página inicial e no catálogo", esperado: "Mesma categoria para Trio Vilela, Tio Pet e Studio Monique Marques" }, async ({ page, r }) => {
  const { home, cat } = await projetos(page);
  const pares = home.map((h) => `${h.nome}: "${h.cat}" / "${cat.find((c) => c.nome === h.nome)?.cat}"`);
  r(pares.join(" ; "));
  expect(home.every((h) => h.cat === cat.find((c) => c.nome === h.nome)?.cat)).toBe(true);
});

caso("CONT-011", { cat: catC, descricao: "Página inicial: 'Todas as soluções' apresenta toda a oferta e leva ao catálogo", proc: "Ler a seção #solucoes e o link para o catálogo", esperado: "Cita catálogos, cadastro, painéis, agendamento, MDN Flow, WhatsApp, Instagram, QR Codes, NFC e domínio; link para /catalogo/#solucoes" }, async ({ page, r }) => {
  await abrir(page, HOME, { width: 1280, height: 800 });
  const res = await page.evaluate(() => ({ texto: document.querySelector("#solucoes").textContent.replace(/\s+/g, " ").trim(), href: document.querySelector(".solutions__more a").getAttribute("href") }));
  r(`${res.texto.slice(0, 160)}… → ${res.href}`);
  for (const termo of ["catálogos", "cadastro", "painéis", "agendamento", "MDN Flow", "WhatsApp", "Instagram", "QR Codes", "NFC", "domínio"]) expect(res.texto.toLowerCase()).toContain(termo.toLowerCase());
  expect(res.href).toBe("/catalogo/#solucoes");
});

caso("CONT-012", { cat: catC, descricao: "Dados estruturados da página inicial só citam serviços que o catálogo oferece", proc: "Comparar knowsAbout e OfferCatalog do JSON-LD com o texto do catálogo", esperado: "Todo serviço do JSON-LD aparece no catálogo" }, async ({ page, r }) => {
  await abrir(page, HOME);
  const ld = JSON.parse(await page.textContent("script[type='application/ld+json']"));
  const org = ld["@graph"].find((g) => g.knowsAbout);
  const servicos = [...org.knowsAbout, ...(org.hasOfferCatalog?.itemListElement || []).map((i) => i.itemOffered?.name || i.name)].filter(Boolean);
  await abrir(page, CATALOGO);
  const texto = (await page.evaluate(() => document.body.innerText)).toLowerCase();
  // como cada serviço do JSON-LD aparece escrito no catálogo
  const noCatalogo = { "Criação de sites": "sites profissionais", "Cardápio digital": "cardápios digitais", "Catálogo digital": "catálogos e cardápios digitais",
    "Sistema de agendamento": "agendamento", "Placas NFC": "placas nfc", "Domínio e publicação de sites": "domínios e publicação", "Plataformas de cadastro": "plataformas de cadastro" };
  const ausentes = [...new Set(servicos)].filter((s) => !texto.includes((noCatalogo[s] || s).toLowerCase()));
  r(`${new Set(servicos).size} serviços no JSON-LD; sem correspondência no catálogo: ${ausentes.join(", ") || "nenhum"}`);
  expect(ausentes).toEqual([]);
});

caso("CONT-013", { cat: catC, descricao: "Catálogo: oferta completa da MDN listada", proc: "Procurar no catálogo cada serviço da lista oficial", esperado: "Landing pages, sites, catálogos/cardápios, sistemas, cadastro, painéis, agendamento, MDN Flow, WhatsApp, formulários, links, Instagram, QR Codes, domínio, DNS, hospedagem e publicação presentes" }, async ({ page, r }) => {
  await abrir(page, CATALOGO);
  const texto = await page.evaluate(() => document.body.innerText);
  const lista = ["Landing pages", "Sites profissionais", "Catálogos e cardápios digitais", "Sistemas personalizados", "plataformas de cadastro", "Painéis administrativos", "Agendamento", "MDN Flow", "Integração com WhatsApp", "Formulários de contato", "Links personalizados", "Integração com Instagram", "QR Codes", "Domínio", "DNS", "Hospedagem", "Publicação"];
  const ausentes = lista.filter((s) => !texto.toLowerCase().includes(s.toLowerCase()));
  r(`${lista.length - ausentes.length}/${lista.length} presentes; ausentes: ${ausentes.join(", ") || "nenhum"}`);
  expect(ausentes).toEqual([]);
});

caso("CONT-014", { cat: catC, descricao: "Nenhum texto provisório publicado", proc: "Procurar lorem ipsum, TODO, FIXME, placeholder e 'em breve' nas três páginas", esperado: "Nenhuma ocorrência" }, async ({ page, r }) => {
  const achados = [];
  for (const rota of [HOME, CATALOGO, "/nao-existe"]) {
    await abrir(page, rota);
    const t = await page.evaluate(() => document.body.innerText);
    for (const termo of [/lorem ipsum/i, /\bTODO\b/, /FIXME/, /placeholder/i, /em breve/i]) if (termo.test(t)) achados.push(`${rota}: ${termo}`);
  }
  r(`ocorrências: ${achados.join(", ") || "nenhuma"}`);
  expect(achados).toEqual([]);
});

caso("CONT-015", { cat: catC, descricao: "Mesmo número de WhatsApp em todo o site", proc: "Ler o número de todos os links wa.me da página inicial e do catálogo", esperado: `Somente ${WA_NUMERO}` }, async ({ page, r }) => {
  const numeros = new Set(); let total = 0;
  for (const rota of [HOME, CATALOGO]) {
    await abrir(page, rota);
    for (const h of await page.$$eval("a[href*='wa.me']", (as) => as.map((a) => a.href))) { numeros.add(new URL(h).pathname.replace(/\//g, "")); total++; }
  }
  r(`${total} links; números: ${[...numeros].join(", ")}`);
  expect([...numeros]).toEqual([WA_NUMERO]);
});

caso("CONT-016", { cat: catC, descricao: "Telefone exibido igual ao do WhatsApp", proc: "Procurar '(81) 99857-6040' no texto das duas páginas", esperado: "Presente nas duas" }, async ({ page, r }) => {
  const res = [];
  for (const rota of [HOME, CATALOGO]) { await abrir(page, rota); res.push(`${rota}: ${(await page.evaluate(() => document.body.innerText)).includes("(81) 99857-6040")}`); }
  r(res.join(", "));
  expect(res.every((x) => x.endsWith("true"))).toBe(true);
});

caso("CONT-017", { cat: catC, descricao: "Perfil do Instagram igual em todo o site", proc: "Ler todos os links para instagram.com nas duas páginas", esperado: "Somente https://www.instagram.com/mdnsolutions/" }, async ({ page, r }) => {
  const urls = new Set();
  for (const rota of [HOME, CATALOGO]) { await abrir(page, rota); (await page.$$eval("a[href*='instagram.com']", (as) => as.map((a) => a.getAttribute("href")))).forEach((u) => urls.add(u)); }
  r([...urls].join(", "));
  expect([...urls]).toEqual(["https://www.instagram.com/mdnsolutions/"]);
});

caso("CONT-018", { cat: catC, descricao: "Fotos oficiais das placas NFC otimizadas para a web", proc: "Ler dimensões e peso dos três arquivos .webp", esperado: "800 px de largura e menos de 60 KB cada" }, async ({ request, r }) => {
  const res = [];
  for (const m of ["google", "whatsapp", "instagram"]) {
    const buf = await (await request.get(`/catalogo/assets/img/nfc/${m}.webp`)).body();
    const w = buf.toString("ascii", 12, 16) === "VP8 " ? buf.readUInt16LE(26) & 0x3fff : buf.toString("ascii", 12, 16) === "VP8X" ? 1 + buf.readUIntLE(24, 3) : 0;
    res.push({ m, kb: Math.round(buf.length / 1024), w });
  }
  r(res.map((x) => `${x.m}: ${x.w}px, ${x.kb} KB`).join(" | "));
  expect(res.every((x) => x.w === 800 && x.kb < 60)).toBe(true);
});

caso("CONT-019", { cat: catC, descricao: "Catálogo: projeto de cadastro identificado como demonstração com dados fictícios", proc: "Ler a etiqueta do cartão 'Cadastro e consulta de registros'", esperado: "Etiqueta 'Demonstração conceitual, dados fictícios' visível" }, async ({ page, r }) => {
  await abrir(page, CATALOGO);
  const tag = await page.locator("article[aria-labelledby='p-cadastro'] .tag").textContent();
  r(`etiqueta: "${tag}"`);
  expect(tag).toBe("Demonstração conceitual, dados fictícios");
});

caso("CONT-020", { cat: catC, descricao: "Capturas dos projetos da página inicial carregam", proc: "Percorrer #projetos e ler as imagens das capturas", esperado: "Todas carregadas (naturalWidth > 0)" }, async ({ page, r }) => {
  await abrir(page, HOME, CELULAR);
  await page.evaluate(async () => { const s = document.getElementById("projetos"); for (let y = s.offsetTop; y < s.offsetTop + s.offsetHeight; y += 500) { window.scrollTo(0, y); await new Promise((ok) => setTimeout(ok, 60)); } });
  await page.waitForTimeout(600);
  const res = await page.$$eval("#projetos img", (imgs) => imgs.map((i) => `${i.getAttribute("src").split("/").pop()}:${i.naturalWidth}`));
  r(res.join(", "));
  expect(res.length).toBeGreaterThanOrEqual(6);
  expect(res.every((x) => !x.endsWith(":0"))).toBe(true);
});

caso("CONT-021", { cat: catC, descricao: "Produção: catálogo publicado sem espaços reservados no NFC", pre: "Acesso à internet; PROD_URL definido. Somente leitura.", proc: "Abrir PROD/catalogo/ e procurar 'a inserir'", esperado: "Nenhuma ocorrência" }, async ({ page, r }) => {
  test.skip(!PROD, "sem acesso de rede ao domínio de produção neste ambiente; o caso roda no CI com PROD_URL (ver resultado manual pela Vercel, quando houver)");
  await page.goto(PROD + "/catalogo/");
  const n = (await page.content()).match(/a inserir/g)?.length || 0;
  r(`ocorrências: ${n}`);
  expect(n).toBe(0);
});

// ---------- SEO ----------
const meta = (page) => page.evaluate(() => {
  const m = (sel) => document.querySelector(sel)?.getAttribute("content") ?? null;
  return {
    titulo: document.title, descricao: m("meta[name='description']"), canonical: document.querySelector("link[rel='canonical']")?.getAttribute("href"),
    og: Object.fromEntries([...document.querySelectorAll("meta[property^='og:']")].map((e) => [e.getAttribute("property"), e.getAttribute("content")])),
    tw: Object.fromEntries([...document.querySelectorAll("meta[name^='twitter:']")].map((e) => [e.getAttribute("name"), e.getAttribute("content")])),
    ld: [...document.querySelectorAll("script[type='application/ld+json']")].map((s) => s.textContent)
  };
});
const ESPERADO = { [HOME]: "https://www.mdnsolutions.com.br/", [CATALOGO]: "https://www.mdnsolutions.com.br/catalogo/" };

let s = 0;
const sid = () => `SEO-${String(++s).padStart(3, "0")}`;
for (const pg of PAGINAS) {
  caso(sid(), { cat: catS, descricao: `${pg.nome}: título com tamanho adequado e a marca`, proc: "Ler <title>", esperado: "Entre 30 e 65 caracteres, com 'MDN Solutions'" }, async ({ page, r }) => {
    await abrir(page, pg.path); const m = await meta(page);
    r(`"${m.titulo}" (${m.titulo.length} caracteres)`);
    expect(m.titulo.length).toBeGreaterThanOrEqual(30); expect(m.titulo.length).toBeLessThanOrEqual(65); expect(m.titulo).toContain("MDN Solutions");
  });
}
for (const pg of PAGINAS) {
  caso(sid(), { cat: catS, descricao: `${pg.nome}: meta description com tamanho adequado`, proc: "Ler meta[name=description]", esperado: "Entre 70 e 170 caracteres" }, async ({ page, r }) => {
    await abrir(page, pg.path); const m = await meta(page);
    r(`${m.descricao?.length} caracteres: "${m.descricao}"`);
    expect(m.descricao.length).toBeGreaterThanOrEqual(70); expect(m.descricao.length).toBeLessThanOrEqual(170);
  });
}
for (const pg of PAGINAS) {
  caso(sid(), { cat: catS, descricao: `${pg.nome}: canonical absoluto no domínio com www`, proc: "Ler link[rel=canonical]", esperado: ESPERADO[pg.path] }, async ({ page, r }) => {
    await abrir(page, pg.path); const m = await meta(page);
    r(`canonical ${m.canonical}`);
    expect(m.canonical).toBe(ESPERADO[pg.path]);
  });
}
for (const pg of PAGINAS) {
  caso(sid(), { cat: catS, descricao: `${pg.nome}: Open Graph completo e coerente`, proc: "Ler as metas og:*", esperado: "type, locale, site_name, title, description, url (= canonical), image absoluta, image:width 1200 e image:height 630" }, async ({ page, r }) => {
    await abrir(page, pg.path); const m = await meta(page);
    r(Object.entries(m.og).map(([k, v]) => `${k}=${v.slice(0, 50)}`).join(" | "));
    for (const k of ["og:type", "og:locale", "og:site_name", "og:title", "og:description", "og:url", "og:image"]) expect(m.og[k], k).toBeTruthy();
    expect(m.og["og:url"]).toBe(m.canonical);
    expect(m.og["og:image"]).toMatch(/^https:\/\/www\.mdnsolutions\.com\.br\//);
    expect([m.og["og:image:width"], m.og["og:image:height"]]).toEqual(["1200", "630"]);
  });
}
for (const pg of PAGINAS) {
  caso(sid(), { cat: catS, descricao: `${pg.nome}: Twitter Card completo`, proc: "Ler as metas twitter:*", esperado: "card summary_large_image, title, description e image absoluta igual à og:image" }, async ({ page, r }) => {
    await abrir(page, pg.path); const m = await meta(page);
    r(Object.entries(m.tw).map(([k, v]) => `${k}=${v.slice(0, 50)}`).join(" | "));
    expect(m.tw["twitter:card"]).toBe("summary_large_image");
    for (const k of ["twitter:title", "twitter:description", "twitter:image"]) expect(m.tw[k], k).toBeTruthy();
    expect(m.tw["twitter:image"]).toBe(m.og["og:image"]);
  });
}

caso("SEO-011", { cat: catS, descricao: "Página inicial: dados estruturados válidos com logo e imagem existentes", proc: "Fazer o parse do JSON-LD e requisitar localmente o logo e a imagem citados", esperado: "JSON válido; Organization com logo e image absolutos que respondem 200" }, async ({ page, request, r }) => {
  await abrir(page, HOME); const m = await meta(page);
  const ld = JSON.parse(m.ld[0]); const org = ld["@graph"].find((g) => [].concat(g["@type"]).includes("Organization"));
  const urls = [org.logo?.url || org.logo, org.image].filter(Boolean);
  const st = []; for (const u of urls) st.push(`${new URL(u).pathname} → ${(await request.get(new URL(u).pathname)).status()}`);
  r(`tipos: ${ld["@graph"].map((g) => [].concat(g["@type"]).join("+")).join(", ")}; ${st.join(", ")}`);
  expect(urls.every((u) => u.startsWith("https://www.mdnsolutions.com.br/"))).toBe(true);
  expect(st.every((x) => x.endsWith("200"))).toBe(true);
});

caso("SEO-012", { cat: catS, descricao: "Catálogo: dados estruturados válidos (página, trilha e produto NFC)", proc: "Fazer o parse do JSON-LD do catálogo", esperado: "WebPage, BreadcrumbList e Product com oferta de 79.90 BRL e as três fotos" }, async ({ page, r }) => {
  await abrir(page, CATALOGO); const m = await meta(page);
  const ld = JSON.parse(m.ld[0]); const tipos = ld["@graph"].map((g) => g["@type"]);
  const prod = ld["@graph"].find((g) => g["@type"] === "Product");
  r(`tipos: ${tipos.join(", ")}; oferta ${prod?.offers?.price} ${prod?.offers?.priceCurrency}; ${prod?.image?.length} fotos`);
  expect(tipos).toEqual(["WebPage", "BreadcrumbList", "Product"]);
  expect([prod.offers.price, prod.offers.priceCurrency, prod.image.length]).toEqual(["79.90", "BRL", 3]);
});

for (const [id, pg] of [["SEO-013", PAGINAS[0]], ["SEO-014", PAGINAS[1]]]) {
  caso(id, { cat: catS, descricao: `${pg.nome}: imagem de compartilhamento existe com as dimensões declaradas`, proc: "Requisitar o caminho da og:image e ler o tamanho do arquivo", esperado: "200 e 1200×630" }, async ({ page, request, r }) => {
    await abrir(page, pg.path); const m = await meta(page);
    const buf = await (await request.get(new URL(m.og["og:image"]).pathname)).body();
    let w = 0, h = 0;
    if (buf.slice(1, 4).toString() === "PNG") { w = buf.readUInt32BE(16); h = buf.readUInt32BE(20); }
    else for (let i = 2; i < buf.length;) { const mk = buf[i + 1]; const len = buf.readUInt16BE(i + 2); if (mk >= 0xc0 && mk <= 0xc3) { h = buf.readUInt16BE(i + 5); w = buf.readUInt16BE(i + 7); break; } i += 2 + len; }
    r(`${new URL(m.og["og:image"]).pathname}: ${w}×${h}, ${Math.round(buf.length / 1024)} KB`);
    expect([w, h]).toEqual([1200, 630]);
  });
}

caso("SEO-015", { cat: catS, descricao: "Sitemap lista exatamente os endereços canônicos", proc: "Comparar <loc> do sitemap com os canonical das páginas", esperado: "Mesmo conjunto de endereços" }, async ({ request, r }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((x) => x[1]).sort();
  r(`sitemap: ${locs.join(", ")}`);
  expect(locs).toEqual([...Object.values(ESPERADO), ...NOVAS.map((n) => `https://www.mdnsolutions.com.br${n.path}`)].sort());
});

caso("SEO-016", { cat: catS, descricao: "robots.txt libera o site e aponta o sitemap absoluto", proc: "Ler robots.txt", esperado: "User-agent: *, Allow: / e Sitemap: https://www.mdnsolutions.com.br/sitemap.xml" }, async ({ request, r }) => {
  const txt = await (await request.get("/robots.txt")).text();
  r(txt.replace(/\n+/g, " | "));
  expect(txt).toContain("User-agent: *"); expect(txt).toContain("Allow: /"); expect(txt).toContain("Sitemap: https://www.mdnsolutions.com.br/sitemap.xml");
  expect(txt).not.toMatch(/Disallow: \/\s*$/m);
});

caso("SEO-017", { cat: catS, descricao: "Ícones do site (favicon e apple-touch) existem nas duas páginas", proc: "Ler os link rel=icon/apple-touch-icon e requisitar cada um a partir da página", esperado: "Todos respondem 200" }, async ({ page, request, r }) => {
  const st = [];
  for (const rota of [HOME, CATALOGO]) {
    await abrir(page, rota);
    for (const href of await page.$$eval("link[rel~='icon'], link[rel='apple-touch-icon']", (ls) => ls.map((l) => l.href))) st.push(`${rota} ${new URL(href).pathname} → ${(await request.get(new URL(href).pathname)).status()}`);
  }
  r(st.join(", "));
  expect(st.length).toBe(6);
  expect(st.every((x) => x.endsWith("200"))).toBe(true);
});

caso("SEO-018", { cat: catS, descricao: "Página 404 fora dos buscadores", proc: "Ler meta robots da página 404", esperado: "noindex" }, async ({ page, r }) => {
  await abrir(page, "/nao-existe");
  const robots = await page.getAttribute("meta[name='robots']", "content");
  r(`meta robots: ${robots}`);
  expect(robots).toBe("noindex");
});

caso("SEO-019", { cat: catS, descricao: "Verificação do Google Search Console preservada", proc: "Ler meta google-site-verification da página inicial", esperado: "Valor original mantido" }, async ({ page, r }) => {
  await abrir(page, HOME);
  const v = await page.getAttribute("meta[name='google-site-verification']", "content");
  r(`google-site-verification: ${v}`);
  expect(v).toBe("RLhWcfYI9Fgrhy1jCVo8CYOFZJ5V6sY_wzeNVZNH6-Q");
});

for (const [id, pg] of [["SEO-020", PAGINAS[0]], ["SEO-021", PAGINAS[1]]]) {
  caso(id, { cat: catS, descricao: `${pg.nome}: todo arquivo referenciado existe`, proc: "Listar src, srcset, href de link/script e url() das folhas de estilo locais e requisitar cada caminho", esperado: "Todos respondem 200" }, async ({ page, request, r }) => {
    await abrir(page, pg.path);
    const refs = await page.evaluate(() => {
      const urls = new Set();
      document.querySelectorAll("img[src], source[src], video[src], video[poster], script[src], link[href]").forEach((el) => ["src", "poster", "href"].forEach((a) => el.getAttribute(a) && urls.add(new URL(el.getAttribute(a), location.href).href)));
      document.querySelectorAll("[srcset]").forEach((el) => el.getAttribute("srcset").split(",").forEach((p) => urls.add(new URL(p.trim().split(/\s+/)[0], location.href).href)));
      for (const sheet of document.styleSheets) { try { for (const rule of sheet.cssRules) { const t = rule.cssText; for (const m of t.matchAll(/url\("?([^")]+)"?\)/g)) if (!m[1].startsWith("data:")) urls.add(new URL(m[1], sheet.href || location.href).href); } } catch {} }
      return [...urls].filter((u) => u.startsWith(location.origin));
    });
    const ruins = [];
    for (const u of refs) { const st = (await request.get(new URL(u).pathname)).status(); if (st !== 200) ruins.push(`${new URL(u).pathname} (${st})`); }
    r(`${refs.length} arquivos locais referenciados; com erro: ${ruins.join(", ") || "nenhum"}`);
    expect(ruins).toEqual([]);
  });
}

caso("SEO-022", { cat: catS, descricao: "Nenhum recurso inseguro (http://) nas páginas", proc: "Procurar src/href/srcset com http:// nas três páginas", esperado: "Nenhuma ocorrência (sem conteúdo misto)" }, async ({ page, r }) => {
  const achados = [];
  for (const rota of [HOME, CATALOGO, "/nao-existe"]) { await abrir(page, rota); achados.push(...(await page.$$eval("[src^='http:'], [href^='http:'], [srcset*='http:']", (els) => els.map((e) => e.outerHTML.slice(0, 80))))); }
  r(`ocorrências: ${achados.length}`);
  expect(achados).toEqual([]);
});

for (const [id, pg] of [["SEO-023", PAGINAS[0]], ["SEO-024", PAGINAS[1]]]) {
  caso(id, { cat: catS, descricao: `${pg.nome}: imagens com largura e altura declaradas (evita saltos no layout)`, proc: "Listar <img> sem os atributos width e height", esperado: "Nenhuma" }, async ({ page, r }) => {
    await abrir(page, pg.path);
    const sem = await page.$$eval("img", (imgs) => imgs.filter((i) => !i.hasAttribute("width") || !i.hasAttribute("height")).map((i) => i.getAttribute("src")));
    r(`imagens sem dimensões: ${sem.join(", ") || "nenhuma"}`);
    expect(sem).toEqual([]);
  });
}

caso("SEO-025", { cat: catS, descricao: "Títulos diferentes em cada página", proc: "Ler <title> da página inicial, do catálogo e da 404", esperado: "Três títulos diferentes" }, async ({ page, r }) => {
  const t = [];
  for (const rota of [HOME, CATALOGO, "/nao-existe"]) { await abrir(page, rota); t.push(await page.title()); }
  r(t.join(" | "));
  expect(new Set(t).size).toBe(3);
});

caso("CONT-022", { cat: catC, descricao: "Mesmo ano no rodapé de todas as páginas, e é o ano atual", proc: "Ler o © de cada página hoje e com o relógio do navegador em 2031", esperado: "O ano do relógio, igual em todas" }, async ({ page, r }) => {
  const res = [];
  for (const quando of [null, new Date("2031-06-15T12:00:00Z")]) {
    if (quando) await page.clock.setFixedTime(quando);
    for (const p of [...PAGINAS, ...NOVAS]) { await abrir(page, p.path, { width: 1280, height: 800 }); res.push([quando ? 2031 : new Date().getFullYear(), Number((await page.locator("footer.footer, footer.site-footer").innerText()).match(/©\s*(\d{4})/)[1]), p.sigla]); }
  }
  r(res.map((x) => `${x[2]}: ${x[1]}`).join("; ")); for (const [esperado, lido] of res) expect(lido).toBe(esperado);
});

caso("CONT-023", { cat: catC, descricao: "O Instagram tem um só desenho, e nenhum texto fala da MDN como se fosse outra empresa", proc: "Comparar o símbolo do Instagram das quatro páginas e procurar 'informado pela MDN'", esperado: "Mesmo desenho em todas; nenhuma ocorrência" }, async ({ request, r }) => {
  const desenhos = new Map(); let frases = 0;
  for (const p of [...PAGINAS, ...NOVAS]) { const html = await (await request.get(p.path)).text(); const s = html.match(/<symbol id="(?:i|icon)-instagram"[^>]*>([\s\S]*?)<\/symbol>/)[1].replace(/\s+/g, " ").replace(/ ?\/>/g, "/>").replace(/> </g, "><").trim(); desenhos.set(s, [...(desenhos.get(s) || []), p.sigla]); frases += (html.match(/informado pela MDN/g) || []).length; }
  r(`${desenhos.size} desenho(s): ${[...desenhos.values()].join(" | ")}; frases: ${frases}`); expect(desenhos.size).toBe(1); expect(frases).toBe(0);
});
