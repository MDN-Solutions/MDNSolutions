/*
 * Passo a passo para quem chega pela primeira vez: quatro balões, um ao lado de cada parte da página. Não trava nada: a
 * pessoa pode mexer no que o balão mostra, pular quando quiser e abrir de novo pelo mesmo convite.
 *
 * O balão entra no HTML dentro da parte que ele explica (o CSS só escolhe o lado), então o Tab segue dele direto para o
 * controle e não há posição calculada para errar.
 */
import { folha, h, icone, trocar } from "./util.js";

const PASSOS = [
  { onde: ".painel--negocio", lado: "negocio", titulo: "Comece pelo nome", texto: "O exemplo muda enquanto você escreve. Escolha também o ramo: os textos, os produtos e o objeto vêm dele." },
  { onde: ".painel--ajustes", lado: "ajustes", titulo: "Deixe com a sua cara", texto: "Cor, letra, cantos, composição e até o seu logo. O contraste é conferido sozinho, para tudo continuar legível.", antes: (api) => { api.mostrarFerramenta("cor"); api.abrirGaveta("cores"); } },
  { onde: ".palco__area", lado: "palco", titulo: "Use como se fosse o seu cliente", texto: "Toque nos botões, feche um pedido, marque um horário. Depois abra o Painel: tudo o que você fez chega lá." },
  { onde: ".saida", lado: "saida", titulo: "Mostre ou peça", texto: "Compartilhar gera um link com esta ideia. Levar para o orçamento escreve a mensagem com as suas escolhas; nada é enviado sem o seu toque." },
];
let api = null, balao = null, atual = -1, botao = null, convite = null;

function fechar(fim) {
  if (!balao) return;
  const alvo = balao.parentElement;
  balao.remove(); balao = null;
  delete alvo.dataset.guiado;
  document.removeEventListener("keydown", tecla);
  convite.replaceChildren(botao); botao.textContent = "Rever os 4 passos"; // já viu: o convite vira só um atalho
  // o foco fica na parte que estava sendo explicada, sem abrir o teclado do celular nem voltar ao topo
  alvo.tabIndex = -1; alvo.focus({ preventScroll: true });
  alvo.addEventListener("blur", () => alvo.removeAttribute("tabindex"), { once: true });
  api.registrar("end_demo_tour", { passo: atual + 1, completo: fim });
}
const tecla = (e) => { if (e.key === "Escape" && !document.querySelector("dialog[open]")) fechar(false); };

function ir(n) {
  atual = n;
  const p = PASSOS[n], alvo = api.raiz.querySelector(p.onde), ultimo = n === PASSOS.length - 1;
  if (p.antes) p.antes(api);
  if (balao.parentElement) delete balao.parentElement.dataset.guiado;
  alvo.dataset.guiado = "";
  balao.dataset.lado = p.lado;
  const titulo = h("h3", { class: "passeio__titulo", id: "passeio-titulo", tabindex: "-1" }, p.titulo);
  trocar(balao,
    h("p", { class: "passeio__conta" }, `Passo ${n + 1} de ${PASSOS.length}`), titulo, h("p", { class: "passeio__texto" }, p.texto),
    h("div", { class: "passeio__acoes" },
      n > 0 && h("button", { class: "passeio__simples", type: "button", onclick: () => ir(n - 1) }, "Voltar"),
      h("button", { class: "passeio__botao", type: "button", onclick: () => (ultimo ? fechar(true) : ir(n + 1)) }, ultimo ? "Entendi" : "Próximo")),
    h("button", { class: "passeio__fechar", type: "button", "aria-label": "Fechar o passo a passo", onclick: () => fechar(false) }, icone("fechar", 18)));
  alvo.append(balao);
  const r = alvo.getBoundingClientRect(), b = balao.getBoundingClientRect(), topo = Math.min(r.top, b.top), base = Math.max(r.bottom, b.bottom), calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // só rola se a parte ou o balão não couberem na vista
  if (topo < 76 || base > innerHeight - 12) window.scrollBy({ top: base - topo > innerHeight - 90 ? (b.top < r.top ? b.top : Math.min(r.top, b.bottom - innerHeight + 16)) - 84 : (topo + base) / 2 - (innerHeight + 64) / 2, behavior: calmo ? "auto" : "smooth" });
  titulo.focus({ preventScroll: true });
}

export async function abrir(bancada, chamou) {
  api = bancada; botao = chamou; convite = botao.parentElement;
  await folha("janelas.css");
  if (balao) { ir(0); return; }
  balao = h("div", { class: "passeio", role: "dialog", "aria-labelledby": "passeio-titulo" });
  document.addEventListener("keydown", tecla);
  api.registrar("start_demo_tour");
  ir(0);
}
