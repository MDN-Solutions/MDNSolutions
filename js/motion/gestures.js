/*
 * Gestos nas cenas com estações (Projetos e Serviços), em telas largas com mouse ou trackpad.
 *
 *  1. Encaixe: se a rolagem para entre dois projetos, a página termina o caminho sozinha, no sentido em que a pessoa ia.
 *     Com o projeto já inteiro na tela nada acontece, e um novo gesto sempre vale mais que o encaixe.
 *  2. Arrastar o trilho com o mouse, ou deslizar para o lado no trackpad, passa de um projeto para outro.
 *  3. Setas ← e → com Projetos na tela.
 *
 * Baixado por assets/premium/funcoes.js só em telas largas com mouse. A rolagem é sempre a da página (o trilho não tem posição própria), então o endereço, o
 * Voltar e a navegação do trilho continuam valendo. Fora do modo "pin" (celular, movimento reduzido) nada disso roda.
 */
export function iniciar() {
  const core = window.MDNMotion && window.MDNMotion.core;
  if (!core) return;

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lenis = () => window.MDNLenis;
  const stationScenes = () => core.list.filter((s) => s.enabled && s.pinned && s.stations > 1);

  // onde a rolagem y está dentro de uma cena com estações: { s, raw } com raw de 0 a N-1, ou null fora da história
  function place(y) {
    for (const s of stationScenes()) {
      const q = (y - core.start(s)) / core.storyLength(s);
      if (q >= 0 && q <= 1) return { s, raw: clamp((q - s.rest) / (1 - s.rest), 0, 1) * (s.stations - 1) };
    }
    return null;
  }

  /* ---------- 1. Encaixe ---------- */
  let dir = 1;
  let timer = 0;
  function settle() {
    const l = lenis();
    if (!l || l.isStopped) return;
    if (Math.abs(l.velocity) > 0.6) { timer = window.setTimeout(settle, 60); return; } // ainda deslizando
    const at = place(window.scrollY);
    if (!at) return;
    const { s, raw } = at;
    const i = Math.floor(raw), f = raw - i;
    if (f <= s.hold || f >= 1 - s.hold) return; // já está inteiro na tela
    const t = (f - s.hold) / (1 - 2 * s.hold);
    const next = dir > 0 ? t > 0.22 : t > 0.78;
    // para no começo da pausa da estação, e não no meio: o menor caminho que mostra o projeto inteiro
    l.scrollTo(core.stationTop(s, next ? i + 1 - s.hold * 0.5 : i + s.hold * 0.5), { duration: 0.85, easing: (k) => 1 - Math.pow(1 - k, 3) });
  }

  window.addEventListener("wheel", (event) => {
    const d = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
    if (d) dir = Math.sign(d);
    window.clearTimeout(timer);
    timer = window.setTimeout(settle, 170); // depois do último sinal da roda (o trackpad ainda manda a inércia)
  }, { passive: true });

  /* ---------- Trilho de projetos ---------- */
  const stage = document.querySelector(".projects__stage");
  const scene = stage && core.list.find((s) => s.name === "projects");
  if (!scene) return;
  const panels = Array.from(stage.querySelectorAll("[data-rail-panel]"));
  const active = () => scene.enabled && scene.pinned;
  const current = () => clamp(Math.round(clamp((scene.cur.q - scene.rest) / (1 - scene.rest), 0, 1) * (panels.length - 1)), 0, panels.length - 1);
  const pxPerPanel = () => (core.storyLength(scene) * (1 - scene.rest)) / (panels.length - 1);

  function go(i) {
    const panel = panels[clamp(i, 0, panels.length - 1)];
    if (!core.goToPanel(panel, "smooth")) return;
    if (window.location.hash !== "#" + panel.id && panels.some((p) => "#" + p.id === window.location.hash)) window.history.replaceState(null, "", "#" + panel.id);
  }

  /* ---------- 2. Trackpad para o lado ---------- */
  stage.addEventListener("wheel", (event) => {
    const l = lenis();
    if (!active() || !l || l.isStopped || Math.abs(event.deltaX) <= Math.abs(event.deltaY) * 1.2) return;
    if (event.cancelable) event.preventDefault();
    l.scrollTo(l.targetScroll + event.deltaX * 1.3, { lerp: 0.12, programmatic: false });
    core.request();
  }, { passive: false });

  /* ---------- 2. Arrastar com o mouse ---------- */
  let drag = null;
  let dragged = false;
  stage.addEventListener("pointerdown", (event) => {
    dragged = false;
    if (!active() || event.pointerType !== "mouse" || event.button !== 0 || !event.target.closest(".rail")) return;
    if (event.target.closest("a, button:not(.case__open), .case__text, .spec")) return; // texto continua selecionável
    drag = { x: event.clientX, y: window.scrollY, from: current(), id: event.pointerId, at: event.timeStamp, on: false };
  });
  window.addEventListener("pointermove", (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    if (!(event.buttons & 1)) { drop(event); return; } // soltou fora da janela
    const dx = event.clientX - drag.x;
    if (!drag.on) {
      if (Math.abs(dx) < 8) return;
      drag.on = dragged = true;
      stage.classList.add("is-dragging");
      if (lenis()) lenis().stop();
      drag.y = window.scrollY;
    }
    // arrastar meia largura do painel passa um projeto
    const top = drag.y - (dx / (stage.clientWidth * 0.5)) * pxPerPanel();
    window.scrollTo({ top: clamp(top, core.stationTop(scene, 0), core.stationTop(scene, panels.length - 1)), behavior: "instant" });
  }, { passive: true });
  const drop = (event) => {
    if (!drag || (event.pointerId !== undefined && event.pointerId !== drag.id)) return;
    const { on, x, from, at } = drag;
    drag = null;
    if (!on) return;
    stage.classList.remove("is-dragging");
    if (lenis()) lenis().start();
    if (event.type === "pointercancel") { go(current()); return; }
    const dx = event.clientX - x;
    const quick = Math.abs(dx) > 40 && event.timeStamp - at < 350; // um empurrão rápido basta
    go(quick || Math.abs(dx) > stage.clientWidth * 0.12 ? (current() === from ? from - Math.sign(dx) : current()) : from);
  };
  window.addEventListener("pointerup", drop);
  window.addEventListener("pointercancel", drop);
  stage.addEventListener("dragstart", (event) => { if (active()) event.preventDefault(); });
  // soltar depois de arrastar não é um clique na captura
  stage.addEventListener("click", (event) => { if (dragged) { dragged = false; event.preventDefault(); event.stopPropagation(); } }, true);

  /* ---------- 3. Teclado ---------- */
  document.addEventListener("keydown", (event) => {
    if ((event.key !== "ArrowRight" && event.key !== "ArrowLeft") || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (!active() || event.target.closest("input, select, textarea, dialog, [contenteditable], .tour")) return;
    const y = window.scrollY, first = core.start(scene), last = first + core.storyLength(scene);
    if (y < first - 4 || y > last + 4) return;
    event.preventDefault();
    go(current() + (event.key === "ArrowRight" ? 1 : -1));
  });
}
