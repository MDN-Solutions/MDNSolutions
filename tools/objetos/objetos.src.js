/*
 * Objetos-monumento da página Demonstrações: um por ramo de negócio, na mesma luz e no mesmo material das letras MDN
 * (tools/hero3d), só que em cinza. A cor quem dá é o CSS da página, com a cor que a pessoa escolhe:
 *   máscara = a própria imagem · fundo = a cor · mistura = hard-light (cinza médio vira a cor pura)
 *
 * Gerar: cd tools/objetos && npm install && npm run build  →  assets/img/objetos/*.webp
 * Novo ramo: crie a função com as formas, inclua em OBJETOS e rode de novo.
 */
import {
  CanvasTexture, Color, CylinderGeometry, DoubleSide, ExtrudeGeometry, Group, LatheGeometry, Mesh, MeshBasicMaterial,
  MeshPhysicalMaterial, NeutralToneMapping, PMREMGenerator, Path, PerspectiveCamera, PlaneGeometry, SRGBColorSpace, Scene,
  Shape, Vector2, WebGLRenderer, Box3, Vector3
} from "three";

const G = Math.PI / 180;
const circulo = (x, y, r, Tipo = Path) => { const p = new Tipo(); p.absarc(x, y, r, 0, Math.PI * 2, false); return p; };
const elipse = (x, y, rx, ry, giro = 0) => { const s = new Shape(); s.absellipse(x, y, rx, ry, 0, Math.PI * 2, false, giro); return s; };
function poligono(pontos) {
  const s = new Shape();
  pontos.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  return s;
}
/* ---------- As sete peças (cerca de 2 unidades de altura, de frente para +z) ---------- */
function pecas(material) {
  const bloco = (forma, fundo = 0.8, z = 0, chanfro = 0.035) => {
    const geo = new ExtrudeGeometry(forma, { depth: fundo, bevelEnabled: true, bevelThickness: chanfro * 1.4, bevelSize: chanfro, bevelSegments: 5, curveSegments: 56 });
    const m = new Mesh(geo, material);
    m.position.z = z - fundo / 2;
    return m;
  };
  const junto = (...partes) => { const g = new Group(); g.add(...partes); return g; };

  return {
    // tesoura aberta
    salao() {
      const metade = (lado) => {
        const lamina = poligono([[-0.13, 0], [-0.13, 0.18], [-0.1, 1.32], [0.02, 1.72], [0.13, 1.3], [0.15, 0.18], [0.12, -0.46], [-0.1, -0.46]]);
        const anel = circulo(0.16, -0.92, 0.47, Shape);
        anel.holes.push(circulo(0.16, -0.92, 0.27));
        const g = junto(bloco(lamina, 0.34, lado * 0.19, 0.028), bloco(anel, 0.42, lado * 0.02, 0.05));
        g.rotation.z = lado * 19 * G;
        if (lado < 0) g.scale.x = -1;
        return g;
      };
      const pino = new Mesh(new CylinderGeometry(0.11, 0.11, 0.86, 48), material);
      pino.rotation.x = 90 * G;
      return junto(metade(1), metade(-1), pino);
    },
    // sacola
    loja() {
      const corpo = poligono([[-0.86, 0], [0.86, 0], [0.76, 1.42], [-0.76, 1.42]]);
      const alca = (z) => {
        const s = new Shape();
        s.moveTo(-0.42, 1.12); s.lineTo(-0.42, 1.5); s.absarc(0, 1.5, 0.42, Math.PI, 0, true); s.lineTo(0.42, 1.12);
        s.lineTo(0.31, 1.12); s.lineTo(0.31, 1.5); s.absarc(0, 1.5, 0.31, 0, Math.PI, false); s.lineTo(-0.31, 1.12);
        s.closePath();
        return bloco(s, 0.08, z, 0.018);
      };
      return junto(bloco(corpo, 0.92, 0, 0.03), alca(0.53), alca(-0.38));
    },
    // cloche sobre o prato
    comida() {
      const perfil = [];
      for (let i = 0; i <= 40; i++) { const a = (i / 40) * 90 * G; perfil.push(new Vector2(Math.cos(a) * 1.02, 0.2 + Math.sin(a) * 0.98)); }
      const cupula = new Mesh(new LatheGeometry([new Vector2(1.1, 0.1), new Vector2(1.1, 0.17), ...perfil], 160), material);
      const prato = new Mesh(new LatheGeometry([new Vector2(0, -0.06), new Vector2(0.9, -0.06), new Vector2(1.42, 0.05), new Vector2(1.44, 0.09), new Vector2(1.4, 0.1), new Vector2(0.95, 0.03), new Vector2(0, 0.03)], 160), material);
      const botao = new Mesh(new LatheGeometry([new Vector2(0, 1.46), new Vector2(0.1, 1.44), new Vector2(0.16, 1.36), new Vector2(0.13, 1.27), new Vector2(0.07, 1.22), new Vector2(0.1, 1.16)], 64), material);
      return junto(cupula, prato, botao);
    },
    // pata
    pet() {
      const almofada = new Shape();
      almofada.moveTo(0, 0.02);
      almofada.bezierCurveTo(0.22, 0.02, 0.36, -0.1, 0.56, -0.08);
      almofada.bezierCurveTo(0.86, -0.04, 0.94, 0.3, 0.74, 0.54);
      almofada.bezierCurveTo(0.56, 0.74, 0.4, 1.02, 0, 1.02);
      almofada.bezierCurveTo(-0.4, 1.02, -0.56, 0.74, -0.74, 0.54);
      almofada.bezierCurveTo(-0.94, 0.3, -0.86, -0.04, -0.56, -0.08);
      almofada.bezierCurveTo(-0.36, -0.1, -0.22, 0.02, 0, 0.02);
      const dedos = [[-0.92, 1.06, 0.2, 0.31, 22], [-0.35, 1.5, 0.22, 0.35, 7], [0.35, 1.5, 0.22, 0.35, -7], [0.92, 1.06, 0.2, 0.31, -22]];
      return junto(bloco(almofada, 0.74, 0, 0.06), ...dedos.map(([x, y, rx, ry, g]) => bloco(elipse(x, y, rx, ry, g * G), 0.74, 0, 0.055)));
    },
    // colcheias ligadas
    eventos() {
      const haste = (x, topo) => poligono([[x - 0.075, 0.3], [x + 0.075, 0.3], [x + 0.075, topo], [x - 0.075, topo]]);
      const barra = poligono([[-0.62, 1.42], [0.78, 1.72], [0.78, 2.08], [-0.62, 1.78]]);
      return junto(
        bloco(elipse(-0.86, 0.22, 0.36, 0.265, 18 * G), 0.7, 0, 0.05), bloco(elipse(0.54, 0.5, 0.36, 0.265, 18 * G), 0.7, 0, 0.05),
        bloco(haste(-0.545, 1.72), 0.62, 0, 0.02), bloco(poligono([[0.63, 0.58], [0.78, 0.58], [0.78, 1.98], [0.63, 1.95]]), 0.62, 0, 0.02),
        bloco(barra, 0.62, 0, 0.02)
      );
    },
    // coração com a cruz vazada
    saude() {
      const s = new Shape();
      s.moveTo(0, 0);
      s.bezierCurveTo(-0.42, 0.42, -1.14, 0.82, -1.14, 1.36);
      s.bezierCurveTo(-1.14, 1.78, -0.84, 2.0, -0.55, 2.0);
      s.bezierCurveTo(-0.3, 2.0, -0.1, 1.86, 0, 1.64);
      s.bezierCurveTo(0.1, 1.86, 0.3, 2.0, 0.55, 2.0);
      s.bezierCurveTo(0.84, 2.0, 1.14, 1.78, 1.14, 1.36);
      s.bezierCurveTo(1.14, 0.82, 0.42, 0.42, 0, 0);
      const c = new Path(), b = 0.13, t = 0.38, y = 1.07;
      [[-b, -t], [b, -t], [b, -b], [t, -b], [t, b], [b, b], [b, t], [-b, t], [-b, b], [-t, b], [-t, -b], [-b, -b]].forEach(([px, py], i) => (i ? c.lineTo(px, y + py) : c.moveTo(px, y + py)));
      c.closePath();
      s.holes.push(c);
      return junto(bloco(s, 0.74, 0, 0.05));
    },
    // chave de boca e estrela
    servicos() {
      const s = new Shape();
      const R = 0.5, m = 0.19;
      s.moveTo(-m, 0.42); s.lineTo(-m, 1.5);
      s.absarc(0, 1.94, R, (270 - 23) * G, (90 + 28) * G, true);
      s.lineTo(-0.2, 1.98); s.lineTo(0, 1.8); s.lineTo(0.2, 1.98); s.lineTo(Math.cos(62 * G) * R, 1.94 + Math.sin(62 * G) * R);
      s.absarc(0, 1.94, R, 62 * G, (-90 + 23) * G, true);
      s.lineTo(m, 0.42);
      s.absarc(0, 0, 0.46, 66 * G, (114 - 360) * G, true);
      s.closePath();
      const furo = new Path();
      for (let i = 0; i <= 6; i++) { const a = (i * 60 + 30) * G; furo[i ? "lineTo" : "moveTo"](Math.cos(a) * 0.23, Math.sin(a) * 0.23); }
      s.holes.push(furo);
      const g = junto(bloco(s, 0.42, 0, 0.04));
      g.rotation.z = -34 * G;
      return g;
    },
  };
}

/* ---------- Estúdio de luz (o das letras, em branco, com uma placa grande para a face da frente) ---------- */
function estudio(renderer) {
  const cena = new Scene();
  cena.background = new Color(0x1c1c1c);
  const placa = new PlaneGeometry(1, 1);
  const luz = (forca, onde, tamanho, mapa) => {
    const malha = new Mesh(placa, new MeshBasicMaterial({ color: new Color("#fff").multiplyScalar(forca), side: DoubleSide, map: mapa || null }));
    malha.position.set(...onde);
    malha.scale.set(tamanho[0], tamanho[1], 1);
    malha.lookAt(0, 0, 0);
    cena.add(malha);
  };
  // degradê da placa: a face da frente clareia em direção ao alto
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const x = c.getContext("2d"), g = x.createLinearGradient(0, 0, 64, 64);
  g.addColorStop(0, "#fff"); g.addColorStop(0.55, "#8a8a8a"); g.addColorStop(1, "#3a3a3a");
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const degrade = new CanvasTexture(c);
  degrade.colorSpace = SRGBColorSpace;
  luz(9, [-7, 5, 3], [1.1, 9]);
  luz(3, [6, 7, -1], [8, 1.4]);
  luz(2.1, [6.4, 1.6, 4.8], [9, 8], degrade);
  luz(0.9, [-4, 0.5, 8], [5, 6], degrade);
  luz(2.4, [1, 9, 4], [7, 0.5]);
  return new PMREMGenerator(renderer).fromScene(cena, 0.02, 0.1, 100).texture;
}

export const OBJETOS = ["salao", "loja", "comida", "pet", "eventos", "saude", "servicos"];

// devolve { nome: canvas de "saida" px } com a peça em cinza, fundo transparente e o reflexo do piso se apagando
export function fotografar(saida = 900, lado = saida * 2) {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(lado, lado, false);
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1;
  const ambiente = estudio(renderer);
  const material = new MeshPhysicalMaterial({ color: "#c9c9cc", metalness: 0.72, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.1, side: DoubleSide });
  const fotos = {};

  for (const nome of OBJETOS) {
    const cena = new Scene();
    cena.environment = ambiente;
    const peca = pecas(material)[nome]();
    const giro = new Group();
    giro.add(peca);
    // assenta no piso (y = 0) e centraliza
    const caixa = new Box3().setFromObject(peca, true), centro = caixa.getCenter(new Vector3());
    peca.position.x -= centro.x; peca.position.y -= caixa.min.y; peca.position.z -= centro.z;
    giro.rotation.y = 27 * G;
    const espelho = giro.clone();
    espelho.scale.y = -1;
    const alto = caixa.max.y - caixa.min.y, largo = caixa.max.x - caixa.min.x;
    const camera = new PerspectiveCamera(30, 1, 0.05, 60);
    camera.position.set(0, alto * 0.34, Math.max(alto, largo * 1.04) * 3);
    camera.lookAt(0, alto * 0.36, 0);

    const passada = (objeto) => {
      cena.add(objeto);
      renderer.render(cena, camera);
      cena.remove(objeto);
      const tela = document.createElement("canvas");
      tela.width = tela.height = lado;
      const ctx = tela.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(renderer.domElement, 0, 0);
      return [tela, ctx];
    };
    const [reflexo, r] = passada(espelho);
    // o reflexo some em um quarto da altura da peça
    const chao = (new Vector3(0, 0, 0).project(camera).y * -0.5 + 0.5) * lado, fim = (new Vector3(0, -alto * 0.3, 0).project(camera).y * -0.5 + 0.5) * lado;
    const some = r.createLinearGradient(0, chao, 0, fim);
    some.addColorStop(0, "rgb(0 0 0 / 0.3)"); some.addColorStop(1, "rgb(0 0 0 / 0)");
    r.globalCompositeOperation = "destination-in";
    r.fillStyle = some; r.fillRect(0, 0, lado, lado);
    const [tela, ctx] = passada(giro);
    ctx.globalCompositeOperation = "destination-over";
    ctx.drawImage(reflexo, 0, 0);

    // cinza, com a face da frente perto do meio da escala (é ela que mostra a cor pura)
    const px = ctx.getImageData(0, 0, lado, lado), d = px.data, tons = [];
    for (let i = 0; i < d.length; i += 4) { const l = d[i] * 0.2126 + d[i + 1] * 0.7152 + d[i + 2] * 0.0722; d[i] = l; if (d[i + 3] > 250) tons.push(l); }
    tons.sort((m, n) => m - n);
    const meio = tons[Math.floor(tons.length * 0.6)], gama = Math.log(0.5) / Math.log(Math.max(0.05, meio / 255));
    for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = d[i + 2] = 255 * Math.pow(d[i] / 255, gama);
    ctx.putImageData(px, 0, 0);

    // enquadra: todas as peças pisam na mesma linha (84% da altura) e ocupam o mesmo espaço
    let x0 = lado, x1 = 0, y0 = lado, y1 = 0;
    for (let y = 0; y < lado; y += 2) for (let x = 0; x < lado; x += 2) if (d[(y * lado + x) * 4 + 3] > 200) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const final = document.createElement("canvas");
    final.width = final.height = saida;
    const f = final.getContext("2d"), escala = Math.min((saida * 0.8) / (y1 - y0), (saida * 0.94) / (x1 - x0));
    f.imageSmoothingQuality = "high";
    f.setTransform(escala, 0, 0, escala, saida / 2 - ((x0 + x1) / 2) * escala, saida * 0.84 - y1 * escala);
    f.drawImage(tela, 0, 0);
    fotos[nome] = final;
  }
  renderer.dispose();
  return fotos;
}
