/*
 * Hero 3D da MDN Solutions: monograma "MDN" extrudado em material roxo metálico, com uma rede de
 * partículas ao redor ("tecnologia que aproxima"). Gira devagar, segue o mouse e se afasta com a rolagem.
 *
 * Carregado só no computador, depois do load, quando há WebGL e "reduzir movimento" está desligado
 * (ver js/premium.js). Se algo falhar, a ilustração SVG original continua no lugar.
 * Gerar: cd tools/hero3d && npm install && npm run build  →  js/hero3d.min.js
 */
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Shape, Path, ExtrudeGeometry, Mesh,
  MeshPhysicalMaterial, PMREMGenerator, BufferGeometry, Float32BufferAttribute, Points,
  PointsMaterial, LineSegments, LineBasicMaterial, AdditiveBlending, Color, SRGBColorSpace,
  ACESFilmicToneMapping, DirectionalLight, Vector3
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

const T = 0.42; // espessura das hastes das letras (altura total = 2)

function letraM() {
  const s = new Shape();
  [[0, 0], [0, 2], [0.46, 2], [0.9, 1.18], [1.34, 2], [1.8, 2], [1.8, 0], [1.38, 0], [1.38, 1.22], [0.9, 0.42], [0.42, 1.22], [0.42, 0]]
    .forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  return { formas: [s], largura: 1.8 };
}
function letraD() {
  const s = new Shape();
  s.moveTo(0, 0); s.lineTo(0, 2); s.lineTo(0.9, 2);
  s.absarc(0.9, 1, 1, Math.PI / 2, -Math.PI / 2, true);
  s.lineTo(0, 0);
  const furo = new Path();
  furo.moveTo(T, T); furo.lineTo(0.9, T);
  furo.absarc(0.9, 1, 1 - T, -Math.PI / 2, Math.PI / 2, false);
  furo.lineTo(T, 2 - T); furo.lineTo(T, T);
  s.holes.push(furo);
  return { formas: [s], largura: 1.9 };
}
function letraN() {
  const s = new Shape();
  [[0, 0], [0, 2], [0.44, 2], [1.3, 0.74], [1.3, 2], [1.72, 2], [1.72, 0], [1.28, 0], [0.42, 1.26], [0.42, 0]]
    .forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  return { formas: [s], largura: 1.72 };
}

export function iniciar(container, { aoPronto } = {}) {
  const canvas = document.createElement("canvas");
  canvas.className = "hero3d__canvas";
  canvas.setAttribute("aria-hidden", "true");
  let renderer;
  try {
    renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  } catch {
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  container.appendChild(canvas);

  const cena = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  cena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  const camera = new PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 0, 13.5);

  const luz = new DirectionalLight(0xc9a9ff, 1.6);
  luz.position.set(-4, 6, 8);
  cena.add(luz);
  const contraluz = new DirectionalLight(0xa36bff, 2.2);
  contraluz.position.set(5, -2, -6);
  cena.add(contraluz);

  // Monograma
  const material = new MeshPhysicalMaterial({
    color: new Color("#6D28D9"), metalness: 0.78, roughness: 0.26, clearcoat: 1, clearcoatRoughness: 0.12,
    iridescence: 0.25, iridescenceIOR: 1.3, envMapIntensity: 0.95
  });
  const monograma = new Group();
  let x = 0;
  const espaco = 0.42;
  const letras = [letraM(), letraD(), letraN()];
  for (const letra of letras) {
    const geo = new ExtrudeGeometry(letra.formas, { depth: 0.62, bevelEnabled: true, bevelThickness: 0.09, bevelSize: 0.06, bevelSegments: 6, curveSegments: 48 });
    const malha = new Mesh(geo, material);
    malha.position.x = x;
    monograma.add(malha);
    x += letra.largura + espaco;
  }
  const largura = x - espaco;
  monograma.children.forEach((m) => { m.position.x -= largura / 2; m.position.y = -1; m.position.z = -0.31; });
  const pivo = new Group();
  pivo.add(monograma);
  cena.add(pivo);

  // Rede de partículas numa casca achatada em volta do monograma
  const N = 110;
  const pontos = [];
  let semente = 7;
  const aleatorio = () => ((semente = (semente * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < N; i++) {
    const t = aleatorio() * Math.PI * 2;
    const f = Math.acos(2 * aleatorio() - 1);
    const r = 3.6 + aleatorio() * 1.1;
    pontos.push(new Vector3(r * Math.sin(f) * Math.cos(t), r * 0.62 * Math.cos(f), r * 0.7 * Math.sin(f) * Math.sin(t)));
  }
  const posicoes = new Float32BufferAttribute(pontos.flatMap((p) => [p.x, p.y, p.z]), 3);
  const geoPontos = new BufferGeometry();
  geoPontos.setAttribute("position", posicoes);
  const nuvem = new Points(geoPontos, new PointsMaterial({ color: 0xc9a9ff, size: 0.05, transparent: true, opacity: 0.75, blending: AdditiveBlending, depthWrite: false }));
  const ligacoes = [];
  for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) if (pontos[i].distanceTo(pontos[j]) < 1.15) ligacoes.push(pontos[i].x, pontos[i].y, pontos[i].z, pontos[j].x, pontos[j].y, pontos[j].z);
  const geoLinhas = new BufferGeometry();
  geoLinhas.setAttribute("position", new Float32BufferAttribute(ligacoes, 3));
  const linhas = new LineSegments(geoLinhas, new LineBasicMaterial({ color: 0x7b3ff2, transparent: true, opacity: 0.2, blending: AdditiveBlending, depthWrite: false }));
  const rede = new Group();
  rede.add(nuvem, linhas);
  cena.add(rede);

  // Interação
  const alvo = { x: 0, y: 0 };
  const atual = { x: 0, y: 0 };
  const aoMover = (e) => {
    alvo.y = (e.clientX / window.innerWidth - 0.5) * 0.7;
    alvo.x = (e.clientY / window.innerHeight - 0.5) * 0.35;
  };
  window.addEventListener("pointermove", aoMover, { passive: true });

  const ajustar = () => {
    const { width, height } = container.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.fov = width / height < 1 ? 42 : 32;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(ajustar);
  ro.observe(container);
  ajustar();

  let visivel = true;
  const io = new IntersectionObserver(([entrada]) => { visivel = entrada.isIntersecting; if (visivel) pedir(); }, { threshold: 0 });
  io.observe(container);

  const inicio = performance.now();
  let quadro = 0;
  const pedir = () => { if (!quadro) quadro = requestAnimationFrame(desenhar); };
  function desenhar(agora) {
    quadro = 0;
    if (!visivel || document.hidden) return;
    const t = (agora - inicio) / 1000;
    const entrada = Math.min(1, t / 1.6);
    const suave = 1 - Math.pow(1 - entrada, 3);
    const rolagem = Math.min(1, window.scrollY / (window.innerHeight * 0.9));
    atual.x += (alvo.x - atual.x) * 0.06;
    atual.y += (alvo.y - atual.y) * 0.06;
    pivo.rotation.y = Math.sin(t * 0.35) * 0.28 + atual.y + (1 - suave) * -1.2 + rolagem * 0.9;
    pivo.rotation.x = Math.sin(t * 0.5) * 0.06 + atual.x + rolagem * 0.25;
    pivo.position.y = Math.sin(t * 0.8) * 0.08 - (1 - suave) * 0.8;
    pivo.scale.setScalar(0.82 + suave * 0.18 - rolagem * 0.12);
    rede.rotation.y = t * 0.05 + atual.y * 0.5;
    rede.rotation.x = atual.x * 0.4;
    renderer.render(cena, camera);
    pedir();
  }
  document.addEventListener("visibilitychange", pedir);
  pedir();
  requestAnimationFrame(() => aoPronto && aoPronto());

  return {
    destruir() {
      cancelAnimationFrame(quadro);
      ro.disconnect(); io.disconnect();
      window.removeEventListener("pointermove", aoMover);
      renderer.dispose();
      canvas.remove();
    }
  };
}
