/*
 * O que é comum a todas as páginas da MDN Solutions (JavaScript puro, sem dependências).
 *
 * 1. Header fica sólido ao rolar a página
 * 2. Link do menu da seção visível fica marcado como ativo
 * 3. Menu mobile (abrir/fechar, Esc, foco, trava de rolagem)
 * 4. Animação de entrada dos elementos com [data-reveal] (com plano B se o observador falhar)
 * 5. Ano atual no rodapé
 * 6. Botão de WhatsApp do celular: aparece depois da primeira tela e sai de onde a página já tem contato
 *
 * As cenas de rolagem, a inclinação pelo ponteiro e o hero 3D ficam em js/motion/.
 */
(function () {
  "use strict";

  // as que não têm link no menu encerram a anterior: ninguém fica aceso à toa
  const SECTION_IDS = ["inicio", "projetos", "servicos", "demonstracoes", "como-funciona", "mdn-flow", "nfc", "sobre", "contato"];
  const DESKTOP_QUERY = "(min-width: 60em)"; // acima disso o menu mobile some
  const MAX_REVEAL_STAGGER = 4; // máximo de itens escalonados por vez

  const root = document.documentElement;
  const header = document.querySelector(".header");
  const menuButton = document.querySelector(".header__menu-button");
  const menuPanel = document.getElementById("menu-mobile");
  const main = document.getElementById("conteudo");
  const footer = document.querySelector(".footer");
  const hasObserver = "IntersectionObserver" in window;

  let menuOpen = false;
  let scrolled = false;

  // uma parte que falhe não impede as outras (menu, entradas, rodapé) de iniciar
  const safe = (name, fn) => {
    try {
      fn();
    } catch (error) {
      if (window.console) console.error("[MDN] Falha em " + name + ":", error);
    }
  };

  // matchMedia().addEventListener não existe no Safari 13 e anteriores: addListener faz o mesmo
  const listen = (query, handler) => {
    if (query.addEventListener) query.addEventListener("change", handler);
    else if (query.addListener) query.addListener(handler);
  };

  /* ---------- 1. Header sólido ---------- */
  function updateHeader() {
    header.dataset.solid = String(scrolled || menuOpen);
  }

  function updateScrolled() {
    const next = window.scrollY > 8;
    if (next === scrolled && header.dataset.solid) return;
    scrolled = next;
    updateHeader();
  }
  updateScrolled();

  /* ---------- 6. Botão de WhatsApp do celular ---------- */
  // Só aparece depois da abertura (ela já tem botões) e sai onde o pé da tela tem contato próprio ou controles na borda
  // ([data-sem-flutuante]): um botão por cima do outro era o que ele não podia fazer. Declarado antes de quem lê a rolagem.
  const float = document.querySelector(".wa-float");
  const busy = new Set();
  let pastFold = false;

  function paintFloat() {
    if (float) float.toggleAttribute("data-recolhido", !pastFold || busy.size > 0);
  }

  function updateFloat() {
    const next = window.scrollY > window.innerHeight * 0.5;
    if (next === pastFold) return;
    pastFold = next;
    paintFloat();
  }

  function initFloat() {
    if (!float) return;
    updateFloat();
    paintFloat();
    float.setAttribute("data-pronto", "");
    if (!hasObserver) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => { if (entry.isIntersecting) busy.add(entry.target); else busy.delete(entry.target); });
        paintFloat();
      },
      { rootMargin: "-86% 0px 0px 0px" }, // só a faixa de baixo da tela, onde o botão mora
    );
    document.querySelectorAll("[data-sem-flutuante]").forEach((el) => observer.observe(el));
  }

  /* ---------- 2. Link ativo no menu ---------- */
  const navLinks = document.querySelectorAll(".header__nav-link, .header__panel-link");

  function setActiveSection(id) {
    navLinks.forEach((link) => {
      const href = link.getAttribute("href");
      if (href.charAt(0) !== "#") return; // links para outras páginas: quem marca (aria-current="page") é o HTML
      if (href === "#" + id) {
        link.setAttribute("aria-current", "location");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }

  // Com o núcleo de movimento (js/motion/core.js) a posição das seções é medida só quando o layout muda; ler a
  // geometria a cada quadro obrigava o navegador a recalcular o estilo da página no meio da rolagem.
  // Com as cenas de rolagem as seções ficam altas e se sobrepõem (a próxima sobe por cima da
  // anterior), então a seção ativa é a última cuja borda de cima já passou do meio da tela.
  const inOrder = (a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1); // cada página tem a sua ordem
  const sections = SECTION_IDS.map((id) => document.getElementById(id)).filter(Boolean).sort(inOrder);
  let tops = [];
  let activeId = "";

  function measureSections() {
    const y = window.scrollY;
    // data-lead: trecho em que o palco já está preso, mas ainda coberto pela cena anterior (Projetos sob o hero)
    const lead = root.dataset.scenes === "pin" ? window.innerHeight : 0;
    tops = sections.map((section) => section.getBoundingClientRect().top + y + lead * (Number.parseFloat(section.dataset.lead) || 0));
  }

  function updateActiveSection(y, vh, max) {
    let index = 0;
    tops.forEach((top, i) => { if (top <= y + vh * 0.5) index = i; });
    // No fim da página, marca a última seção (ela pode ser curta demais)
    if (y >= max - 4) index = sections.length - 1;
    const current = sections[index];
    if (current && current.id !== activeId) {
      activeId = current.id;
      setActiveSection(activeId);
    }
  }

  const core = window.MDNMotion && window.MDNMotion.core;
  if (core) {
    core.onMeasure(measureSections);
    core.onRead((y, vh, max) => { updateScrolled(); updateFloat(); updateActiveSection(y, vh, max); });
  } else {
    // sem o núcleo: um ouvinte simples de rolagem, medindo no quadro
    let ticking = false;
    const update = () => {
      ticking = false;
      measureSections();
      updateScrolled();
      updateFloat();
      updateActiveSection(window.scrollY, window.innerHeight, root.scrollHeight - window.innerHeight);
    };
    const request = () => { if (!ticking) { ticking = true; window.requestAnimationFrame(update); } };
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    update();
  }

  /* ---------- 3. Menu mobile ---------- */
  function initMenu() {
    const firstMenuLink = menuPanel.querySelector("a");
    let previousOverflow = "";

    function onMenuKeydown(event) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuButton.focus();
      }
    }

    function setMenuOpen(open) {
      if (open === menuOpen) return;
      menuOpen = open;

      menuButton.setAttribute("aria-expanded", String(open));
      menuButton.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
      menuPanel.dataset.open = String(open);
      main.inert = open;
      footer.inert = open;

      if (open) {
        previousOverflow = root.style.overflow;
        root.style.overflow = "hidden";
        firstMenuLink.focus();
        document.addEventListener("keydown", onMenuKeydown);
      } else {
        root.style.overflow = previousOverflow;
        document.removeEventListener("keydown", onMenuKeydown);
      }

      updateHeader();
    }

    menuButton.addEventListener("click", () => setMenuOpen(!menuOpen));

    // Fecha o menu ao clicar em qualquer link do painel, na marca, no "pular para o conteúdo" ou num botão que o painel
    // ganhou depois (a rolagem automática, [data-fecha-menu])
    menuPanel.addEventListener("click", (event) => { if (event.target.closest("a, [data-fecha-menu]")) setMenuOpen(false); });
    document
      .querySelectorAll(".header__brand, .skip-link")
      .forEach((link) => link.addEventListener("click", () => setMenuOpen(false)));

    // Fecha o menu se a tela aumentar para o tamanho desktop
    listen(window.matchMedia(DESKTOP_QUERY), (event) => {
      if (event.matches) setMenuOpen(false);
    });
  }

  safe("menu", initMenu);
  safe("botão do WhatsApp", initFloat);

  /* ---------- 4. Animação de entrada ([data-reveal]) ---------- */
  // Só anima o que ainda está abaixo da dobra; o que já está visível aparece direto. O conteúdo nunca
  // depende da animação: o estado "hidden" só existe com observador funcionando e sem "reduzir movimento",
  // e qualquer falha (observador que não responde, erro) mostra tudo.
  function initReveal() {
    if (!hasObserver || !window.matchMedia("(prefers-reduced-motion: no-preference)").matches) return;

    // Com as cenas de rolagem fixas (data-scenes="pin") o que está dentro do palco é conduzido
    // pela rolagem (js/motion/scenes.js); a entrada única por observador ficaria brigando com ele.
    const pinnedScenes = root.dataset.scenes === "pin";
    const pending = Array.from(document.querySelectorAll("[data-reveal]")).filter(
      (el) =>
        el.getBoundingClientRect().top >= window.innerHeight &&
        !(pinnedScenes && el.closest("[data-pin]")),
    );
    if (!pending.length) return; // página sem entradas animadas: não há o que observar
    const stagger = getComputedStyle(root).getPropertyValue("--stagger").trim() || "90ms";
    let alive = false; // o observador respondeu pelo menos uma vez

    const showAll = () => {
      pending.forEach((el) => {
        if (el.dataset.revealState === "hidden") el.dataset.revealState = "shown";
      });
    };

    let revealObserver;
    try {
      revealObserver = new IntersectionObserver(
        (entries) => {
          alive = true;
          entries
            .filter((entry) => entry.isIntersecting)
            .forEach((entry, index) => {
              const el = entry.target;
              const step = Math.min(index, MAX_REVEAL_STAGGER);
              el.style.setProperty("--reveal-delay", `calc(${stagger} * ${step})`);
              el.dataset.revealState = "shown";
              revealObserver.unobserve(el);
            });
        },
        { rootMargin: "0px 0px -8% 0px" },
      );
    } catch (error) {
      if (window.console) console.warn("[MDN] IntersectionObserver indisponível; conteúdo mostrado sem entrada animada.", error);
      return;
    }

    pending.forEach((el) => {
      el.dataset.revealState = "hidden";
      revealObserver.observe(el);
    });

    // o observador sempre responde logo (mesmo sem nada visível); se não responder, mostra tudo
    window.setTimeout(() => {
      if (alive) return;
      revealObserver.disconnect();
      showAll();
      if (window.console) console.warn("[MDN] IntersectionObserver não respondeu; conteúdo mostrado sem entrada animada.");
    }, 2000);
  }

  safe("entradas", initReveal);

  /* ---------- 5. Ano no rodapé ---------- */
  document.querySelectorAll("[data-year]").forEach((el) => {
    el.textContent = new Date().getFullYear();
  });
})();
