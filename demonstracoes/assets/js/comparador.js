/*
 * Comparador de soluções: a tabela completa já está no HTML; aqui só se escolhe quais colunas aparecem.
 * No celular começa com duas, lado a lado, porque quatro blocos por critério ninguém lê. Os critérios e o porquê de cada
 * um estão em docs/demonstracoes.md.
 */
const raiz = document.querySelector("[data-comparador]");
const botoes = [...raiz.querySelectorAll("[data-comparar]")], tabela = raiz.querySelector("table"), vazio = raiz.querySelector("[data-vazio]"), aviso = raiz.querySelector("[data-comparando]");
const ligado = (b) => b.getAttribute("aria-pressed") === "true";

function desenhar() {
  const vistos = botoes.filter(ligado), ids = new Set(vistos.map((b) => b.dataset.comparar));
  tabela.querySelectorAll("[data-col]").forEach((celula) => { celula.hidden = !ids.has(celula.dataset.col); });
  tabela.dataset.n = vistos.length;
  tabela.hidden = !vistos.length;
  vazio.hidden = vistos.length > 0;
  return vistos;
}

raiz.addEventListener("click", (e) => {
  const b = e.target.closest("[data-comparar]");
  if (!b) return;
  b.setAttribute("aria-pressed", String(!ligado(b)));
  const vistos = desenhar(), nomes = vistos.map((x) => x.textContent.trim().toLowerCase());
  aviso.textContent = nomes.length ? `Mostrando ${nomes.length < 2 ? nomes[0] : `${nomes.slice(0, -1).join(", ")} e ${nomes[nomes.length - 1]}`}` : "Nenhuma solução marcada";
  if (vistos.length > 1 && window.MDNEventos) window.MDNEventos.registrar("compare_solutions", { solucoes: vistos.map((x) => x.dataset.comparar).join(",") });
});

if (window.matchMedia("(width < 60em)").matches) botoes.slice(2).forEach((b) => b.setAttribute("aria-pressed", "false"));
desenhar();
