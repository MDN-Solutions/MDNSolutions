/*
 * Cor e contraste dos exemplos. A pessoa escolhe UMA cor; daqui saem o texto que vai por cima dela, a versão legível para
 * links e o que precisa de ajuste. As contas são as do CSS (color-mix in oklab) e as da WCAG, para conferir aqui o mesmo par
 * de cores que aparece na tela: PER-002 compara as duas.
 *
 *  - paleta(estado)     { cor, sobre, link, ... } já com contraste de pelo menos 4,5:1
 *  - leitura(estado)    os três pares que o painel mostra, com a razão de cada um, e o que foi ajustado
 *  - vestir(el, estado) põe tudo no elemento .ex. Cor, fundo, letra, cantos e composição são só atributos e variáveis
 */
import { CORES, RAMOS } from "./dados.js";

export const MINIMO = 4.5;

/* ---------- Contas ---------- */
const linear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const gama = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
const partes = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
export const emHex = (rgb) => `#${rgb.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, "0")).join("")}`;

function oklab(hex) {
  const [r, g, b] = partes(hex).map(linear);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
// color-mix(in oklab, a parte, b)
export function misturar(a, parte, b) {
  const x = oklab(a), y = oklab(b), [L, A, B] = x.map((v, i) => v * parte + y[i] * (1 - parte));
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3, m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3, s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  return emHex([4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map(gama));
}
const luz = (hex) => { const [r, g, b] = partes(hex).map(linear); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export function contraste(a, b) { const [x, y] = [luz(a), luz(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); }

/* ---------- Os fundos e textos de exemplos.css, por tema ---------- */
const TEMAS = {
  claro: { fundos: (c) => [misturar(c, 0.04, "#ffffff"), misturar(c, 0.09, "#ffffff")], apoio: "#5a5865", rumo: "#000000" },
  tom: { fundos: (c) => [misturar(c, 0.17, "#ffffff"), misturar(c, 0.05, "#ffffff")], apoio: "#474552", rumo: "#000000" },
  escuro: { fundos: (c) => [misturar(c, 0.11, "#0b0b10"), misturar(c, 0.17, "#14141b")], apoio: "#b9b8c5", rumo: "#ffffff" },
};

const pior = (frente, fundos) => fundos.reduce((a, b) => (contraste(frente, b) < contraste(frente, a) ? b : a));
// escurece (ou clareia) aos poucos, sem trocar de cor, até passar nos dois fundos; a folga cobre o arredondamento do navegador
function legivel(cor, fundos, rumo) {
  for (let p = 1; p > 0; p -= 0.02) { const t = misturar(cor, p, rumo); if (fundos.every((f) => contraste(t, f) >= MINIMO + 0.1)) return t; }
  return rumo;
}

// [texto, fundo] do que tem letra por cima da cor. Branco, se der leitura; se faltar pouco, é o fundo que escurece um tom, e
// a cor da pessoa continua igual no resto; com cor clara, o texto é que fica escuro
function porCima(cor) {
  const branco = contraste("#ffffff", cor);
  if (branco >= MINIMO) return ["#ffffff", cor];
  return branco >= 3.5 ? ["#ffffff", legivel(cor, ["#ffffff"], "#000000")] : ["#17140b", cor];
}

/* ---------- Paleta ---------- */
export const corDe = (estado) => estado.cor || RAMOS[estado.ramo].cor;
export const nomeDaCor = (estado) => { const c = corDe(estado); return CORES[c] ? CORES[c].nome : "Sua cor"; };
export const hexDaCor = (estado) => { const c = corDe(estado); return CORES[c] ? CORES[c].cor : c; };

export function paleta(estado) {
  const pronta = CORES[corDe(estado)], cor = hexDaCor(estado), tema = TEMAS[estado.tema], fundos = tema.fundos(cor), escuro = estado.tema === "escuro";
  const [sobre, acao] = pronta ? [pronta.sobre, cor] : porCima(cor);
  return {
    cor, fundos, sobre, acao,
    // o fundo da composição Cartaz; no escuro ele nunca passa do ponto em que o branco deixa de ler
    chapa: escuro ? misturar(cor, 0.46, "#0a0a0f") : acao, sobreChapa: escuro ? "#ffffff" : sobre,
    link: legivel(pronta ? (escuro ? pronta.noEscuro : pronta.noClaro) : cor, fundos, tema.rumo),
    noEscuro: pronta ? pronta.noEscuro : legivel(cor, ["#101016"], "#ffffff"), // a mesma cor na página da MDN, que é escura
    apoio: tema.apoio,
    some: contraste(acao, fundos[0]) < 1.6, // botão quase da cor do fundo: ganha contorno
  };
}

export function leitura(estado) {
  const p = paleta(estado), cartaz = estado.exemplo === "site" && estado.layout === "cartaz", ajustes = [];
  const botao = cartaz ? [p.sobreChapa, p.chapa] : [p.sobre, p.acao], fundoLink = pior(p.link, p.fundos), fundoTexto = pior(p.apoio, p.fundos);
  if (botao[0] !== "#ffffff") ajustes.push("O texto dos botões ficou escuro, porque a cor é clara.");
  else if (p.acao !== p.cor && estado.tema !== "escuro") ajustes.push("Os botões usam um tom mais escuro da sua cor, para o texto branco ler bem.");
  if (contraste(p.cor, pior(p.cor, p.fundos)) < MINIMO) ajustes.push(`Nos links, a cor ficou mais ${estado.tema === "escuro" ? "clara" : "escura"} para dar leitura.`);
  if (p.some && !cartaz) ajustes.push("Os botões ganharam contorno, porque a cor quase some neste fundo.");
  return {
    pares: [["Botões", ...botao], ["Links", p.link, fundoLink], ["Textos", p.apoio, fundoTexto]].map(([nome, frente, fundo]) => ({ nome, frente, fundo, razao: contraste(frente, fundo) })),
    ajustes,
  };
}

/* ---------- Letra e cantos: cada composição tem os seus; a pessoa pode trocar ---------- */
export const LETRAS = {
  moderna: { nome: "Moderna", fonte: '800 100px "Bricolage Grotesque Variable", "Bricolage Fallback", Arial, sans-serif', aperto: "-4.5px" },
  classica: { nome: "Clássica", fonte: '400 100px "Gilda Display", Georgia, serif', aperto: "-2px" },
  geometrica: { nome: "Geométrica", fonte: '700 100px "Space Grotesk", Arial, sans-serif', aperto: "-5px" },
};
export const DA_COMPOSICAO = { letreiro: { letra: "moderna", cantos: "suaves" }, vitrine: { letra: "classica", cantos: "retos" }, cartaz: { letra: "geometrica", cantos: "retos" } };
export const letraDe = (e) => e.letra || DA_COMPOSICAO[e.layout].letra;
export const cantosDe = (e) => e.cantos || DA_COMPOSICAO[e.layout].cantos;

/* ---------- No elemento ---------- */
// logo: { url, prop, tom, solido } de logo.js, ou null
export function vestir(el, estado, logo) {
  const p = paleta(estado), comLogo = estado.marca === "logo" && logo;
  Object.assign(el.dataset, { tema: estado.tema, layout: estado.layout, capa: estado.capa, marca: comLogo ? "logo" : estado.marca === "logo" ? "nome" : estado.marca });
  // só quando a pessoa troca: sem o atributo, vale o que a composição já traz
  for (const [nome, valor] of [["letra", estado.letra], ["cantos", estado.cantos], ["contorno", p.some ? "sim" : ""]]) { if (valor) el.dataset[nome] = valor; else delete el.dataset[nome]; }
  const css = [`--simbolo: url(/assets/img/objetos/${estado.ramo}-mini.webp)`, `--cor: ${p.cor}`, `--sobre-cor: ${p.sobre}`, `--cor-texto: ${p.link}`];
  if (p.acao !== p.cor) css.push(`--acao: ${p.acao}`);
  const topo = estado.layout === "cartaz" && estado.exemplo === "site" ? p.chapa : p.fundos[0];
  let placa = "";
  if (comLogo) {
    css.push(`--logo: url("${logo.url}")`, `--logo-prop: ${logo.prop}`, logo.solido ? "--logo-canto: 6px" : "--logo-canto: 0px");
    // logo sem fundo próprio: se ele quase some no topo do exemplo, ganha uma placa clara ou escura, a que contrastar mais
    if (!logo.solido && contraste(logo.tom, topo) < 2.6) placa = contraste(logo.tom, "#ffffff") > contraste(logo.tom, "#17161c") ? "#ffffff" : "#17161c";
    if (placa) css.push(`--placa: ${placa}`);
  }
  el.style.cssText = `${css.join("; ")};`;
  el.toggleAttribute("data-placa", placa !== "");
  return { ...p, atras: placa || topo }; // atras: a cor que fica atrás do logo
}
