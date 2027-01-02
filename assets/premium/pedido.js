/*
 * Pedido: a pessoa marca as soluções que quer e o texto do orçamento se monta sozinho (página inicial e catálogo).
 *
 *  - [data-solucao="id"]    item que pode entrar no pedido (aceita mais de um id, separados por espaço)
 *  - [data-guia]            "Qual é o seu negócio?": marca uma sugestão de partida, que a pessoa ajusta
 *  - [data-bandeja]         a folha do pedido, com o que foi marcado: pedir orçamento (em etapas, com tudo já marcado) ou mandar
 *                           direto para o WhatsApp
 * O HTML já traz os dois, com a altura final: quando este arquivo chega, nada muda de lugar na página.
 * A seleção vale para as duas páginas na mesma aba (sessionStorage) e guarda só os ids das soluções e do tipo de
 * negócio: nenhum dado pessoal. Sem nada marcado, nada é guardado. Sem JavaScript ficam a lista e os links de antes.
 * Quem precisa saber da seleção escuta "mdn:pedido" no document (o formulário do catálogo faz isso). O orçamento em
 * etapas (orcamento.js) lê com selecao() e devolve com definir(): a folha e o assistente mostram sempre o mesmo pedido.
 */
const CHAVE = "mdn-pedido";
export const NUMERO = "5581998576040"; // troque em tools/partes/dados.mjs e rode node tools/partes/atualizar.mjs
export const TELEFONE = NUMERO.replace(/^55(\d{2})(\d{4,5})(\d{4})$/, "($1) $2-$3");
const parado = window.matchMedia("(prefers-reduced-motion: reduce)");

export const SOLUCOES = {
  landing: "Landing page", site: "Site profissional", catalogo: "Catálogo ou cardápio digital", dominio: "Domínio e publicação",
  sistema: "Sistema personalizado", cadastro: "Plataforma de cadastro", painel: "Painel administrativo", agenda: "Agendamento", flow: "MDN Flow",
  whatsapp: "Integração com WhatsApp", instagram: "Integração com Instagram", formulario: "Formulário de contato", links: "Links personalizados",
  qr: "QR Code", nfc: "Placa NFC",
};

// Ponto de partida por tipo de negócio (os botões [data-negocio] estão no HTML, com o mesmo nome). "projeto" é um trabalho
// real da MDN no mesmo ramo (id do cartão), quando existe.
export const NEGOCIOS = {
  salao: { nome: "Salão ou estética", itens: ["landing", "agenda", "whatsapp", "instagram", "nfc"], projeto: "studio-monique-marques" },
  loja: { nome: "Loja", itens: ["catalogo", "whatsapp", "instagram", "qr", "flow"], projeto: "make-express" },
  comida: { nome: "Restaurante ou lanchonete", itens: ["catalogo", "qr", "whatsapp", "instagram", "flow"] },
  pet: { nome: "Pet shop", itens: ["site", "agenda", "whatsapp", "instagram", "flow"], projeto: "tio-pet" },
  eventos: { nome: "Banda ou eventos", itens: ["site", "links", "formulario", "whatsapp", "instagram"], projeto: "trio-vilela" },
  saude: { nome: "Clínica ou consultório", itens: ["site", "agenda", "formulario", "cadastro"] },
  servicos: { nome: "Prestador de serviço", itens: ["landing", "formulario", "whatsapp", "instagram", "flow"] },
};

// As outras respostas do orçamento em etapas (orcamento.js). Ficam aqui para um link compartilhado ser conferido sem baixar o
// orçamento inteiro.
export const HOJE = { redes: "Só no Instagram ou WhatsApp", site: "Já tem site", papel: "Caderno ou planilha", zero: "Começando do zero" };
// objetivo → soluções que costumam atender (sugestão; a pessoa muda como quiser)
export const OBJETIVOS = {
  achar: ["Ser encontrado e passar confiança", ["site", "dominio"]],
  mostrar: ["Mostrar produtos, serviços ou cardápio", ["catalogo", "qr"]],
  pedidos: ["Receber pedidos já montados", ["catalogo", "whatsapp"]],
  horarios: ["Organizar horários", ["agenda", "whatsapp"]],
  controle: ["Controlar pedidos, clientes e caixa", ["flow", "painel"]],
  campanha: ["Divulgar um evento ou uma promoção", ["landing", "links"]],
};
export const PRAZOS = { calma: "Sem pressa", semanas: "Nas próximas semanas", data: "Tenho uma data" };

/* ---------- Seleção ---------- */
const tem = (lista, id) => Object.prototype.hasOwnProperty.call(lista, id); // "constructor" não é uma solução

// respostas que vêm de fora (armazenamento, link compartilhado): fica só o que existe nas listas; null se não sobrar nada
export function conferir(bruto) {
  const p = bruto || {}, so = (lista, ids) => [...new Set(Array.isArray(ids) ? ids : [])].filter((id) => tem(lista, id));
  const r = { itens: so(SOLUCOES, p.itens), quero: so(OBJETIVOS, p.quero), hoje: so(HOJE, p.hoje), prazo: tem(PRAZOS, p.prazo) ? p.prazo : "" };
  return r.itens.length || r.quero.length || r.hoje.length || r.prazo ? r : null;
}
const itens = new Set();
let negocio = "";
let pronto = false; // a página tem lista e folha, e elas já foram montadas

(function ler() {
  try {
    const salvo = JSON.parse(sessionStorage.getItem(CHAVE) || "null");
    if (!salvo) return;
    (salvo.itens || []).forEach((id) => { if (tem(SOLUCOES, id)) itens.add(id); });
    if (tem(NEGOCIOS, salvo.negocio)) negocio = salvo.negocio;
  } catch (e) { /* sem armazenamento: a seleção vale só para esta página */ }
})();

function guardar() {
  try {
    if (itens.size || negocio) sessionStorage.setItem(CHAVE, JSON.stringify({ itens: [...itens], negocio }));
    else sessionStorage.removeItem(CHAVE);
  } catch (e) { /* idem */ }
}

/* ---------- Itens da página ---------- */
const alvos = [...document.querySelectorAll("[data-solucao]")].map((el) => ({
  el, ids: el.dataset.solucao.split(" "), nome: el.dataset.nome || SOLUCOES[el.dataset.solucao.split(" ")[0]], botao: null,
}));
const marcado = (alvo) => alvo.ids.every((id) => itens.has(id));

// o que entra na folha e na mensagem: os itens desta página, na ordem dela, e o que veio da outra página
export function linhas() {
  const cobertos = new Set();
  const lista = alvos.filter(marcado).map((a) => { a.ids.forEach((id) => cobertos.add(id)); return { ids: a.ids, nome: a.nome }; });
  itens.forEach((id) => { if (!cobertos.has(id)) lista.push({ ids: [id], nome: SOLUCOES[id] }); });
  return lista;
}
export const nomeNegocio = () => (negocio ? NEGOCIOS[negocio].nome : "");

export function mensagem() {
  const partes = ["Olá! Vim pelo site da MDN Solutions e quero um orçamento.", ""];
  if (negocio) partes.push(`Meu negócio: ${nomeNegocio().toLowerCase()}`);
  partes.push("O que eu preciso:", ...linhas().map((l) => `- ${l.nome}`));
  return partes.join("\n");
}

function mudar(ids, entrar, de) {
  ids.forEach((id) => {
    if (entrar) itens.add(id); else itens.delete(id);
    if (window.MDNEventos) window.MDNEventos.registrar("select_solution", { solucao: id, incluida: entrar });
  });
  if (!itens.size) negocio = "";
  atualizar(de);
}

export const selecao = () => ({ itens: [...itens], negocio });
export function definir(novo) {
  itens.clear();
  novo.itens.forEach((id) => { if (tem(SOLUCOES, id)) itens.add(id); });
  negocio = tem(NEGOCIOS, novo.negocio) ? novo.negocio : "";
  if (pronto) atualizar(); else guardar();
}

/* ---------- Tela ---------- */
const SINAL = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path class="mais__v" d="M12 5v14"/><path class="mais__h" d="M5 12h14"/><path class="mais__ok" pathLength="1" d="m5 12.5 4.5 4.5L19 7.5"/></svg>';

function prepararItens() {
  alvos.forEach((alvo) => {
    const linha = alvo.el.matches("[data-solucao-ao-lado]"); // a linha já é um link: o botão entra ao lado dela
    const b = document.createElement("button");
    b.type = "button";
    b.className = linha ? "mais mais--lado" : "pick";
    if (linha) {
      b.innerHTML = `<i class="mais__sinal" aria-hidden="true">${SINAL}</i><span class="mais__nome">Incluir ${alvo.nome} no pedido</span>`;
      alvo.el.appendChild(b);
    } else {
      while (alvo.el.firstChild) b.appendChild(alvo.el.firstChild);
      b.insertAdjacentHTML("beforeend", `<i class="mais__sinal" aria-hidden="true">${SINAL}</i>`);
      alvo.el.appendChild(b);
    }
    b.addEventListener("click", () => mudar(alvo.ids, !marcado(alvo), alvo.el));
    alvo.botao = b;
  });
}

const guia = document.querySelector("[data-guia]");
const bandeja = document.querySelector("[data-bandeja]");
let ui = {};

function prepararGuia() {
  if (!guia) return;
  ui.opcoes = [...guia.querySelectorAll("[data-negocio]")];
  ui.dica = guia.querySelector(".guia__dica");
  guia.addEventListener("click", (e) => {
    const b = e.target.closest("[data-negocio]");
    if (!b) return;
    const novo = b.dataset.negocio, antes = negocio;
    if (antes) NEGOCIOS[antes].itens.forEach((id) => itens.delete(id)); // troca a sugestão, sem mexer no que a pessoa marcou à parte
    if (novo === antes) { negocio = ""; atualizar(); return; }
    negocio = novo;
    NEGOCIOS[novo].itens.forEach((id) => itens.add(id));
    atualizar(b);
  });
}

function prepararBandeja() {
  if (!bandeja) return;
  bandeja.insertAdjacentHTML("beforeend", `<ul class="bandeja__lista" aria-label="Soluções no pedido"></ul>
    <button type="button" class="bandeja__limpar">Limpar</button>
    <div class="bandeja__acoes"><a class="bandeja__direto" href="https://wa.me/${NUMERO}" target="_blank" rel="noopener noreferrer">Enviar direto<span class="visually-hidden"> no WhatsApp (abre em nova aba)</span></a>
      <a class="button button--action button--sm" href="/orcamento/" data-orcamento="" data-origem="pedido">Pedir orçamento</a></div>
    <p class="visually-hidden" role="status"></p>`);
  const $ = (s) => bandeja.querySelector(s);
  Object.assign(ui, { n: $(".bandeja__n"), lista: $(".bandeja__lista"), direto: $(".bandeja__direto"), aviso: $("[role='status']") });
  $(".bandeja__limpar").addEventListener("click", () => {
    itens.clear(); negocio = "";
    atualizar();
    if (alvos[0]) alvos[0].botao.focus({ preventScroll: true });
  });
  ui.lista.addEventListener("click", (e) => { const b = e.target.closest("[data-tirar]"); if (b) mudar(b.dataset.tirar.split(" "), false); });
  // com a folha à vista, os botões flutuantes da página saem do caminho dela (CSS)
  if ("IntersectionObserver" in window) new IntersectionObserver((r) => { ui.vista = r[r.length - 1].isIntersecting; vistaBandeja(); }).observe(bandeja);
}
const vistaBandeja = () => document.body.toggleAttribute("data-bandeja-a-vista", !!ui.vista && itens.size > 0);

let flip = null; // GSAP Flip: baixado quando a primeira solução é marcada
const carregarFlip = () => {
  if (flip || parado.matches || !window.gsap) return flip || Promise.resolve(null);
  flip = new Promise((ok) => {
    const s = document.createElement("script");
    s.src = "/assets/vendor/Flip.min.js";
    s.onload = () => { window.gsap.registerPlugin(window.Flip); ok(window.Flip); };
    s.onerror = () => ok(null);
    document.head.appendChild(s);
  });
  return flip;
};

function desenharLista() {
  const lista = linhas(), atuais = new Map([...ui.lista.children].map((li) => [li.dataset.ids, li]));
  const novos = [];
  lista.forEach((l) => {
    const chave = l.ids.join(" ");
    let li = atuais.get(chave);
    if (!li) {
      li = document.createElement("li");
      li.className = "bandeja__item";
      li.dataset.ids = chave;
      li.innerHTML = `<span></span><button type="button" data-tirar="${chave}"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button>`;
      li.firstChild.textContent = l.nome;
      li.lastChild.setAttribute("aria-label", `Tirar ${l.nome} do pedido`);
      novos.push(li);
    }
    atuais.delete(chave);
    ui.lista.appendChild(li);
  });
  atuais.forEach((li) => li.remove());
  return novos;
}

function atualizar(de) {
  guardar();
  const total = linhas().length;
  let ordem = 0; // quem escolhe o ramo marca várias de uma vez: uma acende depois da outra (catalogo.css)
  alvos.forEach((a) => {
    const on = marcado(a);
    a.botao.setAttribute("aria-pressed", String(on));
    if (on && !a.el.classList.contains("is-on")) { a.el.style.setProperty("--ordem", ordem); ordem += 1; }
    a.el.classList.toggle("is-on", on);
  });
  if (guia) {
    const n = NEGOCIOS[negocio];
    ui.opcoes.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.negocio === negocio)));
    ui.dica.textContent = n ? "Marcamos um ponto de partida. Tire ou inclua o que quiser." : "";
    const cartao = n && n.projeto && document.querySelector(`[data-project]#${n.projeto}, [data-project][data-id="${n.projeto}"]`);
    if (cartao) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "guia__projeto";
      b.textContent = `Ver um projeto do ramo: ${cartao.querySelector("h3").textContent.replace(/\s+/g, " ").trim()}`;
      b.addEventListener("click", () => cartao.querySelector("[data-visor]").click()); // o mesmo caminho do botão do cartão
      ui.dica.append(" ", b);
    }
  }
  if (bandeja) {
    const antes = new Map(alvos.filter((a) => a.el === de).map((a) => [a.ids.join(" "), a.el.querySelector("strong, .svc__name").getBoundingClientRect()]));
    const novos = desenharLista();
    bandeja.classList.toggle("is-on", total > 0);
    ui.n.textContent = total || "";
    ui.aviso.textContent = total ? `${total} ${total === 1 ? "solução" : "soluções"} no pedido` : "Pedido vazio";
    ui.direto.href = `https://wa.me/${NUMERO}${total ? `?text=${encodeURIComponent(mensagem())}` : ""}`; // vazio, o botão fica escondido, mas um link sem endereço conta como erro para o Google
    vistaBandeja();
    if (novos.length) voar(novos, antes);
  }
  document.dispatchEvent(new CustomEvent("mdn:pedido", { detail: { linhas: linhas(), negocio: nomeNegocio() } }));
}

// a etiqueta sai do nome que a pessoa tocou e pousa na folha
async function voar(novos, antes) {
  const Flip = await carregarFlip();
  if (!Flip) return;
  novos.forEach((li, i) => {
    const de = antes.get(li.dataset.ids);
    if (!li.isConnected) return;
    if (!de) { window.gsap.from(li, { scale: 0.7, opacity: 0, duration: 0.45, delay: i * 0.05, ease: "back.out(1.7)", clearProps: "all" }); return; }
    const sombra = document.createElement("span");
    sombra.className = "bandeja__voo";
    sombra.textContent = li.firstChild.textContent;
    Object.assign(sombra.style, { left: `${de.left}px`, top: `${de.top}px` });
    document.body.appendChild(sombra);
    li.style.opacity = "0";
    Flip.fit(sombra, li, { duration: 0.62, ease: "power3.inOut", scale: true, onComplete() { sombra.remove(); li.style.opacity = ""; window.gsap.fromTo(li, { scale: 1.08 }, { scale: 1, duration: 0.4, ease: "back.out(2.5)", clearProps: "transform" }); } });
  });
}

export function iniciar() {
  if (pronto || !alvos.length) return;
  pronto = true;
  prepararItens();
  prepararGuia();
  prepararBandeja();
  atualizar();
}
