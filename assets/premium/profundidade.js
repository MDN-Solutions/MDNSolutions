/*
 * Profundidade na rolagem do catálogo (GSAP ScrollTrigger). Baixada no primeiro gesto de rolagem.
 *
 * Cada camada anda um pouco mais ou um pouco menos que a página: as esferas e o anel da abertura, a tela do MDN Flow que
 * se endireita ao chegar, o celular dos cartões de projeto e as fotos das placas. Só movimento de apoio: nenhum texto
 * depende daqui para aparecer. Escreve translate, rotate e scale, que são propriedades separadas do transform usado pelas
 * animações CSS e pelo hover. Sem o ScrollTrigger, ou com "reduzir movimento", tudo fica no lugar.
 */
export function iniciar() {
  const { gsap, ScrollTrigger } = window;
  if (!gsap || !ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  const n = (v, d = 2) => +v.toFixed(d);
  const cena = (alvo, start, end, escrever) => {
    if (alvo) ScrollTrigger.create({ trigger: alvo, start, end, onUpdate: (s) => escrever(s.progress), onRefresh: (s) => escrever(s.progress) });
  };
  const $ = (s, el = document) => el.querySelector(s);

  const abertura = $(".hero"), [esferaA, esferaB] = document.querySelectorAll(".hero__orb"), anel = $(".hero__ring"), piso = $(".hero__floor"), texto = $(".hero__inner");
  if (texto) cena(abertura, "top top", "bottom top", (p) => {
    esferaA.style.translate = `0 ${n(p * 24)}vh`;
    esferaB.style.translate = `0 ${n(p * -14)}vh`;
    anel.style.scale = n(1 + p * 0.35, 4);
    piso.style.translate = `0 ${n(p * 6)}vh`;
    texto.style.translate = `0 ${n(p * 9)}vh`;
    texto.style.opacity = n(1 - Math.max(0, p - 0.3) / 0.6, 3);
  });

  // a tela do MDN Flow chega deitada e se endireita
  const telas = $(".flow__shots"), [tela, totais] = document.querySelectorAll(".flow__shots .screen");
  if (tela) cena(telas, "top 96%", "center 58%", (p) => {
    const k = 1 - p;
    tela.style.transform = k ? `perspective(1100px) rotateX(${n(k * 24)}deg) rotateY(${n(k * -9)}deg) scale(${n(0.92 + p * 0.08, 4)})` : "";
    if (totais) totais.style.translate = k ? `0 ${n(k * 34)}px` : "";
  });

  // o celular de cada projeto sobe um pouco mais rápido que a captura
  document.querySelectorAll(".project__phone").forEach((celular) => cena(celular.parentElement, "top bottom", "bottom top", (p) => {
    celular.style.translate = `0 ${n((0.5 - p) * 38)}px`;
  }));

  document.querySelectorAll(".model__photo img").forEach((foto, i) => cena(foto.parentElement, "top bottom", "center 60%", (p) => {
    foto.style.scale = n(0.86 + p * 0.14, 4);
    foto.style.rotate = `${n((1 - p) * (i - 1 || 0.4) * 5)}deg`;
  }));

  if (window.MDNLenis) window.MDNLenis.on("scroll", ScrollTrigger.update); // mesma posição no mesmo quadro
  if ("ResizeObserver" in window) { // simulações e avisos mudam a altura da página
    let altura = document.body.offsetHeight, espera = 0;
    new ResizeObserver(() => {
      if (document.body.offsetHeight === altura) return;
      altura = document.body.offsetHeight;
      window.clearTimeout(espera);
      espera = window.setTimeout(() => ScrollTrigger.refresh(), 250);
    }).observe(document.body);
  }
}
