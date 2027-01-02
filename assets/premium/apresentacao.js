/*
 * Rolagem automática: uma apresentação guiada da página (página inicial e catálogo).
 *
 * No computador o botão fica no canto; no celular e no tablet a apresentação começa pelo menu.
 * A pessoa toca no botão e a página anda sozinha de parada em parada: acelera e freia com suavidade, espera o tempo de
 * leitura do que ficou na tela e segue. O painel diz em que parte está, volta, avança e muda a velocidade.
 *
 * Paradas: [data-parada="Nome"], na ordem da página. O lugar de cada uma sai do layout, sem números repetidos aqui:
 *   - num palco fixo (data-pin) é um ponto da história: a estação (data-rail-panel ou data-parada-i) ou data-parada-q (0 a 1,
 *     ou "início fim", para a cena se desenrolar em velocidade de leitura);
 *   - nas outras seções o bloco fica no meio da área livre da tela; se for mais alto que ela, a página para no começo
 *     dele e desce em velocidade de leitura.
 *
 *  - Nunca começa sozinha, e não aparece com "reduzir movimento" nem sem JS (o botão só existe quando este arquivo roda).
 *  - Qualquer gesto devolve a página a quem lê: roda, toque, teclas, clique, foco, barra de rolagem, troca de aba.
 *  - O tempo vem do relógio, não da contagem de quadros: num aparelho lento a apresentação dura o mesmo.
 *  - Parada para leitura = nenhum quadro de JavaScript (o preenchimento do botão é uma animação CSS).
 *  - Na página inicial anda dentro do laço único de js/motion/core.js, no mesmo quadro das cenas.
 */
(function () {
  "use strict";

  try {
    const reduzir = window.matchMedia("(prefers-reduced-motion: reduce)");
    const alvos = Array.from(document.querySelectorAll("[data-parada]"));
    if (reduzir.matches || !alvos.length) return;

    const raiz = document.documentElement;
    const nucleo = window.MDNMotion && window.MDNMotion.core;
    const cabecalho = document.querySelector(".header");
    const limitar = (v, a, b) => Math.min(b, Math.max(a, v));
    const maximo = () => Math.max(0, raiz.scrollHeight - window.innerHeight);
    const VELOCIDADES = [1, 1.5, 2];

    let paradas = [];
    let atual = 0;
    let tocando = false; // segue sozinha de parada em parada
    let fase = null; // o trecho em andamento: { de, ate, t, duracao, curva }
    let esperado = 0; // onde a rolagem deve estar; se não estiver, alguém mexeu
    let antes = 0;
    let quadro = 0;
    let espera = 0;
    let vel = 0; // posição em VELOCIDADES
    let ultimo = ""; // último nome mostrado

    /* ---------- Botão e painel ---------- */
    const seta = (d) => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
    const caixa = document.createElement("div");
    caixa.className = "tour";
    caixa.setAttribute("role", "region"); // fora do <main>: como região, quem usa leitor de tela encontra
    caixa.setAttribute("aria-label", "Rolagem automática");
    caixa.innerHTML = `
      <div class="tour__painel" inert>
        <button class="tour__passo" type="button" data-passo="-1">${seta("m15 18-6-6 6-6")}</button>
        <p class="tour__onde"><span class="tour__nome"></span><span class="tour__n"></span><i class="tour__fio" aria-hidden="true"></i></p>
        <button class="tour__passo" type="button" data-passo="1">${seta("m9 18 6-6-6-6")}</button>
        <button class="tour__vel" type="button"></button>
      </div>
      <button class="autoplay" type="button">
        <svg class="autoplay__icon" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path class="autoplay__pause" d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor"/><path class="autoplay__play" d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>
        <span class="autoplay__label"></span>
      </button>`;
    const $ = (s) => caixa.querySelector(s);
    const painel = $(".tour__painel"), botao = $(".autoplay"), rotulo = $(".autoplay__label");
    const nome = $(".tour__nome"), n = $(".tour__n"), fio = $(".tour__fio"), botaoVel = $(".tour__vel");
    const passos = Array.from(caixa.querySelectorAll("[data-passo]"));
    document.body.appendChild(caixa);
    raiz.dataset.tour = "fechado"; // quem divide o pé da tela com o botão abre espaço (css/scenes/projects.css)

    const aberto = () => caixa.hasAttribute("data-aberto");
    function abrirPainel(sim) {
      if (sim === aberto()) return;
      caixa.toggleAttribute("data-aberto", sim);
      painel.inert = !sim;
      raiz.dataset.tour = sim ? "aberto" : "fechado";
    }

    function pintar() {
      const continuar = !tocando && aberto();
      botao.dataset.state = tocando ? "playing" : "paused";
      botao.setAttribute("aria-pressed", String(tocando));
      const acao = tocando ? "Pausar a rolagem automática" : continuar ? "Continuar a rolagem automática" : "Iniciar a rolagem automática";
      rotulo.textContent = tocando ? "Pausar rolagem" : continuar ? "Continuar rolagem" : "Rolagem automática";
      botao.setAttribute("aria-label", acao);
      botao.title = acao;
    }

    function pintarParada() {
      const p = paradas[atual];
      if (!p) return;
      if (p.nome !== ultimo) {
        const volta = ultimo && paradas.findIndex((x) => x.nome === ultimo) > atual;
        ultimo = p.nome;
        nome.textContent = p.nome;
        if (nome.animate) nome.animate([{ transform: `translateY(${volta ? "-" : ""}0.6em)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 360, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
      }
      n.textContent = `${atual + 1} de ${paradas.length}`;
      fio.style.scale = `${((atual + 1) / paradas.length).toFixed(4)} 1`;
      passos.forEach((b) => {
        const outra = paradas[atual + Number(b.dataset.passo)];
        b.disabled = !outra;
        b.setAttribute("aria-label", outra ? `${b.dataset.passo === "1" ? "Avançar para" : "Voltar para"} ${outra.nome}` : b.dataset.passo === "1" ? "Não há próxima parte" : "Não há parte anterior");
      });
    }

    function pintarVelocidade() {
      const texto = `${String(VELOCIDADES[vel]).replace(".", ",")}×`;
      botaoVel.textContent = texto;
      botaoVel.setAttribute("aria-label", `Velocidade ${texto}. Mudar a velocidade`);
    }

    /* ---------- Paradas ---------- */
    const palavras = new Map();
    const contar = (el) => {
      if (!palavras.has(el)) palavras.set(el, el.textContent.trim().split(/\s+/).length);
      return palavras.get(el);
    };

    function medir() {
      const y = window.scrollY, vh = window.innerHeight, max = maximo();
      const topo = cabecalho ? cabecalho.offsetHeight : 0;
      const pe = botao.offsetHeight + 28; // o painel da apresentação também ocupa o pé da tela
      const livre = vh - topo - pe;
      const lista = [];
      alvos.forEach((el) => {
        if (!el.getClientRects().length) return;
        const cena = nucleo ? nucleo.list.find((s) => s.enabled && s.pinned && s.el.contains(el)) : null;
        let de, ate;
        if (cena) {
          const i = el.dataset.railPanel || el.dataset.paradaI;
          const [a, b = a] = (el.dataset.paradaQ || "0").split(" ").map((q) => nucleo.start(cena) + Number(q) * nucleo.storyLength(cena));
          de = cena.stations > 1 && i ? nucleo.stationTop(cena, Number(i)) : a;
          ate = cena.stations > 1 && i ? de : b;
        } else {
          const r = el.getBoundingClientRect(), t = r.top + y;
          if (r.height <= livre * 1.12) de = ate = t - topo - Math.max(0, livre - r.height) / 2; // passa pouco da tela: não vale descer
          else { de = t - topo - 12; ate = t + r.height - vh + pe + 12; }
        }
        lista.push({ nome: el.dataset.parada, de: limitar(Math.round(de), 0, max), ate: limitar(Math.round(ate), 0, max), palavras: contar(el) });
      });
      // a última parada é o fim da página; duas que caem no mesmo lugar viram uma
      lista[lista.length - 1].ate = max;
      paradas = lista.filter((p, i) => !i || p.ate > lista[i - 1].ate + 48);
      const fim = paradas[paradas.length - 1];
      if (fim.ate < max) fim.ate = max;
      if (fim.ate - fim.de < 48) fim.de = fim.ate;
      atual = limitar(atual, 0, paradas.length - 1);
    }

    // parada em que a rolagem y está (a última que já começou)
    const ondeEsta = (y) => { let i = 0; paradas.forEach((p, k) => { if (p.de <= y + 2) i = k; }); return i; };

    /* ---------- Movimento ---------- */
    // acelera em `a`, segue firme e freia em `b` (frações do tempo): a velocidade nunca muda de uma vez
    const curva = (a, b) => {
      const area = 1 - (a + b) / 2, F = (u) => u * u * u - (u * u * u * u) / 2;
      return (t) => (t < a ? (a * F(t / a)) / area : t > 1 - b ? 1 - (b * F((1 - t) / b)) / area : (a / 2 + t - a) / area);
    };
    const VIAGEM = curva(0.3, 0.5), LEITURA = curva(0.12, 0.12);
    const tempoViagem = (px) => limitar(520 + (px / window.innerHeight) * 900, 700, 5200);
    const tempoLeitura = (p) => limitar(900 + p.palavras * 75, 1500, 4600);

    function ir(y) {
      window.scrollTo({ top: y, behavior: "instant" });
      esperado = y;
    }

    // um passo do relógio; devolve true enquanto a página ainda anda
    function passo(agora) {
      if (!fase) return false;
      if (Math.abs(window.scrollY - esperado) > 3) { parar(); return false; } // rolagem que não veio daqui
      // o limite de 1 s só corta saltos (aba que volta do fundo): a duração é a mesma em aparelho lento
      fase.t += Math.min(1000, agora - (antes || agora - 16)) * VELOCIDADES[vel];
      antes = agora;
      const k = limitar(fase.t / fase.duracao, 0, 1);
      ir(k < 1 ? fase.de + (fase.ate - fase.de) * fase.curva(k) : fase.ate);
      if (k < 1) return true;
      const depois = fase.depois;
      fase = null;
      depois();
      return !!fase;
    }

    function mover(de, ate, duracao, forma, depois) {
      window.clearTimeout(espera);
      caixa.removeAttribute("data-lendo");
      fase = { de, ate, t: 0, duracao, curva: forma, depois };
      esperado = de;
      antes = 0;
      if (nucleo) nucleo.setDriver(passo);
      else if (!quadro) {
        const laco = (agora) => { quadro = passo(agora) ? window.requestAnimationFrame(laco) : 0; };
        quadro = window.requestAnimationFrame(laco);
      }
    }

    function viajar(i) {
      atual = limitar(i, 0, paradas.length - 1);
      const p = paradas[atual], y = window.scrollY;
      pintarParada();
      mover(y, p.de, tempoViagem(Math.abs(p.de - y)), VIAGEM, () => (p.ate > p.de + 40 ? ler(700, () => descer(p)) : chegou(p)));
    }
    // bloco mais alto que a tela: desce por ele em velocidade de leitura
    function descer(p) {
      const y = window.scrollY;
      if (!tocando) return repousar();
      const porSegundo = limitar(window.innerHeight * 0.32, 190, 400);
      mover(y, p.ate, Math.max(500, ((p.ate - y) / porSegundo) * 1000), LEITURA, () => chegou(p, 900));
    }
    function chegou(p, tempo) {
      if (!tocando) return repousar();
      if (atual >= paradas.length - 1) return parar(); // fim da página
      ler(tempo || tempoLeitura(p), () => viajar(atual + 1));
    }
    // pausa de leitura: o botão se preenche e nenhum quadro é gasto
    function ler(tempo, depois) {
      if (nucleo) nucleo.setDriver(null);
      const ms = tempo / VELOCIDADES[vel];
      caixa.style.setProperty("--leitura", `${Math.round(ms)}ms`);
      caixa.setAttribute("data-lendo", "");
      espera = window.setTimeout(() => { caixa.removeAttribute("data-lendo"); if (tocando) depois(); else repousar(); }, ms);
    }

    /* ---------- Começar, pausar e devolver a página ---------- */
    const suave = () => window.MDNLenis; // a rolagem suave descansa enquanto esta anda
    function repousar() {
      window.clearTimeout(espera);
      window.cancelAnimationFrame(quadro);
      quadro = 0;
      fase = null;
      caixa.removeAttribute("data-lendo");
      if (nucleo) nucleo.setDriver(null);
      if (suave()) suave().start();
    }

    function comecar() {
      if (suave()) suave().stop();
      if (maximo() - window.scrollY < 4) window.scrollTo({ top: 0, behavior: "instant" }); // no fim: recomeça
      medir();
      const y = window.scrollY;
      atual = ondeEsta(y);
      tocando = true;
      abrirPainel(true);
      pintar();
      pintarParada();
      if (paradas[atual].ate > y + 40) descer(paradas[atual]);
      else viajar(atual + 1);
    }

    // pausa pelo próprio botão: o painel fica aberto para seguir passo a passo
    function pausar() {
      tocando = false;
      repousar();
      pintar();
    }

    // gesto da pessoa: para tudo e recolhe o painel (o que ela fizer depois já é rolagem dela)
    function parar() {
      if (!tocando && !fase && !aberto()) return;
      tocando = false;
      repousar();
      abrirPainel(false);
      pintar();
    }

    function saltar(direcao) {
      medir();
      if (!fase) atual = ondeEsta(window.scrollY);
      if (suave()) suave().stop();
      const alvo = atual + direcao;
      if (paradas[alvo]) viajar(alvo);
    }

    botao.addEventListener("click", () => (tocando ? pausar() : comecar()));

    // a entrada pelo menu do celular: o menu fecha (js/main.js escuta o clique) e o foco vai para o botão de pausar
    const extras = document.querySelector(".header__panel-extras");
    if (extras) {
      const entrada = document.createElement("button");
      entrada.type = "button";
      entrada.className = "header__panel-extra";
      entrada.dataset.fechaMenu = "";
      entrada.innerHTML = '<svg class="icon" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>Rolagem automática';
      entrada.addEventListener("click", () => window.setTimeout(() => { comecar(); botao.focus({ preventScroll: true }); }, 0));
      extras.append(entrada);
    }
    passos.forEach((b) => b.addEventListener("click", () => saltar(Number(b.dataset.passo))));
    botaoVel.addEventListener("click", () => { vel = (vel + 1) % VELOCIDADES.length; pintarVelocidade(); });

    /* ---------- Gestos que devolvem o controle ---------- */
    const daqui = (evento) => evento.target instanceof Node && caixa.contains(evento.target);
    // na captura: assim o primeiro "clique" da roda já é da pessoa, antes de a rolagem suave (parada) descartá-lo
    window.addEventListener("wheel", parar, { passive: true, capture: true });
    // tocar no próprio botão não é um gesto de rolagem: parar aqui fazia o toque em "Pausar" recomeçar a rolagem
    window.addEventListener("touchstart", (e) => { if (!daqui(e)) parar(); }, { passive: true, capture: true });
    window.addEventListener("keydown", (e) => {
      if (daqui(e) && ["Enter", " ", "Spacebar"].includes(e.key)) return; // é o botão em foco
      if (daqui(e) && e.key === "Tab" && (e.target !== botao || (e.shiftKey && aberto()))) return; // anda dentro do painel
      if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " ", "Spacebar", "Escape", "Tab"].includes(e.key)) parar();
    });
    window.addEventListener("pointerdown", (e) => {
      if (daqui(e)) return;
      if (e.pointerType === "mouse" && e.clientX >= raiz.clientWidth) return parar(); // barra de rolagem
      if (e.target.closest && e.target.closest("a, button, summary, input, select, textarea, [role='button']")) parar();
    });
    window.addEventListener("scroll", () => {
      // com o painel em pausa, rolar também o recolhe (o aviso do último passo daqui ainda chega depois: por isso a folga)
      if ((tocando || fase || aberto()) && Math.abs(window.scrollY - esperado) > 3) parar();
    }, { passive: true });
    document.addEventListener("visibilitychange", () => { if (document.hidden) parar(); });
    document.addEventListener("focusin", (e) => { if (!daqui(e)) parar(); }); // Tab, leitor de tela, âncora
    document.addEventListener("mdn:modal", (e) => { if (e.detail.aberto) parar(); });
    // o layout mudou no meio do caminho: mede de novo e segue para a mesma parada
    const refazer = () => {
      if (!tocando && !fase) return;
      medir();
      if (fase) viajar(atual); else esperado = window.scrollY;
    };
    if (nucleo) { let primeira = true; nucleo.onMeasure(() => { if (!primeira) refazer(); primeira = false; }); }
    else window.addEventListener("resize", refazer);
    if (reduzir.addEventListener) reduzir.addEventListener("change", (e) => { if (e.matches) { parar(); caixa.remove(); document.querySelectorAll("[data-fecha-menu]").forEach((b) => b.remove()); delete raiz.dataset.tour; } });

    pintarVelocidade();
    pintar();
  } catch (erro) {
    if (window.console) console.error("[MDN] Falha na rolagem automática:", erro);
  }
})();
