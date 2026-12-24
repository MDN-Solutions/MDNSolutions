/*
 * Apresentação: o exemplo na tela inteira, para mostrar a alguém. A barra e a tela da bancada mudam de lugar (são os mesmos
 * elementos: pedido, rolagem e abas continuam de onde estavam) e voltam ao fechar.
 *
 * Em tela larga, um celular ao lado mostra a mesma página na largura dele e acompanha a rolagem. Ele é um espelho parado:
 * quem responde ao toque é a tela grande.
 */
import { espelhar } from "./espelho.js";
import { folha, h, icone, mostrar } from "./util.js";

const larga = window.matchMedia("(width >= 80em)");
let api = null, caixa = null, ui = {}, comFone = true, vagas = [], pedido = 0, altura = 0;

const falta = (el) => { const vaga = h("div", { class: el.className, style: `height: ${el.offsetHeight}px; visibility: hidden`, "aria-hidden": "true" }); el.replaceWith(vaga); vagas.push([el, vaga]); return el; };
const temFone = () => larga.matches && comFone && api.tela.dataset.aparelho === "computador";

function criar() {
  ui.par = h("button", { class: "apresenta__par", type: "button", onclick: () => { comFone = !comFone; arrumar(); } }, "Celular ao lado");
  ui.cheia = document.fullscreenEnabled && h("button", { class: "apresenta__icone", type: "button", "aria-label": "Usar a tela toda", onclick: () => (document.fullscreenElement ? document.exitFullscreen() : ui.folha.requestFullscreen()).catch(() => {}) }, icone("ampliar"));
  ui.orcamento = h("button", { class: "button button--action button--sm", type: "button", onclick: () => { const a = api.raiz.querySelector(".saida [data-orcamento]"); caixa.close(); a.click(); } });
  ui.topo = h("div", { class: "apresenta__topo" });
  ui.fone = h("div", { class: "apresenta__tela" });
  ui.moldura = h("div", { class: "apresenta__fone", "aria-hidden": "true" }, ui.fone);
  ui.acoes = h("div", { class: "apresenta__acoes" }, ui.par, ui.cheia,
    h("button", { class: "button button--secondary button--sm", type: "button", onclick: (e) => api.usar("partilha", e.currentTarget) }, icone("enviar", 18), "Compartilhar"), ui.orcamento);
  ui.folha = h("div", { class: "apresenta__folha" },
    h("h2", { class: "visually-hidden", id: "apresenta-titulo", tabindex: "-1" }, "Apresentação"), ui.topo,
    h("button", { class: "apresenta__icone apresenta__fechar", type: "button", "aria-label": "Sair da apresentação", onclick: () => caixa.close() }, icone("fechar")), ui.acoes);
  caixa = h("dialog", { class: "apresenta", "aria-labelledby": "apresenta-titulo" }, ui.folha);
  caixa.addEventListener("close", voltar);
}

function arrumar() {
  if (!caixa.open) return;
  const par = temFone();
  caixa.toggleAttribute("data-par", par);
  ui.par.setAttribute("aria-pressed", String(comFone));
  ui.par.hidden = !larga.matches || api.tela.dataset.aparelho !== "computador";
  api.medir();
  if (!par) { ui.fone.replaceChildren(); return; }
  cancelAnimationFrame(pedido);
  pedido = requestAnimationFrame(() => { espelhar(api, ui.fone, { base: 390, logo: api.logo() }); acompanhar(); });
}
// a mesma altura relativa nas duas telas
function acompanhar() {
  const fone = ui.fone.firstElementChild, de = api.rolo;
  altura = de.scrollTop; // guardada aqui porque, com o <dialog> fechado, a tela já não tem rolagem para ler
  if (fone) fone.scrollTop = (de.scrollTop / Math.max(1, de.scrollHeight - de.clientHeight)) * (fone.scrollHeight - fone.clientHeight);
}
const aoTrocar = () => window.setTimeout(arrumar, 180); // depois da troca de aparelho da bancada

function voltar() {
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  document.removeEventListener("mdn:demo", arrumar);
  larga.removeEventListener("change", arrumar);
  api.rolo.removeEventListener("scroll", acompanhar);
  ui.fone.replaceChildren();
  vagas.forEach(([el, vaga]) => vaga.replaceWith(el)); vagas = [];
  api.medir();
  api.rolo.scrollTop = altura;
}

export async function abrir(bancada, botao) {
  api = bancada;
  await folha("janelas.css");
  if (!caixa) { criar(); api.raiz.append(caixa); api.raiz.querySelector(".aparelhos").addEventListener("click", aoTrocar); }
  const area = api.raiz.querySelector(".palco__area");
  altura = api.rolo.scrollTop;
  ui.orcamento.textContent = api.raiz.querySelector(".saida [data-orcamento]").textContent;
  ui.topo.prepend(falta(api.raiz.querySelector(".palco__barra")));
  ui.folha.insertBefore(falta(area), ui.acoes);
  area.append(ui.moldura);
  mostrar(caixa, botao);
  arrumar();
  api.rolo.scrollTop = altura;
  document.addEventListener("mdn:demo", arrumar);
  larga.addEventListener("change", arrumar);
  api.rolo.addEventListener("scroll", acompanhar, { passive: true });
  caixa.querySelector("h2").focus({ preventScroll: true });
  api.registrar("open_presentation", { exemplo: api.estado.exemplo });
}
