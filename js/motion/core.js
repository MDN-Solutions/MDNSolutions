/*
 * Núcleo de movimento da página inicial (JavaScript puro, sem dependências).
 *
 * Um único laço de quadros para a página. Ele só roda enquanto algo muda (rolagem, ponteiro, entrada) e
 * segue sempre a mesma ordem, para o navegador nunca recalcular o layout no meio do quadro:
 *   1. leitura     window.scrollY (a geometria das seções é medida só quando o layout muda)
 *   2. progresso   de cada cena [data-scene]
 *   3. escrita     transform, opacity e afins, direto em cada elemento que se move (js/motion/scenes.js)
 *
 * Antes, o progresso era gravado em variáveis CSS na seção. Como variáveis são herdadas, cada quadro recalculava
 * o estilo da seção inteira (100 a 190 elementos). Não volte a gravar valores de rolagem em um ancestral.
 *
 * Progresso de cada cena (0 a 1):
 *   e  entrada   enquanto o topo do trilho sobe do pé ao topo da tela
 *   q  história  o avanço da cena (com palco fixo, a distância rolada com ele preso; data-lead desconta o trecho
 *                em que o palco já está preso, mas ainda coberto pela cena anterior)
 *   x  saída     depois da história (com data-tail, a "cortina" em que a próxima seção cobre o palco)
 *   st estação   0 a N-1, com pausas (data-stations="N", data-hold; data-rest: descanso extra na primeira)
 *
 * Modos (html[data-scenes], definidos por window.MDNMotion no <head>): "pin" (palcos fixos), "lite" (telas
 * pequenas) ou ausente (movimento reduzido, sem suporte ou erro: página estática com todo o conteúdo).
 *
 * API: window.MDNMotion.core  { init, pause, resume, refresh, destroy, request, onMeasure, onRead, onFrame, ... }
 */
(function () {
  "use strict";

  const root = document.documentElement;
  const motion = window.MDNMotion;
  if (!motion) {
    root.removeAttribute("data-scenes");
    root.setAttribute("data-scenes-why", "off:sem-detector");
    if (window.console) console.warn("[MDN] Cenas de rolagem desligadas: o detector (window.MDNMotion) não está na página.");
    return;
  }

  const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
  const smooth = (t) => t * t * (3 - 2 * t);

  const SMOOTH = 0.2; // fração do caminho por quadro (a 60 Hz): suavização das cenas quando a rolagem é nativa (toque)
  const EPSILON = 0.0005;
  const TILT_SMOOTH = 0.12;

  const query = (text) => (motion.features.matchMedia ? window.matchMedia(text) : null);
  const reduceQuery = query("(prefers-reduced-motion: reduce)");
  const pinQuery = query("(min-width: 60em) and (min-height: 36em)");
  const canHover = query("(hover: hover) and (pointer: fine)");

  let mode = null;
  let vh = 0;
  let docMax = 0;
  let y = 0;
  let raf = 0;
  let last = 0;
  let snap = true; // primeiro quadro e depois de medir: sem inércia
  let running = false;
  let paused = false;
  let failed = false;
  let ended = false;
  let modal = false;
  let reported = "";

  let scroller = null; // rolagem suave (assets/premium/premium.js), quando existe
  let driver = null; // rolagem automática (assets/premium/apresentacao.js): enquanto existe, é ela quem anda
  let glide = null; // salto suave da rolagem suave, para os links do trilho terem a mesma curva das outras âncoras
  let dropScroller = null; // desliga a rolagem suave: sem o laço ela seguraria a roda do mouse

  const off = []; // desfaz cada ouvinte e observador no destroy()
  const measureFns = new Set();
  const readFns = new Set();
  const frameFns = new Set();

  const on = (target, type, fn, options) => {
    target.addEventListener(type, fn, options);
    off.push(() => target.removeEventListener(type, fn, options));
  };
  // matchMedia().addEventListener não existe no Safari 13 e anteriores
  const listen = (mq, fn) => {
    if (!mq) return;
    if (mq.addEventListener) { mq.addEventListener("change", fn); off.push(() => mq.removeEventListener("change", fn)); }
    else if (mq.addListener) { mq.addListener(fn); off.push(() => mq.removeListener(fn)); }
  };

  /* ---------- Cenas ---------- */
  const number = (value, fallback) => { const n = Number.parseFloat(value); return Number.isFinite(n) ? n : fallback; };
  const scenes = Array.from(document.querySelectorAll("[data-scene]")).map((el) => ({
    el,
    name: el.dataset.scene,
    box: el.querySelector("[data-pinbox]"),
    pin: el.hasAttribute("data-pin"),
    always: el.dataset.pin === "always", // palco fixo também no celular
    liteOnly: el.hasAttribute("data-lite-only"),
    tail: 0,
    lead: 0,
    stations: number(el.dataset.stations, 0),
    hold: clamp(number(el.dataset.hold, 0.2), 0, 0.45),
    rest: clamp(number(el.dataset.rest, 0), 0, 0.4),
    end: el.dataset.q === "end",
    enabled: false,
    pinned: false,
    top: 0, height: 0, boxHeight: 0, anchorTop: 0,
    cur: { e: 0, q: 0, x: 0 },
    tgt: { e: 0, q: 0, x: 0 },
    v: { e: -1, q: -1, x: -1, st: 0 },
    live: null,
    update: null, // preenchido por js/motion/scenes.js
  }));

  function station(q, count, hold) {
    if (count < 2) return 0;
    const t = clamp(q) * (count - 1);
    const i = Math.min(count - 2, Math.floor(t));
    return i + smooth(clamp((t - i - hold) / (1 - 2 * hold)));
  }

  function report(why) {
    if (why === reported || !window.console) return;
    reported = why;
    const expected = why === "pin" || why === "lite:tela-pequena" || why === "off:movimento-reduzido";
    (expected ? console.info : console.warn).call(console, "[MDN] Cenas de rolagem: " + why);
  }

  // erro inesperado: devolve a página ao layout estático (todo o conteúdo visível) e diz por quê
  function fail(error) {
    if (failed) return;
    failed = true;
    scenes.forEach((s) => { s.enabled = false; });
    frameFns.clear(); // quem só lê a rolagem (cabeçalho, seção ativa) continua funcionando
    try { if (motion.hero) motion.hero.destroy(); if (api.scenes) api.scenes.clear(); } catch (e) { /* nada a limpar */ }
    mode = null;
    root.removeAttribute("data-scenes");
    root.removeAttribute("data-engine");
    root.setAttribute("data-scenes-why", "off:erro-no-motor");
    if (window.console) console.error("[MDN] Cenas de rolagem desligadas por erro:", error);
  }
  const guard = (fn) => (...args) => {
    try { return fn(...args); } catch (error) { fail(error); return undefined; }
  };

  function applyMode() {
    if (failed) return;
    const result = motion.apply();
    const changed = mode !== result.mode;
    mode = result.mode;
    if (changed && api.scenes) api.scenes.clear();
    if (mode) root.setAttribute("data-engine", "on");
    scenes.forEach((s) => {
      s.pinned = s.pin && (mode === "pin" || (mode === "lite" && s.always));
      s.enabled = mode !== null && !(s.liteOnly && mode === "pin");
      s.tail = mode === "pin" ? number(s.el.dataset.tail, 0) : 0;
      s.live = null;
      s.el.removeAttribute("data-live");
      s.el.removeAttribute("data-covered");
    });
    if (api.scenes) api.scenes.build(mode);
    report(result.why);
  }

  /* ---------- Medidas (só quando o layout muda) ---------- */
  const measure = guard(() => {
    vh = window.innerHeight;
    y = window.scrollY;
    docMax = Math.max(0, root.scrollHeight - vh);
    scenes.forEach((s) => {
      if (!s.enabled) return;
      const rect = s.el.getBoundingClientRect();
      s.top = rect.top + y;
      s.height = rect.height;
      s.boxHeight = s.box ? s.box.offsetHeight : vh;
      s.lead = s.pinned ? number(s.el.dataset.lead, 0) * s.boxHeight : 0;
      const anchor = s.end && s.el.dataset.qAnchor ? s.el.querySelector(s.el.dataset.qAnchor) : null;
      s.anchorTop = anchor ? anchor.getBoundingClientRect().top + y : 0;
      s.v.q = -1; // força reescrever: medidas em px podem ter mudado
    });
    if (api.scenes) api.scenes.measure();
    measureFns.forEach((fn) => fn(state()));
    snap = true;
    request();
  });

  const state = () => ({ y, vh, docMax, mode });

  /* ---------- Progresso ---------- */
  function target(s) {
    const t = s.tgt;
    if (s.pinned) {
      const box = s.boxHeight;
      const length = Math.max(1, s.height - box);
      const tail = Math.min(length - 1, s.tail * box);
      const story = Math.max(1, length - tail - s.lead);
      const start = s.top + s.lead;
      t.e = clamp((y + box - s.top) / box);
      t.q = clamp((y - start) / story);
      t.x = tail > 0 ? clamp((y - start - story) / tail) : clamp((y - s.top - length) / box);
      return;
    }
    const H = s.height;
    t.e = clamp((y + vh - s.top) / vh);
    if (s.end) {
      // última seção: nunca chega ao meio da tela, então o progresso vai até o fim do documento
      const from = s.anchorTop ? s.anchorTop - vh * 0.72 : s.top - vh * 0.85;
      const to = s.anchorTop ? Math.min(docMax, s.anchorTop - vh * 0.25) : docMax;
      t.q = clamp((y - from) / Math.max(1, to - from));
    } else {
      t.q = clamp(((y + vh - s.top) / (H + vh) - 0.16) / 0.68);
    }
    t.x = clamp((y - (s.top + H - vh)) / vh);
  }

  function step(now) {
    const dt = last ? Math.min(64, now - last) : 16.667;
    last = now;
    // quem rola anda antes da leitura, no mesmo quadro
    const gliding = driver ? driver(now) : scroller ? scroller(now) : false;
    y = window.scrollY;
    // leituras de quem depende da rolagem, antes de qualquer escrita
    readFns.forEach((fn) => fn(y, vh, docMax));

    // uma suavização só: com a rolagem suave ligada, as cenas seguem a posição direto
    const k = snap || scroller || driver ? 1 : 1 - Math.pow(1 - SMOOTH, dt / 16.667);
    let moving = gliding;
    for (const s of scenes) {
      if (!s.enabled) continue;
      target(s);
      let changed = false;
      for (const key of ["e", "q", "x"]) {
        const diff = s.tgt[key] - s.cur[key];
        if (Math.abs(diff) < EPSILON) s.cur[key] = s.tgt[key];
        else { s.cur[key] += diff * k; moving = moving || s.cur[key] !== s.tgt[key]; }
        if (s.cur[key] !== s.v[key]) { s.v[key] = s.cur[key]; changed = true; }
      }
      if (s.stations > 1) s.v.st = station((s.cur.q - s.rest) / (1 - s.rest), s.stations, s.hold);

      // só pede will-change enquanto a cena está perto da tela
      const near = y + vh * 1.5 > s.top && y - vh * 0.5 < s.top + s.height;
      if (s.live !== near) { s.live = near; s.el.setAttribute("data-live", String(near)); }
      // palco totalmente coberto pela seção seguinte: deixa de pintar e sai da ordem de foco
      if (s.pinned && s.tail > 0) {
        const covered = s.cur.x >= 0.999;
        if (covered !== s.covered) { s.covered = covered; s.el.toggleAttribute("data-covered", covered); }
      }
      if (changed && s.update) s.update(s.v, y);
    }
    if (tick(dt)) moving = true;
    frameFns.forEach((fn) => { if (fn({ now, dt, y, vh, snap })) moving = true; });
    snap = false;
    return moving;
  }

  const frame = guard((now) => {
    raf = 0;
    if (paused || !running) return;
    if (step(now)) request();
    else last = 0; // tudo parado: nenhum quadro até o próximo gesto
  });

  function request() {
    if (!raf && running && !paused) raf = window.requestAnimationFrame(frame);
  }
  function stop() {
    running = false;
    if (raf) window.cancelAnimationFrame(raf);
    raf = 0;
    last = 0;
  }

  /* ---------- Inclinação pelo ponteiro ([data-stage] e [data-tilt-scene]) ---------- */
  const tilts = [];
  function tilt(el, max, write) {
    const t = { el, max, write, x: 0, y: 0, tx: 0, ty: 0, w: "" };
    tilts.push(t);
    const move = (event) => {
      const r = el.getBoundingClientRect();
      t.tx = clamp(((event.clientX - r.left) / r.width) * 2 - 1, -1, 1);
      t.ty = clamp(((event.clientY - r.top) / r.height) * 2 - 1, -1, 1);
      el.setAttribute("data-active", "true");
      request();
    };
    const leave = () => { t.tx = t.ty = 0; el.removeAttribute("data-active"); request(); };
    const up = (event) => { if (event.pointerType === "touch") leave(); };
    el.addEventListener("pointermove", move, { passive: true });
    el.addEventListener("pointerleave", leave);
    el.addEventListener("pointercancel", leave);
    el.addEventListener("pointerup", up);
    t.off = () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      el.removeEventListener("pointercancel", leave);
      el.removeEventListener("pointerup", up);
      el.removeAttribute("data-active");
    };
    return t;
  }
  function tick(dt) {
    let moving = false;
    for (const t of tilts) {
      if (t.x === t.tx && t.y === t.ty) continue;
      const k = 1 - Math.pow(1 - TILT_SMOOTH, dt / 16.667);
      t.x += (t.tx - t.x) * k;
      t.y += (t.ty - t.y) * k;
      if (Math.abs(t.tx - t.x) < 0.004) t.x = t.tx;
      if (Math.abs(t.ty - t.y) < 0.004) t.y = t.ty;
      t.write(t);
      moving = true;
    }
    return moving;
  }
  function clearTilts() { tilts.splice(0).forEach((t) => t.off()); }

  /* ---------- Links e foco dentro dos palcos fixos ---------- */
  const start = (s) => s.top + s.lead;
  const storyLength = (s) => Math.max(1, s.height - s.boxHeight - s.lead - s.tail * s.boxHeight);

  // salto sem deslizar (o scroll-behavior: smooth do CSS não vale aqui: o foco já aconteceu)
  function jumpTo(top) {
    window.scrollTo({ top, behavior: "instant" });
  }

  // rolagem em que a estação i de um palco fixo está inteira na tela
  const stationTop = (s, i) => start(s) + (s.rest + (1 - s.rest) * (i / Math.max(1, s.stations - 1))) * storyLength(s);

  // leva a rolagem ao ponto do trilho em que o projeto indicado está em destaque
  function goToPanel(panel, behavior) {
    const s = scenes.find((item) => item.el === panel.closest("[data-pin]"));
    if (!s || !s.pinned || s.stations < 2) return false;
    const top = stationTop(s, Number.parseInt(panel.dataset.railPanel || "0", 10));
    if (behavior === "smooth" && glide) glide(top);
    else window.scrollTo({ top, behavior: behavior === "jump" ? "instant" : behavior });
    return true;
  }
  const panelOf = (hash) => {
    let id = "";
    try { id = decodeURIComponent(hash.replace(/^#/, "")); } catch (e) { return null; }
    const el = id ? document.getElementById(id) : null;
    return el && el.hasAttribute("data-rail-panel") ? el : null;
  };

  function onClick(event) {
    const link = event.target.closest && event.target.closest('a[href^="#"]');
    if (!link || mode !== "pin" || event.metaKey || event.ctrlKey || event.shiftKey) return;
    const panel = panelOf(link.getAttribute("href"));
    if (panel && goToPanel(panel, "smooth")) {
      event.preventDefault();
      // o endereço acompanha o projeto (link que dá para copiar) e o Voltar volta ao projeto anterior
      if (window.location.hash !== "#" + panel.id) window.history.pushState(null, "", "#" + panel.id);
    }
  }

  // Foco por teclado dentro de um palco fixo: o navegador rola pela posição do elemento na página, e com o palco
  // preso isso pode cair num trecho em que ele está coberto. Aqui a rolagem vai para onde o palco está inteiro.
  function onFocus(event) {
    if (!mode || !event.target.closest) return;
    // Clicar também dá foco. Se a página saltasse aqui, o botão sairia de baixo do mouse antes de ele ser solto, e o clique se perderia.
    if (!event.target.matches(":focus-visible")) return;
    if (mode === "pin") {
      const panel = event.target.closest("[data-rail-panel]");
      if (panel) { goToPanel(panel, "jump"); return; }
    }
    const s = scenes.find((item) => item.pinned && item.enabled && item.el.contains(event.target));
    if (!s) return;
    const now = window.scrollY;
    if (s.name === "hero") { if (now > s.top + storyLength(s) * 0.04) jumpTo(s.top); return; } // o texto só existe na abertura
    const first = start(s);
    const end = first + storyLength(s);
    if (now >= first && now <= end) return;
    jumpTo(s.stations > 1 && now < first ? first : end);
  }

  /* ---------- Endereço com #projeto ---------- */
  let userMoved = false; // depois do primeiro gesto, a abertura não corrige mais a rolagem
  function syncHash() {
    const panel = panelOf(window.location.hash);
    if (panel && mode === "pin") goToPanel(panel, "jump");
  }

  /* ---------- Brilho que segue o mouse ([data-spotlight]) ---------- */
  function spotlight() {
    if (!canHover || !canHover.matches) return;
    let pending = 0;
    document.querySelectorAll("[data-spotlight]").forEach((el) => {
      on(el, "pointermove", (event) => {
        if (event.pointerType !== "mouse" || !mode || pending) return;
        pending = window.requestAnimationFrame(() => {
          pending = 0;
          const r = el.getBoundingClientRect();
          el.style.setProperty("--mx", Math.round(((event.clientX - r.left) / r.width) * 100) + "%");
          el.style.setProperty("--my", Math.round(((event.clientY - r.top) / r.height) * 100) + "%");
        });
      }, { passive: true });
    });
  }

  /* ---------- Ciclo de vida ---------- */
  const init = guard(() => {
    if (running || ended) return; // idempotente: não duplica ouvintes; destroy() é definitivo
    running = true;
    paused = false;
    const relayout = guard(() => { applyMode(); measure(); });
    on(window, "scroll", request, { passive: true });
    on(window, "resize", relayout);
    on(window, "load", () => {
      measure();
      if (userMoved) return;
      syncHash();
      window.setTimeout(() => { if (!userMoved && running) syncHash(); }, 250);
    });
    on(window, "hashchange", syncHash);
    ["wheel", "touchstart", "keydown", "pointerdown"].forEach((name) => on(window, name, () => { userMoved = true; }, { passive: true, once: true }));
    on(document, "visibilitychange", () => (document.hidden || modal ? pause() : resume()));
    // visor de projetos aberto (assets/premium/visor.js): a página atrás não gasta nenhum quadro
    on(document, "mdn:modal", (event) => { modal = event.detail.aberto; if (modal) pause(); else resume(); });
    on(document, "click", onClick);
    on(document, "focusin", onFocus);
    listen(reduceQuery, relayout);
    listen(pinQuery, relayout);
    spotlight();
    if ("ResizeObserver" in window) {
      let height = document.body.offsetHeight;
      const ro = new ResizeObserver(() => {
        if (document.body.offsetHeight === height) return;
        height = document.body.offsetHeight;
        measure();
      });
      ro.observe(document.body);
      off.push(() => ro.disconnect());
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => running && measure());
    applyMode();
    measure();
    window.requestAnimationFrame(syncHash);
  });

  function pause() { paused = true; last = 0; if (raf) { window.cancelAnimationFrame(raf); raf = 0; } }
  function resume() { if (!paused) return; paused = false; request(); }
  function destroy() {
    ended = true;
    stop();
    off.splice(0).forEach((fn) => fn());
    if (motion.hero) motion.hero.destroy();
    if (api.scenes) api.scenes.clear();
    clearTilts();
    if (dropScroller) dropScroller();
    scroller = dropScroller = driver = glide = null;
    measureFns.clear(); readFns.clear(); frameFns.clear();
    scenes.forEach((s) => { s.el.removeAttribute("data-live"); s.el.removeAttribute("data-covered"); });
    root.removeAttribute("data-scenes");
    root.removeAttribute("data-engine");
    mode = null;
  }
  // os scripts são "defer": o DOMContentLoaded só acontece depois do último, com todos os módulos registrados
  // (durante eles o readyState já é "interactive", então só "complete" significa que o evento passou)
  if (document.readyState !== "complete") document.addEventListener("DOMContentLoaded", init, { once: true });
  else window.setTimeout(init, 0);

  const add = (set) => (fn) => { set.add(fn); return () => set.delete(fn); };

  const api = (motion.core = {
    init, pause, resume, refresh: measure, destroy, request, state,
    onMeasure(fn) { if (running) fn(state()); return add(measureFns)(fn); }, // fn({ y, vh, docMax, mode }): layout mudou, hora de medir
    onRead: add(readFns), // fn(y, vh, docMax): a cada quadro, antes das escritas
    onFrame: add(frameFns), // fn({ now, dt, y, vh, snap }): depois das cenas; devolva true para continuar
    // fn(agora) → true enquanto a rolagem suave ainda anda; slide(top) vai até lá com a curva dela
    setScroller(fn, drop, slide) { scroller = fn; dropScroller = drop; glide = slide; },
    setDriver(fn) { driver = fn; if (fn) request(); }, // o mesmo contrato, para quem conduz a página por um tempo
    scenes: null,
    list: scenes,
    tilt, clearTilts, goToPanel, stationTop, start, storyLength,
    isRunning: () => raf !== 0,
  });
})();
