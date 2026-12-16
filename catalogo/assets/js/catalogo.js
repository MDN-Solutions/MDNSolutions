/* MDN Solutions — Catálogo
   1. Menu do celular (padrão "disclosure": botão com aria-expanded + aria-controls)
   2. Indicação da seção atual no menu e nas categorias de soluções (aria-current="location")
   3. Formulário de contato: monta a mensagem e abre o WhatsApp oficial
   4. Botão flutuante do WhatsApp no celular, visível depois da abertura
   Sem dependências. Sem JavaScript, o menu aparece aberto em linha e os links continuam funcionando. */
(function () {
  "use strict";

  var header = document.querySelector("[data-header]");
  var toggle = document.querySelector("[data-menu-toggle]");
  var menu = document.getElementById("menu-principal");
  var desktop = window.matchMedia("(min-width: 1024px)");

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
    Array.prototype.slice.call(document.querySelectorAll(".subnav__link"))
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

  /* 3. Formulário → WhatsApp ---------------------------------------------- */
  var form = document.querySelector("[data-wa-form]");
  if (form) {
    var status = form.querySelector("[data-form-status]");
    var required = [
      { input: form.elements.nome, error: document.getElementById("e-nome") },
      { input: form.elements.solucao, error: document.getElementById("e-solucao") }
    ];
    var value = function (name) { return (form.elements[name].value || "").trim(); };

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var firstInvalid = null;
      required.forEach(function (item) {
        var ok = item.input.value.trim() !== "";
        item.input.setAttribute("aria-invalid", String(!ok));
        item.error.hidden = ok;
        if (!ok && !firstInvalid) firstInvalid = item.input;
      });
      if (firstInvalid) {
        status.textContent = "Confira os campos destacados.";
        firstInvalid.focus();
        return;
      }

      var lines = ["Olá, vim pelo catálogo da MDN Solutions e quero conversar sobre um projeto.", ""];
      lines.push("Nome: " + value("nome"));
      if (value("empresa")) lines.push("Empresa: " + value("empresa"));
      if (value("segmento")) lines.push("Segmento: " + value("segmento"));
      lines.push("Solução de interesse: " + value("solucao"));
      if (value("descricao")) { lines.push(""); lines.push("Projeto: " + value("descricao")); }

      var url = form.getAttribute("action") + "?text=" + encodeURIComponent(lines.join("\n"));
      var win = window.open(url, "_blank", "noopener");
      status.innerHTML = "";
      var text = document.createTextNode(win ? "Abrimos o WhatsApp com a sua mensagem pronta. " : "Sua mensagem está pronta. ");
      var link = document.createElement("a");
      link.href = url; link.target = "_blank"; link.rel = "noopener";
      link.textContent = win ? "Se não abriu, toque aqui." : "Toque aqui para abrir o WhatsApp.";
      status.appendChild(text); status.appendChild(link);
    });

    required.forEach(function (item) {
      item.input.addEventListener("input", function () {
        if (item.input.value.trim() !== "") { item.input.setAttribute("aria-invalid", "false"); item.error.hidden = true; }
      });
      item.input.addEventListener("change", function () {
        if (item.input.value.trim() !== "") { item.input.setAttribute("aria-invalid", "false"); item.error.hidden = true; }
      });
    });
  }

  /* 4. Botão flutuante do WhatsApp: aparece depois da abertura ---------------- */
  var waFloat = document.querySelector(".wa-float");
  var hero = document.getElementById("inicio");
  var contact = document.getElementById("contato");
  if (waFloat && hero && "IntersectionObserver" in window) {
    // Some na abertura (já tem os botões) e na seção de contato (tem o formulário).
    var visible = {};
    waFloat.classList.add("is-hidden");
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) { visible[entry.target.id] = entry.isIntersecting; });
      waFloat.classList.toggle("is-hidden", !!(visible.inicio || visible.contato));
    }, { threshold: 0.15 });
    observer.observe(hero);
    if (contact) observer.observe(contact);
  }
})();
