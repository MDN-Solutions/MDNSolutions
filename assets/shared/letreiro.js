/*
 * Letreiro: um nome em letras de monumento (o CSS é .letreiro, em assets/premium/premium.css). Usado no exemplo de site das
 * demonstrações e no bloco "Veja com o nome do seu negócio" da página inicial.
 * comporLetreiro(el, nome, largura, altura, letra) escolhe em quantas linhas o nome fica maior dentro da caixa e grava o corpo
 * em --corpo. "letra" é { fonte, aperto }, a mesma do CSS, em 100 px; sem ela, vale a letra da MDN. O texto entra sempre como
 * texto.
 */
const regua = document.createElement("canvas").getContext("2d");
function quebras(palavras, linhas) {
  if (linhas === 1) return [[palavras.join(" ")]];
  const todas = [];
  for (let i = 1; i <= palavras.length - linhas + 1; i++) quebras(palavras.slice(i), linhas - 1).forEach((resto) => todas.push([palavras.slice(0, i).join(" "), ...resto]));
  return todas;
}
const DA_MDN = { fonte: '800 100px "Bricolage Grotesque Variable", "Bricolage Fallback", Arial, sans-serif', aperto: "-4.5px" };
export function comporLetreiro(el, nome, largura, altura, letra = DA_MDN) {
  const palavras = nome.toLocaleUpperCase("pt-BR").split(/\s+/).filter(Boolean);
  regua.font = letra.fonte;
  if ("letterSpacing" in regua) regua.letterSpacing = letra.aperto;
  let melhor = { corpo: 0, linhas: [nome] };
  for (let n = 1; n <= Math.min(3, palavras.length); n++) {
    quebras(palavras, n).forEach((linhas) => {
      const larga = Math.max(...linhas.map((l) => regua.measureText(l).width)) + 22; // 22: a lateral das letras
      const corpo = Math.min((largura / larga) * 100, altura / (n * 0.86 + 0.08));
      if (corpo > melhor.corpo) melhor = { corpo, linhas };
    });
  }
  const igual = el.children.length === melhor.linhas.length;
  if (!igual) el.replaceChildren(...melhor.linhas.map(() => document.createElement("span")));
  melhor.linhas.forEach((texto, i) => { el.children[i].textContent = texto; el.children[i].dataset.t = texto; });
  el.style.setProperty("--corpo", `${melhor.corpo.toFixed(1)}px`);
  el.toggleAttribute("data-cauda", /[ÇQ,;]/.test(melhor.linhas[melhor.linhas.length - 1])); // a cedilha desce além da linha: quem tem texto logo abaixo pode abrir espaço
}
