/*
 * "Como funciona": o mesmo site em três momentos. Quando a linha da rolagem chega a cada etapa, o desenho dela se faz:
 *   1. rascunho  traçado à mão, na ordem em que alguém desenharia (GSAP DrawSVG)
 *   2. planta    guias, blocos e medidas
 *   3. pronto    a página é revelada por uma varredura de luz e recebe o primeiro clique
 * Voltando a rolagem, o desenho se desfaz. O DrawSVG só é baixado quando a seção está perto; se ele faltar, ou com
 * movimento reduzido, os desenhos ficam completos, que é como estão no HTML.
 */
(function () {
  "use strict";
  const core = window.MDNMotion && window.MDNMotion.core;
  const section = document.getElementById("como-funciona");
  const scene = core && core.list.find((s) => s.name === "process");
  if (!scene || !section || !("IntersectionObserver" in window)) return;
  const art = (name) => section.querySelector(".process__art--" + name);
  let lines = null;

  function build(gsap) {
    const all = (el, sel) => gsap.utils.toArray(el.querySelectorAll(sel));
    const sketch = art("rascunho"), plan = art("planta"), done = art("pronta");
    const timeline = () => gsap.timeline({ paused: true });
    return [
      timeline()
        .from(all(sketch, "path:not(.nota)"), { drawSVG: 0, duration: 0.8, stagger: 0.12, ease: "power1.inOut" })
        .from(all(sketch, ".nota"), { drawSVG: 0, duration: 0.7, ease: "power2.inOut" }, "-=0.25"),
      timeline()
        .from(all(plan, ".guia"), { autoAlpha: 0, duration: 0.4 })
        .from(all(plan, "rect:not(.etiqueta), path:not(.guia):not(.cota)"), { drawSVG: 0, duration: 0.7, stagger: 0.07, ease: "power2.inOut" }, 0.1)
        .from(all(plan, ".cota"), { drawSVG: "50% 50%", duration: 0.6, ease: "power2.out" }, "-=0.35")
        .from(all(plan, ".etiqueta, text"), { autoAlpha: 0, duration: 0.35, stagger: 0.1 }, "-=0.3"),
      timeline()
        .fromTo(done, { clipPath: "inset(-30% 100% -70% 0%)" }, { clipPath: "inset(-30% -30% -70% -30%)", duration: 1.1, ease: "power2.inOut" })
        .from(all(done, ".titulo, .texto"), { scaleX: 0, transformOrigin: "0 50%", duration: 0.5, stagger: 0.025, ease: "power3.out" }, 0.2)
        .from(all(done, ".foto__sol"), { y: 26, duration: 0.9, ease: "power3.out" }, 0.45)
        .from(all(done, ".cartao"), { y: 12, autoAlpha: 0, duration: 0.5, stagger: 0.08, ease: "power3.out" }, 0.5)
        .from(all(done, ".zap"), { scale: 0, transformOrigin: "50% 50%", duration: 0.5, ease: "back.out(2.2)" }, 0.95)
        .from(all(done, ".seta"), { x: 92, y: 34, autoAlpha: 0, duration: 0.7, ease: "power3.inOut" }, 0.85)
        .fromTo(all(done, ".botao"), { scale: 1 }, { scale: 0.92, transformOrigin: "50% 50%", duration: 0.1, repeat: 1, yoyo: true }, 1.55)
        .fromTo(all(done, ".onda"), { scale: 0.3, autoAlpha: 0.9, transformOrigin: "50% 50%" }, { scale: 2.1, autoAlpha: 0, duration: 0.7, ease: "power2.out" }, 1.6),
    ];
  }

  function show(i, on) {
    if (on) lines[i].timeScale(1).play();
    else lines[i].timeScale(2.4).reverse();
  }

  function start() {
    const gsap = window.gsap;
    if (!gsap || !window.DrawSVGPlugin || lines) return;
    gsap.registerPlugin(window.DrawSVGPlugin);
    lines = build(gsap);
    const sync = () => {
      const mode = core.state().mode;
      lines.forEach((line, i) => (mode && !scene.lit[i] ? line.progress(0).pause() : line.progress(1).pause()));
      scene.onStep = mode ? show : null;
    };
    sync();
    let mode = core.state().mode;
    core.onMeasure((state) => { if (state.mode !== mode) { mode = state.mode; sync(); } }); // passou a "reduzir movimento": desenhos completos
  }

  const near = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    near.disconnect();
    if (!core.state().mode || !window.gsap) return;
    const script = document.createElement("script");
    script.src = "/assets/vendor/DrawSVGPlugin.min.js";
    script.onload = start;
    document.head.appendChild(script);
  }, { rootMargin: "120% 0px" });
  near.observe(section);
})();
