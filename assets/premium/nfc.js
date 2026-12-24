/*
 * "Veja o que acontece no toque": simulação da placa NFC (catálogo). Baixada quando a seção chega perto da tela.
 *
 * A pessoa escolhe a placa e encosta o celular nela, pelo botão ou arrastando o aparelho. A tela mostra o que a placa
 * abre: avaliação no Google, conversa no WhatsApp ou perfil no Instagram. Tudo é desenho, com uma empresa sem nome:
 * nada é enviado nem aberto. Para leitores de tela o resultado é dito em texto (o palco é decorativo).
 * Com "reduzir movimento" o celular já aparece com o resultado, sem a animação.
 */
const parado = window.matchMedia("(prefers-reduced-motion: reduce)");
const uso = (id) => `<svg class="icon" aria-hidden="true" focusable="false"><use href="#${id}"></use></svg>`;
const ESTRELA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.4L12 17.4l-5.8 3 1.1-6.4L2.6 9.4l6.5-.9z"/></svg>';
const MODELOS = {
  google: {
    nome: "Google", chamada: "Avalie a gente no", icone: ESTRELA,
    dito: "O celular abriu a tela para avaliar a empresa no Google.",
    tela: `<p class="tl__topo">Avaliar no Google</p><p class="tl__nome">Sua empresa</p><p class="tl__estrelas">${ESTRELA.repeat(5)}</p><p class="tl__caixa">Conte como foi a sua experiência</p><p class="tl__botao">Publicar</p>`,
  },
  whatsapp: {
    nome: "WhatsApp", chamada: "Chame a gente no", icone: uso("i-message"),
    dito: "O celular abriu uma conversa no WhatsApp com a mensagem já escrita.",
    tela: `<p class="tl__contato"><i></i><b>Sua empresa</b></p><p class="tl__balao">Olá! Vi a placa e quero saber mais.</p><p class="tl__escrever"><span>Mensagem</span><i>${uso("i-arrow-up")}</i></p>`,
  },
  instagram: {
    nome: "Instagram", chamada: "Siga a gente no", icone: uso("i-instagram"),
    dito: "O celular abriu o perfil da empresa no Instagram.",
    tela: `<p class="tl__topo">suaempresa</p><p class="tl__perfil"><i></i><span><b></b><b></b><b></b></span></p><p class="tl__botao">Seguir</p><p class="tl__grade">${"<i></i>".repeat(9)}</p>`,
  },
};
// quadradinhos do QR Code desenhado (decorativo: não leva a lugar nenhum)
const QR = (() => {
  let d = "", semente = 7;
  for (let y = 0; y < 21; y++) for (let x = 0; x < 21; x++) {
    semente = (semente * 1103515245 + 12345) % 2147483648;
    const olho = (x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12);
    if (!olho && semente / 2147483648 > 0.52) d += `M${x} ${y}h1v1h-1z`;
  }
  const olho = (x, y) => `M${x} ${y}h7v7h-7zM${x + 1} ${y + 1}v5h5v-5zM${x + 2} ${y + 2}h3v3h-3z`;
  return `<svg viewBox="0 0 21 21" aria-hidden="true"><path fill-rule="evenodd" d="${d}${olho(0, 0)}${olho(14, 0)}${olho(0, 14)}"/></svg>`;
})();

export function iniciar(raiz) {
  const gsap = window.gsap;
  if (!raiz || raiz.childElementCount || !gsap) return;
  raiz.innerHTML = `
    <div class="toque__texto">
      <h3 class="toque__titulo" id="toque-titulo">Veja o que acontece no toque</h3>
      <p class="toque__desc">Escolha a placa e encoste o celular nela. É uma simulação: na placa de verdade abre a página da sua empresa.</p>
      <div class="toque__modelos" role="group" aria-label="Modelo da placa">
        ${Object.entries(MODELOS).map(([id, m]) => `<button type="button" data-modelo="${id}" aria-pressed="false">${m.icone}${m.nome}</button>`).join("")}
      </div>
      <button type="button" class="button button--ghost toque__acao">${uso("i-smartphone-nfc")}<span>Encostar o celular</span></button>
      <p class="toque__estado" role="status"></p>
    </div>
    <div class="toque__palco" aria-hidden="true">
      <div class="placa"><div class="placa__faixa"><span></span><b></b></div><div class="placa__pe"><span class="placa__nfc">${uso("i-smartphone-nfc")}aproxime o celular</span><span class="placa__qr">${QR}</span></div></div>
      <div class="toque__ondas"><i></i><i></i><i></i></div>
      <div class="fone" data-cursor="Arraste"><div class="fone__tela"><div class="fone__bloqueio"><b>09:30</b><span>quinta, 24 de dezembro</span></div><div class="fone__app"></div></div></div>
    </div>`;
  raiz.setAttribute("role", "group");
  raiz.setAttribute("aria-labelledby", "toque-titulo");
  raiz.hidden = false;
  const $ = (s) => raiz.querySelector(s);
  const palco = $(".toque__palco"), placa = $(".placa"), fone = $(".fone"), app = $(".fone__app"), bloqueio = $(".fone__bloqueio");
  const ondas = raiz.querySelectorAll(".toque__ondas i"), estado = $(".toque__estado"), acao = $(".toque__acao"), botoes = raiz.querySelectorAll("[data-modelo]");
  bloqueio.lastChild.textContent = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long" }).format(new Date());
  let modelo = "google", linha = null, arraste = null;

  function vestir(id) {
    modelo = id;
    raiz.dataset.modelo = id;
    $(".placa__faixa span").textContent = MODELOS[id].chamada;
    $(".placa__faixa b").innerHTML = `${MODELOS[id].icone}${MODELOS[id].nome}`;
    botoes.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.modelo === id)));
  }

  // do lugar de descanso até encostar na placa
  function contato() {
    gsap.set(fone, { clearProps: "transform" });
    const p = placa.getBoundingClientRect(), f = fone.getBoundingClientRect();
    return { x: p.left + p.width * 0.66 - (f.left + f.width / 2), y: p.top + p.height * 0.62 - (f.top + f.height * 0.36) };
  }

  function abrirTela(linha, em) {
    app.innerHTML = MODELOS[modelo].tela;
    app.className = `fone__app tl tl--${modelo}`;
    const partes = app.children;
    linha.set(app, { autoAlpha: 1 }, em)
      .fromTo(app, { clipPath: "circle(0% at 30% 40%)" }, { clipPath: "circle(140% at 30% 40%)", duration: 0.55, ease: "power2.inOut" }, em)
      .to(bloqueio, { autoAlpha: 0, duration: 0.2 }, em)
      .from(partes, { y: 14, autoAlpha: 0, duration: 0.45, stagger: 0.07, ease: "power3.out" }, `${em}+=0.22`);
    if (modelo === "google") linha.fromTo(app.querySelectorAll(".tl__estrelas svg"), { scale: 0.4, color: "#4a4658" }, { scale: 1, color: "#ffc53d", transformOrigin: "50% 50%", duration: 0.35, stagger: 0.11, ease: "back.out(3)" }, `${em}+=0.8`);
    if (modelo === "whatsapp") linha.fromTo(app.querySelector(".tl__escrever i"), { scale: 1 }, { scale: 1.22, duration: 0.22, repeat: 3, yoyo: true, ease: "power1.inOut" }, `${em}+=1`);
    if (modelo === "instagram") linha.from(app.querySelectorAll(".tl__grade i"), { scale: 0, duration: 0.4, stagger: { each: 0.05, from: "center" }, ease: "back.out(1.8)" }, `${em}+=0.5`);
  }

  function encostar(daqui) {
    if (linha) linha.kill();
    const de = daqui ? { x: gsap.getProperty(fone, "x"), y: gsap.getProperty(fone, "y"), rotation: gsap.getProperty(fone, "rotation") } : null;
    const alvo = contato();
    if (de) gsap.set(fone, de);
    gsap.set(app, { autoAlpha: 0 });
    gsap.set(bloqueio, { autoAlpha: 1 });
    gsap.set(ondas, { autoAlpha: 0 });
    acao.lastElementChild.textContent = "Ver de novo";
    estado.textContent = "";
    linha = gsap.timeline();
    linha.to(fone, { x: alvo.x, y: alvo.y, rotation: -10, scale: 0.94, duration: de ? 0.3 : 0.8, ease: "power3.inOut" })
      .add("toque")
      .add(() => { estado.textContent = MODELOS[modelo].dito; if (navigator.vibrate && !parado.matches) navigator.vibrate(30); }, "toque")
      .fromTo(placa, { scale: 1 }, { scale: 0.985, duration: 0.09, repeat: 1, yoyo: true }, "toque")
      .fromTo(ondas, { scale: 0.35, autoAlpha: 0.9 }, { scale: 2.3, autoAlpha: 0, duration: 1.1, stagger: 0.17, ease: "power2.out" }, "toque")
      .to(fone, { x: `${alvo.x + 2}`, duration: 0.045, repeat: 5, yoyo: true, ease: "none" }, "toque");
    abrirTela(linha, "toque+=0.12");
    linha.to(fone, { x: 0, y: 0, rotation: 0, scale: 1, duration: 0.95, ease: "power3.inOut" }, "toque+=0.62");
    if (parado.matches) linha.progress(1);
  }

  botoes.forEach((b) => b.addEventListener("click", () => {
    if (b.dataset.modelo === modelo) { encostar(); return; }
    if (parado.matches) { vestir(b.dataset.modelo); encostar(); return; }
    if (linha) linha.kill();
    gsap.set([app], { autoAlpha: 0 });
    gsap.set(bloqueio, { autoAlpha: 1 });
    estado.textContent = "";
    botoes.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    // a placa vira e mostra o outro modelo; em seguida o celular encosta
    linha = gsap.timeline({ onComplete: () => encostar(true) })
      .to(fone, { x: 0, y: 0, rotation: 4, scale: 1, duration: 0.35, ease: "power2.out" }, 0)
      .to(placa, { rotationY: 90, duration: 0.22, ease: "power2.in" }, 0)
      .add(() => vestir(b.dataset.modelo))
      .fromTo(placa, { rotationY: -90 }, { rotationY: 0, duration: 0.34, ease: "power2.out" });
  }));
  acao.addEventListener("click", () => encostar());

  // arrastar o celular até a placa (no toque, a página continua rolando na vertical)
  fone.addEventListener("pointerdown", (e) => {
    if (e.button || parado.matches) return;
    if (linha) { linha.kill(); linha = null; gsap.set(ondas, { autoAlpha: 0 }); }
    arraste = { id: e.pointerId, x: e.clientX - gsap.getProperty(fone, "x"), y: e.clientY - gsap.getProperty(fone, "y") };
    fone.setPointerCapture(e.pointerId);
    fone.classList.add("is-arrastando");
    fone.removeAttribute("data-cursor"); // o rótulo do cursor sai da frente enquanto arrasta
  });
  fone.addEventListener("pointermove", (e) => {
    if (!arraste || e.pointerId !== arraste.id) return;
    const x = e.clientX - arraste.x, y = e.clientY - arraste.y;
    gsap.set(fone, { x, y, rotation: Math.max(-12, Math.min(8, x * 0.05)) });
    const p = placa.getBoundingClientRect(), f = fone.getBoundingClientRect();
    if (f.left < p.left + p.width * 0.55 && f.right > p.left && f.top < p.bottom && f.bottom > p.top) { soltar(); encostar(true); }
  });
  function soltar() { arraste = null; fone.classList.remove("is-arrastando"); fone.dataset.cursor = "Arraste"; }
  ["pointerup", "pointercancel"].forEach((t) => fone.addEventListener(t, () => {
    if (!arraste) return;
    soltar();
    gsap.to(fone, { x: 0, y: 0, rotation: 0, scale: 1, duration: 0.6, ease: "elastic.out(1, 0.7)" }); // não chegou: volta ao lugar
  }));

  vestir("google");
  gsap.set(app, { autoAlpha: 0 });
  gsap.set(ondas, { autoAlpha: 0 });
  // na primeira vez que aparece, o celular dá um aceno: dá para pegar
  if (!parado.matches && "IntersectionObserver" in window) {
    const visto = new IntersectionObserver((r) => {
      if (!r.some((x) => x.isIntersecting)) return;
      visto.disconnect();
      if (!linha && !arraste) linha = gsap.timeline({ onComplete: () => { linha = null; } }).to(fone, { x: -26, rotation: -5, duration: 0.5, ease: "power2.inOut" }).to(fone, { x: 0, rotation: 0, duration: 0.7, ease: "elastic.out(1, 0.6)" });
    }, { threshold: 0.7 });
    visto.observe(palco);
  }
}
