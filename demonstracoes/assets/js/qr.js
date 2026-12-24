/*
 * QR Code de um link, desenhado aqui mesmo: nenhum serviço de fora recebe o endereço. Segue a ISO/IEC 18004, só com o que
 * um link precisa: modo de bytes, correção L (o código aparece numa tela, não num papel que amassa) e versões 1 a 20, que
 * dão até 858 letras. Os casos QR-001 e QR-002 comparam com códigos gerados por outra ferramenta e já lidos por um leitor.
 *
 *  - matriz(texto)  linhas de verdadeiro/falso; svg(texto) desenha com a margem branca que os leitores pedem
 */
const POR_BLOCO = [0, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28]; // bytes de correção
const BLOCOS = [0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8];
const MASCARAS = [(x, y) => (x + y) % 2, (x, y) => y % 2, (x) => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2, (x, y) => ((x * y) % 2) + ((x * y) % 3), (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2, (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2];

const alinhadores = (v) => (v === 1 ? 0 : Math.floor(v / 7) + 2);
function bytesTotais(v) { const n = alinhadores(v); let r = (16 * v + 128) * v + 64; if (v > 1) r -= (25 * n - 10) * n - 55; if (v > 6) r -= 36; return r >> 3; }
const bytesDeDados = (v) => bytesTotais(v) - POR_BLOCO[v] * BLOCOS[v];

// multiplicação no corpo de 256 elementos usado pela correção de erros
function vezes(x, y) { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> i) & 1) * x; } return z; }
function correcao(dados, grau) {
  const div = Array(grau).fill(0); div[grau - 1] = 1;
  for (let i = 0, raiz = 1; i < grau; i++, raiz = vezes(raiz, 2)) for (let j = 0; j < grau; j++) { div[j] = vezes(div[j], raiz); if (j + 1 < grau) div[j] ^= div[j + 1]; }
  return dados.reduce((resto, b) => { const f = b ^ resto.shift(); resto.push(0); return resto.map((r, i) => r ^ vezes(div[i], f)); }, Array(grau).fill(0));
}

function codificar(texto) {
  const bytes = [...new TextEncoder().encode(texto)];
  let v = 1; while (v <= 20 && bytes.length > bytesDeDados(v) - (v < 10 ? 2 : 3)) v++;
  if (v > 20) throw new Error("texto longo demais para o QR Code");
  const bits = [], por = (valor, n) => { for (let i = n - 1; i >= 0; i--) bits.push((valor >>> i) & 1); }, cabe = bytesDeDados(v);
  por(4, 4); por(bytes.length, v < 10 ? 8 : 16); bytes.forEach((b) => por(b, 8)); por(0, Math.min(4, cabe * 8 - bits.length));
  while (bits.length % 8) bits.push(0);
  const dados = []; for (let i = 0; i < bits.length; i += 8) dados.push(parseInt(bits.slice(i, i + 8).join(""), 2));
  for (let i = 0; dados.length < cabe; i++) dados.push(i % 2 ? 0x11 : 0xec);

  // em blocos, cada um com a sua correção, e depois intercalados
  const n = BLOCOS[v], grau = POR_BLOCO[v], curto = Math.floor(cabe / n), curtos = n - (cabe % n), blocos = [];
  for (let i = 0, k = 0; i < n; i++) { const parte = dados.slice(k, k += curto + (i < curtos ? 0 : 1)); blocos.push([parte, correcao(parte, grau)]); }
  const saida = [];
  for (let i = 0; i <= curto; i++) blocos.forEach(([d]) => { if (i < d.length) saida.push(d[i]); });
  for (let i = 0; i < grau; i++) blocos.forEach(([, c]) => saida.push(c[i]));
  return [v, saida];
}

export function matriz(texto) {
  const [v, bytes] = codificar(texto), lado = v * 4 + 17, m = Array.from({ length: lado }, () => Array(lado).fill(false)), fixo = Array.from({ length: lado }, () => Array(lado).fill(false));
  const por = (x, y, cor) => { m[y][x] = !!cor; fixo[y][x] = true; };

  for (let i = 0; i < lado; i++) { por(6, i, i % 2 === 0); por(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [lado - 4, 3], [3, lado - 4]]) for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
    const x = cx + dx, y = cy + dy, d = Math.max(Math.abs(dx), Math.abs(dy));
    if (x >= 0 && x < lado && y >= 0 && y < lado) por(x, y, d !== 2 && d !== 4);
  }
  const n = alinhadores(v), passo = n > 1 ? Math.ceil((v * 4 + 4) / (n * 2 - 2)) * 2 : 0, onde = [6]; // centros das marcas de alinhamento
  for (let p = lado - 7; onde.length < n; p -= passo) onde.splice(1, 0, p);
  if (n) onde.forEach((x, i) => onde.forEach((y, j) => { if ((i === 0 && j === 0) || (i === 0 && j === n - 1) || (i === n - 1 && j === 0)) return; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) por(x + dx, y + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }));

  function formato(mascara) {
    const d = (1 << 3) | mascara; let r = d; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
    const b = ((d << 10) | r) ^ 0x5412, bit = (i) => (b >>> i) & 1;
    for (let i = 0; i < 6; i++) por(8, i, bit(i));
    por(8, 7, bit(6)); por(8, 8, bit(7)); por(7, 8, bit(8));
    for (let i = 9; i < 15; i++) por(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) por(lado - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) por(8, lado - 15 + i, bit(i));
    por(8, lado - 8, 1);
  }
  formato(0);
  if (v > 6) { let r = v; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25); const b = (v << 12) | r; for (let i = 0; i < 18; i++) { const x = lado - 11 + (i % 3), y = Math.floor(i / 3), c = (b >>> i) & 1; por(x, y, c); por(y, x, c); } }

  // os bytes sobem e descem em zigue-zague, de duas em duas colunas, da direita para a esquerda
  let i = 0;
  for (let dir = lado - 1; dir >= 1; dir -= 2) { if (dir === 6) dir = 5; for (let k = 0; k < lado; k++) for (let j = 0; j < 2; j++) { const x = dir - j, y = ((dir + 1) & 2) === 0 ? lado - 1 - k : k; if (!fixo[y][x] && i < bytes.length * 8) { m[y][x] = ((bytes[i >> 3] >>> (7 - (i & 7))) & 1) === 1; i++; } } }

  const aplicar = (q) => { for (let y = 0; y < lado; y++) for (let x = 0; x < lado; x++) if (!fixo[y][x] && MASCARAS[q](x, y) === 0) m[y][x] = !m[y][x]; };
  let melhor = 0, menor = Infinity;
  for (let q = 0; q < 8; q++) { aplicar(q); formato(q); const p = custo(m); if (p < menor) { menor = p; melhor = q; } aplicar(q); }
  aplicar(melhor); formato(melhor);
  return m;
}

// quanto o desenho confunde um leitor: faixas longas, blocos, falsos cantos e excesso de claro ou escuro
function custo(m) {
  const lado = m.length; let p = 0, escuros = 0;
  const colunas = m.map((_, x) => m.map((l) => l[x]));
  for (const linha of [...m, ...colunas]) {
    let faixa = 1; for (let i = 1; i <= lado; i++) { if (i < lado && linha[i] === linha[i - 1]) { faixa++; continue; } if (faixa >= 5) p += faixa - 2; faixa = 1; }
    const s = linha.map((c) => (c ? 1 : 0)).join("");
    for (const falso of ["10111010000", "00001011101"]) for (let k = s.indexOf(falso); k >= 0; k = s.indexOf(falso, k + 1)) p += 40;
  }
  for (let y = 0; y < lado; y++) for (let x = 0; x < lado; x++) { if (m[y][x]) escuros++; if (x + 1 < lado && y + 1 < lado && m[y][x] === m[y][x + 1] && m[y][x] === m[y + 1][x] && m[y][x] === m[y + 1][x + 1]) p += 3; }
  return p + Math.floor(Math.abs((escuros * 100) / (lado * lado) - 50) / 5) * 10;
}

export function svg(texto) {
  const m = matriz(texto), lado = m.length + 8; let d = "";
  m.forEach((linha, y) => { for (let x = 0; x < linha.length; x++) if (linha[x]) { let w = 1; while (linha[x + w]) w++; d += `M${x + 4} ${y + 4}h${w}v1h-${w}z`; x += w; } });
  const el = document.createElementNS("http://www.w3.org/2000/svg", "svg"), fundo = document.createElementNS(el.namespaceURI, "rect"), p = document.createElementNS(el.namespaceURI, "path");
  Object.entries({ viewBox: `0 0 ${lado} ${lado}`, "shape-rendering": "crispEdges", role: "img", "aria-label": "QR Code com o link da ideia" }).forEach(([k, v]) => el.setAttribute(k, v));
  fundo.setAttribute("width", lado); fundo.setAttribute("height", lado); fundo.setAttribute("fill", "#fff");
  p.setAttribute("d", d); p.setAttribute("fill", "#0c0b11");
  el.append(fundo, p);
  return el;
}
