/*
 * Comparação com projetos reais: o teste da pessoa, ao vivo, por cima da captura de um site que a MDN publicou. Arrasta com
 * o dedo ou o mouse em qualquer ponto do quadro; no teclado, quem manda é o <input type="range">.
 *
 * O projeto que aparece é o do ramo escolhido. Onde ainda não há projeto publicado do ramo, o texto diz isso.
 */
import { RAMOS } from "./dados.js";
import { espelhar } from "./espelho.js";
import { h } from "./util.js";

const DO_RAMO = { salao: "monique", loja: "makeexpress", pet: "tiopet", eventos: "trio" };
const PARECIDO = { comida: "makeexpress", saude: "monique", servicos: "tiopet" }; // sem projeto publicado do ramo: o que faz algo próximo

export function iniciar(api, secao) {
  const $ = (s) => secao.querySelector(s), quadro = $("[data-cotejo-quadro]"), captura = $("[data-cotejo-real]"), teste = $("[data-cotejo-teste]"), corte = $("[data-cotejo-corte]"), nota = $("[data-cotejo-nota]");
  const estreita = window.matchMedia("(width < 40em)"), contados = new Set();
  let ramo = "", projeto = "", espera = 0, perto = false, velho = true, mexeu = false;

  // os quatro links viram a escolha de com qual comparar; o link do projeto passa para a nota embaixo do quadro
  const projetos = Object.fromEntries([...secao.querySelectorAll("[data-projeto]")].map((a) => {
    const b = h("button", { class: a.className, type: "button", "data-projeto": a.dataset.projeto, onclick: () => { projeto = b.dataset.projeto; pintar(); contar(); } }, [...a.childNodes]);
    a.replaceWith(b);
    return [a.dataset.projeto, { botao: b, link: a.getAttribute("href"), nome: b.querySelector(".feito__nome").textContent, tipo: b.querySelector(".feito__tipo").textContent }];
  }));

  function por(valor, anda) {
    const v = Math.max(0, Math.min(100, valor));
    quadro.toggleAttribute("data-anda", !!anda);
    quadro.style.setProperty("--corte", `${v}%`);
    corte.value = v;
    corte.setAttribute("aria-valuetext", v > 95 ? "Só o seu teste" : v < 5 ? "Só o projeto real" : `${Math.round(v)}% do seu teste`);
  }
  // quem já mexeu não tem o corte puxado de volta para o meio pela demonstração da chegada (vigia, lá embaixo). Soltar a vigia não basta: num
  // aparelho lento, um aviso que já estava na fila ainda chega depois do toque
  function escolher() { mexeu = true; vigia.disconnect(); }
  function contar() { escolher(); if (!contados.has(projeto)) { contados.add(projeto); api.registrar("compare_real_project", { projeto: projetos[projeto].link.split("#")[1] }); } }

  function pintar() {
    const p = projetos[projeto], fino = estreita.matches, forma = fino ? "mobile" : "desktop", tipo = p.tipo.charAt(0).toLowerCase() + p.tipo.slice(1);
    Object.entries(projetos).forEach(([id, x]) => x.botao.setAttribute("aria-pressed", String(id === projeto)));
    captura.srcset = (fino ? [390, 780] : [960, 1600]).map((w) => `/assets/projects/${projeto}-${forma}-${w}.webp ${w}w`).join(", ");
    captura.sizes = fino ? "304px" : "(width >= 72em) 72rem, 92vw";
    captura.src = `/assets/projects/${projeto}-${forma}-${fino ? 390 : 960}.webp`;
    captura.alt = `${p.nome}, ${tipo}, em uma captura do site publicado`;
    nota.replaceChildren(...(DO_RAMO[ramo] ? [] : [`Ainda não há aqui um projeto publicado de ${RAMOS[ramo].rotulo.toLowerCase()}. Para comparar, um de outro ramo. `]), `Projeto real: ${p.nome}, ${tipo}. `, h("a", { href: p.link }, "Ver o projeto"));
  }

  // o espelho se refaz quando a pessoa muda algo lá em cima: só com o quadro por perto, e sem repetir a cada tecla
  function espelharJa() {
    velho = false;
    if (ramo !== api.estado.ramo) { ramo = api.estado.ramo; projeto = DO_RAMO[ramo] || PARECIDO[ramo]; pintar(); }
    espelhar(api, teste, { exemplo: "site", base: estreita.matches ? 390 : 1280, logo: api.logo() });
  }
  const mudou = () => { velho = true; window.clearTimeout(espera); if (perto) espera = window.setTimeout(espelharJa, 250); };

  quadro.addEventListener("pointerdown", (e) => {
    if (e.button || e.target.closest("button")) return;
    const seguir = (x) => { const r = quadro.getBoundingClientRect(); por(((x.clientX - r.left) / r.width) * 100); }, soltar = () => { quadro.removeEventListener("pointermove", seguir); contar(); };
    escolher();
    quadro.setPointerCapture(e.pointerId);
    seguir(e);
    quadro.addEventListener("pointermove", seguir);
    ["pointerup", "pointercancel"].forEach((t) => quadro.addEventListener(t, soltar, { once: true }));
  });
  quadro.addEventListener("dragstart", (e) => e.preventDefault()); // com o mouse, o navegador tentaria arrastar a imagem e soltaria o corte
  corte.addEventListener("input", () => { por(+corte.value); contar(); });
  secao.querySelectorAll("[data-cotejo-ir]").forEach((b) => b.addEventListener("click", () => { por(+b.dataset.cotejoIr, true); contar(); }));

  espelharJa();
  document.addEventListener("mdn:demo", mudou);
  api.raiz.querySelector("#nome-negocio").addEventListener("input", mudou);
  estreita.addEventListener("change", () => { pintar(); espelharJa(); });
  if ("ResizeObserver" in window) new ResizeObserver(mudou).observe(quadro);
  new IntersectionObserver((r) => { perto = r[r.length - 1].isIntersecting; if (perto && velho) espelharJa(); }, { rootMargin: "300px 0px" }).observe(quadro);
  // na chegada o corte sai do teste inteiro e para no meio: mostra que dá para arrastar
  const vigia = new IntersectionObserver((r) => { if (mexeu || !r.some((x) => x.isIntersecting)) return; vigia.disconnect(); por(50, true); }, { threshold: 0.45 });
  vigia.observe(quadro);
}
