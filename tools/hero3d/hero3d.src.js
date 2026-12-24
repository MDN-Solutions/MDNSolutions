/*
 * Hero "Monumento": o monograma MDN em escala de arquitetura. A rolagem leva a câmera por dentro do D até a tela
 * do primeiro projeto, que pousa exatamente sobre a captura em HTML da seção Projetos.
 *
 * Este módulo não tem laço, não ouve eventos e não lê a página: quem manda desenhar é js/motion/hero.js, e só
 * quando a rolagem, o ponteiro ou a entrada da luz mudam. Parado, ele não gera nenhum quadro.
 * As letras são as mesmas formas do monograma original.
 * Gerar: cd tools/hero3d && npm install && npm run build  →  js/hero3d.min.js
 */
import {
  CanvasTexture, CatmullRomCurve3, Color, DoubleSide, ExtrudeGeometry, Fog, Group, MathUtils, Mesh,
  MeshBasicMaterial, MeshPhysicalMaterial, NeutralToneMapping, PMREMGenerator, Path, PerspectiveCamera, PlaneGeometry,
  Quaternion, SRGBColorSpace, Scene, Shape, Texture, Vector3, WebGLRenderer
} from "three";

const TINTA = 0x07070b; // --mdn-ink
const limitar = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const faixa = (p, a, b) => limitar((p - a) / (b - a));
const suave = (t) => t * t * (3 - 2 * t);
const vaivem = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const mistura = (a, b, t) => a + (b - a) * t;
const v3 = (x, y, z) => new Vector3(x, y, z);

/* ---------- Monograma ---------- */
function letras() {
  const T = 0.42; // espessura das hastes (altura total = 2)
  const poligono = (pontos) => {
    const s = new Shape();
    pontos.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
    s.closePath();
    return s;
  };
  const M = poligono([[0, 0], [0, 2], [0.46, 2], [0.9, 1.18], [1.34, 2], [1.8, 2], [1.8, 0], [1.38, 0], [1.38, 1.22], [0.9, 0.42], [0.42, 1.22], [0.42, 0]]);
  const D = new Shape();
  D.moveTo(0, 0); D.lineTo(0, 2); D.lineTo(0.9, 2);
  D.absarc(0.9, 1, 1, Math.PI / 2, -Math.PI / 2, true);
  D.lineTo(0, 0);
  const furo = new Path();
  furo.moveTo(T, T); furo.lineTo(0.9, T);
  furo.absarc(0.9, 1, 1 - T, -Math.PI / 2, Math.PI / 2, false);
  furo.lineTo(T, 2 - T); furo.lineTo(T, T);
  D.holes.push(furo);
  const N = poligono([[0, 0], [0, 2], [0.44, 2], [1.3, 0.74], [1.3, 2], [1.72, 2], [1.72, 0], [1.28, 0], [0.42, 1.26], [0.42, 0]]);
  return [[M, 1.8], [D, 1.9], [N, 1.72]];
}

/* ---------- Estúdio de luz: placas emissivas que viram um único mapa de reflexo ---------- */
function estudio(renderer) {
  const cena = new Scene();
  cena.background = new Color(0x120d16);
  const placa = new PlaneGeometry(1, 1);
  const luzes = [
    ["#ffffff", 9, [-7, 5, 3], [1.1, 9]],
    ["#ffffff", 3, [6, 7, -1], [8, 1.4]],
    ["#fff4ff", 1.5, [8, 1, 5], [2.4, 6]],
    ["#f6e8ff", 0.34, [-2, 1, 9], [9, 5]],
    ["#ffffff", 2.4, [1, 9, 4], [7, 0.5]]
  ].map(([cor, forca, onde, tamanho]) => {
    const material = new MeshBasicMaterial({ color: new Color(cor).multiplyScalar(forca), side: DoubleSide });
    const malha = new Mesh(placa, material);
    malha.position.set(...onde);
    malha.scale.set(tamanho[0], tamanho[1], 1);
    malha.lookAt(0, 0, 0);
    cena.add(malha);
    return material;
  });
  const gerador = new PMREMGenerator(renderer);
  const alvo = gerador.fromScene(cena, 0.015, 0.1, 100);
  gerador.dispose();
  placa.dispose();
  luzes.forEach((m) => m.dispose());
  return alvo;
}

export function criar(container, { imagem, aoPerder } = {}) {
  const canvas = document.createElement("canvas");
  canvas.className = "hero__canvas";
  canvas.setAttribute("aria-hidden", "true");
  let renderer;
  try {
    renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  } catch {
    return null; // sem WebGL: a imagem de reserva continua no lugar
  }
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 0.95;

  const cena = new Scene();
  cena.fog = new Fog(TINTA, 6, 17);
  const camera = new PerspectiveCamera(34, 1, 0.05, 60);
  const reflexo = estudio(renderer);
  cena.environment = reflexo.texture;

  // letras e o espelho delas no piso (uma cópia invertida, sem segunda câmera)
  const material = new MeshPhysicalMaterial({ color: "#9b5cff", metalness: 0.82, roughness: 0.26, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.15 });
  const PROFUNDIDADE = 1.25;
  const monograma = new Group();
  const geometrias = [];
  let x = 0;
  for (const [forma, largura] of letras()) {
    const geo = new ExtrudeGeometry(forma, { depth: PROFUNDIDADE, bevelEnabled: true, bevelThickness: 0.045, bevelSize: 0.03, bevelSegments: 4, curveSegments: 44 });
    geometrias.push(geo);
    const malha = new Mesh(geo, material);
    malha.position.set(x, 0, -PROFUNDIDADE / 2);
    monograma.add(malha);
    x += largura + 0.42;
  }
  monograma.children.forEach((m) => { m.position.x -= (x - 0.42) / 2; });
  monograma.position.y = 0.03;
  const espelho = monograma.clone();
  espelho.scale.y = -1;
  espelho.position.y = -0.03;
  cena.add(monograma, espelho);

  // piso de laca, com a borda dissolvida (sem linha de horizonte)
  const degrade = document.createElement("canvas");
  degrade.width = degrade.height = 128;
  const ctx = degrade.getContext("2d");
  const g = ctx.createRadialGradient(64, 64, 29, 64, 64, 64);
  g.addColorStop(0, "#fff"); g.addColorStop(1, "#000");
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  const mascara = new CanvasTexture(degrade);
  const piso = new Mesh(new PlaneGeometry(28, 28), new MeshBasicMaterial({ color: TINTA, transparent: true, opacity: 0.84, alphaMap: mascara, toneMapped: false, fog: false, depthWrite: false }));
  piso.rotation.x = -Math.PI / 2;
  cena.add(piso);

  // tela do primeiro projeto: a mesma imagem que está no HTML, sem alteração de cor
  const captura = new Texture(imagem);
  captura.colorSpace = SRGBColorSpace;
  captura.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  captura.needsUpdate = true;
  const LARGURA = 3.2, ALTURA = 2;
  const tela = new Mesh(new PlaneGeometry(LARGURA, ALTURA), new MeshBasicMaterial({ map: captura, toneMapped: false, fog: false, transparent: true }));
  tela.renderOrder = 10;
  cena.add(tela);
  // a tela espera na linha que liga a câmera ao vão do D: de qualquer ângulo ela aparece inteira por dentro dele
  const VAO = v3(-0.04, 1.03, 0), FUNDO = -6.5;
  const casa = v3(0, 0, 0);

  /* ---------- Enquadramento ---------- */
  let largura = 1, altura = 1, teto = 1.75;
  let pouso = { x: 0, y: 0, w: 1, h: 1 };
  let caminho, olhar;
  const v3Fim = v3(-0.04, 1.12, FUNDO);
  const olho = v3(0, 0, 0), alvo = v3(0, 0, 0), destino = v3(0, 0, 0), reto = new Quaternion();

  function medir(w, h, onde) {
    largura = w; altura = h;
    if (onde) pouso = onde;
    const retrato = w / h < 0.8;
    camera.aspect = w / h;
    if (retrato) {
      camera.fov = 50;
      caminho = new CatmullRomCurve3([v3(-3.2, 0.7, 6.6), v3(-1.6, 1, 5), v3(-0.04, 1.03, 2.6), v3(-0.04, 1.03, 0), v3(-0.04, 1.03, -2.4)]);
      olhar = new CatmullRomCurve3([v3(0.1, -0.4, 0), v3(-0.02, 0.75, 0), v3(-0.04, 1.03, -4), v3(-0.04, 1.03, -7), v3(-0.04, 1.03, -9)]);
    } else {
      // abaixo de 16:10 o campo abre na vertical, para as três letras continuarem no quadro
      camera.fov = MathUtils.radToDeg(2 * Math.atan(Math.tan(MathUtils.degToRad(17)) * Math.max(1, 1.6 / camera.aspect)));
      caminho = new CatmullRomCurve3([v3(-4.7, 0.4, 5.6), v3(-2.3, 0.85, 4.9), v3(-0.04, 1.03, 3), v3(-0.04, 1.03, 0), v3(-0.04, 1.03, -2.4)]);
      olhar = new CatmullRomCurve3([v3(-0.95, 0.66, 0), v3(-0.35, 0.9, -1), v3(-0.04, 1.03, -4), v3(-0.04, 1.03, -7), v3(-0.04, 1.03, -9)]);
    }
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, retrato ? Math.min(1.5, teto) : teto));
    renderer.setSize(w, h, false);
  }

  // câmera e tela no ponto p da rolagem; px/py: ponteiro (-1 a 1); luz: entrada (0 a 1)
  // desce: quanto a figura do HTML ainda está abaixo do lugar final (no celular ela sobe com a página)
  function posar(p, px, py, luz, desce = 0) {
    const t = suave(faixa(p, 0, 0.86));
    caminho.getPoint(t, olho);
    olhar.getPoint(t, alvo);
    const livre = 1 - faixa(p, 0.1, 0.6);
    olho.x += px * 0.28 * livre;
    olho.y = Math.max(0.18, olho.y - py * 0.14 * livre);
    camera.position.copy(olho);
    camera.lookAt(alvo);
    camera.updateMatrixWorld();
    cena.environmentRotation.set(py * 0.12, -0.35 + px * 0.5 - (1 - luz) * 1.6 + p * 1.4, 0);

    // pouso: posição e escala em que a tela cai exatamente sobre a figura do HTML
    const l = vaivem(faixa(p, 0.62, 0.97));
    const dist = 4;
    const porPx = (2 * dist * Math.tan(MathUtils.degToRad(camera.fov / 2))) / altura;
    destino.set((pouso.x + pouso.w / 2 - largura / 2) * porPx, -(pouso.y + desce + pouso.h / 2 - altura / 2) * porPx, -dist).applyMatrix4(camera.matrixWorld);
    casa.copy(VAO).sub(olho).multiplyScalar((FUNDO - olho.z) / Math.min(-0.5, VAO.z - olho.z)).add(olho);
    casa.lerp(v3Fim, faixa(p, 0.4, 0.55));
    const escala = mistura(0.52, 1.02, suave(faixa(p, 0.34, 0.56)));
    tela.position.lerpVectors(casa, destino, l);
    tela.quaternion.slerpQuaternions(reto, camera.quaternion, l);
    const fim = (pouso.w * porPx) / LARGURA;
    tela.scale.set(mistura(escala, fim, l), mistura(escala, (pouso.h * porPx) / ALTURA, l), 1);
    const passou = p > 0.62;
    tela.material.opacity = suave(faixa(p, 0.325, 0.35));
    tela.material.depthTest = !passou;
    tela.visible = tela.material.opacity > 0;
    piso.visible = espelho.visible = !passou;
    monograma.visible = p < 0.8;
  }

  // onde a tela aparece, em px da página, no ponto p (para a miniatura do HTML voar até ela)
  const canto = v3(0, 0, 0);
  function telaEm(p) {
    posar(p, 0, 0, 1);
    tela.updateMatrixWorld();
    const projetar = (cx, cy) => {
      canto.set(cx * LARGURA / 2, cy * ALTURA / 2, 0).applyMatrix4(tela.matrixWorld).project(camera);
      return [(canto.x + 1) / 2 * largura, (1 - canto.y) / 2 * altura];
    };
    const [x0, y0] = projetar(-1, 1), [x1, y1] = projetar(1, -1);
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }

  const aoPerderContexto = (evento) => { evento.preventDefault(); if (aoPerder) aoPerder(); };
  canvas.addEventListener("webglcontextlost", aoPerderContexto);
  container.appendChild(canvas);

  return {
    canvas,
    medir,
    telaEm,
    preparar: () => { posar(0, 0, 0, 1); tela.visible = true; return renderer.compileAsync ? renderer.compileAsync(cena, camera) : Promise.resolve(); },
    desenhar(p, px, py, luz, desce) { posar(p, px, py, luz, desce); renderer.render(cena, camera); },
    // qualidade adaptativa: reduz a resolução se o aparelho não acompanha
    reduzir() {
      if (teto <= 1) return false;
      teto = teto > 1.25 ? 1.25 : 1;
      medir(largura, altura);
      return true;
    },
    memoria: () => ({ ...renderer.info.memory, chamadas: renderer.info.render.calls, triangulos: renderer.info.render.triangles, proporcao: renderer.getPixelRatio() }),
    destruir() {
      canvas.removeEventListener("webglcontextlost", aoPerderContexto);
      geometrias.forEach((geo) => geo.dispose());
      material.dispose();
      piso.geometry.dispose(); piso.material.dispose(); mascara.dispose();
      tela.geometry.dispose(); tela.material.dispose(); captura.dispose();
      reflexo.dispose();
      cena.environment = null;
      cena.clear();
      renderer.dispose();
      const restou = { ...renderer.info.memory };
      renderer.forceContextLoss();
      canvas.remove();
      return restou;
    }
  };
}
