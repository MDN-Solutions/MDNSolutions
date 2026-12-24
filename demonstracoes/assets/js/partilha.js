/*
 * Compartilhar: o link com a ideia (ideia.js) e, antes de copiar, o que vai nele e o que fica com a pessoa.
 *
 *  - Vão as escolhas visuais e os ids do que já foi marcado no orçamento: quem abrir continua dali.
 *  - O nome do negócio só vai se a pessoa marcar, e a prévia ao lado mostra a diferença.
 *  - Logo, pedidos, horários e textos nunca vão. Nada é guardado em servidor: as escolhas estão escritas no próprio link.
 */
import { CORES, RAMOS } from "./dados.js";
import { escrever, nomeDeLink } from "./ideia.js";
import { espelhar } from "./espelho.js";
import { corDe, hexDaCor } from "./visual.js";
import { copiar, folha, h, icone, mostrar, responder, trocar } from "./util.js";

const larga = window.matchMedia("(width >= 52em)");
let api = null, caixa = null, ui = {}, comNome = false, link = "", comCodigo = false;

const tipo = () => api.nomeExemplo(api.estado.exemplo).toLowerCase();
const nome = () => nomeDeLink(api.estado.nome); // vazio também quando o que foi escrito não parece nome
const frase = () => `Montei uma ideia de ${tipo()} no site da MDN Solutions. Dá para abrir e mexer:`;
const contar = (canal) => api.registrar("share_demo", { canal, nome: comNome && !!nome(), pedido: !!api.pedidoAtual() });

function criar() {
  ui.fone = h("div", { class: "partilha__tela" });
  ui.leva = h("input", { type: "checkbox", onchange: () => { comNome = ui.leva.checked; pintar(); } });
  ui.aparece = h("small", { id: "partilha-nome" });
  ui.vai = h("dd"); ui.fica = h("dd");
  ui.campo = h("input", { class: "partilha__link", type: "text", readonly: true, "aria-label": "Link da ideia", onfocus: (e) => e.target.select() });
  ui.dito = h("p", { class: "partilha__dito", role: "status" });
  const botaoCopiar = h("button", { class: "button button--primary button--sm", type: "button", async onclick() {
    const ok = await copiar(link);
    responder(botaoCopiar, ok ? "Link copiado" : "Copie pelo campo", ok);
    ui.dito.textContent = ok ? "Pronto. Guarde um para você também: ele abre a ideia do jeito que está, em qualquer aparelho." : "O navegador não deixou copiar. Toque no campo, selecione tudo e copie.";
    if (ok) contar("copiar"); else ui.campo.select();
  } }, "Copiar link");
  ui.zap = h("a", { class: "button button--secondary button--sm", target: "_blank", rel: "noopener noreferrer", onclick: () => contar("whatsapp") }, icone("zap", 18), "WhatsApp", h("span", { class: "visually-hidden" }, " (abre em nova aba)"));
  const outros = navigator.share && h("button", { class: "button button--secondary button--sm", type: "button", async onclick() {
    try { await navigator.share({ title: `Ideia de ${tipo()}`, text: frase(), url: link }); contar("aparelho"); } catch (e) { /* desistiu, ou o aparelho não abriu a lista: os outros caminhos continuam aqui */ }
  } }, icone("enviar", 18), "Outros aplicativos");

  ui.codigo = h("div", { class: "partilha__codigo" });
  ui.verCodigo = h("button", { class: "button button--secondary button--sm partilha__ver", type: "button", "aria-expanded": "false", onclick: () => { comCodigo = !comCodigo; ui.verCodigo.setAttribute("aria-expanded", String(comCodigo)); desenharCodigo(true); } }, "QR Code");

  caixa = h("dialog", { class: "partilha", "aria-labelledby": "partilha-titulo" },
    h("div", { class: "partilha__previa", "aria-hidden": "true" }, h("div", { class: "partilha__fone" }, ui.fone)),
    h("div", { class: "partilha__corpo", "data-lenis-prevent": true },
      h("button", { class: "partilha__fechar", type: "button", "aria-label": "Fechar", onclick: () => caixa.close() }, icone("fechar")),
      h("h2", { class: "partilha__titulo", id: "partilha-titulo", tabindex: "-1" }, "Mostre a sua ideia"),
      h("p", { class: "partilha__texto" }, "Quem abrir o link vê esta demonstração, pode mexer nela e continuar o pedido."),
      ui.marca = h("label", { class: "partilha__nome" }, ui.leva, h("span", {}, "Incluir o nome do negócio", ui.aparece)),
      h("dl", { class: "partilha__conta" }, h("div", {}, h("dt", {}, "Vai no link"), ui.vai), h("div", {}, h("dt", {}, "Fica com você"), ui.fica)),
      h("div", { class: "partilha__copiar" }, ui.campo, botaoCopiar),
      ui.dito,
      h("div", { class: "partilha__outros" }, ui.zap, outros, ui.verCodigo),
      h("div", { class: "partilha__mao" }, ui.codigo, h("p", {}, h("strong", {}, "Abra em outro aparelho"), " apontando a câmera para o código."))));
  caixa.addEventListener("close", () => { ui.dito.textContent = ""; ui.fone.replaceChildren(); });
  larga.addEventListener("change", () => { if (caixa.open) desenharCodigo(); });
}

// no computador o código fica sempre à vista: é o caminho mais curto até o celular. No celular, só se a pessoa pedir
async function desenharCodigo(rolar) {
  const mostra = larga.matches || comCodigo, de = link;
  caixa.toggleAttribute("data-codigo", mostra);
  if (!mostra) return;
  try { const { svg } = await api.baixar("qr"); if (de === link) ui.codigo.replaceChildren(svg(link)); } catch (e) { caixa.removeAttribute("data-codigo"); return; } // sem o arquivo: os outros caminhos continuam
  if (rolar) ui.codigo.scrollIntoView({ block: "nearest" });
}

function pintar() {
  const { estado } = api, curto = nome(), digitou = estado.nome.trim() !== "", pedido = api.pedidoAtual(), leva = comNome && !!curto, n = pedido ? pedido.itens.length : 0;
  link = `${location.origin}/demonstracoes/${escrever(estado, { nome: leva ? curto : "", pedido })}`;

  ui.marca.hidden = !digitou;
  ui.leva.checked = leva; ui.leva.disabled = !curto;
  ui.aparece.textContent = !curto ? "Este nome não vai no link: ele parece telefone, e-mail, endereço ou código." : leva ? `Quem abrir vê “${curto}”.` : `Sem marcar, quem abrir vê “${RAMOS[estado.ramo].nome}”.`;

  const cor = CORES[corDe(estado)] ? CORES[corDe(estado)].nome.toLowerCase() : hexDaCor(estado).toUpperCase();
  ui.vai.textContent = [`${api.nomeExemplo(estado.exemplo)} de ${RAMOS[estado.ramo].rotulo.toLowerCase()}, cor ${cor} e as outras escolhas de visual`, leva && "o nome do negócio", n > 0 && `${n} ${n === 1 ? "solução marcada" : "soluções marcadas"} no orçamento`, !n && pedido && "o que você já marcou no orçamento"].filter(Boolean).join("; ") + ".";
  ui.fica.textContent = [digitou && !leva && "O nome do negócio", api.logo() && "o logo", "os pedidos e horários de teste e o que você escreveu no orçamento"].filter(Boolean).join(", ").replace(/^./, (l) => l.toUpperCase()) + ".";
  ui.campo.value = link;
  ui.zap.href = `https://wa.me/?text=${encodeURIComponent(`${frase()} ${link}`)}`;
  desenharCodigo();
  if (caixa.open) espelhar(api, ui.fone, { nome: leva ? curto : RAMOS[estado.ramo].nome });
}

export async function abrir(bancada, botao) {
  api = bancada;
  await folha("janelas.css");
  if (!caixa) criar();
  for (const v of ["--cor", "--cor-no-escuro"]) caixa.style.setProperty(v, api.raiz.style.getPropertyValue(v));
  mostrar(caixa, botao);
  pintar();
  ui.dito.textContent = "";
  caixa.querySelector("h2").focus({ preventScroll: true });
}
