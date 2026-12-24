/*
 * Prévias das soluções (catálogo, telas largas): ao lado de cada lista, um desenho de planta do serviço em foco.
 *
 * O serviço em foco é o que está sob o mouse ou com o foco do teclado; sem nenhum dos dois, o que passa pelo meio da tela.
 * O desenho se traça sozinho (GSAP DrawSVG) e troca quando o foco muda. É decorativo: tudo o que ele mostra já está escrito
 * na linha. Com "reduzir movimento" troca sem animar.
 */
const parado = window.matchMedia("(prefers-reduced-motion: reduce)");
const R = (x, y, w, h, r = 3, c = "") => `<rect${c && ` class="${c}"`} x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;
const L = (d, c = "") => `<path${c && ` class="${c}"`} d="${d}"/>`;
const C = (x, y, r, c = "") => `<circle${c && ` class="${c}"`} cx="${x}" cy="${y}" r="${r}"/>`;
const T = (x, y, t) => `<text x="${x}" y="${y}">${t}</text>`;
const janela = R(16, 12, 208, 126, 8) + L("M16 29H224") + C(26, 20.5, 2) + C(34, 20.5, 2) + C(42, 20.5, 2);
const fone = R(86, 8, 68, 134, 11) + L("M113 15h14");
const serie = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");

// a: preenchido com o violeta de ação; g: traço grosso (títulos); f: traço fraco
const DESENHOS = {
  landing: janela + L("M32 50H112M32 61H92", "g") + L("M32 76H106M32 84H90", "f") + R(32, 98, 46, 15, 7.5, "a") + R(136, 45, 72, 70, 5) + L("M136 113l26-30 18 17 11-9 17 15") + C(192, 60, 6),
  site: janela + R(30, 36, 13, 7, 2, "a") + L("M150 39.5h14M172 39.5h14M194 39.5h16", "f") + R(30, 50, 180, 38, 4) + L("M42 63H110", "g") + L("M42 74H88", "f") + serie(3, (i) => R(30 + i * 64, 98, 52, 28, 4)),
  catalogo: janela + serie(3, (i) => R(30 + i * 64, 42, 52, 46, 4) + L(`M${30 + i * 64} 98h36`, "g") + R(30 + i * 64, 108, 26, 10, 5, i === 1 ? "a" : "")) + L("M42 74l10-12 9 9 5-5 8 9M106 74l10-12 9 9 5-5 8 9M170 74l10-12 9 9 5-5 8 9", "f"),
  dominio: R(18, 22, 204, 34, 17) + R(32, 36, 11, 9, 2, "a") + L("M34.5 36v-3a3 3 0 0 1 6 0v3") + T(54, 43.5, "suaempresa.com.br") + C(196, 39, 9) + L("M191.5 39l3 3 6-6.5") + L("M120 56v18M24 104H90M150 104H216") + C(120, 104, 30) + L("M90 104h60M120 74c-17 17-17 43 0 60M120 74c17 17 17 43 0 60", "f") + C(24, 104, 3.5, "a") + C(216, 104, 3.5, "a"),
  sistema: R(22, 20, 58, 30, 5) + R(160, 20, 58, 30, 5) + R(91, 60, 58, 30, 5, "a") + R(22, 100, 58, 30, 5) + R(160, 100, 58, 30, 5) + L("M80 35h20a8 8 0 0 1 8 8v17M160 35h-20a8 8 0 0 0-8 8v17M80 115h20a8 8 0 0 0 8-8V90M160 115h-20a8 8 0 0 1-8-8V90") + L("M34 31h26M34 39h16M172 31h26M172 39h16M34 111h26M34 119h16M172 111h26M172 119h16", "f"),
  cadastro: R(50, 10, 140, 130, 8) + L("M66 28H122", "g") + serie(3, (i) => L(`M66 ${44 + i * 25}h28`, "f") + R(66, 49 + i * 25, 108, 13, 3)) + R(66, 121, 44, 12, 6, "a"),
  painel: janela + serie(3, (i) => R(30 + i * 64, 38, 52, 22, 4) + L(`M${37 + i * 64} 46h16`, "f") + L(`M${37 + i * 64} 53h28`, "g")) + L("M30 126H116M30 72V126", "f") + serie(5, (i) => R(37 + i * 16, [104, 92, 98, 82, 76][i], 9, [22, 34, 28, 44, 50][i], 2, i === 4 ? "a" : "")) + L("M134 116l16-14 14 8 18-24 26 -8") + C(208, 78, 3, "a"),
  agenda: R(46, 18, 148, 118, 8) + L("M46 42H194M82 11v14M158 11v14") + serie(15, (i) => R(58 + (i % 5) * 26, 52 + Math.floor(i / 5) * 26, 18, 18, 4, i === 7 ? "a" : i % 4 ? "" : "f")) + L("M114.5 87.5l3 3 6-6.5", "w"),
  whatsapp: R(26, 20, 116, 36, 12) + L("M40 33h76M40 43h52", "f") + R(98, 66, 116, 36, 12, "a") + L("M112 79h84M112 89h56", "w") + R(26, 116, 158, 20, 10) + C(202, 126, 10, "a") + L("M198 126h8M202.5 122l4 4-4 4", "w") + L("M40 126h44", "f"),
  formulario: R(46, 30, 148, 92, 8) + L("M46 40l68 48a10 10 0 0 0 12 0l68-48M46 116l52-42M194 116l-52-42") + C(194, 30, 13, "a") + L("M188.5 30.5l4 4 7.5-8.5", "w"),
  links: C(120, 75, 17, "a") + L("M116.5 78.5a5 5 0 0 1 0-7l3-3a5 5 0 0 1 7 7l-1.2 1.2M123.5 71.5a5 5 0 0 1 0 7l-3 3a5 5 0 0 1-7-7l1.2-1.2", "w") + R(14, 18, 66, 22, 11) + R(160, 18, 66, 22, 11) + R(14, 110, 66, 22, 11) + R(160, 110, 66, 22, 11) + L("M80 29h12a10 10 0 0 1 10 10v26M160 29h-12a10 10 0 0 0-10 10v26M80 121h12a10 10 0 0 0 10-10V85M160 121h-12a10 10 0 0 1-10-10V85") + L("M28 29h30M174 29h30M28 121h30M174 121h30", "f"),
  instagram: fone + C(106, 38, 9, "a") + L("M122 33h20M122 41h14", "f") + R(96, 54, 48, 11, 5.5) + serie(9, (i) => R(96 + (i % 3) * 16.5, 73 + Math.floor(i / 3) * 16.5, 14, 14, 2, i === 4 ? "a" : "")),
  qr: R(65, 20, 110, 110, 8) + [[77, 32], [131, 32], [77, 86]].map(([x, y]) => R(x, y, 32, 32, 4) + R(x + 10, y + 10, 12, 12, 2, "a")).join("") + L("M119 34v14M119 56h6M77 74h14M99 74h10M117 70v14M131 74h8M147 74h16M119 92v10h8M135 90h10v10M155 88h8v12M131 110h12v8M151 110h12M151 118v0M119 112v6") + L("M52 75H188", "luz"),
  nfc: R(34, 46, 84, 66, 9) + L("M48 62h36", "g") + R(84, 78, 22, 22, 3) + L("M48 84h22M48 93h14", "f") + '<g transform="rotate(14 178 78)">' + R(154, 26, 48, 96, 9) + L("M172 33h12") + R(162, 48, 32, 12, 6, "a") + "</g>" + L("M124 66a16 16 0 0 1 0 26M131 58a27 27 0 0 1 0 42M138 50a38 38 0 0 1 0 58"),
};

export function iniciar() {
  const areas = Array.from(document.querySelectorAll(".area__grid"));
  const larga = window.matchMedia("(min-width: 1024px)");
  if (!areas.length || !("IntersectionObserver" in window)) return;
  const gsap = window.gsap;
  const traco = gsap && window.DrawSVGPlugin && !parado.matches;
  if (traco) gsap.registerPlugin(window.DrawSVGPlugin);

  areas.forEach((area) => {
    const caixa = area.querySelector(".previa"), linhas = Array.from(area.querySelectorAll("[data-solucao]"));
    if (!caixa) return;
    let atual = "", preso = false, linha = null, alvo = linhas[0], visivel = false;

    function mostrar(li) {
      alvo = li; // se a prévia ainda não está à vista, fica combinado para quando estiver
      const id = li.dataset.solucao.split(" ")[0];
      if (!DESENHOS[id] || !larga.matches || !visivel) return;
      linhas.forEach((x) => x.classList.toggle("is-foco", x === li));
      if (id === atual) return;
      atual = id;
      if (linha) linha.progress(1).kill(); // troca rápida: termina a anterior antes de olhar o que está na caixa
      const antigos = Array.from(caixa.children);
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", "0 0 240 150");
      svg.dataset.desenho = id;
      svg.innerHTML = DESENHOS[id];
      caixa.appendChild(svg);
      const limpar = () => antigos.forEach((el) => el.remove());
      if (!traco) { limpar(); return; }
      const cheios = svg.querySelectorAll(".a"), textos = svg.querySelectorAll("text, .w"), riscos = svg.querySelectorAll(":not(.a):not(.w):not(text):not(g)");
      linha = gsap.timeline();
      if (antigos.length) linha.to(antigos, { opacity: 0, duration: 0.18, onComplete: limpar }, 0);
      linha.from(riscos, { drawSVG: 0, duration: 0.6, stagger: { amount: 0.4 }, ease: "power2.inOut" }, 0.05);
      if (cheios.length) linha.from(cheios, { scale: 0.4, opacity: 0, transformOrigin: "50% 50%", duration: 0.45, stagger: 0.05, ease: "back.out(2)" }, 0.45);
      if (textos.length) linha.from(textos, { opacity: 0, duration: 0.3, stagger: 0.05 }, 0.6);
      const luz = svg.querySelector(".luz");
      if (luz) linha.fromTo(luz, { y: -50 }, { y: 50, duration: 1.1, repeat: 1, yoyo: true, ease: "sine.inOut" }, 0.6);
    }

    linhas.forEach((li) => {
      li.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") { preso = true; mostrar(li); } });
      li.addEventListener("focusin", () => mostrar(li));
    });
    area.querySelector(".svc-list").addEventListener("pointerleave", () => { preso = false; });
    // sem mouse em cima, vale a linha que está perto do meio da tela
    const faixa = new IntersectionObserver((itens) => {
      const li = itens.filter((i) => i.isIntersecting).map((i) => i.target).pop();
      if (li && !preso) mostrar(li);
    }, { rootMargin: "-42% 0px -46% 0px" });
    linhas.forEach((li) => faixa.observe(li));
    new IntersectionObserver((itens) => {
      visivel = itens[itens.length - 1].isIntersecting;
      if (visivel) mostrar(alvo);
    }, { threshold: 0.35 }).observe(caixa);
  });
}
