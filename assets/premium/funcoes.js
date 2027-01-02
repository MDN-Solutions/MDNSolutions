/*
 * Funções do site (todas as páginas). Este arquivo é só a porta de entrada: o módulo de cada função é
 * baixado na primeira vez que alguém usa (ou quando o ponteiro ou o foco chega perto do botão).
 *
 *  - Visor de projetos  [data-visor] dentro de [data-project]          → visor.js
 *  - Pedido             [data-solucao], [data-guia] e [data-bandeja]   → pedido.js (quando a lista chega perto)
 *  - Simulação da placa [data-toque]                                    → nfc.js (idem)
 *  - Nome no letreiro   [data-prova] na página inicial                  → prova.js (idem)
 *  - Prévias            .area__grid do catálogo, em telas largas        → previas.js (idem)
 *  - Caixa de exemplo   [data-caixa] no cartão do MDN Flow              → caixa.js (no clique)
 *  - Orçamento          a[data-orcamento]: perguntas em etapas          → orcamento.js (no clique; sem ele, vale o endereço do link,
 *                       /orcamento/, que abre as etapas sozinha e aceita soluções e negócio no endereço: /orcamento/#pet,site)
 *  - Profundidade       catálogo                                        → profundidade.js (no primeiro gesto de rolagem)
 *  - O que anda sozinho [data-esteira] (logos da inicial) e [data-pausa], o botão que para → aqui mesmo
 *  - Gestos e desenhos  cenas da página inicial                         → /js/motion/gestures.js e process-art.js
 * Sem JavaScript os botões não aparecem (data-com-js) e ficam os links normais. Com ele, tudo já está no HTML com o tamanho
 * final: os módulos chegam depois sem empurrar a página.
 */
(function () {
  "use strict";
  const raiz = document.documentElement;
  const lista = document.querySelector("[data-solucao]");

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
  // a função foi pedida e o arquivo não chegou: diz ali mesmo, em vez de deixar o botão sem resposta
  const avisar = (depoisDe, texto) => {
    let aviso = depoisDe.parentElement.querySelector(".aviso-falha");
    if (!aviso) { aviso = document.createElement("p"); aviso.className = "aviso-falha"; aviso.setAttribute("role", "status"); depoisDe.after(aviso); }
    aviso.textContent = texto;
  };
  // chama fn uma vez, quando o elemento estiver a cerca de uma tela de distância
  const aoChegarPerto = (el, fn) => {
    if (!el) return;
    if (!("IntersectionObserver" in window)) { fn(); return; }
    const observador = new IntersectionObserver((r) => { if (r.some((x) => x.isIntersecting)) { observador.disconnect(); fn(); } }, { rootMargin: "100% 0px" });
    observador.observe(el);
  };

  /* ---------- Visor de projetos ---------- */
  const perto = (evento) => (evento.target.closest ? evento.target.closest("[data-visor]") : null);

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
  let pediu = false;
  const ligarPedido = () => {
    if (pediu) return;
    pediu = true;
    modulo("pedido").then((m) => m.iniciar()).catch((erro) => { falha(erro); raiz.classList.remove("com-pedido"); }); // voltam a lista e os convites de antes
  };
  let guardado = false;
  try { guardado = !!sessionStorage.getItem("mdn-pedido"); } catch (e) { /* sem armazenamento */ }
  if (lista && guardado) ligarPedido(); // veio da outra página com soluções marcadas
  else aoChegarPerto(lista && lista.closest("section"), ligarPedido); // a seção toda: quem chega por baixo também

  /* ---------- Orçamento em etapas ---------- */
  let semEtapas = false; // o módulo falhou: os links voltam a valer pelo endereço
  const pertoOrcamento = (evento) => (!semEtapas && evento.target.closest ? evento.target.closest("a[data-orcamento]") : null);

  ["pointerover", "focusin"].forEach((tipo) => document.addEventListener(tipo, (evento) => { if (pertoOrcamento(evento)) modulo("orcamento").catch(() => {}); }, { passive: true }));
  document.addEventListener("click", (evento) => {
    const link = pertoOrcamento(evento);
    if (!link || evento.defaultPrevented || evento.button || evento.metaKey || evento.ctrlKey || evento.shiftKey || evento.altKey) return;
    evento.preventDefault();
    modulo("orcamento").then((m) => m.abrir(link)).catch((erro) => { falha(erro); semEtapas = true; link.click(); });
  });

  // /orcamento/#site,agenda: a página existe para abrir as etapas, já com o que veio no endereço. Os ids são conferidos em orcamento.js
  const daPagina = document.querySelector("a[data-orcamento-ja]");
  if (daPagina) {
    const abrirJa = () => { daPagina.dataset.orcamento = location.hash.slice(1); modulo("orcamento").then((m) => m.abrir(daPagina)).catch((erro) => { falha(erro); semEtapas = true; raiz.classList.add("sem-etapas"); }); };
    abrirJa();
    window.addEventListener("hashchange", abrirJa);
  }

  /* ---------- Cenas da página inicial: gestos e desenhos do processo ---------- */
  const processo = document.getElementById("como-funciona");
  if (processo) {
    if (matchMedia("(min-width: 60em) and (hover: hover) and (pointer: fine)").matches) window.addEventListener("load", () => import("/js/motion/gestures.js").then((m) => m.iniciar()).catch(falha), { once: true });
    // até o módulo assumir, só o lugar de cada desenho aparece (css/scenes/process.css); se ele faltar, os lugares saem
    const semDesenhos = (erro) => { falha(erro); processo.querySelectorAll("[data-arte]").forEach((lugar) => lugar.remove()); };
    aoChegarPerto(processo, () => plugin("DrawSVGPlugin").then(() => import("/js/motion/process-art.js")).then((m) => m.iniciar()).catch(semDesenhos).then(() => { processo.dataset.art = ""; }));
  }

  /* ---------- "Veja com o nome do seu negócio" ---------- */
  const prova = document.querySelector("[data-prova]");
  aoChegarPerto(prova, () => modulo("prova").then((m) => m.iniciar(prova)).catch(falha));

  /* ---------- O que anda sozinho: serviços, anel e esferas no catálogo; logos dos clientes na inicial ---------- */
  // A lista de clientes vem uma vez só no HTML. Para dar a volta sem emenda ela precisa de cópias que cubram a tela: são desenho,
  // escondidas de quem ouve a página. --volta é a largura de uma lista; 71 px por segundo é o ritmo de sempre.
  const esteira = document.querySelector("[data-esteira]");
  if (esteira && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const trilho = esteira.querySelector(".clients__track"), lista = trilho.firstElementChild;
    const montar = () => {
      const volta = lista.getBoundingClientRect().width;
      if (!volta) return;
      for (let n = Math.ceil(esteira.clientWidth / volta) + 1 - trilho.children.length; n > 0; n -= 1) {
        const copia = lista.cloneNode(true);
        copia.setAttribute("aria-hidden", "true");
        copia.querySelectorAll("img").forEach((img) => { img.alt = ""; });
        trilho.append(copia);
      }
      trilho.style.setProperty("--volta", volta.toFixed(2));
      trilho.style.setProperty("--volta-s", `${(volta / 71).toFixed(1)}s`);
      esteira.setAttribute("data-anda", "");
    };
    // só quando ela está a uma tela de distância: montar na carga buscava os logos cedo e custava meia dúzia de pedidos à abertura
    aoChegarPerto(esteira, () => { montar(); if ("ResizeObserver" in window) new ResizeObserver(montar).observe(esteira); });
  }

  const pausa = document.querySelector("[data-pausa]");
  if (pausa) {
    const nome = pausa.querySelector("span"), pausar = nome.textContent;
    pausa.addEventListener("click", () => { nome.textContent = raiz.toggleAttribute("data-parado") ? pausar.replace("Pausar", "Continuar") : pausar; });
    if ("IntersectionObserver" in window) { // fora da tela também param: não gastam bateria à toa
      const vigia = new IntersectionObserver((r) => r.forEach((x) => x.target.toggleAttribute("data-fora", !x.isIntersecting)));
      document.querySelectorAll(".hero__ring, .faixa").forEach((el) => vigia.observe(el.closest(".hero") || el));
    }
  }

  /* ---------- Profundidade na rolagem do catálogo ---------- */
  if (document.querySelector(".areas")) window.addEventListener("scroll", () => modulo("profundidade").then((m) => m.iniciar()).catch(falha), { passive: true, once: true });

  /* ---------- Prévias das soluções ---------- */
  if (matchMedia("(min-width: 1024px)").matches) aoChegarPerto(document.querySelector(".area__grid"), () => Promise.all([modulo("previas"), plugin("DrawSVGPlugin")]).then(([m]) => m.iniciar()).catch(falha));

  /* ---------- Caixa de exemplo do MDN Flow ---------- */
  document.querySelectorAll("[data-caixa]").forEach((botao) => {
    let folha = null; // o estilo, uma vez só
    botao.addEventListener("click", () => Promise.all([modulo("caixa"), (folha = folha || estilo("caixa"))]).then(([m]) => m.abrir(botao.closest(".flow__shots"), botao)).catch((erro) => { falha(erro); avisar(botao, "O caixa de exemplo não carregou. Confira a internet e recarregue a página."); }));
  });

  /* ---------- Simulação da placa NFC ---------- */
  const toque = document.querySelector("[data-toque]"); // escondido até o módulo montar: quem marca a distância é a seção
  const semToque = (erro) => { // sem o desenho os botões não fazem nada: saem, e o lugar deles explica
    falha(erro);
    toque.querySelectorAll(".toque__modelos, .toque__acao, .toque__palco").forEach((el) => el.remove());
    toque.querySelector(".toque__estado").textContent = "A simulação não carregou. Confira a internet e recarregue a página.";
  };
  aoChegarPerto(toque && toque.parentElement, () => Promise.all([modulo("nfc"), estilo("nfc")]).then(([m]) => { if (!m.iniciar(toque)) throw new Error("a simulação da placa precisa do GSAP"); }).catch(semToque));
})();

/*
 * Eventos do site. Nada sai do navegador enquanto a medição estiver desligada (MEDICAO, no fim do bloco).
 *
 *  - registrar(nome, dados)  anota um evento. Só passam os nomes e as propriedades da lista abaixo, e só ids curtos,
 *    números e verdadeiro/falso. Texto digitado, nome, telefone e mensagem não têm como entrar.
 *  - conectar(fn)            fn(nome, dados) recebe o que já foi anotado nesta página e o que vier depois. Quem usa é
 *    medicao.js; como ligar e o que é enviado, em docs/eventos.md.
 *  - para acompanhar à mão:  document.addEventListener("mdn:evento", (e) => console.log(e.detail))
 *
 * Quem registra confere antes se MDNEventos existe: sem este bloco, o site funciona igual.
 */
(function () {
  "use strict";
  const EVENTOS = {
    view_catalog: [], view_project: ["projeto"],
    open_demo: ["exemplo", "ramo"], change_demo_customization: ["campo", "exemplo"],
    start_quote_assistant: ["origem"], complete_quote_assistant: ["solucoes", "demonstracao"],
    select_solution: ["solucao", "incluida"], compare_solutions: ["solucoes"],
    click_whatsapp: ["origem"], contact_support: ["origem"], faq_open: ["pergunta"],
    share_demo: ["canal", "nome", "pedido"], open_shared_demo: ["exemplo", "ramo", "pedido"], open_presentation: ["exemplo"],
    compare_real_project: ["projeto"], start_demo_tour: [], end_demo_tour: ["passo", "completo"],
  };
  const ID = /^[a-z0-9][a-z0-9,-]{0,59}$/;
  const vale = (v) => typeof v === "boolean" || (Number.isInteger(v) && v >= 0 && v < 100) || (typeof v === "string" && ID.test(v));

  const fila = [];
  let enviar = null;

  function registrar(nome, dados = {}) {
    if (!EVENTOS[nome]) return;
    const limpos = {};
    EVENTOS[nome].forEach((chave) => { if (vale(dados[chave])) limpos[chave] = dados[chave]; });
    if (fila.length < 200) fila.push([nome, limpos]);
    document.dispatchEvent(new CustomEvent("mdn:evento", { detail: { nome, dados: limpos } }));
    if (enviar) try { enviar(nome, limpos); } catch (e) { /* o fornecedor falhou: o site segue */ }
  }
  function conectar(fn) {
    enviar = fn;
    fila.forEach(([nome, dados]) => { try { fn(nome, dados); } catch (e) { /* idem */ } });
  }
  window.MDNEventos = { registrar, conectar, fila };

  /* ---------- O que dá para perceber sem mexer nas páginas ---------- */
  const onde = (el) => { const s = el.closest("section[id], header, footer, aside"); return (s && (s.id || s.localName)) || "pagina"; };

  document.addEventListener("click", (e) => {
    if (!e.target.closest) return;
    const zap = e.target.closest('a[href*="wa.me/"]');
    // "Já sou cliente" é pedido de ajuda, não interesse em contratar: conta à parte
    if (zap) registrar(zap.matches("[data-cliente]") ? "contact_support" : "click_whatsapp", { origem: zap.matches("[data-orc-abrir]") ? "orcamento-em-etapas" : onde(zap) });
    const projeto = e.target.closest("[data-project]");
    if (projeto && e.target.closest("[data-visor], a[href^='http']")) registrar("view_project", { projeto: projeto.id || projeto.dataset.id });
    const pergunta = e.target.closest("summary") && e.target.closest("details[data-duvida]");
    if (pergunta && !pergunta.open) registrar("faq_open", { pergunta: pergunta.id });
  });

  if (location.pathname.startsWith("/catalogo")) registrar("view_catalog");

  /* ---------- Medição: vazia, nada sai do navegador. Troque em tools/partes/dados.mjs e rode node tools/partes/atualizar.mjs ---------- */
  const MEDICAO = "";
  if (MEDICAO) import("/assets/premium/medicao.js").then((m) => m.iniciar(MEDICAO)).catch(() => { /* sem a medição o site funciona igual */ });
})();
