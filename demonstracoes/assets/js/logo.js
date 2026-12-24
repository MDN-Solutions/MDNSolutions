/*
 * Logotipo da pessoa: a imagem é aberta aqui, diminuída e redesenhada (sai sem os dados que a câmera ou o programa gravam
 * nela) e fica só nesta aba. Não existe envio: nem para a MDN, nem no link compartilhado, nem no orçamento.
 *
 *  - preparar(arquivo)   { url, prop, tom, cor, solido } ou um erro com texto para a pessoa
 *  - recuperar()         o que estava nesta aba, depois de recarregar; lembrar(logo) e esquecer() mexem nele
 */
const CHAVE = "mdn-demo-logo", PESO = 5 * 1024 * 1024, PONTOS = 40e6;
const falha = (texto) => Object.assign(new Error(texto), { amigavel: true });

// tipo e medidas pelos primeiros bytes: a extensão pode enganar, e uma imagem gigante travaria a aba ao abrir
function medidas(b) {
  const v = new DataView(b.buffer), letras = (i, n) => String.fromCharCode(...b.subarray(i, i + n));
  if (b.length > 30 && letras(1, 3) === "PNG" && b[0] === 0x89) return { tipo: "image/png", w: v.getUint32(16), h: v.getUint32(20) };
  if (b.length > 30 && letras(0, 4) === "RIFF" && letras(8, 4) === "WEBP") {
    const forma = letras(12, 4), tres = (i) => 1 + (b[i] | (b[i + 1] << 8) | (b[i + 2] << 16));
    if (forma === "VP8X") return { tipo: "image/webp", w: tres(24), h: tres(27) };
    if (forma === "VP8L") { const n = v.getUint32(21, true); return { tipo: "image/webp", w: (n & 0x3fff) + 1, h: ((n >> 14) & 0x3fff) + 1 }; }
    return { tipo: "image/webp", w: v.getUint16(26, true) & 0x3fff, h: v.getUint16(28, true) & 0x3fff };
  }
  if (b[0] === 0xff && b[1] === 0xd8) {
    for (let i = 2; i + 9 < b.length && b[i] === 0xff;) {
      const m = b[i + 1];
      if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return { tipo: "image/jpeg", w: v.getUint16(i + 7), h: v.getUint16(i + 5) };
      i += 2 + v.getUint16(i + 2);
    }
  }
  return null;
}

const hex = (r, g, b) => `#${[r, g, b].map((x) => Math.round(x).toString(16).padStart(2, "0")).join("")}`;
function quadro(w, h) { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return [c, c.getContext("2d", { willReadFrequently: true })]; }

// onde está o desenho (sem a margem vazia), se a imagem tem fundo próprio e quais cores usa
function olhar(ctx, w, h) {
  const d = ctx.getImageData(0, 0, w, h).data, em = (x, y) => (y * w + x) * 4, cantos = [em(0, 0), em(w - 1, 0), em(0, h - 1), em(w - 1, h - 1)];
  const [r0, g0, b0] = d.subarray(cantos[0]), opaco = cantos.every((i) => d[i + 3] > 250), perto = (i) => Math.abs(d[i] - r0) + Math.abs(d[i + 1] - g0) + Math.abs(d[i + 2] - b0) < 36;
  const solido = opaco && cantos.every(perto);
  let x0 = w, y0 = h, x1 = -1, y1 = -1, peso = 0; const soma = [0, 0, 0], tons = Array.from({ length: 24 }, () => [0, 0, 0, 0]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = em(x, y), a = d[i + 3] / 255;
    if (a < 0.06 || (solido && perto(i))) continue;
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    const r = d[i], g = d[i + 1], b = d[i + 2], alto = Math.max(r, g, b), vivo = alto - Math.min(r, g, b);
    soma[0] += r * a; soma[1] += g * a; soma[2] += b * a; peso += a;
    if (vivo < 46) continue; // cinza, preto e branco não são "a cor" do logo
    const matiz = (alto === r ? (g - b) / vivo + 6 : alto === g ? (b - r) / vivo + 2 : (r - g) / vivo + 4) % 6, t = tons[Math.floor(matiz * 4) % 24], p = a * vivo;
    t[0] += r * p; t[1] += g * p; t[2] += b * p; t[3] += p;
  }
  const forte = tons.reduce((m, t) => (t[3] > m[3] ? t : m));
  return { caixa: x1 < x0 ? null : [x0, y0, x1 - x0 + 1, y1 - y0 + 1], solido, tom: peso ? hex(...soma.map((s) => s / peso)) : "#000000", cor: peso && forte[3] > peso * 6 ? hex(...forte.slice(0, 3).map((s) => s / forte[3])) : "" };
}

export async function preparar(arquivo) {
  if (arquivo.size > PESO) throw falha("Esta imagem passa de 5 MB. Exporte uma versão menor.");
  if (/svg/i.test(arquivo.type) || /\.svg$/i.test(arquivo.name)) throw falha("SVG não abre aqui. Exporte o logo em PNG.");
  const bytes = new Uint8Array(await arquivo.arrayBuffer()), m = medidas(bytes);
  if (!m || !m.w || !m.h) throw falha("Este arquivo não é uma imagem PNG, JPG ou WebP.");
  if (m.w * m.h > PONTOS) throw falha(`Esta imagem tem ${m.w} × ${m.h} pontos. Exporte com até 4000 de lado.`);

  const endereco = URL.createObjectURL(new Blob([bytes], { type: m.tipo })), img = new Image();
  img.src = endereco;
  try { await img.decode(); } catch (e) { throw falha("Não deu para abrir esta imagem. Ela pode estar corrompida."); } finally { URL.revokeObjectURL(endereco); }

  const lado = Math.min(1, 900 / Math.max(img.naturalWidth, img.naturalHeight)), [a, ca] = quadro(img.naturalWidth * lado, img.naturalHeight * lado);
  ca.drawImage(img, 0, 0, a.width, a.height);
  const visto = olhar(ca, a.width, a.height);
  if (!visto.caixa) throw falha("Esta imagem parece vazia ou corrompida. Escolha outra.");
  const respiro = visto.solido ? Math.round(Math.min(visto.caixa[2], visto.caixa[3]) * 0.12) : 0; // o fundo próprio continua em volta do desenho
  const x = Math.max(0, visto.caixa[0] - respiro), y = Math.max(0, visto.caixa[1] - respiro), w = Math.min(a.width - x, visto.caixa[2] + 2 * respiro), h = Math.min(a.height - y, visto.caixa[3] + 2 * respiro);
  const s = Math.min(1, 180 / h, 720 / w), [b, cb] = quadro(w * s, h * s);
  cb.imageSmoothingQuality = "high";
  cb.drawImage(a, x, y, w, h, 0, 0, b.width, b.height);

  const logo = { dados: b.toDataURL("image/webp", 0.92), prop: +(b.width / b.height).toFixed(3), tom: visto.tom, cor: visto.cor, solido: visto.solido };
  return lembrar(comEndereco(logo));
}

// data: vira blob: para o CSS trocar de cor sem carregar a imagem inteira no atributo style a cada vez
function comEndereco(logo) {
  const [tipo, base] = logo.dados.slice(5).split(";base64,"), bruto = atob(base), bytes = Uint8Array.from(bruto, (c) => c.charCodeAt(0));
  return { ...logo, url: URL.createObjectURL(new Blob([bytes], { type: tipo })) };
}

export function lembrar(logo) {
  const { url, ...guardar } = logo;
  try { sessionStorage.setItem(CHAVE, JSON.stringify(guardar)); } catch (e) { /* sem espaço ou sem armazenamento: vale até recarregar */ }
  return logo;
}
export function esquecer() { try { sessionStorage.removeItem(CHAVE); } catch (e) { /* idem */ } }

export function recuperar() {
  try {
    const l = JSON.parse(sessionStorage.getItem(CHAVE) || "null"), cor = /^#[0-9a-f]{6}$/;
    if (!l || !/^data:image\/(webp|png);base64,[A-Za-z0-9+/]+={0,2}$/.test(l.dados) || !(l.prop > 0.05 && l.prop < 40) || !cor.test(l.tom) || !(l.cor === "" || cor.test(l.cor))) return null;
    return comEndereco({ dados: l.dados, prop: l.prop, tom: l.tom, cor: l.cor, solido: l.solido === true });
  } catch (e) { return null; }
}
