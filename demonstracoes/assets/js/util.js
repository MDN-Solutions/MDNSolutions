/*
 * Peças usadas pelos exemplos: desenhos, ícones, o objeto 3D do ramo e o letreiro. Só os desenhos (constantes de
 * dados.js e deste arquivo) entram por innerHTML; todo texto passa por h(), que é sempre texto.
 */
import { h } from "/assets/shared/dom.js";
import { FIGURAS } from "./dados.js";

export { h, trocar } from "/assets/shared/dom.js";

const molde = document.createElement("template");
const desenho = (html) => { molde.innerHTML = html; return molde.content.firstElementChild; };

export const figura = (nome) => desenho(`<svg class="ex-figura" viewBox="0 0 48 48" aria-hidden="true">${FIGURAS[nome]}</svg>`);

const ICONES = {
  sacola: "M6 8h12l1 12H5zM9 8a3 3 0 0 1 6 0", busca: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16.500 16.500 21 21", mais: "M12 5v14M5 12h14", menos: "M5 12h14",
  fechar: "M18 6 6 18M6 6l12 12", zap: "M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719", ampliar: "M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5", enviar: "M12 15V4M8 7.5l4-4 4 4M5 12v7a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19v-7", certo: "m5 12.500 4.500 4.500L19 7.500", seta: "m9 6 6 6-6 6", relogio: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2", pessoa: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0",
  grade: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z", lista: "M4 6h16M4 12h16M4 18h16", sobe: "M12 19V5M6 11l6-6 6 6", desce: "M12 5v14M6 13l6 6 6-6",
};
export const icone = (nome, lado = 20) => desenho(`<svg class="ex-icone" width="${lado}" height="${lado}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICONES[nome]}"/></svg>`);

// o objeto do ramo, na cor do exemplo (CSS: máscara + mistura)
export const objeto = (ramo, classe = "") => h("i", { class: `ex-objeto${classe && ` ${classe}`}`, style: `--img: url(/assets/img/objetos/${ramo}.webp)` });

// copia um texto; onde o navegador não deixa, tenta o jeito antigo. Devolve se deu certo
export async function copiar(texto) {
  try { await navigator.clipboard.writeText(texto); return true; } catch (e) { /* sem permissão, ou página sem https */ }
  const foco = document.activeElement, area = h("textarea", { class: "visually-hidden", readonly: true }, texto);
  (foco && foco.closest("dialog") || document.body).append(area); // dentro do diálogo aberto: fora dele nada pode ser selecionado
  area.select();
  let ok = false;
  try { ok = document.execCommand("copy"); } catch (e) { /* fica falso */ }
  area.remove();
  if (foco) foco.focus({ preventScroll: true });
  return ok;
}

// o botão conta o que aconteceu e volta ao normal
export function responder(botao, texto, ok = true) {
  if (!botao.dataset.antes) botao.dataset.antes = botao.textContent;
  window.clearTimeout(botao.volta);
  botao.dataset.resposta = ok ? "sim" : "nao";
  botao.lastChild.nodeType === 3 ? (botao.lastChild.data = texto) : (botao.textContent = texto);
  botao.volta = window.setTimeout(() => { botao.lastChild.data = botao.dataset.antes; delete botao.dataset.resposta; }, 2600);
}

// o estilo das partes que só aparecem quando alguém usa desce junto com elas
const folhas = {};
export const folha = (arquivo) => (folhas[arquivo] = folhas[arquivo] || new Promise((ok, falhou) => {
  const link = h("link", { rel: "stylesheet", href: new URL(`../css/${arquivo}`, import.meta.url).href, onload: ok, onerror: () => { link.remove(); delete folhas[arquivo]; falhou(new Error(arquivo)); } });
  document.head.append(link);
}));

// <dialog> com a página parada atrás: fecha no Esc e no toque fora, e devolve o foco a quem abriu
export function mostrar(caixa, origem) {
  if (!caixa.isConnected) document.body.append(caixa);
  if (!caixa.origem) {
    caixa.addEventListener("close", () => {
      if (!document.querySelector("dialog[open]")) { document.documentElement.classList.remove("janela-aberta"); if (window.MDNLenis) window.MDNLenis.start(); }
      if (caixa.origem.isConnected) caixa.origem.focus({ preventScroll: true });
    });
    caixa.addEventListener("click", (e) => { if (e.target !== caixa) return; const r = caixa.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) caixa.close(); });
  }
  caixa.origem = origem;
  document.documentElement.classList.add("janela-aberta");
  if (window.MDNLenis) window.MDNLenis.stop();
  caixa.showModal();
}
