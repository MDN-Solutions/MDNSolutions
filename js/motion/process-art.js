/*
 * "Como funciona": o mesmo site em três momentos. Quando a linha da rolagem chega a cada etapa, o desenho dela se faz:
 *   1. rascunho  traçado à mão, na ordem em que alguém desenharia (GSAP DrawSVG)
 *   2. planta    guias, blocos e medidas
 *   3. pronto    a página é revelada por uma varredura de luz e recebe o primeiro clique
 * Voltando a rolagem, o desenho se desfaz. Baixado com o DrawSVG por assets/premium/funcoes.js quando a seção está perto.
 * O lugar de cada desenho já está no HTML, com o tamanho final. Sem o DrawSVG, ou com movimento reduzido, eles entram completos.
 */
import { desenhos } from "./process-drawings.js";

export async function iniciar() {
  const core = window.MDNMotion && window.MDNMotion.core;
  const section = document.getElementById("como-funciona");
  section.querySelectorAll("[data-arte]").forEach((lugar) => {
    const nome = lugar.dataset.arte;
    lugar.innerHTML = `<svg class="process__art process__art--${nome}" viewBox="0 0 320 196" width="320" height="196" aria-hidden="true" focusable="false">${desenhos[nome]}</svg>`;
  });
  const scene = core && core.list.find((s) => s.name === "process");
  const gsap = window.gsap;
  if (!scene || !gsap || !window.DrawSVGPlugin || !core.state().mode) return;
  gsap.registerPlugin(window.DrawSVGPlugin);
  const art = (name) => section.querySelector(".process__art--" + name);

  const all = (el, sel) => gsap.utils.toArray(el.querySelectorAll(sel));
  const timeline = () => gsap.timeline({ paused: true });
  const build = [
    () => {
      const sketch = art("rascunho");
      return timeline()
        .from(all(sketch, "path:not(.nota)"), { drawSVG: 0, duration: 0.8, stagger: 0.12, ease: "power1.inOut" })
        .from(all(sketch, ".nota"), { drawSVG: 0, duration: 0.7, ease: "power2.inOut" }, "-=0.25");
    },
    () => {
      const plan = art("planta");
      return timeline()
        .from(all(plan, ".eixo"), { autoAlpha: 0, duration: 0.4 })
        .from(all(plan, "rect:not(.etiqueta), path:not(.eixo):not(.cota)"), { drawSVG: 0, duration: 0.7, stagger: 0.07, ease: "power2.inOut" }, 0.1)
        .from(all(plan, ".cota"), { drawSVG: "50% 50%", duration: 0.6, ease: "power2.out" }, "-=0.35")
        .from(all(plan, ".etiqueta, text"), { autoAlpha: 0, duration: 0.35, stagger: 0.1 }, "-=0.3");
    },
    () => {
      const done = art("pronta");
      return timeline()
        .fromTo(done, { clipPath: "inset(-30% 100% -70% 0%)" }, { clipPath: "inset(-30% -30% -70% -30%)", duration: 1.1, ease: "power2.inOut" })
        .from(all(done, ".titulo, .texto"), { scaleX: 0, transformOrigin: "0 50%", duration: 0.5, stagger: 0.025, ease: "power3.out" }, 0.2)
        .from(all(done, ".foto__sol"), { y: 26, duration: 0.9, ease: "power3.out" }, 0.45)
        .from(all(done, ".cartao"), { y: 12, autoAlpha: 0, duration: 0.5, stagger: 0.08, ease: "power3.out" }, 0.5)
        .from(all(done, ".zap"), { scale: 0, transformOrigin: "50% 50%", duration: 0.5, ease: "back.out(2.2)" }, 0.95)
        .from(all(done, ".seta"), { x: 92, y: 34, autoAlpha: 0, duration: 0.7, ease: "power3.inOut" }, 0.85)
        .fromTo(all(done, ".botao"), { scale: 1 }, { scale: 0.92, transformOrigin: "50% 50%", duration: 0.1, repeat: 1, yoyo: true }, 1.55)
        .fromTo(all(done, ".onda"), { scale: 0.3, autoAlpha: 0.9, transformOrigin: "50% 50%" }, { scale: 2.1, autoAlpha: 0, duration: 0.7, ease: "power2.out" }, 1.6);
    },
  ];
  // um desenho por vez, com a página livre entre eles: medir os traços dos três juntos travava a rolagem num celular lento
  const lines = [];
  for (const make of build) {
    lines.push(make());
    await new Promise((ok) => window.setTimeout(ok, 40));
  }

  const show = (i, on) => (on ? lines[i].timeScale(1).play() : lines[i].timeScale(2.4).reverse());
  function sync() {
    const mode = core.state().mode;
    lines.forEach((line, i) => (mode && !scene.lit[i] ? line.progress(0).pause() : line.progress(1).pause()));
    scene.onStep = mode ? show : null;
  }
  sync();
  let mode = core.state().mode;
  core.onMeasure((state) => { if (state.mode !== mode) { mode = state.mode; sync(); } }); // passou a "reduzir movimento": desenhos completos
}
