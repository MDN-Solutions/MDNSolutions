/*
 * O que é comum a todas as páginas da MDN Solutions (JavaScript puro, sem dependências).
 *
 * 1. Header fica sólido ao rolar a página
 * 2. Link do menu da seção visível fica marcado como ativo
 * 3. Menu mobile (abrir/fechar, Esc, foco, trava de rolagem)
 * 4. Animação de entrada dos elementos com [data-reveal] (com plano B se o observador falhar)
 * 5. Ano atual no rodapé
 * 6. Botão de WhatsApp do celular: aparece depois da primeira tela e sai de onde a página já tem contato
 * 7. Troca de página: a cortina, ou a transição do próprio navegador
 *
 * As cenas de rolagem, a inclinação pelo ponteiro e o hero 3D ficam em js/motion/.
 */
(function () {
  "use strict";

  // as que não têm link no menu encerram a anterior: ninguém fica aceso à toa
  const SECTION_IDS = ["inicio", "projetos", "servicos", "demonstracoes", "como-funciona", "mdn-flow", "nfc", "sobre", "contato"];
  const DESKTOP_QUERY = "(min-width: 60em)"; // acima disso o menu mobile some
  const MAX_REVEAL_STAGGER = 7; // espera máxima, em passos: o último de uma lista longa não fica para trás
  const RUSH_SPEED = 2; // px por milissegundo: acima disso a pessoa está procurando um lugar na página, não lendo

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
  // O efeito de cada tipo está em assets/shared/movimento.css; aqui só se decide a hora. Anima o que ainda está abaixo da dobra;
  // o que já está visível aparece direto. O conteúdo nunca depende da animação: o estado "hidden" só existe com observador
  // funcionando e sem "reduzir movimento", e qualquer falha (observador que não responde, erro) mostra tudo.
  // data-reveal-filhos="tipo" numa lista vale por escrever data-reveal="tipo" em cada filho dela.
  function initReveal() {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!hasObserver || calm.matches) return;

    // Com as cenas de rolagem fixas (data-scenes="pin") o que está dentro do palco é conduzido
    // pela rolagem (js/motion/scenes.js); a entrada única por observador ficaria brigando com ele.
    const pinnedScenes = root.dataset.scenes === "pin";
    document.querySelectorAll("[data-reveal-filhos]").forEach((list) => {
      Array.from(list.children).forEach((child) => child.setAttribute("data-reveal", list.dataset.revealFilhos));
    });
    document.querySelectorAll("[data-reveal='itens']").forEach((list) => Array.from(list.children).forEach((child) => child.setAttribute("data-item", "")));
    const pending = new Set(Array.from(document.querySelectorAll("[data-reveal]")).filter(
      (el) =>
        el.getBoundingClientRect().top >= window.innerHeight &&
        !(pinnedScenes && el.closest("[data-pin]")),
    ));
    if (!pending.size) return; // página sem entradas animadas: não há o que observar
    let alive = false; // o observador respondeu pelo menos uma vez
    let revealObserver;

    // Descida correndo (arrasto forte no celular, barra puxada): com tudo ainda entrando, a tela ficava meio apagada justo para quem
    // procura algo. Depois de uma tela inteira nessa pressa, o que chega já está no lugar; ao desacelerar, as entradas voltam.
    const pace = { y: window.scrollY, time: 0, speed: 0, run: 0 };
    const measurePace = () => {
      const now = performance.now(), gap = now - pace.time, step = Math.abs(window.scrollY - pace.y);
      pace.speed = gap > 120 ? 0 : pace.speed + (step / Math.max(gap, 8) - pace.speed) * 0.4; // um salto isolado (atalho, tecla) não é pressa
      pace.run = pace.speed > RUSH_SPEED ? pace.run + step : 0;
      pace.y = window.scrollY;
      pace.time = now;
    };

    const settled = (el) => {
      pending.delete(el);
      revealObserver.unobserve(el);
      if (pending.size) return;
      revealObserver.disconnect(); // tudo entrou: nada mais a vigiar
      window.removeEventListener("scroll", measurePace);
    };
    const show = (el, step) => {
      if (step) el.style.setProperty("--reveal-delay", `calc(var(--mdn-stagger) * ${step})`);
      el.dataset.revealState = "shown";
      settled(el);
    };
    const place = (el) => {
      const entering = el.dataset.revealState === "shown";
      el.removeAttribute("data-reveal-state"); // sem estado não há entrada: o bloco fica como o CSS dele manda
      if (entering && el.getAnimations) el.getAnimations().forEach((move) => { if (move.transitionProperty) move.finish(); }); // a transição que já corria iria até o fim
      settled(el);
    };
    const showAll = () => pending.forEach((el) => show(el, 0));

    try {
      revealObserver = new IntersectionObserver(
        (entries) => {
          alive = true;
          // a fila é de cada lista: quem pula para o meio da página traz vários blocos de uma vez, e com uma fila só para todos
          // as linhas da lista chegavam ao limite e entravam juntas. Cada bloco começa um passo depois do anterior.
          const rows = new Map(), rushed = pace.run > window.innerHeight;
          entries.filter((entry) => entry.isIntersecting).forEach(({ target }) => {
            if (rushed) return place(target);
            const row = rows.get(target.parentElement) || { start: Math.min(rows.size, 2), size: 0 };
            rows.set(target.parentElement, row);
            show(target, Math.min(row.start + row.size, MAX_REVEAL_STAGGER));
            row.size += 1;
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
    window.addEventListener("scroll", measurePace, { passive: true });
    listen(calm, () => { if (calm.matches) showAll(); }); // ligou "reduzir movimento" com a página aberta
    // quem anda de Tab em Tab não espera entrada: sem isto o bloco aparecia com o foco, sumia e entrava de novo.
    // Só o foco do teclado: apertar com o mouse também dá foco, e o bloco pularia de baixo do ponteiro
    document.addEventListener("focusin", (event) => {
      let byKeyboard = true;
      try { byKeyboard = event.target.matches(":focus-visible"); } catch (error) { /* navegador sem :focus-visible */ }
      let block = byKeyboard && event.target.closest("[data-reveal-state]");
      while (block) {
        place(block);
        block = block.parentElement && block.parentElement.closest("[data-reveal-state]");
      }
    });
    // no fim da página não há mais o que rolar: o que ficou nos últimos 8% da tela, que o observador de cima ignora, aparece
    if (footer) {
      const end = new IntersectionObserver((entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        pending.forEach((el) => { if (el.getBoundingClientRect().top < window.innerHeight) show(el, 0); });
        if (!pending.size) end.disconnect();
      });
      end.observe(footer.lastElementChild);
    }

    // o observador sempre responde logo (mesmo sem nada visível); se não responder, mostra tudo
    window.setTimeout(() => {
      if (alive) return;
      showAll();
      if (window.console) console.warn("[MDN] IntersectionObserver não respondeu; conteúdo mostrado sem entrada animada.");
    }, 2000);
  }

  safe("entradas", initReveal);

  // Entre apertar e soltar, nada anda: um link que ainda estava subindo saía de baixo do ponteiro, e o clique se perdia.
  // Enquanto o botão (ou o dedo) está apertado, as entradas que carregam o alvo esperam; ao soltar, terminam.
  function holdWhilePressed() {
    const blocks = "[data-reveal], [data-item], [data-enter]";
    document.addEventListener("pointerdown", (event) => {
      const held = [];
      let block = event.target.closest && event.target.closest(blocks);
      while (block) {
        if (block.getAnimations) {
          block.getAnimations().forEach((move) => {
            if (move.playState !== "running") return;
            const now = move.currentTime;
            move.pause();
            move.currentTime = now; // sem isto a pausa só vale no quadro seguinte, e um cartão ainda anda uns 5 px
            held.push(move);
          });
        }
        block = block.parentElement && block.parentElement.closest(blocks);
      }
      if (!held.length) return;
      const ends = ["pointerup", "pointercancel"];
      const release = () => {
        ends.forEach((type) => window.removeEventListener(type, release, true));
        held.forEach((move) => { if (move.playState === "paused") move.play(); });
      };
      ends.forEach((type) => window.addEventListener(type, release, true));
    }, true);
  }

  safe("clique durante a entrada", holdWhilePressed);

  /* ---------- 5. Ano no rodapé ---------- */
  document.querySelectorAll("[data-year]").forEach((el) => {
    el.textContent = new Date().getFullYear();
  });

  /* ---------- 7. Troca de página ---------- */
  // O clique tem resposta na hora (assets/shared/movimento.css). Onde o navegador anima a troca (classe troca-nativa, posta no <head>), é
  // um fio de luz, e a navegação sai no mesmo instante; a cortina só sobe se a resposta demorar, e a página seguinte recebe a altura em
  // que ela estava, para continuar dali. Nos outros, a cortina cobre a tela e então se navega.
  // Vale para página do site. Arquivo (o contato .vcf, um PDF) fica de fora: a página não troca, e a cortina ficava presa por cima.
  function initPageChange() {
    const curtain = document.querySelector(".curtain");
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!curtain) return;
    const clean = (path) => path.replace(/\/index\.html$/, "/").replace(/\/?$/, "/");
    const isPage = (path) => !/\.[a-z0-9]+$/i.test(path) || /\.html$/i.test(path);
    const open = () => root.classList.remove("curtain-out", "curtain-in");

    document.addEventListener("click", (event) => {
      if (calm.matches || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target.closest && event.target.closest("a[href]:not([data-orcamento])"); // as etapas do orçamento abrem na própria página
      if (!link || link.target || link.hasAttribute("download")) return;
      const to = new URL(link.href, window.location.href);
      if (to.origin !== window.location.origin || !isPage(to.pathname) || clean(to.pathname) === clean(window.location.pathname)) return;
      root.classList.remove("curtain-in");
      root.classList.add("curtain-out");
      window.setTimeout(open, 12000); // a página não trocou (pedido cancelado, rede que caiu): devolve a tela
      if (root.classList.contains("troca-nativa")) return;
      event.preventDefault();
      window.setTimeout(() => { window.location.href = to.href; }, 500); // o tempo de mdn-cortina-cobre
    });

    window.addEventListener("pageswap", () => {
      if (!root.classList.contains("curtain-out")) return;
      const height = curtain.getBoundingClientRect();
      try { window.sessionStorage.setItem("mdn-cortina", String(Math.min(1, Math.max(0, height.top / height.height)).toFixed(3))); } catch (error) { /* sem armazenamento: ela recomeça de baixo */ }
    });
    // voltar pelo histórico devolve a página como foi deixada: tira a cortina
    window.addEventListener("pageshow", (event) => { if (event.persisted) open(); });
  }

  safe("troca de página", initPageChange);
})();
