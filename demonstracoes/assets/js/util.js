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
  fechar: "M18 6 6 18M6 6l12 12", certo: "m5 12.500 4.500 4.500L19 7.500", seta: "m9 6 6 6-6 6", relogio: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2", pessoa: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0",
  grade: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z", lista: "M4 6h16M4 12h16M4 18h16", sobe: "M12 19V5M6 11l6-6 6 6", desce: "M12 5v14M6 13l6 6 6-6",
};
export const icone = (nome, lado = 20) => desenho(`<svg class="ex-icone" width="${lado}" height="${lado}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICONES[nome]}"/></svg>`);

// o objeto do ramo, na cor do exemplo (CSS: máscara + mistura)
export const objeto = (ramo, classe = "") => h("i", { class: `ex-objeto${classe && ` ${classe}`}`, style: `--img: url(/assets/img/objetos/${ramo}.webp)` });
