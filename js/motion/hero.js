/*
 * Hero "Monumento" e a passagem para Projetos. Precisa de js/motion/core.js e js/motion/scenes.js antes.
 *
 * Uma história só, conduzida pela rolagem (p = 0 a 1, com o palco do hero preso à tela):
 *   0,00 a 0,20  o texto sai; as prévias dos outros projetos se afastam
 *   0,03 a 0,37  a prévia do primeiro projeto voa até o vão do D e vira a tela que está lá dentro
 *   0,30 a 0,62  a câmera atravessa o D
 *   0,62 a 0,97  a tela pousa exatamente sobre a captura em HTML do primeiro projeto, com o fundo já se abrindo
 *   1,00         o canvas some; dali em diante é só HTML
 *
 * Camadas de segurança, da mais simples para a mais rica:
 *   - sem JS ou com movimento reduzido: imagem parada, prévias e texto em fluxo normal;
 *   - sem WebGL ou sem aceleração de vídeo (e também economia de dados, pouca memória, erro, contexto perdido ou
 *     aparelho que não acompanha nem com a resolução reduzida): a imagem se aproxima pelo D e a
 *     própria prévia em HTML cresce até o lugar do projeto. A história é a mesma;
 *   - com WebGL: js/hero3d.min.js, baixado depois do carregamento e desenhado só quando algo muda.
 */
(function () {
  "use strict";
  const core = window.MDNMotion && window.MDNMotion.core;
  const hero = document.querySelector(".hero");
  if (!core || !hero) return;

  const $ = (sel, el = hero) => el.querySelector(sel);
  const stage = $(".hero__stage"), art = $(".hero__scene"), poster = $(".hero__poster img"), shade = $(".hero__shade");
  const bg = $(".hero__bg"), copy = $(".hero__copy"), recent = $(".hero__recent"), label = $(".hero__recent-label");
  const cards = Array.from(hero.querySelectorAll(".hero__recent-link"));
  const projects = document.getElementById("projetos");
  const firstCase = $(".case", projects), shot = $(".case__main img", firstCase);
  const scene = core.list.find((s) => s.name === "hero");
  const caseScene = core.list.find((s) => s.el === firstCase);
  if (!stage || !shot || !scene || !cards.length) return;
  if (caseScene) caseScene.landable = true;
  core.landing = 0; // o primeiro projeto espera a tela pousar (js/motion/scenes.js)

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const range = (p, a, b) => clamp((p - a) / (b - a));
  const smooth = (t) => t * t * (3 - 2 * t);
  const inOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const lerp = (a, b, t) => a + (b - a) * t;
  const n = (v, d = 3) => String(+v.toFixed(d));
  const set = (el, prop, value) => { if (el && el.style[prop] !== value) el.style[prop] = value; };

  const MEET = 0.37; // ponto da rolagem em que a prévia encontra a tela dentro do D

  let gl = null; // cena 3D ativa
  let ready = false; // 3D pronto e assumido (a troca só acontece em repouso)
  let loading = false;
  let p = -1, light = 0;
  const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
  let rest = [], land = null; // geometria: prévias em repouso e lugar do pouso
  let slow = 0, seen = 0, giveUp = false, weak = false; // qualidade adaptativa

  /* ---------- Geometria ---------- */
  // posição no layout, sem transformações (o que o movimento escreve não atrapalha a medida)
  function layoutRect(el, until) {
    let x = 0, y = 0;
    for (let node = el; node && node !== until; node = node.offsetParent) {
      x += node.offsetLeft; y += node.offsetTop;
      if (node !== el) { x += node.clientLeft; y += node.clientTop; }
    }
    return { x, y, w: el.offsetWidth, h: el.offsetHeight };
  }

  function measure({ vh, mode }) {
    if (!mode) { release(); clear(); scheduled = false; return; }
    core.landedAt = scene.top + Math.max(1, scene.height - scene.boxHeight - scene.tail * scene.boxHeight);
    rest = cards.map((card) => layoutRect(card.querySelector("img"), stage));
    const home = mode === "pin" ? $("[data-pinbox]", projects) : projects;
    land = layoutRect(shot, home);
    if (mode === "lite" && caseScene) {
      // no celular a moldura do primeiro caso já está em movimento quando a tela pousa: aplica o mesmo cálculo
      const media = $(".case__media", firstCase), m = layoutRect(media, projects);
      const box = layoutRect(firstCase, projects);
      const q = clamp(((vh - box.y) / (box.h + vh) - 0.16) / 0.68);
      const k = 0.94 + clamp(1 - Math.abs(q - 0.5) * 2) * 0.06;
      const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      const cx = m.x + m.w / 2, cy = m.y + m.h / 2;
      land = { x: cx + (land.x - cx) * k, y: cy + (land.y - cy) * k + (0.5 - q) * 4 * rem, w: land.w * k, h: land.h * k };
    }
    if (gl) { gl.medir(stage.clientWidth, stage.clientHeight, land) }
    p = -1; // força redesenhar com as medidas novas
    if (!loading && !gl) schedule();
  }

  /* ---------- Quadro ---------- */
  function flyTo(rect, k, radius) {
    const r = rest[0];
    const w = lerp(r.w, rect.w, k), h = lerp(r.h, rect.h, k);
    const x = lerp(r.x, rect.x, k), y = lerp(r.y, rect.y, k);
    set(cards[0], "transform", `translate3d(${n(x - r.x, 2)}px, ${n(y - r.y, 2)}px, 0) scale(${n(w / r.w, 4)}, ${n(h / r.h, 4)})`);
    set(cards[0], "transformOrigin", "0 0");
  }

  function draw(y) {
    // no celular Projetos sobe com a página enquanto a tela pousa: o destino acompanha
    const below = core.state().mode === "lite" ? Math.max(0, core.landedAt - y) : 0;
    const out = range(p, 0.04, 0.2);
    set(copy, "opacity", n(1 - out));
    set(copy, "transform", `translate3d(0, ${n(out * -56, 1)}px, 0)`);
    set(label, "opacity", n(1 - range(p, 0.01, 0.08)));
    set(stage, "pointerEvents", p > 0.12 ? "none" : "");
    cards.forEach((card, i) => {
      card.classList.toggle("is-flying", p > 0.004);
      if (!i) return;
      const k = range(p, 0.03 + i * 0.01, 0.22);
      set(card, "transform", `translate3d(0, ${n(smooth(k) * (26 + i * 16), 1)}px, 0)`);
      set(card, "opacity", n(1 - k));
    });
    set(shade, "opacity", n(1 - range(p, 0.4, 0.62)));
    set(bg, "opacity", n(1 - range(p, 0.84, 0.965)));

    const landed = p >= 0.9995;
    if (ready) {
      if (p <= MEET) flyTo(gl.telaEm(Math.max(p, 0.2)), inOut(range(p, 0.03, 0.33))); // alcança a tela e segue junto dela
      set(cards[0], "opacity", n(1 - range(p, 0.34, MEET)));
      set(shot, "opacity", n(range(p, 0.972, 0.99)));
      set(gl.canvas, "visibility", landed ? "hidden" : "visible");
      set(poster, "transform", "");
      if (!landed) gl.desenhar(p, ptr.x, ptr.y, 1 - Math.pow(1 - light, 3), below);
    } else {
      // sem 3D: a imagem se aproxima pelo vão do D e a prévia em HTML cresce até o lugar do projeto
      const k = smooth(range(p, 0.02, 0.7));
      set(poster, "transform", `scale(${n(1 + k * k * 5, 4)})`);
      set(poster, "opacity", n(1 - range(p, 0.42, 0.72)));
      flyTo({ ...land, y: land.y + below }, inOut(range(p, 0.1, 0.94)));
      set(cards[0], "opacity", n(1 - range(p, 0.975, 0.995)));
      set(shot, "opacity", n(range(p, 0.955, 0.975)));
    }
    set(stage, "opacity", landed ? "0" : "");
  }

  function frame({ dt, y }) {
    if (!core.state().mode) return false;
    const q = scene.cur.q;
    const k = 1 - Math.exp((-dt / 1000) * 5);
    let moving = false;
    if (p < 0.7 && (ptr.x !== ptr.tx || ptr.y !== ptr.ty)) {
      ptr.x += (ptr.tx - ptr.x) * k;
      ptr.y += (ptr.ty - ptr.y) * k;
      if (Math.abs(ptr.tx - ptr.x) + Math.abs(ptr.ty - ptr.y) < 0.004) { ptr.x = ptr.tx; ptr.y = ptr.ty; }
      moving = ready;
    }
    if (ready && light < 1) { light = Math.min(1, light + dt / 1800); moving = true; }
    if (giveUp && gl && (q < 0.004 || q >= 1)) { release(); sharpen(); giveUp = false; weak = true; moving = true; }
    if (gl && !ready && (q < 0.004 || q >= 1)) { takeOver(); moving = true; }
    if (q === p && !moving) return false;
    if (ready && q !== p && q < 1) watch(dt);
    p = q;
    draw(y);
    return moving;
  }

  // qualidade adaptativa: quadros longos seguidos com o 3D em movimento reduzem a resolução do canvas
  function watch(dt) {
    seen += 1;
    if (dt > 30) slow += 1;
    if (seen < 40) return;
    if (slow > 18 && !gl.reduzir()) giveUp = true; // já está na resolução mínima e continua lento
    seen = slow = 0;
  }

  /* ---------- 3D: carregar, assumir e soltar ---------- */
  function supported() {
    const link = navigator.connection;
    if (link && link.saveData) return false;
    if (navigator.deviceMemory && navigator.deviceMemory <= 2) return false;
    try {
      const probe = document.createElement("canvas");
      // desenhado por software o 3D travaria a rolagem: nesse caso fica a versão em HTML (os testes liberam pelo sinalizador)
      const anyway = window.MDN_WEBGL_POR_SOFTWARE === true;
      const ctx = probe.getContext("webgl2", { failIfMajorPerformanceCaveat: !anyway });
      if (!ctx) return false;
      const info = ctx.getExtension("WEBGL_debug_renderer_info");
      const name = info ? String(ctx.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
      const software = /swiftshader|llvmpipe|software|basic render/i.test(name);
      const lose = ctx.getExtension("WEBGL_lose_context");
      if (lose) lose.loseContext();
      return anyway || !software;
    } catch (e) { return false; }
  }

  let scheduled = false;
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    const idle = () => ("requestIdleCallback" in window ? window.requestIdleCallback(load, { timeout: 2500 }) : window.setTimeout(load, 600));
    if (document.readyState === "complete") idle();
    else window.addEventListener("load", idle, { once: true });
  }

  async function load() {
    if (loading || gl || weak || !core.state().mode) return;
    if (!supported()) { sharpen(); return; }
    loading = true;
    try {
      // a mesma imagem que o HTML escolheu para este tamanho de tela: um só download e pixels iguais no pouso
      shot.loading = "eager";
      const [m] = await Promise.all([import("/js/hero3d.min.js"), shot.decode()]);
      const image = new Image(); // cópia fora do layout: num <img srcset> a largura informada não é a do arquivo
      image.src = shot.currentSrc || shot.src;
      await image.decode();
      if (!core.state().mode) return;
      const made = m.criar(art, { imagem: image, aoPerder: () => { release(); sharpen(); core.request(); } });
      if (!made) { sharpen(); return; }
      gl = made;
      gl.medir(stage.clientWidth, stage.clientHeight, land);
      await gl.preparar();
      core.request();
    } catch (error) {
      release();
      sharpen();
      if (window.console) console.info("[MDN] Hero sem 3D: a imagem de reserva continua no lugar.", error && error.message);
    } finally {
      loading = false;
    }
  }

  // sem 3D a própria prévia cresce até o tamanho do projeto: pede ao navegador o arquivo maior
  function sharpen() {
    const img = cards[0].querySelector("img");
    if (land) img.sizes = Math.round(land.w) + "px";
  }

  function takeOver() {
    ready = true;
    p = -1;
    set(poster, "transform", ""); set(poster, "opacity", "");
    gl.desenhar(0, ptr.x, ptr.y, 0);
    hero.classList.add("hero--3d");
  }

  function release() {
    ready = false;
    light = 0;
    hero.classList.remove("hero--3d");
    if (gl) { const old = gl; gl = null; old.destruir(); }
    p = -1;
  }

  function clear() {
    [copy, label, shade, bg, stage, poster, shot, ...cards].forEach((el) => {
      if (!el) return;
      ["opacity", "transform", "transformOrigin", "pointerEvents", "visibility"].forEach((prop) => { el.style[prop] = ""; });
      el.classList.remove("is-flying");
    });
  }

  function point(event) {
    if (event.pointerType !== "mouse" || !ready || p > 0.6) return;
    ptr.tx = (event.clientX / window.innerWidth) * 2 - 1;
    ptr.ty = (event.clientY / window.innerHeight) * 2 - 1;
    core.request();
  }

  window.addEventListener("pointermove", point, { passive: true });
  core.onMeasure(measure);
  core.onFrame(frame);

  // para testes e para desligar por completo
  window.MDNMotion.hero = {
    get active() { return ready; },
    memory: () => (gl ? gl.memoria() : null),
    destroy() { window.removeEventListener("pointermove", point); release(); clear(); },
  };
})();
