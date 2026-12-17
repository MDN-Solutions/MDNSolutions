/*
 * Movimento "premium" da MDN Solutions (página inicial e catálogo).
 * Precisa de /assets/vendor/gsap.min.js, SplitText.min.js e lenis.min.js carregados antes (defer, nesta ordem).
 *
 *  1. Rolagem suave (Lenis), conversando com o motor de cenas (que só lê window.scrollY) e com a
 *     rolagem automática (window.MDNLenis).
 *  2. Âncoras suaves que atualizam o endereço; o link "Pular para o conteúdo" continua nativo.
 *  3. Cortina na ida e volta entre a página inicial e o catálogo (a volta é CSS: classe curtain-in no <head>).
 *  4. Cursor que segue o mouse e botões magnéticos (só mouse).
 *  5. Títulos revelados linha a linha ao entrar na tela.
 *  6. Hero 3D com o monograma MDN (só computador com WebGL; carrega depois de tudo).
 * Com "reduzir movimento" nada disso roda e o site fica como antes.
 */
(function () {
  "use strict";

  const root = document.documentElement;
  const reduzir = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (reduzir.matches || !window.gsap) return;
  const gsap = window.gsap;
  const mouse = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const largo = window.matchMedia("(min-width: 60em) and (min-height: 36em)").matches;

  // 1. Rolagem suave
  let lenis = null;
  if (window.Lenis) {
    lenis = new window.Lenis({ autoRaf: true, lerp: 0.12, wheelMultiplier: 1 });
    window.MDNLenis = lenis;
  }

  // 2. Âncoras: rolagem suave, endereço atualizado e foco no destino para quem usa teclado
  document.addEventListener("click", (event) => {
    if (!lenis || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest("a[href^='#']");
    if (!link || link.matches(".skip-link, .skip-link *")) return;
    const id = decodeURIComponent(link.getAttribute("href").slice(1));
    const alvo = id ? document.getElementById(id) : document.body;
    if (!alvo) return;
    event.preventDefault();
    // o destino é o mesmo da âncora nativa (respeita scroll-padding, scroll-margin e as cenas presas)
    const antes = window.scrollY;
    if (id) alvo.scrollIntoView({ behavior: "instant", block: "start" });
    const topo = id ? window.scrollY : 0;
    window.scrollTo({ top: antes, behavior: "instant" });
    lenis.scrollTo(topo, { duration: 1.15, force: true });
    if (location.hash !== "#" + id) history.pushState(null, "", id ? "#" + id : location.pathname);
  });

  // 3. Cortina: cobre a tela antes de trocar entre a página inicial e o catálogo
  const cortina = document.querySelector(".curtain");
  const pagina = (caminho) => caminho.replace(/\/index\.html$/, "/").replace(/\/?$/, "/");
  document.addEventListener("click", (event) => {
    if (!cortina || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest("a[href]");
    if (!link || link.target || link.hasAttribute("download")) return;
    const destino = new URL(link.href, location.href);
    if (destino.origin !== location.origin || pagina(destino.pathname) === pagina(location.pathname)) return;
    event.preventDefault();
    root.classList.remove("curtain-in");
    root.classList.add("curtain-out");
    const ir = () => { window.location.href = destino.href; };
    const reserva = window.setTimeout(ir, 900);
    gsap.fromTo(cortina, { y: 0, yPercent: 100 }, { y: 0, yPercent: 0, duration: 0.55, ease: "expo.inOut", onComplete: () => { window.clearTimeout(reserva); ir(); } });
  });
  window.addEventListener("pageshow", (event) => {
    if (!event.persisted || !cortina) return; // voltar pelo histórico (bfcache): tira a cortina
    root.classList.remove("curtain-out", "curtain-in");
    gsap.set(cortina, { clearProps: "transform" });
  });

  // 4. Cursor e botões magnéticos
  if (mouse) {
    const cursor = document.createElement("div");
    cursor.className = "cursor";
    cursor.setAttribute("aria-hidden", "true");
    cursor.innerHTML = '<span class="cursor__label"></span>';
    document.body.appendChild(cursor);
    const rotulo = cursor.firstChild;
    const irX = gsap.quickTo(cursor, "x", { duration: 0.45, ease: "power3" });
    const irY = gsap.quickTo(cursor, "y", { duration: 0.45, ease: "power3" });
    const verProjeto = ".case__link, .case__media, .project a[target='_blank'], .project__media";
    window.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      cursor.classList.add("is-on");
      irX(e.clientX); irY(e.clientY);
      const sobre = e.target.closest ? e.target : null;
      const ver = sobre && sobre.closest(verProjeto);
      cursor.classList.toggle("is-view", !!ver);
      cursor.classList.toggle("is-link", !ver && !!(sobre && sobre.closest("a, button, select, summary, label")));
      if (ver) rotulo.textContent = "Abrir";
    }, { passive: true });
    document.addEventListener("pointerdown", () => cursor.classList.add("is-down"));
    document.addEventListener("pointerup", () => cursor.classList.remove("is-down"));
    document.documentElement.addEventListener("pointerleave", () => cursor.classList.remove("is-on"));

    document.querySelectorAll(".button--primary, .button--secondary, .button--ghost, .header__cta, .site-nav__cta").forEach((botao) => {
      if (botao.closest(".header__panel, .site-nav")) { if (!botao.matches(".header__cta, .site-nav__cta")) return; }
      botao.setAttribute("data-magnetic", "");
      const mx = gsap.quickTo(botao, "--mag-x", { duration: 0.5, ease: "power3" });
      const my = gsap.quickTo(botao, "--mag-y", { duration: 0.5, ease: "power3" });
      botao.addEventListener("pointermove", (e) => {
        if (e.pointerType !== "mouse") return;
        const r = botao.getBoundingClientRect();
        mx((e.clientX - (r.left + r.width / 2)) * 0.28);
        my((e.clientY - (r.top + r.height / 2)) * 0.36);
      });
      botao.addEventListener("pointerleave", () => {
        gsap.to(botao, { "--mag-x": 0, "--mag-y": 0, duration: 0.8, ease: "elastic.out(1, 0.45)" });
      });
    });
  }

  // 5. Títulos que sobem linha a linha
  if (window.SplitText) {
    gsap.registerPlugin(window.SplitText);
    const titulos = document.querySelectorAll(".hero__title, .section-title:not([data-reveal]), .section-head__title, .nfc__title, .flow__title, .quote__title, .contact__title:not(:has(.w))");
    // Títulos que a rolagem pulou (de baixo da tela direto para cima dela, sem passar pela área visível)
    // não geram aviso do IntersectionObserver: um único ouvinte de rolagem os põe no lugar e depois se desliga.
    const pendentes = new Map();
    let quadro = 0;
    const conferirPulados = () => {
      quadro = 0;
      pendentes.forEach((concluir, titulo) => { if (titulo.getBoundingClientRect().bottom < 0) { concluir(); pendentes.delete(titulo); } });
      if (!pendentes.size) window.removeEventListener("scroll", aoRolar);
    };
    const aoRolar = () => { if (!quadro) quadro = requestAnimationFrame(conferirPulados); };
    window.addEventListener("scroll", aoRolar, { passive: true });
    titulos.forEach((titulo) => {
      if (titulo.closest("[data-enter]") || titulo.hasAttribute("data-enter")) return;
      let animacao = null;
      let visto = false;
      window.SplitText.create(titulo, {
        type: "lines",
        mask: "lines",
        linesClass: "split-line",
        autoSplit: true,
        aria: "auto",
        onSplit(self) {
          animacao = gsap.from(self.lines, { yPercent: 108, duration: 0.95, ease: "expo.out", stagger: 0.09, paused: !visto });
          return animacao;
        }
      });
      const observador = new IntersectionObserver((entradas) => {
        if (!entradas.some((e) => e.isIntersecting)) return;
        visto = true;
        pendentes.delete(titulo);
        if (animacao) animacao.play();
        observador.disconnect();
      }, { rootMargin: "0px 0px -12% 0px" });
      observador.observe(titulo);
      // pulado pela rolagem: ninguém o viu entrar, então fica no lugar sem animação
      pendentes.set(titulo, () => { visto = true; if (animacao) animacao.progress(1); observador.disconnect(); });
    });
  }

  // 6. Hero 3D: monograma MDN em three.js (só telas largas, mouse e WebGL; depois do carregamento).
  // Continua disponível como alternativa ao monograma feito de fibras (assets/fibras/): entra quando
  // <html data-monograma="3d"> ou com ?monograma=3d no endereço.
  const pedidoMonograma = new URLSearchParams(window.location.search).get("monograma");
  const monograma3d = (pedidoMonograma || root.dataset.monograma || "fibras") === "3d";
  const arte = monograma3d ? document.querySelector(".hero__art") : null;
  const economia = navigator.connection && navigator.connection.saveData;
  const temWebGL = () => { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch { return false; } };
  if (arte && largo && mouse && !economia && root.hasAttribute("data-scenes") && temWebGL()) {
    const carregar = () => {
      const palco = document.createElement("div");
      palco.className = "hero3d";
      palco.setAttribute("aria-hidden", "true");
      arte.appendChild(palco);
      import("/js/hero3d.min.js")
        .then((m) => {
          const hero = m.iniciar(palco, { aoPronto: () => arte.closest(".hero").classList.add("hero--3d") });
          if (!hero) palco.remove();
          reduzir.addEventListener("change", () => { if (reduzir.matches && hero) { hero.destruir(); arte.closest(".hero").classList.remove("hero--3d"); } });
        })
        .catch(() => palco.remove());
    };
    const depois = () => ("requestIdleCallback" in window ? window.requestIdleCallback(carregar, { timeout: 2500 }) : window.setTimeout(carregar, 600));
    if (document.readyState === "complete") depois(); else window.addEventListener("load", depois, { once: true });
  }
})();
