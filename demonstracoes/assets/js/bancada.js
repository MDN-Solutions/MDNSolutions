/*
 * Bancada da página Demonstrações: guarda as escolhas da pessoa, liga os controles e troca o exemplo que está na tela.
 *
 *  - Cada exemplo é um módulo (site, catalogo, agenda, painel) baixado quando é aberto. Todos exportam:
 *      PARTES   [[id, nome]]  o que dá para ligar e desligar
 *      ROTEIRO  [[id, texto]] três coisas para tentar
 *      montar(ctx) → { el, atualizar(), compor?() }
 *  - Cor, fundo, composição e capa são só atributos e variáveis no elemento .ex: mudar não redesenha nada.
 *  - Os quatro exemplos são UM negócio: o pedido e o horário feitos neles aparecem no painel (ctx.negocio).
 *  - As escolhas ficam em sessionStorage ("mdn-demo") e somem com a aba. O que acontece dentro do exemplo (pedidos,
 *    horários, clientes) fica só na memória da página. Nada é enviado.
 */
import { CORES, RAMOS } from "./dados.js";
import { h, icone } from "./util.js";
import * as site from "./site.js";

const CHAVE = "mdn-demo";
const PADRAO = { exemplo: "site", ramo: "salao", nome: "", cor: "", tema: "claro", layout: "letreiro", capa: "objeto", marca: "nome", aparelho: "", fora: [] };
const EXEMPLOS = { site: "Site", catalogo: "Catálogo", agenda: "Agenda", painel: "Painel" };
const LAYOUTS = { letreiro: "Letreiro", vitrine: "Vitrine", cartaz: "Cartaz" };
const CAPAS = { objeto: "com objeto na capa", trama: "com trama na capa", lisa: "sem imagem na capa" };
const juntar = (l) => (l.length < 2 ? l.join("") : `${l.slice(0, -1).join(", ")} e ${l[l.length - 1]}`);

const raiz = document.querySelector("[data-bancada]");
const $ = (s, em = raiz) => em.querySelector(s), $$ = (s, em = raiz) => [...em.querySelectorAll(s)];
const tela = $("#tela"), rolo = $("[data-rolo]"), aviso = $("[data-aviso]"), campoNome = $("#nome-negocio"), ajustes = $(".painel--ajustes");
const estreita = window.matchMedia("(width < 40em)");

/* ---------- Escolhas ---------- */
const estado = { ...PADRAO };
const registrar = (nome, dados) => { if (window.MDNEventos) window.MDNEventos.registrar(nome, dados); };

(function ler() {
  try {
    const pedido = JSON.parse(sessionStorage.getItem("mdn-pedido") || "null"); // já disse o ramo em outra página
    if (pedido && RAMOS[pedido.negocio]) estado.ramo = pedido.negocio;
    const salvo = JSON.parse(sessionStorage.getItem(CHAVE) || "null") || {};
    if (typeof salvo.nome === "string") estado.nome = salvo.nome.slice(0, 26);
    if (RAMOS[salvo.ramo]) estado.ramo = salvo.ramo;
    if (CORES[salvo.cor]) estado.cor = salvo.cor;
    if (EXEMPLOS[salvo.exemplo]) estado.exemplo = salvo.exemplo;
    if (LAYOUTS[salvo.layout]) estado.layout = salvo.layout;
    if (CAPAS[salvo.capa]) estado.capa = salvo.capa;
    if (salvo.tema === "escuro") estado.tema = "escuro";
    if (salvo.marca === "simbolo") estado.marca = "simbolo";
    if (salvo.aparelho === "computador" || salvo.aparelho === "celular") estado.aparelho = salvo.aparelho;
    if (Array.isArray(salvo.fora)) estado.fora = salvo.fora.filter((x) => /^[a-z]+\.[a-z]+$/.test(x));
  } catch (e) { /* sem armazenamento: as escolhas valem só para esta visita */ }
  const pedido = location.hash.slice(1); // /demonstracoes/#agenda abre direto nesse exemplo
  if (EXEMPLOS[pedido]) estado.exemplo = pedido;
})();

const mudou = () => Object.keys(PADRAO).some((k) => k !== "exemplo" && k !== "aparelho" && String(estado[k]) !== String(PADRAO[k]));
function guardar(extra) {
  try { sessionStorage.setItem(CHAVE, JSON.stringify({ ...estado, resumo: resumo(), ...extra })); } catch (e) { /* idem */ }
}

const corAtual = () => estado.cor || RAMOS[estado.ramo].cor;
const nomeAtual = () => estado.nome.trim() || RAMOS[estado.ramo].nome;
// nomes curtos: em 320 px as quatro abas precisam caber numa linha
const nomeExemplo = (id) => (id === "catalogo" ? ({ comida: "Cardápio", saude: "Serviços", servicos: "Serviços" }[estado.ramo] || "Catálogo") : EXEMPLOS[id]);
const fora = (exemplo) => new Set(estado.fora.filter((x) => x.startsWith(`${exemplo}.`)).map((x) => x.split(".")[1]));

// o que vai para o orçamento: uma linha por escolha
function resumo() {
  const m = modulos[estado.exemplo], linhas = [`Exemplo: ${nomeExemplo(estado.exemplo).toLowerCase()} (${RAMOS[estado.ramo].rotulo.toLowerCase()})`];
  if (estado.nome.trim()) linhas.push(`Nome do negócio: ${estado.nome.trim()}`);
  linhas.push(`Cor: ${CORES[corAtual()].nome.toLowerCase()}, com fundo ${estado.tema}`);
  if (estado.marca === "simbolo") linhas.push("Marca: símbolo e nome");
  if (estado.exemplo === "site") linhas.push(`Composição: ${LAYOUTS[estado.layout].toLowerCase()}, ${CAPAS[estado.capa]}`);
  if (m) { const sem = fora(estado.exemplo), com = partes(estado.exemplo).filter(([id]) => !sem.has(id)).map(([, nome]) => nome.toLowerCase()); if (com.length) linhas.push(`Partes: ${juntar(com)}`); }
  return linhas;
}

/* ---------- O negócio de mentira que os quatro exemplos dividem: um por ramo, só na memória ---------- */
const negocios = {};
const negocio = () => (negocios[estado.ramo] = negocios[estado.ramo] || { carrinho: new Map(), pedidos: [], proximo: 1041, reservas: [], rascunho: { quem: "" }, painel: null });

/* ---------- Exemplo na tela ---------- */
const modulos = { site };
const feitos = new Set();
let atual = null, vez = 0;

const ctx = {
  estado, nome: nomeAtual, fora,
  get ramo() { return RAMOS[estado.ramo]; },
  get negocio() { return negocio(); },
  abrir: (id) => abrir(id, true),
  avisar,
  feito(id, exemplo = estado.exemplo) { const chave = `${exemplo}.${id}`; if (!feitos.has(chave)) { feitos.add(chave); desenharRoteiro(); } },
  // rola dentro da tela do exemplo, nunca a página
  rolar(alvo, seco) { if (alvo) rolo.scrollTo({ top: alvo.offsetTop - 64, behavior: seco || matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); },
};
const partes = (id) => modulos[id].PARTES.filter(([, , quando]) => !quando || quando(ctx.ramo));

const carregar = (id) => (modulos[id] ? Promise.resolve(modulos[id]) : import(`./${id}.js`).then((m) => (modulos[id] = m)));

async function abrir(id, focar) {
  const minha = ++vez, antes = estado.exemplo;
  let modulo;
  try { modulo = await carregar(id); } catch (erro) {
    avisar("Este exemplo não carregou. Confira a internet e tente de novo.", ["Tentar de novo", () => abrir(id, focar)]);
    return;
  }
  if (minha !== vez) return; // a pessoa já escolheu outro
  estado.exemplo = id;
  montar(modulo);
  pintarAbas();
  desenharPartes();
  desenharRoteiro();
  guardar();
  if (id !== antes) registrar("open_demo", { exemplo: id, ramo: estado.ramo });
  if (focar) { rolo.focus({ preventScroll: true }); if (tela.getBoundingClientRect().top < 0) tela.scrollIntoView({ block: "center" }); }
}

function montar(modulo) {
  avisar("");
  atual = modulo.montar(ctx);
  vestir();
  rolo.replaceChildren(atual.el);
  rolo.scrollTop = 0;
  rolo.setAttribute("aria-label", `Exemplo de ${nomeExemplo(estado.exemplo).toLowerCase()}, com dados inventados`);
  atual.atualizar();
  delete tela.dataset.trocando; // com escolhas guardadas, o HTML esconde o exemplo inicial até este estar montado
}

// cor, fundo, composição e capa: só CSS
function vestir() {
  const c = CORES[corAtual()], el = atual.el;
  Object.assign(el.dataset, { tema: estado.tema, layout: estado.layout, capa: estado.capa, marca: estado.marca });
  el.style.cssText = `--simbolo: url(/assets/img/objetos/${estado.ramo}-mini.webp); --cor: ${c.cor}; --sobre-cor: ${c.sobre}; --cor-texto: ${estado.tema === "escuro" ? c.noEscuro : c.noClaro}`;
  raiz.style.setProperty("--cor", c.cor);
  raiz.style.setProperty("--cor-no-escuro", c.noEscuro);
}

function escreverNome() {
  const nome = nomeAtual();
  $$("[data-nome]", rolo).forEach((el) => { el.textContent = nome; });
  if (atual && atual.compor) atual.compor();
  // endereço de mentira: ".exemplo" não existe na internet
  $("[data-endereco]").textContent = nome.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "") || "seunegocio";
}

/* ---------- Aviso ---------- */
let sumir = 0;
function avisar(texto, acao) {
  window.clearTimeout(sumir);
  aviso.replaceChildren();
  if (!texto) return;
  aviso.append(h("span", {}, texto));
  if (acao) aviso.append(h("button", { type: "button", onclick: () => { avisar(""); acao[1](); } }, acao[0]));
  sumir = window.setTimeout(() => { if (!aviso.contains(document.activeElement)) avisar(""); }, 9000);
}

/* ---------- Controles ---------- */
function pintarAbas() {
  $$("[data-exemplo]").forEach((b) => {
    const on = b.dataset.exemplo === estado.exemplo;
    b.textContent = nomeExemplo(b.dataset.exemplo);
    b.setAttribute("aria-selected", String(on));
    b.tabIndex = on ? 0 : -1;
    if (on) tela.setAttribute("aria-labelledby", b.id);
  });
  // composição e capa só existem no site
  ["layout", "capa"].forEach((g) => { const some = estado.exemplo !== "site"; $(`[data-grupo="${g}"]`).hidden = some; $(`button[data-ferramenta="${g}"]`).hidden = some; });
  if ($(`button[data-ferramenta="${ajustes.dataset.ferramenta}"]`).hidden) mostrarFerramenta("cor");
}

function pintarControles() {
  campoNome.value = estado.nome;
  const marcar = (nome, valor) => { const alvo = $(`input[name="${nome}"][value="${valor}"]`); if (alvo) alvo.checked = true; };
  marcar("ramo", estado.ramo); marcar("cor", corAtual()); marcar("tema", estado.tema); marcar("layout", estado.layout); marcar("capa", estado.capa); marcar("marca", estado.marca);
  $("[data-valor='cor']").textContent = CORES[corAtual()].nome;
  tela.dataset.aparelho = aparelho();
  $$("button[data-aparelho]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.aparelho === aparelho())));
  $("[data-restaurar]").disabled = !mudou();
}

const aparelho = () => estado.aparelho || (estreita.matches ? "celular" : "computador");

function desenharPartes() {
  const sem = fora(estado.exemplo);
  $("[data-partes]").replaceChildren(...partes(estado.exemplo).map(([id, nome]) => h("label", { class: "opcao opcao--parte" },
    h("input", {
      type: "checkbox", name: "parte", value: id, checked: !sem.has(id), onchange(e) {
        const chave = `${estado.exemplo}.${id}`;
        estado.fora = e.target.checked ? estado.fora.filter((x) => x !== chave) : [...estado.fora, chave];
        atual.atualizar();
        depois("partes");
      }
    }), icone("certo", 14), h("span", { class: "opcao__nome" }, nome))));
}

function desenharRoteiro() {
  $("[data-roteiro]").replaceChildren(...modulos[estado.exemplo].ROTEIRO.map(([id, texto]) => {
    const ok = feitos.has(`${estado.exemplo}.${id}`);
    return h("li", { class: "roteiro__passo", "data-feito": ok }, h("span", {}, texto, ok && h("span", { class: "visually-hidden" }, " (feito)")));
  }));
}

function mostrarFerramenta(qual) {
  ajustes.dataset.ferramenta = qual;
  $$("button[data-ferramenta]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.ferramenta === qual)));
}

// depois de cada escolha: controles, armazenamento e (se houver) medição, sem levar nenhum texto digitado
function depois(campo) {
  pintarControles();
  guardar();
  if (campo) registrar("change_demo_customization", { campo, exemplo: estado.exemplo });
}

function ligar() {
  raiz.addEventListener("change", (e) => {
    const { name, value } = e.target;
    if (name === "ramo") { estado.ramo = value; montar(modulos[estado.exemplo]); pintarAbas(); desenharPartes(); escreverNome(); }
    else if (name === "cor") { estado.cor = value === RAMOS[estado.ramo].cor ? "" : value; vestir(); }
    else if (name === "tema" || name === "layout" || name === "capa" || name === "marca") { estado[name] = value; vestir(); if (name === "layout") ctx.feito("layout"); if (atual.compor) atual.compor(); }
    else return;
    depois(name);
  });

  let pausa = 0;
  campoNome.addEventListener("input", () => {
    estado.nome = campoNome.value;
    escreverNome();
    window.clearTimeout(pausa);
    pausa = window.setTimeout(() => { if (estado.nome.trim()) feitos.add("site.nome"); desenharRoteiro(); depois("nome"); }, 500);
  });

  $(".abas").addEventListener("click", (e) => { const b = e.target.closest("[data-exemplo]"); if (b) abrir(b.dataset.exemplo); });
  $(".abas").addEventListener("keydown", (e) => {
    const abas = $$(".aba"), i = abas.indexOf(document.activeElement);
    const j = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: abas.length - 1 }[e.key];
    if (i < 0 || j === undefined) return;
    e.preventDefault();
    const b = abas[(j + abas.length) % abas.length];
    b.focus();
    abrir(b.dataset.exemplo);
  });
  ["pointerover", "focusin"].forEach((t) => $(".abas").addEventListener(t, (e) => { const b = e.target.closest("[data-exemplo]"); if (b) carregar(b.dataset.exemplo).catch(() => {}); }));

  rolo.addEventListener("pointerdown", () => avisar("")); // voltou a mexer no exemplo: o aviso sai da frente
  rolo.addEventListener("click", () => registrar("open_demo", { exemplo: estado.exemplo, ramo: estado.ramo }), { once: true }); // o primeiro toque; depois, só a troca de exemplo conta

  $(".aparelhos").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-aparelho]");
    if (!b || b.dataset.aparelho === aparelho()) return;
    estado.aparelho = b.dataset.aparelho;
    trocarAparelho();
    depois("aparelho");
  });
  estreita.addEventListener("change", () => { if (!estado.aparelho) trocarAparelho(); });

  $(".ferramentas").addEventListener("click", (e) => { const b = e.target.closest("[data-ferramenta]"); if (b) mostrarFerramenta(b.dataset.ferramenta); });

  $("[data-restaurar]").addEventListener("click", () => {
    const { exemplo, aparelho: qual } = estado;
    Object.assign(estado, PADRAO, { exemplo, aparelho: qual, fora: [] });
    montar(modulos[exemplo]); pintarAbas(); desenharPartes(); escreverNome(); depois("restaurar");
    avisar("Tudo de volta ao começo.");
    campoNome.focus({ preventScroll: true });
  });

  $("[data-copiar]").addEventListener("click", async (e) => {
    const texto = resumo().join("\n"), b = e.currentTarget;
    let ok = false;
    try { await navigator.clipboard.writeText(texto); ok = true; } catch (falha) {
      const area = h("textarea", { class: "visually-hidden", readonly: true }, texto);
      raiz.append(area); area.select();
      try { ok = document.execCommand("copy"); } catch (e2) { ok = false; }
      area.remove(); b.focus();
    }
    b.textContent = ok ? "Resumo copiado" : "Não deu para copiar";
    window.setTimeout(() => { b.textContent = "Copiar resumo"; }, 2600);
  });

  // leva as escolhas: o orçamento (assets/premium/orcamento.js) lê daqui; sem ele, o link já sai com o resumo
  $(".saida [data-orcamento]").addEventListener("click", (e) => {
    guardar({ levar: true });
    const link = e.currentTarget;
    link.dataset.orcamento = { site: estado.layout === "cartaz" ? "landing" : "site", catalogo: "catalogo", agenda: "agenda", painel: "painel" }[estado.exemplo];
    link.href = link.href.split("?")[0] + "?text=" + encodeURIComponent(["Olá! Testei as demonstrações no site da MDN Solutions e quero um orçamento.", "", ...resumo().map((l) => `- ${l}`)].join("\n"));
  });

  window.addEventListener("hashchange", () => { const id = location.hash.slice(1); if (EXEMPLOS[id]) abrir(id); });

  // "Testar um catálogo" no comparador; a landing page é o site com uma composição e menos partes
  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-abrir]");
    if (!a) return;
    if (a.dataset.preset === "landing") { estado.layout = "cartaz"; estado.fora = [...new Set([...estado.fora, "site.galeria", "site.perguntas"])]; }
    abrir(a.dataset.abrir).then(() => pintarControles());
  });

  if ("ResizeObserver" in window) new ResizeObserver(medir).observe(rolo.parentElement);
  else window.addEventListener("resize", medir);
}

function trocarAparelho() {
  tela.dataset.trocando = "";
  window.setTimeout(() => { pintarControles(); medir(); rolo.scrollTop = 0; delete tela.dataset.trocando; }, 160);
}

// "Computador" monta o exemplo com 1200 px de largura e reduz para caber no palco; "Celular" usa a largura que houver
let medida = "";
function medir() {
  const vista = rolo.parentElement, w = vista.clientWidth, alt = vista.clientHeight;
  if (!w || !alt) return;
  const base = aparelho() === "computador" ? Math.max(1200, w) : w, escala = w / base, nova = [w, alt, base].join();
  if (nova === medida) return;
  medida = nova;
  rolo.style.cssText = escala === 1 ? "" : `--rolo-w: ${base}px; --rolo-h: ${(alt / escala).toFixed(1)}px; --escala: ${escala.toFixed(5)}`;
  if (atual && atual.compor) atual.compor();
}

/* ---------- Começo ---------- */
pintarControles();
medir();
ligar();
await abrir(estado.exemplo);
if (!atual) { estado.exemplo = "site"; await abrir("site"); } // o módulo salvo não veio: volta ao que já está aqui
escreverNome();
pintarControles();
raiz.dataset.pronta = "";
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (atual && atual.compor) atual.compor(); }); // o letreiro mede com a fonte certa
