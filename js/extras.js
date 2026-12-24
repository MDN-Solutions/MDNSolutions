/*
 * Extras de movimento da página MDN Solutions (JavaScript puro, sem dependências).
 *
 * 1. Numerais de "Como funciona" contam de 0 até o número ao entrar na tela (uma vez)
 * 2. Porcentagem de leitura no header (só números; não é movimento)
 * 3. Faixa de clientes parada enquanto está fora da tela
 *
 * Sem este arquivo a página funciona igual: os numerais ficam prontos e o header sem a porcentagem.
 */
(function () {
  "use strict";

  const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* ---------- 1. Numerais de "Como funciona" ---------- */
  const numerals = Array.from(document.querySelectorAll(".process__number"));
  // no palco fixo (data-scenes="pin") os numerais acendem com a linha do tempo, então não contam
  if (
    numerals.length &&
    "IntersectionObserver" in window &&
    !reduceQuery.matches &&
    document.documentElement.dataset.scenes !== "pin"
  ) {
    const countObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          countObserver.unobserve(entry.target);
          const el = entry.target;
          const target = Number.parseInt(el.dataset.final, 10);
          const start = performance.now();
          const DURATION = 900;
          const tick = (now) => {
            const progress = Math.min((now - start) / DURATION, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            el.textContent = String(Math.round(target * eased)).padStart(2, "0");
            if (progress < 1 && !reduceQuery.matches) window.requestAnimationFrame(tick);
            else el.textContent = el.dataset.final;
          };
          window.requestAnimationFrame(tick);
        });
      },
      { threshold: 0.6 },
    );
    numerals.forEach((el) => {
      el.dataset.final = el.textContent.trim();
      el.textContent = "00";
      countObserver.observe(el);
    });
  }

  /* ---------- 2. Porcentagem de leitura ---------- */
  const pct = document.querySelector("[data-read-pct]");
  if (pct) {
    const box = pct.closest(".header__pct");
    box.hidden = false;
    const show = (value) => {
      if (value === shown) return; // só escreve quando o número muda
      shown = value;
      pct.textContent = String(value);
      box.style.setProperty("--pct", String(value));
    };
    let shown = -1;
    const percent = (y, max) => (max > 0 ? Math.round(Math.min(Math.max(y / max, 0), 1) * 100) : 0);
    const core = window.MDNMotion && window.MDNMotion.core;
    if (core) {
      core.onRead((y, vh, max) => show(percent(y, max)));
    } else {
      let frame = 0;
      const update = () => { frame = 0; show(percent(window.scrollY, document.documentElement.scrollHeight - window.innerHeight)); };
      window.addEventListener("scroll", () => { if (!frame) frame = window.requestAnimationFrame(update); }, { passive: true });
      update();
    }
  }

  /* ---------- 3. Faixa de clientes: só anda enquanto está na tela ---------- */
  const clients = document.querySelector(".clients");
  if (clients && "IntersectionObserver" in window) {
    new IntersectionObserver((entries) => {
      clients.dataset.offscreen = String(!entries[entries.length - 1].isIntersecting);
    }, { rootMargin: "20% 0px" }).observe(clients);
  }
})();
