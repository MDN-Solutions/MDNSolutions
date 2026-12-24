/*
 * Eventos do site, sem fornecedor: nada sai do navegador enquanto ninguém chamar MDNEventos.conectar().
 *
 *  - registrar(nome, dados)  anota um evento. Só passam os nomes e as propriedades da lista abaixo, e só ids curtos,
 *    números e verdadeiro/falso. Texto digitado, nome, telefone e mensagem não têm como entrar.
 *  - conectar(fn)            liga um fornecedor (Vercel Web Analytics, por exemplo): fn(nome, dados) recebe o que já foi
 *    anotado nesta página e o que vier depois. Exemplo e cuidados em docs/eventos.md.
 *  - para acompanhar à mão:  document.addEventListener("mdn:evento", (e) => console.log(e.detail))
 *
 * funcoes.js baixa este arquivo depois que a página termina de carregar. Sem ele, o site funciona igual.
 */
const EVENTOS = {
  view_catalog: [], view_project: ["projeto"],
  open_demo: ["exemplo", "ramo"], change_demo_customization: ["campo", "exemplo"],
  start_quote_assistant: ["origem"], complete_quote_assistant: ["solucoes", "demonstracao"],
  select_solution: ["solucao", "incluida"], compare_solutions: ["solucoes"],
  click_whatsapp: ["origem"], faq_open: ["pergunta"],
};
const ID = /^[a-z0-9][a-z0-9,-]{0,59}$/;
const vale = (v) => typeof v === "boolean" || (Number.isInteger(v) && v >= 0 && v < 100) || (typeof v === "string" && ID.test(v));

const fila = [];
let enviar = null;

function registrar(nome, dados = {}) {
  if (!EVENTOS[nome]) return;
  const limpos = {};
  EVENTOS[nome].forEach((chave) => { if (vale(dados[chave])) limpos[chave] = dados[chave]; });
  if (fila.length < 200) fila.push([nome, limpos]);
  document.dispatchEvent(new CustomEvent("mdn:evento", { detail: { nome, dados: limpos } }));
  if (enviar) try { enviar(nome, limpos); } catch (e) { /* o fornecedor falhou: o site segue */ }
}
function conectar(fn) {
  enviar = fn;
  fila.forEach(([nome, dados]) => { try { fn(nome, dados); } catch (e) { /* idem */ } });
}
window.MDNEventos = { registrar, conectar, fila };

/* ---------- O que dá para perceber sem mexer nas páginas ---------- */
const onde = (el) => { const s = el.closest("section[id], header, footer, aside"); return (s && (s.id || s.localName)) || "pagina"; };

document.addEventListener("click", (e) => {
  if (!e.target.closest) return;
  const zap = e.target.closest('a[href*="wa.me/"]');
  // o link do orçamento abre as etapas; quem conta a conversa é o botão final (data-orc-abrir)
  if (zap && !zap.matches("[data-orcamento]")) registrar("click_whatsapp", { origem: zap.matches("[data-orc-abrir]") ? "orcamento-em-etapas" : onde(zap) });
  const projeto = e.target.closest("[data-project]");
  if (projeto && e.target.closest("[data-visor], a[href^='http']")) registrar("view_project", { projeto: projeto.id || projeto.dataset.id });
  const pergunta = e.target.closest("summary") && e.target.closest("details[data-duvida]");
  if (pergunta && !pergunta.open) registrar("faq_open", { pergunta: pergunta.id });
});

if (location.pathname.startsWith("/catalogo")) registrar("view_catalog");
