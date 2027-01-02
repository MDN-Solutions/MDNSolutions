/*
 * Movimento "premium" da MDN Solutions (página inicial e catálogo).
 * Precisa de /assets/vendor/gsap.min.js, SplitText.min.js e lenis.min.js carregados antes (defer, nesta ordem).
 *
 *  1. Rolagem suave (Lenis), conversando com o motor de cenas (que só lê window.scrollY) e com a
 *     rolagem automática (window.MDNLenis).
 *  2. Âncoras suaves que atualizam o endereço; o link "Pular para o conteúdo" continua nativo.
 *  3. Cursor que segue o mouse e botões magnéticos (só mouse). O rótulo vem do HTML: data-cursor="Explorar" no que abre algo.
 *  4. Luz: um brilho acompanha o ponteiro dentro dos cartões [data-spotlight], e a cena da abertura ([data-olhar]) muda de ângulo.
 *  5. Títulos revelados linha a linha ao entrar na tela.
 * O hero 3D da página inicial fica em js/motion/hero.js; a troca de página e as entradas por rolagem, em js/main.js.
 * Com "reduzir movimento" nada disso roda e o site fica como antes (só a conferência da chegada por âncora continua).
 */
(function () {
  "use strict";

  // Chegada por um endereço com âncora (/#contato): se uma fonte ou imagem muda a altura de algo com a página já a caminho,
  // o navegador para no lugar antigo. No fim do caminho confere e acerta, desde que a pessoa ainda não tenha mexido.
  (function conferirChegada() {
    const visita = performance.getEntriesByType ? performance.getEntriesByType("navigation")[0] : null;
    let alvo = null;
    try { alvo = location.hash.length > 1 ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null; } catch (e) { /* endereço malformado */ }
    // os projetos do trilho têm posição própria (js/motion/core.js); recarregar e voltar mantêm a rolagem que a pessoa deixou
    if (!alvo || alvo.hasAttribute("data-rail-panel") || (visita && visita.type !== "navigate")) return;
    const gestos = ["wheel", "touchstart", "keydown", "pointerdown"];
    let espera = 0, quadro = 0;
    // só com a página parada de verdade (quatro quadros no mesmo lugar): acertar no meio do caminho somaria os dois movimentos
    const parou = (y, n) => { quadro = window.requestAnimationFrame(() => { if (window.scrollY !== y) adiar(); else if (n) parou(y, n - 1); else conferir(); }); };
    const adiar = () => {
      window.clearTimeout(espera);
      window.cancelAnimationFrame(quadro);
      espera = window.setTimeout(() => parou(window.scrollY, 4), 220);
    };
    const largar = () => {
      window.clearTimeout(espera);
      window.cancelAnimationFrame(quadro);
      window.removeEventListener("scroll", adiar);
      window.removeEventListener("load", adiar);
      gestos.forEach((g) => window.removeEventListener(g, largar, true));
    };
    function conferir() {
      largar();
      const antes = window.scrollY;
      alvo.scrollIntoView({ behavior: "instant", block: "start" });
      if (Math.abs(window.scrollY - antes) < 3) window.scrollTo({ top: antes, behavior: "instant" });
    }
    gestos.forEach((g) => window.addEventListener(g, largar, { passive: true, capture: true }));
    window.addEventListener("scroll", adiar, { passive: true });
    window.addEventListener("load", adiar);
  })();

  const root = document.documentElement;
  const reduzir = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (reduzir.matches || !window.gsap) return;
  const gsap = window.gsap;
  const mouse = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  // 1. Rolagem suave
  // Na página inicial ela roda dentro do laço único do núcleo (js/motion/core.js): anda no mesmo quadro das cenas e
  // para por completo em repouso. No toque a rolagem fica nativa. No catálogo, que não tem núcleo, segue com o laço próprio.
  const nucleo = window.MDNMotion && window.MDNMotion.core;
  let lenis = null;
  if (window.Lenis && (!nucleo || mouse)) {
    lenis = new window.Lenis({
      autoRaf: !nucleo, lerp: 0.12, wheelMultiplier: 1,
      // caixa de texto cheia e tudo o que tem rolagem própria: a roda rola o que está embaixo do ponteiro, não a página
      prevent: (no) => no.matches("textarea") ? no.scrollHeight > no.clientHeight + 1 : no.matches("[data-rolagem-propria], dialog")
    });
    window.MDNLenis = lenis;
    if (nucleo) {
      let andando = false;
      nucleo.setScroller((agora) => {
        if (!andando) lenis.time = agora - 16.7; // depois do repouso, o primeiro passo é de um quadro só
        lenis.raf(agora);
        andando = lenis.isScrolling === "smooth";
        return andando;
      }, () => { lenis.destroy(); lenis = null; window.MDNLenis = null; }, (topo) => {
        lenis.scrollTo(topo, { duration: Math.min(1.8, 0.85 + Math.abs(topo - window.scrollY) / window.innerHeight * 0.22), force: true });
        nucleo.request();
      });
      lenis.on("virtual-scroll", nucleo.request);
    }
  }

  // 2. Âncoras: rolagem suave, endereço atualizado e foco no destino para quem usa teclado
  document.addEventListener("click", (event) => {
    if (!lenis || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest("a[href^='#']:not([data-orcamento])"); // o do orçamento abre as etapas (funcoes.js)
    if (!link || link.matches(".skip-link, .skip-link *")) return;
    const id = decodeURIComponent(link.getAttribute("href").slice(1));
    const alvo = id ? document.getElementById(id) : document.body;
    if (!alvo) return;
    event.preventDefault();
    // o destino é o mesmo da âncora nativa (respeita scroll-padding, scroll-margin e as cenas presas)
    const medir = () => {
      const antes = window.scrollY;
      if (id) alvo.scrollIntoView({ behavior: "instant", block: "start" });
      const topo = id ? window.scrollY : 0;
      window.scrollTo({ top: antes, behavior: "instant" });
      return topo;
    };
    // ao chegar, o título do destino acusa: com a tela andando sozinha, é fácil perder de vista onde se parou
    const acusar = () => {
      const titulo = alvo.querySelector(".area__head, .section-head, .nfc__head, .flow__copy");
      if (!titulo || titulo.closest("[data-pin]")) return; // nas cenas fixas da inicial o título já tem a entrada dele
      titulo.setAttribute("data-destaque", "");
      window.setTimeout(() => titulo.removeAttribute("data-destaque"), 1400);
    };
    const topo = medir();
    lenis.scrollTo(topo, {
      duration: 1.15, force: true,
      // se algo mudou de altura no caminho (imagem, aviso), termina no lugar certo
      onComplete: () => { const agora = medir(); acusar(); if (Math.abs(agora - topo) > 4 && Math.abs(window.scrollY - topo) < 4) lenis.scrollTo(agora, { duration: 0.45, force: true }); }
    });
    if (nucleo) nucleo.request();
    if (location.hash !== "#" + id) history.pushState(null, "", id ? "#" + id : location.pathname);
  });

  // 3. Cursor e botões magnéticos
  if (mouse) {
    const cursor = document.createElement("div");
    cursor.className = "cursor";
    cursor.setAttribute("aria-hidden", "true");
    cursor.innerHTML = '<span class="cursor__label"></span>';
    document.body.appendChild(cursor);
    const rotulo = cursor.firstChild;
    const irX = gsap.quickTo(cursor, "x", { duration: 0.45, ease: "power3" });
    const irY = gsap.quickTo(cursor, "y", { duration: 0.45, ease: "power3" });
    let x = -1, y = -1, visto = 0, depois = 0;
    // rótulo só onde o clique abre alguma coisa (data-cursor); nos outros links e botões, só o anel maior
    const avaliar = (alvo) => {
      const sobre = alvo && alvo.closest ? alvo : null;
      const ver = sobre && sobre.closest("[data-cursor]");
      cursor.classList.toggle("is-view", !!ver);
      cursor.classList.toggle("is-link", !ver && !!(sobre && sobre.closest("a, button, select, summary, label")));
      if (ver) rotulo.textContent = ver.getAttribute("data-cursor");
    };
    window.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      if (x < 0) gsap.set(cursor, { x: e.clientX, y: e.clientY }); // a primeira vez nasce no ponteiro, sem atravessar a tela
      x = e.clientX; y = e.clientY;
      cursor.classList.add("is-on");
      irX(x); irY(y);
      avaliar(e.target);
    }, { passive: true });
    // a página anda embaixo do mouse parado: sem conferir de novo, o rótulo ficava preso em cima de outro conteúdo.
    // Durante a rolagem só confere se há rótulo para tirar (perguntar o que está sob o ponteiro obriga a medir a página).
    const reavaliar = () => { visto = performance.now(); if (x >= 0) avaliar(document.elementFromPoint(x, y)); };
    window.addEventListener("scroll", () => {
      window.clearTimeout(depois);
      depois = window.setTimeout(reavaliar, 140);
      if (cursor.classList.contains("is-view") && performance.now() - visto > 140) reavaliar();
    }, { passive: true });
    document.addEventListener("mdn:modal", () => window.setTimeout(reavaliar, 60));
    document.addEventListener("pointerdown", () => cursor.classList.add("is-down"));
    document.addEventListener("pointerup", () => cursor.classList.remove("is-down"));
    document.documentElement.addEventListener("pointerleave", () => { x = -1; cursor.classList.remove("is-on"); });

    document.querySelectorAll(".button--primary, .button--secondary, .button--action").forEach((botao) => {
      if (botao.closest(".header__panel")) return;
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

    // 4. Luz. Um ouvinte só para todos os cartões; a posição é escrita uma vez por quadro, e a caixa do cartão só é medida de novo
    // quando ele muda ou a página rola.
    document.querySelectorAll('[data-spotlight="luz"]').forEach((cartao) => {
      const luz = document.createElement("span");
      luz.className = "luz";
      luz.setAttribute("aria-hidden", "true");
      cartao.prepend(luz);
    });
    let aceso = null, caixa = null, passo = 0, lx = 0, ly = 0;
    const iluminar = () => {
      passo = 0;
      if (!aceso) return;
      caixa = caixa || aceso.getBoundingClientRect();
      aceso.style.setProperty("--mx", `${Math.round(lx - caixa.left)}px`);
      aceso.style.setProperty("--my", `${Math.round(ly - caixa.top)}px`);
    };
    document.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      const cartao = e.target.closest ? e.target.closest("[data-spotlight]") : null;
      if (cartao !== aceso) { aceso = cartao; caixa = null; }
      lx = e.clientX; ly = e.clientY;
      if (aceso && !passo) passo = window.requestAnimationFrame(iluminar);
    }, { passive: true });
    window.addEventListener("scroll", () => { caixa = null; }, { passive: true });

    // a cena muda de ângulo com o ponteiro, e o brilho das esferas vira para ele (catalogo.css)
    document.querySelectorAll("[data-olhar]").forEach((cena) => {
      const olharX = gsap.quickTo(cena, "--olhar-x", { duration: 1.1, ease: "power3" });
      const olharY = gsap.quickTo(cena, "--olhar-y", { duration: 1.1, ease: "power3" });
      const palco = cena.parentElement;
      palco.addEventListener("pointermove", (e) => {
        if (e.pointerType !== "mouse") return;
        olharX((e.clientX / window.innerWidth) * 2 - 1);
        olharY((e.clientY / window.innerHeight) * 2 - 1);
      }, { passive: true });
      palco.addEventListener("pointerleave", () => { olharX(0); olharY(0); });
    });
  }

  // 5. Títulos que sobem linha a linha
  if (window.SplitText) {
    gsap.registerPlugin(window.SplitText);
    const titulos = Array.from(document.querySelectorAll(".section-title:not([data-reveal]), .section-head__title, .nfc__title, .flow__title, .quote__title, .contact__title")).filter((t) => !t.querySelector(".w")); // .w: já dividido pela cena da inicial
    // Títulos que a rolagem pulou (de baixo da tela direto para cima dela, sem passar pela área visível)
    // não geram aviso do IntersectionObserver: um único ouvinte de rolagem os põe no lugar e depois se desliga.
    const pendentes = new Map();
    let quadro = 0;
    const conferirPulados = () => {
      quadro = 0;
      pendentes.forEach((concluir, titulo) => { if (titulo.getBoundingClientRect().bottom < 0) { concluir(); pendentes.delete(titulo); } });
      if (!pendentes.size) parar();
    };
    // com o núcleo de movimento (página inicial) a leitura entra no laço dele, antes das escritas do quadro
    const aoRolar = () => { if (!quadro) quadro = requestAnimationFrame(conferirPulados); };
    const parar = nucleo ? nucleo.onRead(conferirPulados) : () => window.removeEventListener("scroll", aoRolar);
    if (!nucleo) window.addEventListener("scroll", aoRolar, { passive: true });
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
          if (reduzir.matches) return null; // a opção foi ligada antes de a fonte chegar: as linhas já nascem no lugar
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
    // ligou "reduzir movimento" com a página aberta: os títulos que ainda esperavam vão para o lugar
    reduzir.addEventListener("change", () => { if (reduzir.matches) { pendentes.forEach((concluir) => concluir()); pendentes.clear(); parar(); } });
  }
})();
