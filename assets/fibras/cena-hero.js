/*
 * Cena 1 das fibras: o hero da MDN.
 * Abertura (por tempo, ~3 s): o leque de fibras cresce a partir da borda direita, o monograma MDN se
 * escreve com as próprias fibras (traço a traço, como uma assinatura) e as pontas do leque assentam
 * numa borda irregular, a parede de partículas, logo depois do texto.
 * Rolagem (progresso do hero vindo de js/scenes.js): a câmera avança até a parede, o leque arqueia,
 * o monograma se desfaz em fibras e recua. Ao rolar para cima, tudo volta pelo mesmo caminho.
 *
 * A composição se prende aos elementos reais: o monograma ocupa a área da ilustração (.hero__art),
 * a parede fica logo à direita do texto (.hero__copy). Assim ela acompanha qualquer largura de tela,
 * o modo fixo (pin), o modo do celular (lite) e a página estática.
 */

import { trilha, clamp, lerp, seg, eo, M, CAMERA_Z } from "./trilhas.js";
import { LARGURA_MONOGRAMA } from "./monograma.js";

const ABERTURA = {
  cresce: trilha([[0.2, 0], [0.4, 0.26], [0.6, 0.43], [1.0, 0.72], [1.5, 0.9], [2.1, 1]]),
};
// mesmas trilhas do protótipo (tempo da história τ), usadas na saída do hero
const SAIDA = {
  corte: trilha([[3.2, 0.47], [3.6, 0.48], [4.6, 0.53], [7.0, 0.55]]),
  alem: trilha([[3.2, 0.3], [3.45, 0.06], [3.7, 0]]),
  avanco: trilha([[3.2, 0], [3.6, 0.5], [4.0, 2.4], [4.4, 3.2], [5.4, 3.5]]),
  giro: trilha([[3.2, 0], [4.6, 0.18]]),
};
export const FIM_ABERTURA = 3.0;

/** leque: origem na tela, espelhado (aponta para a esquerda) */
function matrizLeque(wx, wy, ox, oy, angulo, giro, z) {
  return M.cadeia(M.tr(wx(ox), wy(oy), z), M.espelhoX, M.rz(angulo), M.ry(giro));
}

/**
 * Monta o quadro do hero.
 * e = { W, H, HW, HH, retrato, t, q, x, fixo, intensidade, estatico, palco, arte, copia, protecoes, ponteiro, monograma }
 */
export function comporHero(e) {
  const { W, H, HW, HH } = e;
  const wx = (sx) => (sx - 0.5) * 2 * HW;
  const wy = (sy) => (0.5 - sy) * 2 * HH;
  const P = e.retrato;
  const t = e.estatico ? 99 : e.t;
  // Com o palco fixo (pin), a saída segue o progresso da cena. Sem palco fixo (celular, cenas
  // desligadas), a ilustração rola com a página e pode estar abaixo da dobra: a saída começa só quando
  // a própria área da ilustração passa pelo topo da tela, para o monograma não se desfazer antes de ser visto.
  const qGeo = clamp(-e.arte.top / Math.max(1, e.arte.height));
  const q = e.estatico ? 0 : e.fixo ? e.q : qGeo;
  const x = e.estatico ? 0 : e.x;
  const k = e.intensidade;

  // abertura
  const cresce = ABERTURA.cresce(t);
  const preenche = lerp(0.3, 1, eo(clamp((t - 0.3) / 1.7)));
  const assenta = seg(t, 1.9, 3.0);

  // saída (q do hero vira tempo da história do protótipo: 3,2 a 5,4)
  const tau = 3.2 + q * 2.2;
  const saindo = q > 0.0005;
  const abre = seg(tau, 3.4, 4.4);

  // âncoras na tela (frações de 0 a 1)
  const arte = e.arte;
  const cx = (arte.left + arte.width / 2) / W;
  const cy = (arte.top + arte.height * (P ? 0.5 : 0.48)) / H;
  const corteBase = P ? 0.08 : clamp((e.copia.right + 30) / W, 0.25, 0.62);
  const corteX = corteBase + (saindo ? SAIDA.corte(tau) - 0.47 : 0) * k;

  const objetos = [];

  // ---- leque (predominante)
  const avanco = SAIDA.avanco(tau) * k + x * 0.35;
  const alem = saindo ? 0.12 * (SAIDA.alem(tau) / 0.3) : lerp(1, 0.12, assenta);
  // o eixo do leque (a faixa mais clara) passa logo abaixo do monograma, sem cortar as letras
  const oy = cy + (P ? 0.085 : 0.15) + 0.22 * abre * k;
  const ptr = e.estatico ? { x: 0, y: 0 } : e.ponteiro;
  objetos.push({
    conjunto: "leque",
    modo: 0,
    M: matrizLeque(wx, wy, 1.0, oy, 0, SAIDA.giro(tau) * k + ptr.x * 0.03, avanco),
    p0: [2.1 * HW * (P ? 1.5 : 1), (P ? 1.85 : 2.05), 0.35 * abre * k, 0.45],
    p1: [0.3, 0.012 + 0.22 * abre * k, 0, 1],
    p2: [0, 2.2 * abre * k, 0, 0],
    rev: cresce,
    preenche,
    alfa: lerp(1, 0.8, seg(tau, 3.4, 4.2)) * (1 - 0.45 * x) * (P ? 0.9 : 1),
    foco: CAMERA_Z - avanco * 0.9,
    corte: [corteX, 1, alem, saindo ? seg(tau, 3.2, 3.4) : assenta * 0.6],
    largura: P ? 1.8 : 2.1,
    contas: saindo ? 0.9 : assenta * 0.6,
  });

  // ---- monograma MDN feito de fibras
  let alfaMono = 0;
  if (e.monograma === "fibras") {
    const larguraPx = P ? Math.min(arte.width * 0.78, 360) : Math.min(arte.width * 0.82, 640);
    const escala = (larguraPx * ((2 * HW) / W)) / LARGURA_MONOGRAMA;
    const desfaz = seg(q, 0.0, 0.45);
    alfaMono = seg(t, 0.35, 0.8) * (1 - seg(q, 0.04, 0.42)) * (1 - 0.6 * x);
    const recua = -1.4 * seg(q, 0, 0.5) * k;
    objetos.push({
      conjunto: "monograma",
      modo: 3,
      M: M.cadeia(
        M.tr(wx(cx), wy(cy), recua),
        // giro leve e fixo: mostra a espessura da letra; o ponteiro inclina um pouco mais (só no computador)
        M.ry(ptr.x * 0.16 + 0.2),
        M.rx(-ptr.y * 0.1 - 0.07),
        M.sc(escala * lerp(1, 0.9, desfaz)),
      ),
      rev: clamp((t - 0.45) / 1.55),
      diss: desfaz,
      alfa: alfaMono * 0.9,
      // as letras escondem parte do leque que passa atrás delas: ganham corpo, como no monograma 3D
      oclusao: 0.88 * alfaMono * (1 - desfaz),
      foco: CAMERA_Z - recua,
      largura: P ? 1.35 : 1.6,
      contas: 0,
    });
  }

  // região da cena: o palco do hero que está na tela
  const p = e.palco;
  const regiao = [Math.max(0, p.left), Math.max(0, p.top), Math.min(W, p.right), Math.min(H, p.bottom)];

  return {
    objetos,
    // parado, os pontos desfocados acompanham o palco (a camada é deslocada junto com ele ao rolar)
    bokeh: { alfa: (e.estatico ? 0.7 : seg(t, 0.9, 1.8)) * (1 - seg(q, 0.05, 0.5)) * 0.6, desloc: q, y: e.estatico ? e.palco.top / H : 0 },
    brilho: [cx * W, cy * H, 0.12 * alfaMono, P ? 0.2 : 0.26],
    regiao,
    // sem palco fixo, o fim do hero aparece na tela: as fibras somem aos poucos nos últimos ~120 px
    esmaeceBase: p.bottom < H - 1 ? Math.min(120, Math.max(0, p.height * 0.15)) : 0,
    protecoes: e.protecoes,
    forcaProtecao: 0.88,
    exposicao: P ? 1.0 : 1.05,
  };
}
