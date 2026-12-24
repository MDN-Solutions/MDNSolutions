/*
 * Coreografia das cenas da página inicial. Precisa de js/motion/core.js antes.
 *
 * Cada cena recebe o progresso { e, q, x, st } do núcleo e escreve só nos elementos que se movem. Regras:
 *   - transform/translate/scale/rotate e opacity; borda e sombra só onde não há alternativa, com valor arredondado;
 *   - valor igual ao anterior não é escrito;
 *   - nada de variável CSS com valor de rolagem: ela seria herdada e recalcularia a seção inteira;
 *   - o que era ::before/::after animado virou um <i aria-hidden> criado aqui (só existe com as cenas ligadas).
 * O CSS de css/scenes/ cuida do layout de cada palco; os números do movimento ficam neste arquivo.
 * O hero e a passagem para Projetos estão em js/motion/hero.js.
 */
(function () {
  "use strict";
  const core = window.MDNMotion && window.MDNMotion.core;
  if (!core) return;

  const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
  const ease = (t) => t * t * (3 - 2 * t);
  const n = (v, d = 4) => String(+v.toFixed(d));
  const $ = (el, sel) => el.querySelector(sel);
  const $$ = (el, sel) => Array.from(el.querySelectorAll(sel));

  let cells = []; // [elemento, propriedade] que este arquivo escreveu, para limpar
  let layers = []; // <i> criados aqui
  let flags = []; // [elemento, classe] ligadas por este arquivo
  let measures = [];

  // devolve um escritor que só toca no estilo quando o texto muda
  function cell(el, prop) {
    if (!el) return () => {};
    let last = null;
    cells.push([el, prop]);
    return (value) => { if (value !== last) { last = value; el.style[prop] = value; } };
  }
  function layer(parent, className, tag = "i", first = false) {
    const el = document.createElement(tag);
    el.className = className;
    el.setAttribute("aria-hidden", "true");
    parent.insertBefore(el, first ? parent.firstChild : null);
    layers.push(el);
    return el;
  }
  // classe ligada e desligada só quando muda; some na limpeza
  function flag(el, name) {
    let last = false;
    flags.push([el, name]);
    return (on) => { if (on !== last) { last = on; el.classList.toggle(name, on); } };
  }
  const css = (el, name, fallback) => getComputedStyle(el).getPropertyValue(name).trim() || fallback;
  const violet = (el) => { const c = css(el, "--c-violet", "139 108 255"); return (a) => `rgb(${c} / ${n(a, 2)})`; };
  // brilho da tela dos aparelhos: segue o ponteiro (só muda com o mouse em cima, nunca com a rolagem)
  let shines = [];
  function shine(media, t) {
    const devices = $$(media, ".device");
    let last = "0,0";
    shines.push(devices);
    return () => {
      const at = `${n(t.x, 2)},${n(t.y, 2)}`;
      if (at === last) return;
      last = at;
      devices.forEach((el) => { el.style.setProperty("--gx", `${n((t.x + 1) * 50, 0)}%`); el.style.setProperty("--gy", `${n((t.y + 1) * 50, 0)}%`); });
    };
  }
  const MAX = { stage: 9, case: 7 }; // inclinação pelo ponteiro, em graus

  // luz no topo da folha que sobe (Serviços e MDN Flow)
  function sheetLight(section) {
    const bar = cell(layer(section, "sheet-bar"), "opacity");
    const glow = cell(layer(section, "sheet-glow"), "opacity");
    return (e) => { const o = n(1 - e, 3); bar(o); glow(o); };
  }

  const build = {
    /* ---------- Projetos: trilho horizontal (telas largas) ---------- */
    projects(s, mode) {
      if (mode !== "pin") return null;
      const sheet = $(s.el, ".projects__sheet");
      const sheetScale = cell(sheet, "scale"), sheetOpacity = cell(sheet, "opacity");
      const list = $(s.el, ".cases");
      const slide = cell(list, "translate");
      const panels = $$(s.el, ".case").map((el, i) => {
        const media = $(el, ".case__media");
        const flip = el.classList.contains("case--flip") ? 6 : -6;
        const num = layer(el, "case__num");
        num.textContent = String(i + 1).padStart(2, "0");
        const p = {
          el, i, o: 0, land: 1, color: violet(media), focus: flag(el, "is-focus"),
          opacity: cell(el, "opacity"), transform: cell(el, "transform"),
          num: cell(num, "translate"),
          border: cell(media, "borderColor"), shadow: cell(media, "boxShadow"), media: cell(media, "transform"),
          body: cell($(el, ".case__body"), "translate"),
          scene: cell($(el, ".case__scene"), "transform"), main: cell($(el, ".case__main"), "transform"),
          phone: cell($(el, ".case__phone"), "transform"), phoneOpacity: cell($(el, ".case__phone"), "opacity"),
        };
        p.t = core.tilt(media, MAX.case, () => { p.tilted(); p.shine(); });
        p.shine = shine(media, p.t);
        // p.land: 0 enquanto a tela do hero pousa neste painel (cena reta, sem celular), 1 depois
        p.tilted = () => {
          const { x, y } = p.t;
          p.scene(`rotateX(${n((-y * MAX.case + 2) * p.land, 3)}deg) rotateY(${n((x * MAX.case - 12 * p.o + flip) * p.land, 3)}deg)`);
          p.main(`translate3d(${n(x * -6, 2)}px, 0, 0)`);
          p.phone(`translate3d(calc(${n(x * 14, 2)}px + ${n(p.o * 5 + (1 - p.land) * 4)}cqw), 0, 70px)`);
          p.phoneOpacity(p.land >= 1 ? "" : n(p.land, 3));
        };
        return p;
      });
      // uma luz por projeto, na cor do site dele
      const glow = layer(sheet, "projects__glow", "div", true);
      const lights = panels.map((p) => {
        const light = document.createElement("i");
        light.style.setProperty("--p", p.el.style.getPropertyValue("--p"));
        glow.appendChild(light);
        return cell(light, "opacity");
      });
      const names = $$(s.el, ".rail-nav__name").map((el) => cell(el, "opacity"));
      const line = cell($(s.el, ".rail-nav__line i"), "scale");
      let stepPx = 0;
      measures.push(() => {
        // largura do painel + intervalo, com fração de pixel (offsetLeft arredonda)
        stepPx = Number.parseFloat(getComputedStyle($(list, ".case")).width) + (Number.parseFloat(getComputedStyle(list).columnGap) || 0);
      });
      s.panels = panels;
      return ({ q, x, st }) => {
        sheetScale(n(1 - x * 0.08));
        sheetOpacity(n(1 - x * 0.55, 3));
        slide(`${n(-st * stepPx, 2)}px 0`);
        for (const p of panels) {
          const o = clamp(p.i - st, -1.6, 1.6), oa = clamp(Math.abs(o)); // longe da tela o painel fica parado: nada a escrever
          p.o = o;
          if (p.i === 0) p.land = ease(clamp(core.landing + q / 0.07));
          p.opacity(n(1 - oa * 0.7, 3));
          p.transform(`perspective(1800px) translate3d(0, 0, ${n(oa * -180, 2)}px) rotateY(${n(o * -9, 3)}deg)`);
          p.num(`${n(o * 11, 3)}cqw -50%`);
          p.border(p.color(0.1 + (1 - oa) * 0.5));
          p.shadow(`0 46px 90px -46px ${p.color((1 - oa) * 0.55)}`);
          p.media(`translate3d(${n(o * 7, 3)}cqw, 0, 0)`);
          p.body(`${n(o * -3, 3)}cqw 0`);
          p.tilted();
          p.focus(oa < 0.3 && p.land > 0.98);
          lights[p.i](n(1 - oa, 3));
        }
        names.forEach((w, i) => w(n(0.6 + clamp(1 - Math.abs(st - i)) * 0.4, 3)));
        line(`${n(st / Math.max(1, panels.length - 1))} 1`);
      };
    },

    /* ---------- Projetos no celular: cada caso "chega" enquanto passa pela tela ---------- */
    case(s) {
      const media = $(s.el, ".case__media");
      const color = violet(media);
      const flip = s.el.classList.contains("case--flip") ? 6 : -6;
      const move = cell(media, "transform"), scale = cell(media, "scale"), border = cell(media, "borderColor");
      const scene = cell($(s.el, ".case__scene"), "transform"), main = cell($(s.el, ".case__main"), "transform");
      const phoneT = cell($(s.el, ".case__phone"), "transform"), phone = cell($(s.el, ".case__phone"), "translate"), phoneR = cell($(s.el, ".case__phone"), "rotate"), phoneO = cell($(s.el, ".case__phone"), "opacity");
      const body = cell($(s.el, ".case__body"), "translate");
      let sp = 0;
      s.land = 1;
      const t = core.tilt(media, MAX.case, () => { tilted(); glow(); });
      const glow = shine(media, t);
      const tilted = () => {
        scene(`rotateX(${n((-t.y * MAX.case + 2) * s.land, 3)}deg) rotateY(${n((t.x * MAX.case - 4 * sp + flip) * s.land, 3)}deg)`);
        main(`translate3d(${n(t.x * -6, 2)}px, 0, 0)`);
        phoneT(`translate3d(${n(t.x * 14, 2)}px, 0, 70px)`);
      };
      return ({ q }, y) => {
        if (s.landable) s.land = ease(clamp(core.landing + Math.max(0, y - core.landedAt) / (core.state().vh * 0.3)));
        const b = clamp(1 - Math.abs(q - 0.5) * 2), d = 0.5 - Math.min(q, 0.5);
        move(`translate3d(0, ${n((0.5 - q) * 4, 3)}rem, 0)`);
        scale(n(0.94 + b * 0.06));
        border(color(0.12 + b * 0.5));
        phone(`0 ${n(d * 7, 3)}rem`);
        phoneR(`${n(d * 6, 3)}deg`);
        phoneO(s.land >= 1 ? "" : n(s.land, 3));
        body(`0 ${n((q - 0.5) * 1.5, 3)}rem`);
        sp = clamp((0.5 - q) * 2, -1, 1);
        tilted();
      };
    },

    /* ---------- Serviços: folha em papel, serviço em foco e janelas em camadas ---------- */
    services(s, mode) {
      if (mode !== "pin") return null;
      const sheet = $(s.el, ".services__sheet");
      const radius = cell(sheet, "borderRadius"), shadow = cell(sheet, "boxShadow"), lay = cell(sheet, "transform");
      const light = sheetLight(s.el);
      const items = $$(s.el, ".service").map((el) => service(el, 0.75));
      const deck = $(s.el, ".deck");
      const world = cell($(deck, ".deck__world"), "transform");
      const t = core.tilt(deck, MAX.stage, () => tilted());
      const tilted = () => world(`rotateX(${n(-t.y * MAX.stage + 7, 3)}deg) rotateY(${n(t.x * MAX.stage - 13, 3)}deg)`);
      const sheets = $$(deck, ".deck__layer").map((el) => ({
        opacity: cell(el, "opacity"), transform: cell(el, "transform"),
        tags: $$(el, ".deck__tag").map((tag) => ({ opacity: cell(tag, "opacity"), translate: cell(tag, "translate") })),
      }));
      tilted();
      // na saída nada muda: a seção seguinte continua o mesmo papel, sem emenda
      return ({ e, st }) => {
        const top = n((1 - e) * 2.25, 2);
        radius(`${top}rem ${top}rem 0 0`);
        shadow(`0 -2.5rem 6rem -2rem rgb(0 0 0 / ${n(0.6 * (1 - e), 2)})`);
        lay(`rotateX(${n((1 - e) * 14, 3)}deg)`);
        light(e);
        items.forEach((write, i) => write(1 - clamp(Math.abs(i - st))));
        sheets.forEach((l, i) => {
          const o = i - st, oa = clamp(Math.abs(o)), a = 1 - oa;
          l.opacity(n(1 - oa * 0.5, 3));
          l.transform(`translate3d(${n(o * 9, 3)}%, ${n(o * -10, 3)}%, ${n(oa * -200 + a * 60, 2)}px) rotateY(${n(o * 5, 3)}deg)`);
          l.tags.forEach((tag, k) => {
            const v = clamp((a - 0.5 - k * 0.1) * 4);
            tag.opacity(n(v, 3));
            tag.translate(`0 ${n((1 - v) * 0.8, 3)}em`);
          });
        });
      };
    },
    // no celular cada serviço acende ao passar pelo centro da tela
    svc(s) {
      const write = service(s.el, 1.1);
      const scale = cell(s.el, "scale");
      const icon = $(s.el, ".service__icon");
      const iconScale = cell(icon, "scale"), iconRotate = cell(icon, "rotate");
      return ({ q }) => {
        const a = clamp(1 - Math.abs(q - 0.5) * 3.6);
        write(a);
        scale(n(0.97 + a * 0.03));
        iconScale(n(0.86 + a * 0.24));
        iconRotate(`${n((1 - a) * -10, 3)}deg`);
      };
    },

    /* ---------- Como funciona: a linha se desenha e cada etapa liga quando ela passa ---------- */
    process(s, mode) {
      const pin = mode === "pin";
      const sheet = $(s.el, ".process-section__sheet");
      const scale = cell(pin ? sheet : null, "scale"), opacity = cell(pin ? sheet : null, "opacity");
      const fill = cell(layer($(s.el, ".process"), "process__fill", "li"), "scale");
      const marker = cell($(s.el, ".process__marker"), "translate");
      const track = $(s.el, ".process-track");
      let size = 0;
      measures.push(() => { size = pin ? track.clientWidth : track.clientHeight; });
      // s.onStep (js/motion/process-art.js): a linha chegou à etapa, ou voltou antes dela
      s.lit = [false, false, false];
      const steps = $$(s.el, ".process__step").map((el) => {
        const number = $(el, ".process__number"), title = $(el, ".process__title"), text = $(el, ".process__text");
        return {
          node: cell(layer(el, "process__node"), "opacity"),
          numberO: cell(number, "opacity"), numberS: cell(number, "scale"), numberT: cell(pin ? null : number, "translate"),
          words: [title, text].map((w) => ({ o: cell(w, "opacity"), t: cell(pin ? null : w, "translate") })),
          turn: cell(pin ? el : null, "transform"),
        };
      });
      return ({ q, x }) => {
        const line = clamp((q - 0.06) / 0.86);
        scale(n(1 - x * 0.08));
        opacity(n(1 - x * 0.6, 3));
        fill(pin ? `${n(line)} 1` : `1 ${n(line)}`);
        marker(pin ? `calc(${n(line * size, 1)}px - 50%) -50%` : `-50% calc(${n(line * (size - 16), 1)}px - 50%)`);
        steps.forEach((p, i) => {
          const o = clamp((line - i / 3 + 0.02) * 9);
          if (o > 0.4 !== s.lit[i]) { s.lit[i] = !s.lit[i]; if (s.onStep) s.onStep(i, s.lit[i]); }
          p.node(n(o, 3));
          p.numberO(n(0.3 + o * 0.7, 3));
          p.numberS(n(0.88 + o * 0.12));
          p.numberT(`${n((1 - o) * -0.75, 3)}rem 0`);
          p.words.forEach((w) => { w.o(n(0.62 + o * 0.38, 3)); w.t(`${n((1 - o) * 1.1, 3)}rem 0`); });
          p.turn(`translateZ(${n((1 - o) * -90, 2)}px) rotateY(${n((1 - o) * 12, 3)}deg)`);
        });
      };
    },

    /* ---------- MDN Flow: a tela vem de longe, avança e abre as camadas ---------- */
    flow(s, mode) {
      const pin = mode === "pin";
      const sheet = $(s.el, ".flowscene__sheet");
      const radius = cell(pin ? sheet : null, "borderRadius"), opacity = cell(pin ? sheet : null, "opacity");
      const tone = pin ? cell(layer(sheet, "flowscene__tone", "i", true), "opacity") : () => {};
      const light = pin ? sheetLight(s.el) : () => {};
      const world = cell($(s.el, ".product__world"), "transform");
      const flows = $$(s.el, ".product .flow").map((el) => cell(el, "opacity"));
      const shot = cell($(s.el, ".flow--shot"), "transform"), menu = cell($(s.el, ".flow--menu"), "transform"), totals = cell($(s.el, ".flow--totals"), "transform");
      const copy = $(s.el, ".product__copy");
      const copyO = cell(copy, "opacity"), copyT = cell(copy, "translate"), caption = cell($(s.el, ".product__caption"), "opacity");
      let far = 1, b = 0;
      const t = core.tilt($(s.el, ".product__art"), MAX.stage, () => tilted());
      const tilted = () => world(
        `translate3d(${n(far * 6, 3)}%, ${n(far * 12, 3)}%, ${n(far * -520, 2)}px)` +
        ` rotateX(${n(5 + far * 36 - b * 3 - t.y * MAX.stage, 3)}deg) rotateY(${n(-8 + b * 7 + t.x * MAX.stage, 3)}deg) rotateZ(${n(far * -14, 3)}deg)`);
      return ({ e, q, x }) => {
        const pre = clamp((e - 0.25) / 0.75), c = ease(pre);
        const near = ease(clamp(pre * 0.45 + q * 1.4));
        const open = ease(clamp(pre * 0.15 + (q - 0.04) / 0.45));
        far = 1 - near;
        b = clamp((q - 0.35) / 0.65);
        const r = n((1 - e) * 2.25, 2);
        radius(`${r}rem ${r}rem 0 0`);
        opacity(n(1 - x * 0.5, 3));
        tone(n(e, 3));
        light(e);
        tilted();
        flows.forEach((w) => w(n(0.25 + near * 0.75, 3)));
        shot(`translateZ(${n(open * -30, 2)}px)`);
        menu(`translate3d(${n((1 - open) * 30, 3)}%, ${n((1 - open) * -14, 3)}%, ${n(open * 70, 2)}px)`);
        totals(`translate3d(${n((1 - open) * -16, 3)}%, ${n((1 - open) * 70, 3)}%, ${n(open * 120, 2)}px)`);
        copyO(n(c, 3));
        copyT(`${n((1 - c) * -2, 3)}rem 0`);
        caption(n(c, 3));
      };
    },

    /* ---------- Sobre: anéis e "câmera" ---------- */
    about(s, mode) {
      const pin = mode === "pin";
      const stage = $(s.el, ".about__stage"), visual = $(s.el, ".about__visual");
      const scale = cell(pin ? stage : null, "scale"), opacity = cell(pin ? stage : null, "opacity");
      const ambient = pin ? layer(stage, "about__ambient", "i", true) : null;
      const ambientO = cell(ambient, "opacity"), ambientT = cell(ambient, "translate");
      const halo = layer(visual, "about__halo", "i", true);
      const haloO = cell(halo, "opacity"), haloS = cell(halo, "scale"), haloT = cell(halo, "translate");
      const worldEl = $(s.el, ".about__world");
      const world = cell(worldEl, "transform"), grow = cell(pin ? null : worldEl, "scale");
      const orbits = [["a", 46, "rotateX(64deg)"], ["b", -34, "rotateY(66deg) rotateX(14deg)"], ["c", 22, "rotateX(-30deg) rotateY(34deg)"]].map(([k, z, turn]) => {
        const el = $(s.el, ".orbit--" + k), ring = $(el, ".orbit__ring");
        return {
          z, turn, deg: Number.parseFloat(css(el, "--turn", "200deg")) * (pin ? 1.5 : 2.2),
          transform: cell(el, "transform"), rotate: cell(ring, "rotate"),
          light: ring.classList.contains("orbit__ring--dashed") ? () => {} : cell(layer(ring, "orbit__light"), "opacity"),
        };
      });
      const badge = cell($(s.el, ".about__badge"), "transform");
      const texts = !pin ? [] : $$(s.el, "[data-reveal]:not(.about__visual)").map((el) => ({
        at: Number.parseFloat(css(el, "--t", "0")), kicker: el.classList.contains("section-kicker"),
        opacity: cell(el, "opacity"), translate: cell(el, "translate"), icon: cell($(el, ".about__icon"), "scale"),
      }));
      let q0 = 0;
      const t = core.tilt(visual, MAX.stage, () => tilted());
      const tilted = () => world(
        `translateZ(${n(q0 * 60, 2)}px) rotateX(${n(-t.y * MAX.stage * 1.4 + 12 + q0 * 30, 3)}deg)` +
        ` rotateY(${n(t.x * MAX.stage * 1.4 - 18 + q0 * 54, 3)}deg) rotateZ(${n(q0 * -14, 3)}deg)`);
      return ({ e, q, x }) => {
        q0 = q;
        scale(n(1 - x * 0.08));
        opacity(n(1 - x * 0.65, 3));
        ambientO(n(e, 3));
        ambientT(`${n(-30 + q * 34, 3)}% -50%`);
        haloO(n(0.45 + q * 0.55, 3));
        haloS(n(0.8 + q * 0.55));
        haloT(`${n((0.5 - q) * 18, 3)}% ${n((q - 0.5) * 12, 3)}%`);
        tilted();
        grow(n(0.82 + q * 0.26));
        for (const o of orbits) {
          o.transform(`translateZ(${n(q * o.z, 2)}px) ${o.turn}`);
          o.rotate(`${n(q * o.deg, 3)}deg`);
          o.light(n(q * 0.95, 3));
        }
        badge(`translateZ(${n(10 + q * 54, 2)}px)`);
        for (const p of texts) {
          const r = clamp((q - p.at) / 0.14);
          p.opacity(n(p.kicker ? 0.92 + r * 0.08 : 0.75 + r * 0.25, 3));
          p.translate(`0 ${n((1 - r) * 1.6, 3)}rem`);
          p.icon(n(0.8 + r * 0.2));
        }
      };
    },

    /* ---------- Contato: tudo converge para o botão ---------- */
    closing(s, mode) {
      const pin = mode === "pin";
      const stage = $(s.el, ".contact__stage"), panel = $(s.el, ".contact__panel");
      const color = violet(stage);
      const radius = cell(pin ? stage : null, "borderRadius"), shadow = cell(pin ? stage : null, "boxShadow"), lay = cell(pin ? panel : null, "transform");
      const words = $$(s.el, ".contact__title .w").map((el, i) => ({ i, o: cell(el, "opacity"), t: cell(el, "translate") }));
      const text = $(s.el, ".contact__text");
      const textO = cell(text, "opacity"), textT = cell(text, "translate");
      const converge = $(s.el, ".contact__converge");
      const lightEl = layer(converge, "contact__light", "i", true);
      const lightO = cell(lightEl, "opacity"), lightS = cell(lightEl, "scale");
      const button = cell($(converge, ".button"), "scale");
      const rings = $$(converge, ".contact__rings i").map((el) => ({ s: cell(el, "scale"), o: cell(el, "opacity") }));
      let sats = [];
      const satCells = $$(converge, ".contact__sat").map((el) => ({ el, translate: cell(el, "translate"), scale: cell(el, "scale"), transform: cell(el, "transform"), opacity: cell(el, "opacity") }));
      measures.push(() => {
        sats = satCells.map((c) => {
          const st = getComputedStyle(c.el), v = (name) => st.getPropertyValue(name).trim();
          return { ...c, d: Number.parseFloat(v("--d")) || 0, sx: v("--sx") || "0px", sy: v("--sy") || "0px", ss: Number.parseFloat(v("--ss")) || 1, ry: Number.parseFloat(v("--sry")) || 0, rz: Number.parseFloat(v("--srz")) || 0 };
        });
      });
      return ({ e, q }) => {
        const r = n((1 - e) * 9, 2);
        radius(`50% 50% 0 0 / ${r}rem ${r}rem 0 0`);
        shadow(`0 ${n((1 - e) * -1.5, 2)}rem 5rem -1.5rem ${color((1 - e) * 0.5)}`);
        lay(`perspective(1600px) rotateX(${n((1 - e) * 9, 3)}deg)`);
        for (const w of words) {
          const k = clamp((q - 0.02 - w.i * 0.03) / 0.16);
          w.o(n(0.6 + k * 0.4, 3));
          w.t(`0 ${n((1 - k) * 0.42, 3)}em`);
        }
        const k = clamp((q - 0.1) / 0.16);
        textO(n(0.75 + k * 0.25, 3));
        textT(`0 ${n(1 - k, 3)}rem`);
        const lit = clamp((q - 0.68) / 0.16);
        lightO(n(lit, 3));
        lightS(n(0.6 + lit * 0.45));
        button(n(1 + lit * (pin ? 0.035 : 0.06)));
        rings.forEach((w, i) => {
          const c = clamp((q - 0.05 - i * 0.05) / 0.7), ce = ease(c);
          w.s(n(1 - ce * 0.93));
          w.o(n(Math.min(c * 6, (1 - ce) * 3, 1) * 0.6, 3));
        });
        for (const w of sats) {
          const c = clamp((q - w.d) / (0.76 - w.d)), far = 1 - ease(c);
          w.translate(`calc(-50% + ${n(far)} * ${w.sx}) calc(-50% + ${n(far)} * ${w.sy})`);
          w.scale(n(0.2 + (w.ss - 0.2) * far));
          w.transform(`rotateY(${n(far * w.ry, 3)}deg) rotateZ(${n(far * w.rz, 3)}deg)`);
          w.opacity(n(Math.min(clamp(0.25 + c * 6), clamp(far * 4)), 3));
        }
      };
    },
  };

  // o que muda num serviço conforme o foco (a = 1 no item em foco); a mesma receita nas duas telas
  function service(el, shift) {
    const color = violet(el);
    const top = cell(el, "borderTopColor"), wash = cell(layer(el, "service__wash"), "opacity"), bar = cell(layer(el, "service__bar"), "scale"), move = cell(el, "translate");
    const title = cell($(el, ".service__title"), "opacity"), text = cell($(el, ".service__text"), "opacity");
    const icon = $(el, ".service__icon");
    const border = cell(icon, "borderColor"), fill = cell(icon, "backgroundColor"), halo = cell(layer(icon, "service__halo"), "opacity");
    return (a) => {
      top(color(0.14 + a * 0.5));
      wash(n(a, 3));
      bar(`${n(a, 3)} 1`);
      move(`${n(a * shift, 3)}rem 0`);
      title(n(0.62 + a * 0.38, 3));
      text(n(0.72 + a * 0.28, 3));
      border(color(0.3 + a * 0.7));
      fill(color(0.05 + a * 0.15));
      halo(n(a, 3));
    };
  }

  // barra de leitura no cabeçalho
  function header() {
    const el = document.querySelector(".header");
    if (!el) return;
    const bar = cell(layer(el, "header__progress"), "scale");
    unsubscribe.push(core.onRead((y, vh, max) => bar(`${n(max > 0 ? clamp(y / max) : 0, 3)} 1`)));
  }

  let unsubscribe = [];
  function clear() {
    unsubscribe.splice(0).forEach((fn) => fn());
    core.clearTilts();
    shines.splice(0).flat().forEach((el) => { el.style.removeProperty("--gx"); el.style.removeProperty("--gy"); });
    cells.splice(0).forEach(([el, prop]) => { el.style[prop] = ""; });
    layers.splice(0).forEach((el) => el.remove());
    flags.splice(0).forEach(([el, name]) => el.classList.remove(name));
    measures = [];
    core.list.forEach((s) => { s.update = null; s.panels = null; });
  }

  core.landing = 1; // 0 a 1: chegada da tela do hero ao primeiro projeto (js/motion/hero.js)
  core.landedAt = 0;
  core.scenes = {
    build(mode) {
      clear();
      if (!mode) return;
      header();
      core.list.forEach((s) => { if (s.enabled && build[s.name]) s.update = build[s.name](s, mode); });
    },
    measure() { measures.forEach((fn) => fn()); },
    clear,
  };
})();
