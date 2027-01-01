/* MDN Solutions — Catálogo: formulário de orçamento.
   Monta a mensagem e abre o WhatsApp oficial. Sem dependências. Menu, seção atual, botão do WhatsApp e ano do rodapé são
   os de todas as páginas (js/main.js). Sem JavaScript o formulário não aparece e ficam os outros caminhos.
   Nada é salvo nem enviado daqui: o texto vai para o link e só sai do aparelho se a pessoa tocar em "Abrir no WhatsApp". */
(function () {
  "use strict";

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
})();
