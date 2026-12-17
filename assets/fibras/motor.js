/*
 * Motor das fibras luminosas da MDN (WebGL2 puro, um único contexto para todas as cenas).
 * Responsável só por desenhar: recebe a lista de objetos de cada quadro (montada pelas cenas) e
 * devolve a imagem com brilho (bloom) e as máscaras que protegem textos e botões.
 *
 * Níveis de qualidade: o número de fibras, de segmentos por fibra, a resolução e os níveis de
 * brilho mudam conforme o aparelho (ver NIVEIS). Trocar de nível recria só os conjuntos e as
 * texturas, nunca o contexto.
 */

import { VS_FIBRA, FS_FIBRA, VS_CONTA, FS_CONTA, VS_BOKEH, FS_BOKEH, VS_QUADRO, FS_DESFOQUE, FS_COMPOR, MAX_PROTECOES } from "./shaders.js";
import { M, CAMERA_Z, CAMPO, MEIA_ALTURA } from "./trilhas.js";
import { DADOS_TRACOS, ATRASOS, NUM_TRACOS } from "./monograma.js";

export const NIVEIS = {
  alto: { dpr: 1.5, seg: 96, leque: 300, contas: 700, porTraco: 64, bokeh: 30, brilho: 2 },
  medio: { dpr: 1.25, seg: 64, leque: 220, contas: 440, porTraco: 46, bokeh: 22, brilho: 2 },
  baixo: { dpr: 1, seg: 40, leque: 150, contas: 260, porTraco: 30, bokeh: 12, brilho: 1 },
};
export const ORDEM_NIVEIS = ["alto", "medio", "baixo"];

/* Paleta MDN em espaço linear. O violeta da marca (#7b3ff2) é o corpo; o lilás (#b39cff) faz a
   passagem para o quase branco dos núcleos; o roxo profundo fica nas pontas e no fundo. */
const HEX = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const LIN = (c) => c.map((v) => v * v);
export const PALETA = {
  hi: LIN(HEX("#f3eeff")),
  lil: LIN(HEX("#b9a0ff")),
  mid: LIN(HEX("#7b3ff2")),
  deep: LIN(HEX("#3a1694")),
  glow: LIN(HEX("#8f5cff")),
  fundo: HEX("#07070b"),
};

const rndF = (semente) => {
  let a = semente;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export function criarMotor(canvas, opcoes = {}) {
  const gl = canvas.getContext("webgl2", {
    antialias: false,
    alpha: false,
    depth: false,
    stencil: false,
    premultipliedAlpha: false,
    preserveDrawingBuffer: false,
    powerPreference: "default",
  });
  if (!gl) return null;

  const extInfo = gl.getExtension("WEBGL_debug_renderer_info");
  const renderer = String((extInfo && gl.getParameter(extInfo.UNMASKED_RENDERER_WEBGL)) || gl.getParameter(gl.RENDERER) || "");
  const flutuante = !!gl.getExtension("EXT_color_buffer_float");
  const paralelo = gl.getExtension("KHR_parallel_shader_compile");

  let programas = null;
  let vaoQ = null;
  let bufQ = null;
  let nivel = null;
  let cfg = null;
  let conjuntos = null;
  let fbos = null;
  let W = 1;
  let H = 1;
  let DPR = 1;
  let perdido = false;
  const recursos = { buffers: [], vaos: [] };

  // contexto perdido (driver reiniciado, memória de vídeo esgotada): as fibras desistem e a página volta à
  // ilustração original; sem preventDefault, o navegador não tenta restaurar um contexto que não será usado
  canvas.addEventListener("webglcontextlost", () => {
    perdido = true;
    if (opcoes.aoPerder) opcoes.aoPerder();
  });

  /* ---------- programas (compilação sem travar a página quando o navegador permite) ---------- */
  function compilar(tipo, fonte) {
    const s = gl.createShader(tipo);
    gl.shaderSource(s, fonte);
    gl.compileShader(s);
    return s;
  }
  function iniciarPrograma(vs, fs) {
    const p = gl.createProgram();
    const v = compilar(gl.VERTEX_SHADER, vs);
    const f = compilar(gl.FRAGMENT_SHADER, fs);
    gl.attachShader(p, v);
    gl.attachShader(p, f);
    gl.bindAttribLocation(p, 0, "aQ");
    gl.linkProgram(p);
    return { p, v, f };
  }
  function concluirPrograma({ p, v, f }) {
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      const log = gl.getShaderInfoLog(v) || gl.getShaderInfoLog(f) || gl.getProgramInfoLog(p);
      throw new Error("fibras: shader não compilou: " + log);
    }
    gl.deleteShader(v);
    gl.deleteShader(f);
    p.u = {};
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) {
      const a = gl.getActiveUniform(p, i);
      p.u[a.name.replace(/\[0\]$/, "")] = gl.getUniformLocation(p, a.name);
    }
    return p;
  }

  async function preparar() {
    const pendentes = {
      fibra: iniciarPrograma(VS_FIBRA, FS_FIBRA),
      conta: iniciarPrograma(VS_CONTA, FS_CONTA),
      bokeh: iniciarPrograma(VS_BOKEH, FS_BOKEH),
      desfoque: iniciarPrograma(VS_QUADRO, FS_DESFOQUE),
      compor: iniciarPrograma(VS_QUADRO, FS_COMPOR),
    };
    if (paralelo) {
      const inicio = performance.now();
      while (!Object.values(pendentes).every((x) => gl.getProgramParameter(x.p, paralelo.COMPLETION_STATUS_KHR))) {
        if (performance.now() - inicio > 12000) break;
        await new Promise((r) => setTimeout(r, 16));
      }
    }
    programas = {};
    for (const [nome, item] of Object.entries(pendentes)) programas[nome] = concluirPrograma(item);
    // os traços do monograma são constantes: vão uma vez para os dois programas que desenham fibras
    for (const p of [programas.fibra, programas.conta]) {
      gl.useProgram(p);
      if (p.u.uGS) gl.uniform4fv(p.u.uGS, DADOS_TRACOS);
    }
    vaoQ = gl.createVertexArray();
    gl.bindVertexArray(vaoQ);
    bufQ = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bufQ);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
  }

  /* ---------- conjuntos de fibras ---------- */
  function buf(dados, loc, tamanho, divisor) {
    const b = gl.createBuffer();
    recursos.buffers.push(b);
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, dados, gl.STATIC_DRAW);
    if (loc < 0) return;
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, tamanho, gl.FLOAT, false, 0, 0);
    if (divisor) gl.vertexAttribDivisor(loc, divisor);
  }
  function novoVao() {
    const v = gl.createVertexArray();
    recursos.vaos.push(v);
    gl.bindVertexArray(v);
    return v;
  }
  function fita(seg) {
    const base = new Float32Array((seg + 1) * 4);
    for (let i = 0; i <= seg; i++) base.set([i / seg, -1, i / seg, 1], i * 4);
    return base;
  }
  function montarConjunto(s1, s2, seg, contas) {
    const pF = programas.fibra;
    const n = s1.length / 4;
    const vao = novoVao();
    buf(fita(seg), gl.getAttribLocation(pF, "aB"), 2, 0);
    buf(s1, gl.getAttribLocation(pF, "aS1"), 4, 1);
    buf(s2, gl.getAttribLocation(pF, "aS2"), 4, 1);
    let vaoContas = null;
    if (contas) {
      const pC = programas.conta;
      vaoContas = novoVao();
      buf(contas.b1, gl.getAttribLocation(pC, "aS1"), 4, 1);
      buf(contas.b2, gl.getAttribLocation(pC, "aS2"), 4, 1);
      buf(contas.bd, gl.getAttribLocation(pC, "aBd"), 2, 1);
    }
    gl.bindVertexArray(null);
    return { n, vao, vaoContas, nContas: contas ? contas.bd.length / 2 : 0, seg };
  }
  /** leque (protótipo: makeSet) com as contas da parede de partículas */
  function criarLeque(n, semente, angulo, nContas, seg) {
    const rnd = rndF(semente);
    const randn = () => {
      let u = 0;
      let v = 0;
      while (!u) u = rnd();
      while (!v) v = rnd();
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.2831853 * v);
    };
    const s1 = new Float32Array(n * 4);
    const s2 = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      s1.set([angulo(rnd, randn), rnd(), rnd(), rnd()], i * 4);
      s2.set([rnd(), 0.8 + rnd() * 0.45, rnd(), rnd() * 6.2832], i * 4);
    }
    let contas = null;
    if (nContas) {
      const b1 = new Float32Array(nContas * 4);
      const b2 = new Float32Array(nContas * 4);
      const bd = new Float32Array(nContas * 2);
      for (let i = 0; i < nContas; i++) {
        const k = Math.floor(rnd() * n);
        b1.set(s1.subarray(k * 4, k * 4 + 4), i * 4);
        b2.set(s2.subarray(k * 4, k * 4 + 4), i * 4);
        bd.set([0.15 + 0.85 * Math.pow(rnd(), 0.6), rnd()], i * 2);
      }
      contas = { b1, b2, bd };
    }
    return montarConjunto(s1, s2, seg, contas);
  }
  /** monograma: fibras distribuídas por igual na espessura de cada traço */
  function criarMonograma(porTraco, seg) {
    const rnd = rndF(91);
    const n = NUM_TRACOS * porTraco;
    const s1 = new Float32Array(n * 4);
    const s2 = new Float32Array(n * 4);
    let i = 0;
    for (let k = 0; k < NUM_TRACOS; k++) {
      for (let j = 0; j < porTraco; j++) {
        const lado = (j + 0.5 + (rnd() - 0.5) * 0.9) / porTraco; // espalhamento estratificado: a letra fica cheia
        s1.set([k, rnd(), rnd(), rnd()], i * 4);
        s2.set([Math.min(0.999, Math.max(0.001, lado)), rnd(), ATRASOS[k], rnd() * 6.2832], i * 4);
        i++;
      }
    }
    return montarConjunto(s1, s2, Math.max(24, Math.round(seg * 0.6)), null);
  }
  function criarBokeh(n) {
    const rnd = rndF(77);
    const kp = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) kp.set([rnd(), rnd(), rnd(), rnd()], i * 4);
    const vao = novoVao();
    buf(kp, gl.getAttribLocation(programas.bokeh, "aP"), 4, 1);
    gl.bindVertexArray(null);
    return { vao, n };
  }
  function liberarConjuntos() {
    recursos.buffers.forEach((b) => gl.deleteBuffer(b));
    recursos.vaos.forEach((v) => gl.deleteVertexArray(v));
    recursos.buffers = [];
    recursos.vaos = [];
    conjuntos = null;
  }
  function criarConjuntos() {
    liberarConjuntos();
    const anguloHero = (r, rn) => {
      const sg = r() < 0.5 ? -1 : 1;
      let a = Math.pow(r(), 0.55);
      if (r() < 0.55) a = Math.round(a * 7) / 7 + rn() * 0.03;
      return Math.max(-0.8, Math.min(0.8, sg * (0.04 + 0.7 * a)));
    };
    conjuntos = {
      leque: criarLeque(cfg.leque, 11, anguloHero, cfg.contas, cfg.seg),
      monograma: criarMonograma(cfg.porTraco, cfg.seg),
      bokeh: criarBokeh(cfg.bokeh),
    };
  }

  /* ---------- texturas do brilho ---------- */
  function criarFbo(w, h) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    const f16 = flutuante && nivel !== "baixo";
    gl.texImage2D(gl.TEXTURE_2D, 0, f16 ? gl.RGBA16F : gl.RGBA8, w, h, 0, gl.RGBA, f16 ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { f, t, w, h };
  }
  function liberarFbos() {
    if (!fbos) return;
    Object.values(fbos).forEach((x) => {
      if (!x) return;
      gl.deleteFramebuffer(x.f);
      gl.deleteTexture(x.t);
    });
    fbos = null;
  }
  function criarFbos() {
    liberarFbos();
    const q = (k) => Math.max(1, k);
    fbos = { S: criarFbo(W, H), A: criarFbo(q(W >> 2), q(H >> 2)), B: criarFbo(q(W >> 2), q(H >> 2)) };
    if (cfg.brilho > 1) {
      fbos.C = criarFbo(q(W >> 3), q(H >> 3));
      fbos.D = criarFbo(q(W >> 3), q(H >> 3));
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  /* ---------- tamanho e nível ---------- */
  let cssW = 1;
  let cssH = 1;
  function redimensionar(largura, altura) {
    cssW = Math.max(1, largura);
    cssH = Math.max(1, altura);
    DPR = Math.min(window.devicePixelRatio || 1, cfg ? cfg.dpr : 1);
    W = Math.max(1, Math.round(cssW * DPR));
    H = Math.max(1, Math.round(cssH * DPR));
    canvas.width = W;
    canvas.height = H;
    if (programas && cfg) criarFbos();
  }
  function definirNivel(nome) {
    if (!NIVEIS[nome]) return;
    nivel = nome;
    cfg = NIVEIS[nome];
    criarConjuntos();
    redimensionar(cssW, cssH);
  }

  /* ---------- desenho ---------- */
  let VP = null;
  function comuns(p, o) {
    gl.uniformMatrix4fv(p.u.uVP, false, VP);
    gl.uniformMatrix4fv(p.u.uM, false, o.M);
    gl.uniform1i(p.u.uMode, o.modo);
    gl.uniform4fv(p.u.uP0, o.p0 || [0, 0, 0, 0]);
    gl.uniform4fv(p.u.uP1, o.p1 || [0, 0, 0, 0]);
    gl.uniform4fv(p.u.uP2, o.p2 || [0, 0, 0, 0]);
    gl.uniform1f(p.u.uRev, o.rev);
    gl.uniform1f(p.u.uTime, tempo);
    if (p.u.uDiss) gl.uniform1f(p.u.uDiss, o.diss || 0);
    gl.uniform2f(p.u.uRes, W, H);
    gl.uniform1f(p.u.uDpr, DPR);
    gl.uniform4fv(p.u.uCut, o.corte || [-1, 1, 1, 0]);
  }
  /** homografia inversa (tela em NDC -> plano do monograma), coluna a coluna para o uniforme mat3 */
  function homografiaInversa(mvp) {
    const a = mvp[0], b = mvp[4], c = mvp[12];
    const d = mvp[1], e = mvp[5], f = mvp[13];
    const g = mvp[3], h = mvp[7], i = mvp[15];
    const A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g;
    const det = a * A + b * B + c * C;
    if (Math.abs(det) < 1e-12) return null;
    const k = 1 / det;
    // inversa (linhas) = adjunta / det; o GLSL espera coluna por coluna
    const r = [A * k, -(b * i - c * h) * k, (b * f - c * e) * k, B * k, (a * i - c * g) * k, -(a * f - c * d) * k, C * k, -(a * h - b * g) * k, (a * e - b * d) * k];
    return new Float32Array([r[0], r[3], r[6], r[1], r[4], r[7], r[2], r[5], r[8]]);
  }
  let oclusao = null;

  function desenharObjeto(o) {
    if (o.alfa <= 0.003) return;
    const conj = conjuntos[o.conjunto];
    if (!conj) return;
    const pF = programas.fibra;
    gl.useProgram(pF);
    comuns(pF, o);
    gl.uniform1f(pF.u.uRevFrom, o.revDe || 0);
    gl.uniform1f(pF.u.uFill, o.preenche == null ? 1 : o.preenche);
    gl.uniform1f(pF.u.uAlpha, o.alfa);
    gl.uniform1f(pF.u.uWidth, o.largura);
    gl.uniform1f(pF.u.uFocus, o.foco || CAMERA_Z);
    const ocl = o.modo === 0 ? oclusao : null;
    gl.uniform1f(pF.u.uOclK, ocl ? ocl.k : 0);
    if (ocl) gl.uniformMatrix3fv(pF.u.uOclH, false, ocl.H);
    gl.uniform1f(pF.u.uDof, o.modo === 1 ? 1.2 : o.modo === 3 ? 1.4 : 2.2);
    gl.uniform3fv(pF.u.uHi, PALETA.hi);
    gl.uniform3fv(pF.u.uLil, PALETA.lil);
    gl.uniform3fv(pF.u.uMid, PALETA.mid);
    gl.uniform3fv(pF.u.uDeep, PALETA.deep);
    gl.bindVertexArray(conj.vao);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (conj.seg + 1) * 2, conj.n);
    if (o.contas > 0.01 && conj.vaoContas) {
      const pC = programas.conta;
      gl.useProgram(pC);
      comuns(pC, o);
      gl.uniform1f(pC.u.uAlpha, o.contas * o.alfa);
      gl.uniform3fv(pC.u.uHi, PALETA.hi);
      gl.bindVertexArray(conj.vaoContas);
      gl.drawArraysInstanced(gl.POINTS, 0, 1, conj.nContas);
    }
  }
  function desfocar(fonte, destino, dx, dy) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, destino.f);
    gl.viewport(0, 0, destino.w, destino.h);
    const p = programas.desfoque;
    gl.useProgram(p);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, fonte.t);
    gl.uniform1i(p.u.uT, 0);
    gl.uniform2f(p.u.uD, dx / fonte.w, dy / fonte.h);
    gl.bindVertexArray(vaoQ);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  let tempo = 0;
  /**
   * Desenha um quadro.
   * q = { objetos: [...], tempo, bokeh: { alfa, desloc }, brilho: [x, y, intensidade, raio] (px CSS),
   *       regiao: [x0, y0, x1, y1] (px CSS), esmaeceBase (px CSS), protecoes: [[x0, y0, x1, y1], ...], forcaProtecao, exposicao }
   */
  function desenhar(q) {
    if (perdido || !programas || !conjuntos) return false;
    tempo = q.tempo || 0;
    VP = M.mul(M.persp(CAMPO, W / H, 0.05, 60), M.tr(0, 0, -CAMERA_Z));
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbos.S.f);
    gl.viewport(0, 0, W, H);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    const mono = q.objetos.find((o) => o.conjunto === "monograma" && o.oclusao > 0.001);
    const H3 = mono ? homografiaInversa(M.mul(VP, mono.M)) : null;
    oclusao = H3 ? { H: H3, k: mono.oclusao } : null;
    q.objetos.forEach(desenharObjeto);
    if (q.bokeh && q.bokeh.alfa > 0.01) {
      const p = programas.bokeh;
      gl.useProgram(p);
      gl.uniform2f(p.u.uRes, W, H);
      gl.uniform1f(p.u.uTime, tempo);
      gl.uniform1f(p.u.uAlpha, q.bokeh.alfa);
      gl.uniform1f(p.u.uDpr, DPR);
      gl.uniform1f(p.u.uShift, q.bokeh.desloc || 0);
      gl.uniform1f(p.u.uOffY, q.bokeh.y || 0);
      gl.uniform3fv(p.u.uMid, PALETA.mid);
      gl.bindVertexArray(conjuntos.bokeh.vao);
      gl.drawArraysInstanced(gl.POINTS, 0, 1, conjuntos.bokeh.n);
    }
    gl.disable(gl.BLEND);
    desfocar(fbos.S, fbos.A, 1, 0);
    desfocar(fbos.A, fbos.B, 0, 1);
    if (cfg.brilho > 1) {
      desfocar(fbos.B, fbos.A, 2, 0);
      desfocar(fbos.A, fbos.B, 0, 2);
      desfocar(fbos.B, fbos.C, 1, 0);
      desfocar(fbos.C, fbos.D, 0, 1);
      desfocar(fbos.D, fbos.C, 2, 0);
      desfocar(fbos.C, fbos.D, 0, 2);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, W, H);
    const p = programas.compor;
    gl.useProgram(p);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, fbos.S.t);
    gl.uniform1i(p.u.uS, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, fbos.B.t);
    gl.uniform1i(p.u.uB1, 1);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, (fbos.D || fbos.B).t);
    gl.uniform1i(p.u.uB2, 2);
    gl.uniform1f(p.u.uW1, cfg.brilho > 1 ? 0.3 : 0.42);
    gl.uniform1f(p.u.uW2, cfg.brilho > 1 ? 0.4 : 0.22);
    gl.uniform1f(p.u.uExp, q.exposicao || 1.05);
    gl.uniform3fv(p.u.uBg, PALETA.fundo);
    gl.uniform3fv(p.u.uHi, PALETA.hi);
    gl.uniform3fv(p.u.uGc, PALETA.glow);
    const g = q.brilho || [0, 0, 0, 0.02];
    gl.uniform4f(p.u.uGlow, g[0] * DPR, g[1] * DPR, g[2], g[3]);
    const g2 = q.brilho2 || [0, 0, 0, 0.02];
    gl.uniform4f(p.u.uGlow2, g2[0] * DPR, g2[1] * DPR, g2[2], g2[3]);
    gl.uniform2f(p.u.uRes, W, H);
    const r = q.regiao || [0, 0, cssW, cssH];
    gl.uniform4f(p.u.uReg, r[0] * DPR, r[1] * DPR, r[2] * DPR, r[3] * DPR);
    gl.uniform1f(p.u.uRegF, (q.esmaeceBase || 0) * DPR);
    const prot = (q.protecoes || []).slice(0, MAX_PROTECOES);
    const dados = new Float32Array(MAX_PROTECOES * 4);
    prot.forEach((x, i) => dados.set([x[0] * DPR, x[1] * DPR, x[2] * DPR, x[3] * DPR], i * 4));
    gl.uniform4fv(p.u.uProt, dados);
    gl.uniform1i(p.u.uProtN, prot.length);
    gl.uniform1f(p.u.uProtK, q.forcaProtecao == null ? 0.88 : q.forcaProtecao);
    gl.uniform1f(p.u.uFeather, 72 * DPR); // transição larga: a proteção não desenha bordas retas na névoa
    gl.bindVertexArray(vaoQ);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.bindVertexArray(null);
    return true;
  }

  function destruir() {
    try {
      liberarConjuntos();
      liberarFbos();
      if (programas) Object.values(programas).forEach((p) => gl.deleteProgram(p));
      if (vaoQ) gl.deleteVertexArray(vaoQ);
      if (bufQ) gl.deleteBuffer(bufQ);
      programas = null;
      // libera a memória de vídeo na hora (se o contexto já caiu, não há o que liberar)
      const ext = gl.getExtension("WEBGL_lose_context");
      if (ext && !perdido && !gl.isContextLost()) ext.loseContext();
    } catch {
      /* o contexto já pode ter sido perdido */
    }
  }

  return {
    gl,
    info: { renderer, flutuante, paralelo: !!paralelo },
    preparar,
    definirNivel,
    redimensionar,
    desenhar,
    destruir,
    get nivel() {
      return nivel;
    },
    get perdido() {
      return perdido;
    },
    /** meia largura e meia altura do quadro visível no plano z = 0 (unidades do mundo) */
    get meia() {
      return { HW: (MEIA_ALTURA * cssW) / cssH, HH: MEIA_ALTURA };
    },
  };
}
