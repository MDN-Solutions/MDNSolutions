/*
 * Fibras luminosas da MDN: ponto de entrada (só na página inicial).
 *
 * O que faz:
 * - espera a página carregar e o navegador ficar ocioso; só então baixa o motor (motor.js), que
 *   nunca atrasa a primeira tela. Até lá, e se algo falhar, a ilustração original do hero fica no lugar;
 * - cria uma única camada de desenho atrás do conteúdo (canvas decorativo: aria-hidden, sem cliques);
 * - lê o progresso das cenas de js/scenes.js (window.MDNScenes), sem criar outra rolagem nem outra
 *   suavização; se as cenas estiverem desligadas, calcula o progresso pela posição do hero;
 * - movimento reativo: as fibras ganham "energia" com a rolagem, o teclado e o ponteiro, desaceleram
 *   sozinhas e param (repouso); o desenho só roda enquanto há algo mudando e o hero está na tela;
 * - escolhe o nível de qualidade pelo aparelho e baixa o nível se os quadros ficarem lentos;
 * - controle visível para pausar ("Pausar efeitos"); "reduzir movimento" começa pausado.
 *
 * Monograma: data-monograma no <html> ("fibras" = monograma feito de fibras; "3d" = monograma em
 * three.js, js/hero3d.min.js). O endereço pode trocar para comparar: ?monograma=3d ou ?monograma=fibras.
 * Testes e comparação: ?fibras=alto|medio|baixo|estatico|off e window.__fibras.
 */

const root = document.documentElement;
const params = new URLSearchParams(window.location.search);
const CHAVE_PREFERENCIA = "mdn:fibras";

const monograma = (() => {
  const pedido = params.get("monograma");
  if (pedido === "3d" || pedido === "fibras") return pedido;
  return root.dataset.monograma === "3d" ? "3d" : "fibras";
})();
const pedidoNivel = params.get("fibras");

const estado = {
  ativo: false,
  modo: null, // "animado" | "estatico"
  nivel: null,
  motivo: "",
  quadros: 0,
  repouso: false,
  visivel: false,
  monograma,
  renderer: "",
  erro: null,
  criadaEm: null,
};

let api = null; // ações para testes e para o controle
window.__fibras = {
  estado: () => ({ ...estado }),
  pausar: () => api && api.escolher("pausado"),
  retomar: () => api && api.escolher("ativo"),
};

const hero = document.querySelector(".hero");
const palco = hero && hero.querySelector(".hero__stage");
const arte = hero && hero.querySelector(".hero__art");
const copia = hero && hero.querySelector(".hero__copy");
// textos e botões que a luz não pode atrapalhar (no máximo 8: o limite do shader)
const SELETORES_PROTECAO = [".header__nav", ".header__actions", ".hero__eyebrow", ".hero__title", ".hero__subtitle", ".hero__actions", ".hero__recent", ".hero__place"];

function lerPreferencia() {
  try {
    const v = window.localStorage.getItem(CHAVE_PREFERENCIA);
    return v === "pausado" || v === "ativo" ? v : null;
  } catch {
    return null;
  }
}
function salvarPreferencia(v) {
  try {
    window.localStorage.setItem(CHAVE_PREFERENCIA, v);
  } catch {
    /* navegação privada sem armazenamento: vale só nesta visita */
  }
}

function carregarCss(href) {
  return new Promise((ok) => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = href;
    link.onload = () => ok(true);
    link.onerror = () => ok(false);
    document.head.appendChild(link);
  });
}

// a página já injeta este módulo depois do load, com o navegador ocioso (index.html); se ele vier antes
// (outra página, teste), espera o load do mesmo jeito
function depoisDoCarregamento(fn) {
  if (document.readyState === "complete") fn();
  else window.addEventListener("load", () => ("requestIdleCallback" in window ? window.requestIdleCallback(fn, { timeout: 2500 }) : window.setTimeout(fn, 600)), { once: true });
}

// mesmos atributos de criarMotor (motor.js): a sonda cria o contexto que o motor depois reaproveita
const ATRIBUTOS_GL = { antialias: false, alpha: false, depth: false, stencil: false, premultipliedAlpha: false, preserveDrawingBuffer: false, powerPreference: "default" };
const SOFTWARE = /swiftshader|llvmpipe|softpipe|software|basic render/i;
const NIVEIS_URL = ["alto", "medio", "baixo", "estatico"];

function escolherNivel(renderer, NIVEIS) {
  if (pedidoNivel && NIVEIS[pedidoNivel]) return { nivel: pedidoNivel, motivo: "pedido-pela-url", fixo: true };
  if (pedidoNivel === "estatico") return { nivel: "baixo", estatico: true, motivo: "pedido-pela-url", fixo: true };
  if (SOFTWARE.test(renderer)) return { nivel: "baixo", estatico: true, motivo: "renderizacao-por-software" };
  const mem = navigator.deviceMemory;
  const cpu = navigator.hardwareConcurrency || 4;
  if (navigator.connection && navigator.connection.saveData) return { nivel: "baixo", motivo: "economia-de-dados" };
  if (window.matchMedia("(pointer: coarse)").matches) return { nivel: mem >= 6 && cpu >= 8 ? "medio" : "baixo", motivo: "aparelho-de-toque" };
  if ((mem === undefined || mem >= 8) && cpu >= 8) return { nivel: "alto", motivo: "computador" };
  return { nivel: "medio", motivo: "computador-modesto" };
}

async function iniciar() {
  if (!hero || !palco || !arte || !copia) return;
  if (pedidoNivel === "off") {
    estado.motivo = "desligado-pela-url";
    return;
  }
  if (!("WebGL2RenderingContext" in window)) {
    estado.motivo = "sem-webgl2";
    return;
  }

  // Sonda, antes de baixar o motor: a camada já pede o contexto WebGL2 (o motor reaproveita o mesmo).
  // Sem placa de vídeo (renderização por software), nem um quadro parado compensa: o processador faz o
  // trabalho da placa e o navegador ainda copia o quadro de volta para compor a página. Nesses casos fica a
  // ilustração original do hero, e nada mais é baixado. ?fibras=alto|medio|baixo|estatico força as fibras.
  let canvas = document.createElement("canvas");
  canvas.className = "fibras-camada";
  canvas.setAttribute("aria-hidden", "true");
  const sonda = canvas.getContext("webgl2", ATRIBUTOS_GL);
  if (!sonda) {
    estado.motivo = "sem-webgl2";
    return;
  }
  const info = sonda.getExtension("WEBGL_debug_renderer_info");
  estado.renderer = String((info && sonda.getParameter(info.UNMASKED_RENDERER_WEBGL)) || sonda.getParameter(sonda.RENDERER) || "");
  if (SOFTWARE.test(estado.renderer) && !NIVEIS_URL.includes(pedidoNivel)) {
    estado.motivo = "renderizacao-por-software";
    const perda = sonda.getExtension("WEBGL_lose_context");
    if (perda) perda.loseContext();
    canvas = null;
    return;
  }

  let controle = null;
  let motor = null;
  // tudo o que as fibras ligam na página (ouvintes, observador, temporizadores) sai junto quando elas desistem
  const sinal = new AbortController();
  const limpezas = [];

  const desistir = (motivo, erro) => {
    estado.ativo = false;
    estado.motivo = motivo;
    sinal.abort();
    limpezas.splice(0).forEach((fn) => {
      try {
        fn();
      } catch {
        /* nada a fazer */
      }
    });
    if (erro) {
      estado.erro = String(erro && erro.message ? erro.message : erro).slice(0, 200);
      if (window.console) console.warn("[MDN] Fibras desligadas:", estado.erro);
    }
    root.classList.remove("fibras-ativas");
    hero.classList.remove("hero--fibras");
    if (motor) motor.destruir();
    if (canvas) canvas.remove();
    if (controle) controle.remove();
    motor = null;
  };

  try {
    const [cssOk, modMotor, modCena] = await Promise.all([carregarCss("/assets/fibras/fibras.css"), import("./motor.js"), import("./cena-hero.js")]);
    if (!cssOk) throw new Error("fibras.css não carregou");
    const { criarMotor, NIVEIS, ORDEM_NIVEIS } = modMotor;
    const { comporHero, FIM_ABERTURA } = modCena;

    document.body.prepend(canvas);
    estado.criadaEm = performance.now();

    motor = criarMotor(canvas, { aoPerder: () => desistir("contexto-perdido") });
    if (!motor) {
      desistir("sem-webgl2");
      return;
    }
    estado.renderer = motor.info.renderer;
    await motor.preparar();

    const escolha = escolherNivel(motor.info.renderer, NIVEIS);
    let nivelFixo = !!escolha.fixo;
    let estaticoForcado = !!escolha.estatico;
    estado.motivo = escolha.motivo;
    motor.redimensionar(canvas.clientWidth, canvas.clientHeight);
    motor.definirNivel(escolha.nivel);
    estado.nivel = escolha.nivel;

    /* ---------- modo: animado ou estático (pausado) ---------- */
    const reduzir = window.matchMedia("(prefers-reduced-motion: reduce)");
    const decidirModo = () => {
      const pref = lerPreferencia();
      if (pref === "ativo") return "animado";
      if (pref === "pausado") return "estatico";
      return reduzir.matches || estaticoForcado ? "estatico" : "animado";
    };

    /* ---------- controle de pausa ---------- */
    controle = document.createElement("button");
    controle.type = "button";
    controle.className = "fibras-controle";
    controle.innerHTML =
      '<svg class="fibras-controle__icone" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">' +
      '<path d="M3 18c5-1 8-8 18-11M3 13c5-.5 9-4 18-5M3 8c6 .5 10 2 18 3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>' +
      '<path class="fibras-controle__risco" d="M5 20 19 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>' +
      '<span class="fibras-controle__rotulo"></span>';
    const rotulo = controle.querySelector(".fibras-controle__rotulo");
    // dentro da área da ilustração: fica junto do efeito, não cobre textos e entra na ordem do teclado
    // logo depois do conteúdo do hero
    arte.appendChild(controle);

    /* ---------- laço de desenho ---------- */
    let modo = decidirModo();
    let raf = 0;
    let ultimo = 0;
    let t0 = performance.now();
    let tempo = 0.8;
    let energia = 1;
    let ultimaCena = { q: -1, x: -1 };
    let ultimasAncoras = "";
    const ponteiro = { x: 0, y: 0, ax: 0, ay: 0 };
    const usaPonteiro = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    let estatico = null; // último quadro estático: { chave, y0, quando }
    let pendenteEstatico = 0;
    let mediaDt = 0;
    let lentos = 0;
    let desdeMudanca = 0;
    let primeiro = true;

    const pedir = () => {
      if (!raf && !document.hidden && motor) raf = window.requestAnimationFrame(quadro);
    };

    const atualizarControle = () => {
      const pausado = modo === "estatico";
      controle.dataset.estado = pausado ? "pausado" : "ativo";
      const pausadoPelaPessoa = lerPreferencia() === "pausado";
      rotulo.textContent = pausado ? (pausadoPelaPessoa ? "Retomar efeitos" : "Ativar efeitos") : "Pausar efeitos";
      controle.title = pausado ? "Ligar o movimento das fibras luminosas" : "Pausar o movimento das fibras luminosas";
      estado.modo = modo;
    };

    const aplicarModo = (novo) => {
      modo = novo;
      estatico = null;
      canvas.style.transform = "";
      if (novo === "animado") {
        energia = 1;
        ultimo = 0;
        // ao retomar não repete a abertura
        if (!primeiro) t0 = Math.min(t0, performance.now() - FIM_ABERTURA * 1000);
      }
      atualizarControle();
      pedir();
    };

    api = {
      escolher(v) {
        salvarPreferencia(v);
        aplicarModo(v === "ativo" ? "animado" : "estatico");
      },
    };
    controle.addEventListener("click", () => api.escolher(modo === "estatico" ? "ativo" : "pausado"));
    if (reduzir.addEventListener) reduzir.addEventListener("change", () => aplicarModo(decidirModo()), { signal: sinal.signal });
    atualizarControle();

    const lerCena = () => {
      const cenas = window.MDNScenes;
      const s = cenas && cenas.read ? cenas.read("hero") : null;
      if (s) return { q: s.q, x: s.x, fixo: !!s.pinned, modo: cenas.mode };
      // cenas desligadas (movimento reduzido ou erro): a cena calcula a saída pela posição da ilustração
      return { q: 0, x: 0, fixo: false, modo: "off" };
    };

    const caixa = (r) => ({ left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height });
    const medir = () => {
      const protecoes = [];
      for (const sel of SELETORES_PROTECAO) {
        const el = sel.startsWith(".header") ? document.querySelector(sel) : hero.querySelector(sel);
        if (!el) continue;
        const r = el.getBoundingClientRect();
        if (r.width < 1 || r.height < 1 || r.bottom < 0 || r.top > window.innerHeight) continue;
        protecoes.push([r.left, r.top, r.right, r.bottom]);
      }
      return { palco: caixa(palco.getBoundingClientRect()), arte: caixa(arte.getBoundingClientRect()), copia: caixa(copia.getBoundingClientRect()), protecoes };
    };

    const mostrar = (sim) => {
      if (estado.visivel === sim) return;
      estado.visivel = sim;
      canvas.style.visibility = sim ? "" : "hidden";
    };

    const montar = (cena, m, t, estaticoAgora) => {
      const { HW, HH } = motor.meia;
      return comporHero({
        W: canvas.clientWidth,
        H: canvas.clientHeight,
        HW,
        HH,
        retrato: !window.matchMedia("(min-width: 60em)").matches,
        t,
        q: cena.q,
        x: cena.x,
        fixo: cena.fixo,
        intensidade: cena.modo === "pin" ? 1 : 0.6,
        estatico: estaticoAgora,
        palco: m.palco,
        arte: m.arte,
        copia: m.copia,
        protecoes: m.protecoes,
        ponteiro: { x: ponteiro.x, y: ponteiro.y },
        monograma,
      });
    };

    const primeiroQuadro = () => {
      if (!primeiro) return;
      primeiro = false;
      root.classList.add("fibras-ativas");
      if (monograma === "fibras") hero.classList.add("hero--fibras");
      estado.ativo = true;
    };

    // Quadro parado (pausa, movimento reduzido, renderização por software): desenha uma vez e, ao rolar,
    // só desloca a camada junto com o palco. Quando a rolagem para, redesenha se a parte visível do palco
    // mudou bastante (por exemplo, a ilustração que estava abaixo da dobra no celular) ou se o layout mudou.
    let ultimaRolagem = 0;
    const desenharEstatico = (cena, m, agora) => {
      const rel = (v) => Math.round(v / 24);
      const chave = [canvas.clientWidth, canvas.clientHeight, Math.round(m.palco.height), ...m.protecoes.map((p) => rel(p[1] - m.palco.top)), rel(m.arte.top - m.palco.top)].join(",");
      const delta = estatico ? Math.round(m.palco.top - estatico.y0) : 0;
      const desloca = () => {
        canvas.style.transform = delta ? `translate3d(0, ${delta}px, 0)` : "";
      };
      if (estatico && estatico.chave === chave && Math.abs(delta) < canvas.clientHeight * 0.12) {
        desloca();
        return;
      }
      if (estatico && agora - ultimaRolagem < 200) {
        desloca();
        if (!pendenteEstatico) pendenteEstatico = window.setTimeout(() => ((pendenteEstatico = 0), pedir()), 240);
        return;
      }
      canvas.style.transform = "";
      if (motor.desenhar({ ...montar(cena, m, 99, true), tempo: 1.4 })) {
        estado.quadros++;
        estatico = { chave, y0: m.palco.top, quando: agora };
        primeiroQuadro();
      }
    };

    const adaptar = (dt) => {
      if (nivelFixo || ++desdeMudanca < 30) return;
      mediaDt = mediaDt ? mediaDt * 0.9 + dt * 0.1 : dt;
      if (mediaDt > 28) {
        if (++lentos < 45) return;
        const i = ORDEM_NIVEIS.indexOf(motor.nivel);
        if (i < ORDEM_NIVEIS.length - 1) {
          motor.definirNivel(ORDEM_NIVEIS[i + 1]);
          estado.nivel = motor.nivel;
          estado.motivo = "desempenho";
        } else {
          estaticoForcado = true;
          estado.motivo = "desempenho";
          if (lerPreferencia() !== "ativo") aplicarModo("estatico");
        }
        lentos = 0;
        desdeMudanca = 0;
        mediaDt = 0;
      } else {
        lentos = Math.max(0, lentos - 2);
      }
    };

    function quadro(agora) {
      raf = 0;
      if (!motor || motor.perdido || document.hidden) return;
      try {
        const dt = ultimo ? Math.min(250, agora - ultimo) : 16.7; // limite: evita saltos depois de pausas longas
        ultimo = agora;
        const cena = lerCena();
        const m = medir();
        const coberto = cena.modo === "pin" && cena.x >= 0.999;
        const visivel = m.palco.bottom > 0 && m.palco.top < window.innerHeight && !coberto;
        mostrar(visivel);
        if (!visivel) {
          estado.repouso = true;
          ultimo = 0;
          return;
        }
        if (modo === "estatico") {
          estado.repouso = true;
          desenharEstatico(cena, m, agora);
          ultimo = 0;
          return;
        }
        const t = (agora - t0) / 1000;
        energia *= Math.exp(-dt / 1300);
        if (usaPonteiro) {
          const k = 1 - Math.exp(-dt / 220);
          ponteiro.x += (ponteiro.ax - ponteiro.x) * k;
          ponteiro.y += (ponteiro.ay - ponteiro.y) * k;
        }
        const ancoras = [m.palco.top, m.arte.top, m.copia.top, canvas.clientWidth, canvas.clientHeight].map(Math.round).join(",");
        const mexendo =
          t < FIM_ABERTURA + 0.2 ||
          energia > 0.015 ||
          Math.abs(cena.q - ultimaCena.q) > 1e-4 ||
          Math.abs(cena.x - ultimaCena.x) > 1e-4 ||
          cena.fixo !== ultimaCena.fixo ||
          ancoras !== ultimasAncoras ||
          Math.abs(ponteiro.ax - ponteiro.x) + Math.abs(ponteiro.ay - ponteiro.y) > 0.002;
        ultimaCena = { q: cena.q, x: cena.x, fixo: cena.fixo };
        ultimasAncoras = ancoras;
        // o tempo das ondas anda com a energia: desacelera suave até parar
        tempo += (dt / 1000) * (t < FIM_ABERTURA ? 1 : Math.min(1, energia * 1.25));
        canvas.style.transform = "";
        if (motor.desenhar({ ...montar(cena, m, t, false), tempo })) {
          estado.quadros++;
          primeiroQuadro();
        }
        adaptar(dt);
        estado.repouso = !mexendo;
        if (mexendo) pedir();
        else ultimo = 0;
      } catch (erro) {
        desistir("erro", erro);
      }
    }

    /* ---------- sinais de interação: dão energia e acordam o desenho ---------- */
    let ultimoY = window.scrollY;
    const acordar = (forca) => {
      if (modo === "animado") energia = Math.min(1, Math.max(energia, forca));
      pedir();
    };
    window.addEventListener(
      "scroll",
      () => {
        ultimaRolagem = performance.now();
        const dy = Math.abs(window.scrollY - ultimoY);
        ultimoY = window.scrollY;
        acordar(0.45 + Math.min(0.55, dy / 300));
      },
      { passive: true, signal: sinal.signal },
    );
    window.addEventListener(
      "keydown",
      (ev) => {
        if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", " ", "Home", "End"].includes(ev.key)) acordar(1);
      },
      { passive: true, signal: sinal.signal },
    );
    if (usaPonteiro) {
      window.addEventListener(
        "pointermove",
        (ev) => {
          ponteiro.ax = (ev.clientX / window.innerWidth) * 2 - 1;
          ponteiro.ay = (ev.clientY / window.innerHeight) * 2 - 1;
          acordar(0.3);
        },
        { passive: true, signal: sinal.signal },
      );
    }
    if (window.MDNScenes && window.MDNScenes.subscribe) limpezas.push(window.MDNScenes.subscribe(() => pedir()));
    document.addEventListener(
      "visibilitychange",
      () => {
        if (document.hidden) {
          if (raf) window.cancelAnimationFrame(raf);
          raf = 0;
          ultimo = 0;
        } else {
          pedir();
        }
      },
      { signal: sinal.signal },
    );
    window.addEventListener("pageshow", () => pedir(), { signal: sinal.signal });
    limpezas.push(() => {
      if (raf) window.cancelAnimationFrame(raf);
      raf = 0;
      if (pendenteEstatico) window.clearTimeout(pendenteEstatico);
    });
    let medidaPendente = 0;
    let tamanho = `${canvas.clientWidth}x${canvas.clientHeight}`;
    const observador = new ResizeObserver(() => {
      // o primeiro aviso chega logo ao observar, sem mudança de tamanho: não redesenha à toa
      if (medidaPendente || `${canvas.clientWidth}x${canvas.clientHeight}` === tamanho) return;
      tamanho = `${canvas.clientWidth}x${canvas.clientHeight}`;
      medidaPendente = window.requestAnimationFrame(() => {
        medidaPendente = 0;
        if (!motor) return;
        motor.redimensionar(canvas.clientWidth, canvas.clientHeight);
        estatico = null;
        desdeMudanca = 0;
        pedir();
      });
    });
    observador.observe(canvas);
    limpezas.push(() => observador.disconnect());

    // testes e comparação: trocar o nível na hora
    window.__fibras.nivel = (n) => {
      if (!NIVEIS[n]) return;
      nivelFixo = true;
      motor.definirNivel(n);
      estado.nivel = n;
      estatico = null;
      pedir();
    };

    modo = decidirModo();
    aplicarModo(modo);
  } catch (erro) {
    desistir("erro", erro);
  }
}

depoisDoCarregamento(() => {
  iniciar();
});
