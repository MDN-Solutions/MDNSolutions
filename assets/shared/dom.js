/*
 * Montagem de telas em JavaScript (demonstrações e orçamento). h() põe texto SEMPRE como texto: nada que a pessoa digite
 * vira HTML. Valores vazios (null, false) são ignorados, então `tem && h(...)` funciona em qualquer lista de filhos.
 */
export function h(tag, props, ...filhos) {
  const el = document.createElement(tag);
  for (const [chave, valor] of Object.entries(props || {})) {
    if (valor == null || valor === false) continue;
    if (chave === "class") el.className = valor;
    else if (chave.startsWith("on")) el.addEventListener(chave.slice(2), valor);
    else el.setAttribute(chave, valor === true ? "" : valor);
  }
  trocar(el, ...filhos);
  return el;
}

export const trocar = (el, ...filhos) => el.replaceChildren(...filhos.flat(2).filter((f) => f != null && f !== false));
