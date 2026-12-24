/*
 * Profundidade na rolagem do catálogo. Baixada no primeiro gesto de rolagem.
 *
 * Cada camada anda um pouco mais ou um pouco menos que a página: as esferas e o anel da abertura, a tela do MDN Flow que
 * se endireita ao chegar, o celular dos cartões de projeto e as fotos das placas. Só movimento de apoio: nenhum texto
 * depende daqui para aparecer. Escreve translate, rotate e scale, que são propriedades separadas do transform usado pelas
 * animações CSS e pelo hover.
 *
 * Um quadro por rolagem, e só o que mudou é escrito; com a página parada não há quadro nenhum. (O ScrollTrigger foi testado
 * e trocado por estas linhas: ele mantém um laço de quadros ligado o tempo todo, mesmo com a página parada.)
 */
export function iniciar() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const n = (v, d = 2) => +v.toFixed(d);
  const $ = (s, el = document) => el.querySelector(s);
  const cenas = [];
  // a cena vai de 0 a 1 enquanto a rolagem anda de `de` até `ate`, calculados a partir de { topo, altura, tela }
  const cena = (alvo, de, ate, escrever) => { if (alvo) cenas.push({ alvo, de, ate, escrever, a: 0, b: 1, p: -1 }); };

  const texto = $(".hero__inner"), [esferaA, esferaB] = document.querySelectorAll(".hero__orb"), anel = $(".hero__ring"), piso = $(".hero__floor");
  if (texto) cena($(".hero"), () => 0, (m) => m.topo + m.altura, (p) => {
    esferaA.style.translate = `0 ${n(p * 24)}vh`;
    esferaB.style.translate = `0 ${n(p * -14)}vh`;
    anel.style.scale = n(1 + p * 0.35, 4);
    piso.style.translate = `0 ${n(p * 6)}vh`;
    texto.style.translate = `0 ${n(p * 9)}vh`;
    texto.style.opacity = n(1 - Math.max(0, p - 0.3) / 0.6, 3);
  });

  // a tela do MDN Flow chega deitada e se endireita
  const [tela, totais] = document.querySelectorAll(".flow__shots .screen");
  if (tela) cena($(".flow__shots"), (m) => m.topo - m.tela * 0.96, (m) => m.topo + m.altura / 2 - m.tela * 0.58, (p) => {
    const k = 1 - p;
    tela.style.transform = k ? `perspective(1100px) rotateX(${n(k * 24)}deg) rotateY(${n(k * -9)}deg) scale(${n(0.92 + p * 0.08, 4)})` : "";
    if (totais) totais.style.translate = k ? `0 ${n(k * 34)}px` : "";
  });

  // o celular de cada projeto sobe um pouco mais rápido que a captura
  document.querySelectorAll(".project__phone").forEach((celular) => cena(celular.parentElement, (m) => m.topo - m.tela, (m) => m.topo + m.altura, (p) => {
    celular.style.translate = `0 ${n((0.5 - p) * 38)}px`;
  }));

  document.querySelectorAll(".model__photo img").forEach((foto, i) => cena(foto.parentElement, (m) => m.topo - m.tela, (m) => m.topo + m.altura / 2 - m.tela * 0.6, (p) => {
    foto.style.scale = n(0.86 + p * 0.14, 4);
    foto.style.rotate = `${n((1 - p) * (i - 1 || 0.4) * 5)}deg`;
  }));

  let quadro = 0;
  function desenhar() {
    quadro = 0;
    const y = window.scrollY;
    for (const c of cenas) {
      const p = Math.min(1, Math.max(0, (y - c.a) / Math.max(1, c.b - c.a)));
      if (p !== c.p) { c.p = p; c.escrever(p); }
    }
  }
  const pedir = () => { if (!quadro) quadro = window.requestAnimationFrame(desenhar); };
  function medir() {
    const y = window.scrollY, vh = window.innerHeight;
    cenas.forEach((c) => {
      const r = c.alvo.getBoundingClientRect(), m = { topo: r.top + y, altura: r.height, tela: vh };
      c.a = c.de(m);
      c.b = c.ate(m);
    });
    pedir();
  }
  medir();
  window.addEventListener("scroll", pedir, { passive: true });
  window.addEventListener("resize", medir);
  if ("ResizeObserver" in window) new ResizeObserver(medir).observe(document.body); // simulações e avisos mudam a altura
}
