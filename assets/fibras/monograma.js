/*
 * Monograma "MDN" desenhado por fibras.
 * As letras são as mesmas do hero 3D (tools/hero3d/hero3d.src.js): altura 2, hastes de 0,42,
 * M com 1,8 de largura, D com 1,9, N com 1,72 e 0,42 de espaço entre elas. Aqui cada letra vira
 * a linha central dos seus traços (como uma caneta): as fibras correm ao longo de cada traço,
 * espalhadas pela espessura dele, e o conjunto lê como uma letra cheia e luminosa.
 *
 * Cada traço ocupa dois vec4 no shader:
 *   reta: A = (0, x0, y0, 0)       B = (x1, y1, comprimento, meia espessura)
 *   arco: A = (1, cx, cy, raio)    B = (ângulo inicial, ângulo final, comprimento, meia espessura)
 * O atraso (0 a 1) é a ordem em que o traço se desenha na abertura: M, D e N, como uma assinatura.
 */

const LARGURA_TOTAL = 1.8 + 0.42 + 1.9 + 0.42 + 1.72; // 6,26
const CX = LARGURA_TOTAL / 2;
const CY = 1;

const reta = (x0, y0, x1, y1, meia) => ({ tipo: 0, x0, y0, x1, y1, meia, comp: Math.hypot(x1 - x0, y1 - y0) });
const arco = (cx, cy, r, a0, a1, meia) => ({ tipo: 1, cx, cy, r, a0, a1, meia, comp: Math.abs(a1 - a0) * r });

const xD = 1.8 + 0.42;
const xN = xD + 1.9 + 0.42;

// ordem de desenho: perna esquerda do M sobe, diagonais descem e sobem, perna direita desce; depois D e N
const TRACOS_LETRAS = [
  // M
  reta(0.21, 0, 0.21, 2, 0.21),
  reta(0.24, 1.86, 0.9, 0.8, 0.19),
  reta(0.9, 0.8, 1.56, 1.86, 0.19),
  reta(1.59, 2, 1.59, 0, 0.21),
  // D
  reta(xD + 0.21, 0, xD + 0.21, 2, 0.21),
  reta(xD + 0.21, 1.79, xD + 0.9, 1.79, 0.21),
  arco(xD + 0.9, 1, 0.79, Math.PI / 2, -Math.PI / 2, 0.21),
  reta(xD + 0.9, 0.21, xD + 0.21, 0.21, 0.21),
  // N
  reta(xN + 0.21, 0, xN + 0.21, 2, 0.21),
  reta(xN + 0.21, 1.95, xN + 1.51, 0.05, 0.217),
  reta(xN + 1.51, 0, xN + 1.51, 2, 0.21),
];

export const NUM_TRACOS = TRACOS_LETRAS.length;
export const LARGURA_MONOGRAMA = LARGURA_TOTAL;
export const ALTURA_MONOGRAMA = 2;

/** dados dos traços para o uniforme uGS (2 vec4 por traço), já centrados na origem */
export const DADOS_TRACOS = (() => {
  const d = new Float32Array(NUM_TRACOS * 8);
  TRACOS_LETRAS.forEach((t, i) => {
    const o = i * 8;
    if (t.tipo === 0) d.set([0, t.x0 - CX, t.y0 - CY, 0, t.x1 - CX, t.y1 - CY, t.comp, t.meia], o);
    else d.set([1, t.cx - CX, t.cy - CY, t.r, t.a0, t.a1, t.comp, t.meia], o);
  });
  return d;
})();

/** atraso de cada traço na abertura (0 a 1), em ordem de escrita */
export const ATRASOS = TRACOS_LETRAS.map((_, i) => i / (NUM_TRACOS - 1));
