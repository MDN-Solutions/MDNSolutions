/*
 * Funções do site (página inicial e catálogo). Este arquivo é só a porta de entrada: o módulo de cada função é
 * baixado na primeira vez que alguém usa (ou quando o ponteiro ou o foco chega perto do botão).
 *
 *  - Visor de projetos  [data-visor] dentro de [data-project]          → visor.js
 *  - Pedido             [data-solucao], [data-guia] e [data-bandeja]   → pedido.js (quando a lista chega perto)
 *  - Simulação da placa [data-toque]                                    → nfc.js (idem)
 * Sem JavaScript os botões não aparecem (atributo hidden) e ficam os links normais.
 */
(function () {
  "use strict";
  const modulo = (nome) => import(`/assets/premium/${nome}.js`);
  const estilo = (nome) => new Promise((ok) => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = `/assets/premium/${nome}.css`;
    link.onload = link.onerror = ok;
    document.head.appendChild(link);
  });
  // chama fn uma vez, quando o elemento estiver a cerca de uma tela de distância
  const aoChegarPerto = (el, fn) => {
    if (!el) return;
    if (!("IntersectionObserver" in window)) { fn(); return; }
    const observador = new IntersectionObserver((r) => { if (r.some((x) => x.isIntersecting)) { observador.disconnect(); fn(); } }, { rootMargin: "100% 0px" });
    observador.observe(el);
  };

  /* ---------- Visor de projetos ---------- */
  const perto = (evento) => (evento.target.closest ? evento.target.closest("[data-visor]") : null);

  document.querySelectorAll("[data-visor]").forEach((botao) => { botao.hidden = false; });
  ["pointerover", "focusin"].forEach((tipo) => document.addEventListener(tipo, (evento) => { if (perto(evento)) modulo("visor").catch(() => {}); }, { passive: true }));
  document.addEventListener("click", (evento) => {
    const botao = perto(evento);
    if (!botao) return;
    evento.preventDefault();
    const cartao = botao.closest("[data-project]");
    modulo("visor").then((m) => m.abrir(cartao)).catch(() => {
      const link = cartao.querySelector("a[href^='http']"); // sem o módulo, o site abre como antes
      if (link) link.click();
    });
  });

  /* ---------- Pedido ---------- */
  const lista = document.querySelector("[data-solucao]");
  let pediu = false;
  const ligarPedido = () => {
    if (pediu) return;
    pediu = true;
    Promise.all([modulo("pedido"), estilo("pedido")]).then(([m]) => m.iniciar()).catch(() => {});
  };
  let guardado = false;
  try { guardado = !!sessionStorage.getItem("mdn-pedido"); } catch (e) { /* sem armazenamento */ }
  if (lista && guardado) ligarPedido(); // veio da outra página com soluções marcadas
  else aoChegarPerto(lista, ligarPedido);

  /* ---------- Simulação da placa NFC ---------- */
  const toque = document.querySelector("[data-toque]"); // escondido até o módulo montar: quem marca a distância é a seção
  aoChegarPerto(toque && toque.parentElement, () => Promise.all([modulo("nfc"), estilo("nfc")]).then(([m]) => m.iniciar(toque)).catch(() => {}));
})();
