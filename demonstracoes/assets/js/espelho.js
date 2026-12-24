/*
 * Espelho: uma cópia parada do exemplo, para mostrar como ele fica em outro lugar (prévia do link, comparação com projetos
 * reais). É o mesmo módulo do exemplo com um negócio só dele: não recebe foco, não responde a toque e não repete ids.
 */
import { RAMOS } from "./dados.js";
import { h } from "./util.js";
import { vestir } from "./visual.js";

export function espelhar(api, caixa, { exemplo = api.estado.exemplo, nome = api.nomeAtual(), base = 390, logo = null } = {}) {
  const estado = { ...api.estado, exemplo, marca: api.estado.marca === "logo" && !logo ? "nome" : api.estado.marca }, nada = () => {};
  const peca = api.modulos[exemplo].montar({
    estado, nome: () => nome, fora: api.fora, ramo: RAMOS[estado.ramo], abrir: nada, avisar: nada, feito: nada, rolar: nada,
    negocio: { carrinho: new Map(), pedidos: [], proximo: 1041, reservas: [], rascunho: { quem: "" }, painel: null },
  });
  vestir(peca.el, estado, logo);
  const folha = h("div", { class: "tela__rolo espelho" }, peca.el);
  caixa.replaceChildren(folha);
  caixa.inert = true;
  const w = caixa.clientWidth, alt = caixa.clientHeight, escala = w / base;
  if (w) folha.style.cssText = `--rolo-w: ${base}px; --rolo-h: ${(alt / escala).toFixed(1)}px; --escala: ${escala.toFixed(5)}`;
  peca.atualizar();
  if (peca.compor) peca.compor();
  peca.el.querySelectorAll("[id], [for], [aria-describedby]").forEach((n) => ["id", "for", "aria-describedby"].forEach((a) => n.removeAttribute(a)));
  return peca;
}
