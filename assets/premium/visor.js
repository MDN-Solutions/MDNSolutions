/*
 * Visor de projetos: abre o site do cliente, de verdade, dentro da página (página inicial e catálogo).
 *
 * Baixado só no primeiro uso (assets/premium/funcoes.js). Os dados vêm do próprio cartão do projeto, sem lista
 * repetida: [data-project] com o nome (h3), o tipo, a captura, a captura do celular e o link do site.
 *
 *  - Computador: o site em 1440 px de largura, reduzido para caber. Celular: 390 px, ou a largura do aparelho.
 *  - A captura que já está na página vira a capa e cresce até a moldura; o site ao vivo entra por cima quando carrega.
 *  - É um <dialog> modal: foco preso, Esc fecha e o foco volta para o botão. Enquanto está aberto, a página para.
 *  - Sem JavaScript, ou se este arquivo falhar, o cartão continua com o link normal para o site.
 */
const CSS = new URL("visor.css", import.meta.url).href;
const LARGURA = { computador: 1440, celular: 390 };
const parado = window.matchMedia("(prefers-reduced-motion: reduce)");
const SUAVE = "cubic-bezier(0.22, 1, 0.36, 1)";

let caixa = null; // o <dialog>, criado uma vez
let ui = {};
let projetos = [];
let atual = 0;
let modo = "computador";
let origem = null; // cartão de onde o visor saiu
let espera = 0;
let fechando = false;

const icone = (d) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICONES = {
  computador: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
  celular: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
  fechar: '<path d="M18 6 6 18M6 6l12 12"/>',
  sair: '<path d="M7 7h10v10M7 17 17 7"/>',
  antes: '<path d="m15 18-6-6 6-6"/>',
  depois: '<path d="m9 18 6-6-6-6"/>',
};

let folha = null; // o estilo, uma vez só
function estilo() {
  folha = folha || new Promise((ok, falhou) => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = CSS;
    link.onload = ok;
    link.onerror = () => { link.remove(); folha = null; falhou(new Error("visor.css não carregou")); }; // quem chamou abre o link normal
    document.head.appendChild(link);
  });
  return folha;
}
estilo().catch(() => {}); // já vem junto com o módulo, quando o ponteiro chega perto do botão

function criar() {
  caixa = document.createElement("dialog");
  caixa.className = "visor";
  caixa.setAttribute("aria-labelledby", "visor-nome");
  caixa.innerHTML = `
    <div class="visor__topo">
      <div class="visor__id"><p class="visor__tipo"></p><h2 class="visor__nome" id="visor-nome"></h2></div>
      <div class="visor__modos" role="group" aria-label="Ver o site como em">
        <button type="button" data-modo="computador">${icone(ICONES.computador)}<span>Computador</span></button>
        <button type="button" data-modo="celular">${icone(ICONES.celular)}<span>Celular</span></button>
      </div>
      <div class="visor__acoes">
        <a class="visor__link" target="_blank" rel="noopener noreferrer"><span>Abrir em nova aba</span>${icone(ICONES.sair)}</a>
        <button type="button" class="visor__fechar" aria-label="Fechar o visor">${icone(ICONES.fechar)}</button>
      </div>
    </div>
    <div class="visor__palco">
      <div class="visor__aparelho">
        <div class="visor__barra" aria-hidden="true"><i></i><i></i><i></i><span class="visor__endereco"></span><b></b></div>
        <div class="visor__tela"><img class="visor__capa" alt="" decoding="async"></div>
      </div>
    </div>
    <div class="visor__pe">
      <button type="button" class="visor__passo" data-passo="-1">${icone(ICONES.antes)}<span></span></button>
      <p class="visor__estado" role="status"></p>
      <button type="button" class="visor__passo visor__passo--depois" data-passo="1"><span></span>${icone(ICONES.depois)}</button>
    </div>`;
  document.body.appendChild(caixa);
  const $ = (s) => caixa.querySelector(s);
  ui = {
    tipo: $(".visor__tipo"), nome: $(".visor__nome"), modos: [...caixa.querySelectorAll("[data-modo]")], link: $(".visor__link"), fechar: $(".visor__fechar"),
    palco: $(".visor__palco"), aparelho: $(".visor__aparelho"), barra: $(".visor__barra"), endereco: $(".visor__endereco"), tela: $(".visor__tela"), capa: $(".visor__capa"),
    estado: $(".visor__estado"), passos: [...caixa.querySelectorAll("[data-passo]")], site: null,
  };
  ui.fechar.addEventListener("click", fechar);
  ui.modos.forEach((b) => b.addEventListener("click", () => trocarModo(b.dataset.modo)));
  ui.passos.forEach((b) => b.addEventListener("click", () => passar(Number(b.dataset.passo))));
  caixa.addEventListener("cancel", (e) => { e.preventDefault(); fechar(); }); // Esc e o gesto de voltar do Android
  caixa.addEventListener("close", arrumar); // o navegador pode fechar sozinho, sem passar por fechar()
  caixa.addEventListener("click", (e) => { if (e.target === ui.palco) fechar(); }); // fora da moldura
  caixa.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); passar(e.key === "ArrowRight" ? 1 : -1); }
    // a página atrás não rola pelas teclas enquanto o visor está aberto
    if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End"].includes(e.key) || (e.key === " " && !e.target.closest("button, a"))) e.preventDefault();
  });
  // a roda e o dedo fora do site também não chegam à página atrás (dentro do iframe, quem rola é o site)
  ["wheel", "touchmove"].forEach((tipo) => caixa.addEventListener(tipo, (e) => e.preventDefault(), { passive: false }));
  window.addEventListener("resize", () => { if (caixa.open) medir(); });
  guardarFoco();
}

// O site do cliente pode pedir o foco ao abrir (o da Monique foca "Pular abertura"). Aí Esc e as setas iriam para ele, e o
// visor pararia de responder. O foco volta, a não ser que a pessoa tenha entrado no site: com o mouse em cima dele ou com Tab.
function guardarFoco() {
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return; // no toque não há Esc, e o teclado da tela fecharia
  let ultimo = null, tab = -1000, sobre = false;
  caixa.addEventListener("focusin", (e) => { if (e.target !== ui.site) ultimo = e.target; });
  caixa.addEventListener("keydown", (e) => { if (e.key === "Tab") tab = performance.now(); });
  ui.tela.addEventListener("pointerenter", () => { sobre = true; });
  ui.tela.addEventListener("pointerleave", () => { sobre = false; });
  window.addEventListener("blur", () => window.setTimeout(() => {
    if (caixa.open && ui.site && document.activeElement === ui.site && !sobre && performance.now() - tab > 400) (ultimo || ui.fechar).focus({ preventScroll: true });
  }, 0));
}

function lerProjetos() {
  return [...document.querySelectorAll("[data-project]")].map((el) => {
    const link = el.querySelector("a[href^='http']");
    const imagens = el.querySelectorAll("img");
    if (!link || !imagens.length) return null;
    return {
      el, url: link.href, endereco: new URL(link.href).host.replace(/^www\./, ""),
      nome: el.querySelector("h3").textContent.replace(/\s+/g, " ").trim(),
      tipo: el.querySelector(".case__kicker, .project__cat").textContent.trim(),
      cor: el.style.getPropertyValue("--p").trim() || "139 108 255",
      computador: imagens[0], celular: imagens[1] || imagens[0],
    };
  }).filter(Boolean);
}

/* ---------- Medidas ---------- */
function geometria() {
  const r = ui.palco.getBoundingClientRect();
  const estreito = window.innerWidth < 640;
  if (modo === "computador") {
    const barra = 40;
    const w = Math.round(estreito ? r.width : Math.min(r.width, (r.height - barra) * 1.62, 1560));
    const h = Math.round(estreito ? Math.min(r.height, w * 1.25) : Math.min(r.height, w / 1.55 + barra));
    const escala = w / LARGURA.computador;
    return { w, h, barra, borda: 0, raio: 14, escala, vw: LARGURA.computador, vh: (h - barra) / escala };
  }
  if (estreito) { // já é um celular: o site ocupa a largura dele, em tamanho real
    const w = Math.min(r.width, 480), barra = 36;
    return { w, h: Math.round(r.height), barra, borda: 0, raio: 18, escala: 1, vw: w, vh: Math.round(r.height) - barra };
  }
  const borda = 9, vh = 844;
  const escala = Math.min(1, (r.height - borda * 2) / vh);
  return { w: Math.round(LARGURA.celular * escala) + borda * 2, h: Math.round(vh * escala) + borda * 2, barra: 0, borda, raio: 46 * escala, escala, vw: LARGURA.celular, vh };
}

// a barra de rolagem do site fica para fora da moldura (no Windows ela é larga e branca; no Mac e no celular não ocupa lugar)
let sobra = -1;
function barraDoSistema() {
  if (sobra < 0) {
    const teste = document.createElement("div");
    teste.style.cssText = "position:absolute;visibility:hidden;width:60px;height:60px;overflow:scroll;scrollbar-width:auto";
    document.body.appendChild(teste);
    sobra = teste.offsetWidth - teste.clientWidth;
    teste.remove();
  }
  return sobra;
}

function medir() {
  const g = geometria();
  Object.assign(ui.aparelho.style, { width: `${g.w}px`, height: `${g.h}px`, borderRadius: `${g.raio}px`, padding: `${g.borda}px` });
  ui.barra.style.height = `${g.barra}px`;
  ui.tela.style.borderRadius = g.borda ? `${Math.max(0, g.raio - g.borda)}px` : "0";
  if (ui.site) Object.assign(ui.site.style, { width: `${g.vw + barraDoSistema()}px`, height: `${Math.ceil(g.vh)}px`, transform: `scale(${g.escala})` });
  return g;
}

/* ---------- Conteúdo ---------- */
const semSite = () => { window.clearTimeout(espera); if (ui.site) { ui.site.remove(); ui.site = null; } caixa.removeAttribute("data-pronto"); };

let vezDaCapa = 0;
function capa(p) {
  const img = p[modo], vez = ++vezDaCapa;
  ui.capa.src = img.currentSrc || img.src; // a que já está na página aparece na hora, até sem internet
  if (navigator.onLine === false) return;
  const nitida = new Image(); // a do tamanho do visor entra por cima quando chega
  nitida.onload = () => { if (vez === vezDaCapa) ui.capa.src = nitida.currentSrc; };
  nitida.sizes = modo === "computador" ? "min(100vw, 1500px)" : "400px";
  nitida.srcset = img.srcset;
}

function carregarSite(p) {
  semSite();
  if (navigator.onLine === false) { ui.estado.textContent = "Sem internet agora: esta é a captura do site."; return; }
  const site = document.createElement("iframe");
  site.className = "visor__site";
  site.title = `Site ${p.nome}, ao vivo`;
  site.referrerPolicy = "strict-origin-when-cross-origin";
  // o site roda isolado: abre links em nova aba, mas não troca a página da MDN nem baixa arquivos
  site.setAttribute("sandbox", "allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox");
  site.addEventListener("load", () => {
    if (ui.site !== site) return;
    window.clearTimeout(espera);
    caixa.setAttribute("data-pronto", "");
    // o navegador avisa "carregou" também quando o site não abriu: a frase serve para os dois casos
    ui.estado.textContent = "Role e toque à vontade. Se o site não aparecer, abra em nova aba.";
  });
  espera = window.setTimeout(() => { ui.estado.textContent = "O site está demorando. Se preferir, abra em nova aba."; }, 9000);
  site.src = p.url;
  ui.site = site;
  ui.tela.appendChild(site);
  medir();
}

function mostrar(i) {
  atual = (i + projetos.length) % projetos.length;
  const p = projetos[atual];
  caixa.style.setProperty("--p", p.cor);
  ui.tipo.textContent = p.tipo;
  ui.nome.textContent = p.nome;
  ui.endereco.textContent = p.endereco;
  ui.link.href = p.url;
  ui.estado.textContent = "Abrindo o site…";
  ui.link.setAttribute("aria-label", `Abrir em nova aba: site ${p.nome}`); // começa pelo texto visível: é por ele que se chama por voz
  ui.passos.forEach((b) => {
    const outro = projetos[(atual + Number(b.dataset.passo) + projetos.length) % projetos.length];
    b.querySelector("span").textContent = outro.nome;
    b.setAttribute("aria-label", `${b.dataset.passo === "1" ? "Próximo" : "Anterior"}: ${outro.nome}`);
    b.hidden = projetos.length < 2;
  });
  marcarModo();
  capa(p);
}

const marcarModo = () => { caixa.dataset.modo = modo; ui.modos.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.modo === modo))); };
const animar = (el, quadros, opcoes) => (parado.matches ? Promise.resolve() : el.animate(quadros, { easing: SUAVE, ...opcoes }).finished.catch(() => {}));

/* ---------- Ações ---------- */
// moldura em cima da captura do cartão: ponto de partida (e de volta) da animação
function daCaptura(p) {
  const de = p[modo].getBoundingClientRect(), para = ui.aparelho.getBoundingClientRect();
  if (!de.width || de.bottom < 0 || de.top > window.innerHeight || !para.width) return null;
  const k = de.width / para.width;
  return `translate(${de.left + de.width / 2 - (para.left + para.width / 2)}px, ${de.top + de.height / 2 - (para.top + para.height / 2)}px) scale(${k})`;
}

export async function abrir(cartao) {
  await estilo();
  if (!caixa) criar();
  if (caixa.open) return;
  projetos = lerProjetos();
  const i = projetos.findIndex((p) => p.el === cartao);
  if (i < 0) return;
  modo = window.innerWidth < 640 ? "celular" : "computador";
  origem = projetos[i];
  mostrar(i);
  if (window.MDNLenis) window.MDNLenis.stop();
  document.documentElement.classList.add("com-visor"); // no fim do site do cliente, a roda passaria para a página atrás
  document.dispatchEvent(new CustomEvent("mdn:modal", { detail: { aberto: true } }));
  caixa.showModal();
  ui.modos.find((b) => b.dataset.modo === modo).focus({ preventScroll: true });
  medir();
  const partida = daCaptura(origem);
  animar(caixa, [{ "--visor-luz": 0 }, { "--visor-luz": 1 }], { duration: 500 });
  await animar(ui.aparelho, [{ transform: partida || "translateY(4%) scale(0.94)", opacity: partida ? 1 : 0 }, { transform: "none", opacity: 1 }], { duration: 620 });
  if (caixa.open && !ui.site) carregarSite(projetos[atual]); // depois da animação: carregar o site não disputa os quadros dela
}

async function fechar() {
  if (!caixa.open || fechando) return;
  fechando = true;
  semSite();
  caixa.classList.add("is-saindo");
  const volta = projetos[atual] === origem ? daCaptura(origem) : null;
  await animar(ui.aparelho, [{ transform: "none", opacity: 1 }, { transform: volta || "translateY(3%) scale(0.95)", opacity: volta ? 1 : 0 }], { duration: volta ? 420 : 240, fill: "forwards" });
  caixa.close();
  arrumar();
  fechando = false;
}

// devolve a página como estava
function arrumar() {
  if (caixa.open || !document.documentElement.classList.contains("com-visor")) return;
  semSite();
  caixa.classList.remove("is-saindo");
  document.documentElement.classList.remove("com-visor");
  ui.aparelho.getAnimations().forEach((a) => a.cancel());
  if (window.MDNLenis) window.MDNLenis.start();
  document.dispatchEvent(new CustomEvent("mdn:modal", { detail: { aberto: false } }));
}

async function trocarModo(novo) {
  if (novo === modo) return;
  const a = ui.aparelho.getBoundingClientRect(), raio = ui.aparelho.style.borderRadius;
  modo = novo;
  marcarModo();
  caixa.removeAttribute("data-pronto"); // a capa do novo tamanho cobre o site enquanto ele se rearruma
  capa(projetos[atual]);
  const g = medir();
  await animar(ui.aparelho, [{ width: `${a.width}px`, height: `${a.height}px`, borderRadius: raio }, { width: `${g.w}px`, height: `${g.h}px`, borderRadius: `${g.raio}px` }], { duration: 560 });
  if (ui.site && modo === novo) caixa.setAttribute("data-pronto", "");
}

async function passar(direcao) {
  if (projetos.length < 2 || fechando) return;
  const alvo = atual + direcao;
  semSite();
  await animar(ui.aparelho, [{ transform: "none", opacity: 1 }, { transform: `translateX(${direcao * -5}%)`, opacity: 0 }], { duration: 170, easing: "ease-in" });
  if (!caixa.open) return;
  mostrar(alvo);
  const vez = atual;
  await animar(ui.aparelho, [{ transform: `translateX(${direcao * 6}%)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 420 });
  if (caixa.open && atual === vez && !ui.site) carregarSite(projetos[atual]);
}
