/*
 * Funções do site (página inicial e catálogo). Este arquivo é só a porta de entrada: o módulo de cada função é
 * baixado na primeira vez que alguém usa (ou quando o ponteiro ou o foco chega perto do botão).
 *
 *  - Visor de projetos  [data-visor] dentro de [data-project]          → visor.js
 *  - Pedido             [data-solucao], [data-guia] e [data-bandeja]   → pedido.js (quando a lista chega perto)
 *  - Simulação da placa [data-toque]                                    → nfc.js (idem)
 *  - Caixa de exemplo   [data-caixa] no cartão do MDN Flow              → caixa.js (no clique)
 *  - Prévias            .area__grid do catálogo, em telas largas        → previas.js (idem)
 *  - Profundidade       catálogo                                        → profundidade.js (no primeiro gesto de rolagem)
 * Sem JavaScript os botões não aparecem (atributo hidden) e ficam os links normais.
 */
(function () {
  "use strict";
  const modulo = (nome) => import(`/assets/premium/${nome}.js`);
  const falha = (erro) => { if (window.console) console.warn("[MDN] Uma função extra não carregou; a página segue sem ela.", erro); };
  const estilo = (nome) => new Promise((ok) => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = `/assets/premium/${nome}.css`;
    link.onload = link.onerror = ok;
    document.head.appendChild(link);
  });
  // plugins do GSAP: baixados por quem usa (sem eles, ou com "reduzir movimento", o módulo funciona sem animar)
  const plugin = (nome) => new Promise((ok) => {
    if (!window.gsap || matchMedia("(prefers-reduced-motion: reduce)").matches) { ok(); return; }
    const script = document.createElement("script");
    script.src = `/assets/vendor/${nome}.min.js`;
    script.onload = script.onerror = ok;
    document.head.appendChild(script);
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
  ["pointerover", "focusin"].forEach((tipo) => document.addEventListener(tipo, (evento) => { if (perto(evento)) modulo("visor").catch(() => {}); /* só adianta o download */ }, { passive: true }));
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
    Promise.all([modulo("pedido"), estilo("pedido")]).then(([m]) => m.iniciar()).catch(falha);
  };
  let guardado = false;
  try { guardado = !!sessionStorage.getItem("mdn-pedido"); } catch (e) { /* sem armazenamento */ }
  if (lista && guardado) ligarPedido(); // veio da outra página com soluções marcadas
  else aoChegarPerto(lista && lista.closest("section"), ligarPedido); // a seção toda: quem chega por baixo também

  /* ---------- Profundidade na rolagem do catálogo ---------- */
  if (document.querySelector(".areas")) window.addEventListener("scroll", () => {
    plugin("ScrollTrigger").then(() => window.ScrollTrigger && modulo("profundidade").then((m) => m.iniciar())).catch(falha);
  }, { passive: true, once: true });

  /* ---------- Prévias das soluções ---------- */
  if (matchMedia("(min-width: 1024px)").matches) aoChegarPerto(document.querySelector(".area__grid"), () => Promise.all([modulo("previas"), plugin("DrawSVGPlugin")]).then(([m]) => m.iniciar()).catch(falha));

  /* ---------- Caixa de exemplo do MDN Flow ---------- */
  document.querySelectorAll("[data-caixa]").forEach((botao) => {
    botao.hidden = false;
    let folha = null; // o estilo, uma vez só
    botao.addEventListener("click", () => Promise.all([modulo("caixa"), (folha = folha || estilo("caixa"))]).then(([m]) => m.abrir(botao.closest("figure"), botao)).catch(falha));
  });

  /* ---------- Simulação da placa NFC ---------- */
  const toque = document.querySelector("[data-toque]"); // escondido até o módulo montar: quem marca a distância é a seção
  aoChegarPerto(toque && toque.parentElement, () => Promise.all([modulo("nfc"), estilo("nfc")]).then(([m]) => m.iniciar(toque)).catch(falha));
})();
