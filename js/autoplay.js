/*
 * Rolagem automática (JavaScript puro).
 *
 * Opcional: a página só desce sozinha quando a pessoa toca no botão "Rolagem automática". Para quando a
 * pessoa mexe: toque, roda do mouse, teclas de navegação, clique, foco em outro elemento ou arrastar da barra.
 * O mesmo botão pausa e continua.
 *
 *  - Não aparece com "reduzir movimento" no aparelho, nem sem JS (o botão só existe quando este arquivo roda).
 *  - Nunca começa sozinha: a rolagem é sempre uma escolha de quem está lendo.
 *  - Para no fim da página e quando a aba fica em segundo plano.
 *  - A velocidade acompanha a altura da tela (~9% da tela por segundo, entre 55 e 120 px/s).
 *  - Quem rola é o próprio navegador (scrollTo): as cenas de js/scenes.js seguem a rolagem normalmente.
 */
(function () {
  "use strict";

  try {
    const reduceQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
    if (reduceQuery && reduceQuery.matches) return;

    const root = document.documentElement;
    const doc = document;
    let running = false;
    let position = 0; // posição em decimais (scrollY arredonda em alguns navegadores)
    // rolagem nativa: a rolagem suave (Lenis) se ressincroniza sozinha pelo evento de scroll
    const rolarPara = (top) => window.scrollTo({ top, behavior: "instant" });
    let last = 0;
    let frame = 0;
    let touching = false;

    const button = doc.createElement("button");
    button.type = "button";
    button.className = "autoplay";
    button.innerHTML =
      '<svg class="autoplay__icon" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">' +
      '<path class="autoplay__pause" d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor"/>' +
      '<path class="autoplay__play" d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>' +
      '<span class="autoplay__label"></span>';
    const label = button.querySelector(".autoplay__label");
    doc.body.appendChild(button);

    const maxScroll = () => Math.max(0, root.scrollHeight - window.innerHeight);
    const speed = () => Math.min(380, Math.max(170, window.innerHeight * 0.28)); // px por segundo

    function render() {
      button.dataset.state = running ? "playing" : "paused";
      button.setAttribute("aria-pressed", String(running));
      label.textContent = running ? "Pausar rolagem" : "Rolagem automática";
      button.setAttribute("aria-label", running ? "Pausar a rolagem automática" : "Iniciar a rolagem automática");
      button.title = running ? "Pausar a rolagem automática" : "Iniciar a rolagem automática";
    }

    function tick(now) {
      if (!running) return;
      // Limita só saltos grandes (aba que volta do fundo). Um teto baixo deixava a rolagem lenta em
      // aparelhos que desenham poucos quadros por segundo: a velocidade tem de ser a mesma em qualquer um.
      // (a aba escondida já para a rolagem em "visibilitychange", então 1 s basta como limite)
      const dt = Math.min(1000, now - last) / 1000;
      last = now;
      position += speed() * dt;
      const limit = maxScroll();
      if (position >= limit) {
        rolarPara(limit);
        stop();
        return;
      }
      rolarPara(position);
      frame = window.requestAnimationFrame(tick);
    }

    function start() {
      if (running) return;
      if (window.MDNLenis) window.MDNLenis.stop(); // a rolagem suave descansa enquanto a automática anda
      if (maxScroll() - window.scrollY < 4) rolarPara(0); // no fim: recomeça
      position = window.scrollY;
      running = true;
      last = window.performance.now();
      render();
      frame = window.requestAnimationFrame(tick);
    }

    function stop() {
      if (!running) return render();
      running = false;
      window.cancelAnimationFrame(frame);
      if (window.MDNLenis) window.MDNLenis.start();
      render();
    }

    // qualquer gesto da pessoa para a rolagem (o que ela fizer depois já é rolagem dela)
    const halt = () => stop();
    window.addEventListener("wheel", halt, { passive: true });
    window.addEventListener("touchstart", () => { touching = true; halt(); }, { passive: true });
    window.addEventListener("touchend", () => { touching = false; }, { passive: true });
    window.addEventListener("touchcancel", () => { touching = false; }, { passive: true });
    window.addEventListener("keydown", (event) => {
      // Enter/Espaço no botão têm o papel do próprio botão; Tab, Esc e setas param a rolagem em qualquer lugar
      if (event.target === button && ["Enter", " ", "Spacebar"].includes(event.key)) return;
      if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " ", "Spacebar", "Escape", "Tab"].includes(event.key)) halt();
    });
    // clique em links/menu/botões e arrastar da barra de rolagem (pointerdown fora da área do documento)
    window.addEventListener("pointerdown", (event) => {
      if (button.contains(event.target)) return;
      if (event.pointerType === "mouse" && event.clientX >= root.clientWidth) return halt(); // barra de rolagem
      if (event.target.closest && event.target.closest("a, button, summary, [role='button']")) halt();
    });
    // rolagem que não veio de nós (barra arrastada, âncora, foco): se fugir da posição esperada, para
    window.addEventListener(
      "scroll",
      () => {
        if (running && !touching && Math.abs(window.scrollY - position) > 3) halt();
      },
      { passive: true },
    );
    doc.addEventListener("visibilitychange", () => { if (doc.hidden) halt(); });
    // foco em outro elemento (Tab, leitor de tela, âncora) também devolve o controle a quem lê
    doc.addEventListener("focusin", (event) => { if (event.target !== button) halt(); });
    if (reduceQuery) {
      const onChange = (event) => { if (event.matches) { stop(); button.hidden = true; } };
      if (reduceQuery.addEventListener) reduceQuery.addEventListener("change", onChange);
      else if (reduceQuery.addListener) reduceQuery.addListener(onChange);
    }

    button.addEventListener("click", () => (running ? stop() : start()));

    render();
  } catch (error) {
    if (window.console) console.error("[MDN] Falha na rolagem automática:", error);
  }
})();
