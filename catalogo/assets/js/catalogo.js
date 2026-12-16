/* MDN Solutions — Catálogo
   1. Menu do celular (padrão "disclosure": botão com aria-expanded + aria-controls)
   2. Indicação da seção atual no menu e no índice do catálogo (aria-current="location")
   Sem dependências. Sem JavaScript, o menu aparece aberto em linha e os links continuam funcionando. */
(function () {
  "use strict";

  var header = document.querySelector("[data-header]");
  var toggle = document.querySelector("[data-menu-toggle]");
  var menu = document.getElementById("menu-principal");
  var desktop = window.matchMedia("(min-width: 960px)");

  /* 1. Menu do celular ---------------------------------------------------- */
  if (header && toggle && menu) {
    var isOpen = function () {
      return toggle.getAttribute("aria-expanded") === "true";
    };

    var setOpen = function (open, returnFocus) {
      header.classList.toggle("is-open", open);
      toggle.setAttribute("aria-expanded", String(open));
      if (!open && returnFocus) toggle.focus();
    };

    toggle.addEventListener("click", function () {
      setOpen(!isOpen(), false);
    });

    // Fecha ao escolher um destino dentro do menu.
    menu.addEventListener("click", function (event) {
      if (event.target.closest("a")) setOpen(false, false);
    });

    // Esc fecha e devolve o foco ao botão.
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && isOpen()) setOpen(false, true);
    });

    // Clique fora do cabeçalho fecha.
    document.addEventListener("click", function (event) {
      if (isOpen() && !header.contains(event.target)) setOpen(false, false);
    });

    // Tab para fora do menu fecha (o painel não prende o foco).
    header.addEventListener("focusout", function (event) {
      if (isOpen() && !desktop.matches && event.relatedTarget && !header.contains(event.relatedTarget)) {
        setOpen(false, false);
      }
    });

    // Ao passar para a largura de desktop, o menu volta ao estado normal.
    var onBreakpoint = function (event) {
      if (event.matches) setOpen(false, false);
    };
    if (desktop.addEventListener) desktop.addEventListener("change", onBreakpoint);
    else if (desktop.addListener) desktop.addListener(onBreakpoint);
  }

  /* 2. Seção atual ------------------------------------------------------- */
  var groups = [
    Array.prototype.slice.call(document.querySelectorAll(".site-nav__link")),
    Array.prototype.slice.call(document.querySelectorAll(".catalog-index__link"))
  ].map(function (links) {
    return links
      .map(function (link) {
        return { link: link, target: document.getElementById(link.hash.slice(1)) };
      })
      .filter(function (item) {
        return item.target;
      });
  });

  var ticking = false;

  var update = function () {
    ticking = false;
    var headerHeight = header ? header.offsetHeight : 0;
    var line = headerHeight + window.innerHeight * 0.3;

    groups.forEach(function (items) {
      var current = null;
      var bestTop = -Infinity;
      items.forEach(function (item) {
        var rect = item.target.getBoundingClientRect();
        // A seção vigente é a que começou mais perto (acima) da linha de leitura
        // e ainda não terminou abaixo do cabeçalho.
        if (rect.top <= line && rect.bottom > headerHeight && rect.top > bestTop) {
          bestTop = rect.top;
          current = item;
        }
      });
      items.forEach(function (item) {
        if (item === current) item.link.setAttribute("aria-current", "location");
        else item.link.removeAttribute("aria-current");
      });
    });
  };

  var requestUpdate = function () {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(update);
    }
  };

  if (groups.some(function (items) { return items.length; })) {
    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate);
    update();
  }
})();
