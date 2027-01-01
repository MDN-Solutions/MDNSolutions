/* MDN Solutions — Catálogo
   1. Menu do celular (padrão "disclosure": botão com aria-expanded + aria-controls)
   2. Indicação da seção atual no menu (aria-current="location")
   3. Formulário de contato: monta a mensagem e abre o WhatsApp oficial
   4. Botão flutuante do WhatsApp no celular, visível depois da abertura
   5. Ano atual no rodapé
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
  var sections = Array.prototype.slice.call(document.querySelectorAll(".site-nav__link"))
    .map(function (link) {
      return { link: link, target: document.getElementById(link.hash.slice(1)) };
    })
    .filter(function (item) {
      return item.target;
    });

  var ticking = false;

  var update = function () {
    ticking = false;
    var headerHeight = header ? header.offsetHeight : 0;
    var line = headerHeight + window.innerHeight * 0.3;

    var current = null;
    var bestTop = -Infinity;
    sections.forEach(function (item) {
      var rect = item.target.getBoundingClientRect();
      // A seção vigente é a que começou mais perto (acima) da linha de leitura
      // e ainda não terminou abaixo do cabeçalho.
      if (rect.top <= line && rect.bottom > headerHeight && rect.top > bestTop) {
        bestTop = rect.top;
        current = item;
      }
    });
    sections.forEach(function (item) {
      if (item === current) item.link.setAttribute("aria-current", "location");
      else item.link.removeAttribute("aria-current");
    });
  };

  var requestUpdate = function () {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(update);
    }
  };

  if (sections.length) {
    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate);
    update();
  }

  /* 3. Pedido de orçamento → WhatsApp ---------------------------------------
     Nada é salvo nem enviado daqui: o texto vai para o link e só sai do aparelho
     se a pessoa tocar em "Abrir no WhatsApp". */
  var form = document.querySelector("[data-wa-form]");
  if (form) {
    var status = form.querySelector("[data-form-status]");
    var result = form.querySelector("[data-wa-result]");
    var preview = form.querySelector("[data-wa-preview]");
    var openLink = form.querySelector("[data-wa-open]");
    var resultTitle = result.querySelector(".quote__result-title");
    var required = [
      { input: form.elements.nome, error: document.getElementById("e-nome"), message: "Informe seu nome." },
      { input: form.elements.solucao, error: document.getElementById("e-solucao"), message: "Selecione uma solução." }
    ];
    // soluções marcadas com o + (assets/premium/pedido.js): entram no lugar da lista de uma opção só
    var pedido = [];
    var campoPedido = form.querySelector("[data-campo-pedido]");
    var campoSolucao = form.querySelector("[data-campo-solucao]");
    document.addEventListener("mdn:pedido", function (event) {
      pedido = event.detail.linhas.map(function (linha) { return linha.nome; });
      var lista = form.querySelector("[data-lista-pedido]");
      lista.textContent = "";
      pedido.forEach(function (nome) {
        var item = document.createElement("li");
        item.textContent = nome;
        lista.appendChild(item);
      });
      campoPedido.hidden = pedido.length === 0;
      campoSolucao.hidden = pedido.length > 0;
      var segmento = form.elements.segmento;
      if (event.detail.negocio && (!segmento.value || segmento.dataset.sugerido === segmento.value)) segmento.value = segmento.dataset.sugerido = event.detail.negocio;
      clearResult();
    });
    var falta = function (item) { return oneLine(item.input.name) === "" && !(item.input.name === "solucao" && pedido.length); };

    var tried = false; // depois da primeira tentativa, os obrigatórios são conferidos enquanto a pessoa digita
    var oneLine = function (name) { return (form.elements[name].value || "").replace(/\s+/g, " ").trim(); };
    // erro: borda, anel, rótulo e ícone; corrigido: borda de sucesso com o sinal de confirmação
    var setValid = function (item, ok) {
      item.input.setAttribute("aria-invalid", String(!ok));
      item.error.hidden = ok;
      item.input.closest(".field").setAttribute("data-state", ok ? "ok" : "error");
    };
    var clearResult = function () {
      if (result.hidden) return;
      result.hidden = true;
      status.textContent = "";
    };

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var missing = [];
      required.forEach(function (item) {
        var ok = !falta(item);
        setValid(item, ok);
        if (!ok) missing.push(item);
      });
      tried = true;
      if (missing.length) {
        result.hidden = true;
        // as mesmas mensagens que aparecem ao lado de cada campo (antes era um "Preencha Nome e Solução")
        status.textContent = missing.map(function (item) { return item.message; }).join(" ");
        missing[0].input.focus();
        return;
      }

      var lines = ["Olá, vim pelo catálogo da MDN Solutions e quero um orçamento.", "", "Nome: " + oneLine("nome")];
      if (oneLine("empresa")) lines.push("Empresa: " + oneLine("empresa"));
      if (oneLine("segmento")) lines.push("Segmento: " + oneLine("segmento"));
      if (pedido.length) lines.push("Soluções desejadas:", pedido.map(function (nome) { return "- " + nome; }).join("\n"));
      else lines.push("Solução desejada: " + oneLine("solucao"));
      var descricao = (form.elements.descricao.value || "").trim();
      if (descricao) lines.push("Descrição: " + descricao);
      var message = lines.join("\n");

      preview.textContent = message;
      openLink.href = form.getAttribute("action") + "?text=" + encodeURIComponent(message);
      result.hidden = false;
      status.textContent = "Mensagem pronta. Confira o texto e toque em Abrir no WhatsApp.";
      resultTitle.setAttribute("tabindex", "-1");
      resultTitle.focus();
    });

    form.querySelector("[data-wa-edit]").addEventListener("click", function () {
      clearResult();
      form.elements.nome.focus();
    });

    // mudou algum campo depois de montar? a mensagem antiga sai de cena
    ["input", "change"].forEach(function (type) {
      form.addEventListener(type, function (event) {
        required.forEach(function (item) {
          if (event.target !== item.input) return;
          var ok = oneLine(item.input.name) !== "";
          if (ok) setValid(item, true);
          else if (tried) setValid(item, false);
        });
        clearResult();
        // o aviso geral acompanha o que ainda falta (some quando tudo estiver certo)
        if (tried && result.hidden) {
          status.textContent = required
            .filter(falta)
            .map(function (item) { return item.message; })
            .join(" ");
        }
      });
    });

    form.querySelector(".quote__submit").disabled = false; // daqui em diante quem envia é este arquivo (o HTML traz o botão travado)
  }

  /* 4. Botão flutuante do WhatsApp: aparece fora da abertura e do contato ------ */
  var waFloat = document.querySelector(".wa-float");
  var hero = document.getElementById("inicio");
  var contact = document.getElementById("contato");
  if (waFloat) {
    if (hero && "IntersectionObserver" in window) {
      var visible = {};
      var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) { visible[entry.target.id] = entry.isIntersecting; });
        waFloat.classList.toggle("is-shown", !(visible.inicio || visible.contato));
      }, { threshold: 0.15 });
      observer.observe(hero);
      if (contact) observer.observe(contact);
    } else {
      waFloat.classList.add("is-shown");
    }
  }

  /* 5. Ano no rodapé ---------------------------------------------------------- */
  Array.prototype.slice.call(document.querySelectorAll("[data-year]")).forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });
})();
