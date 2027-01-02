/*
 * Orçamento em etapas: cinco perguntas curtas que escrevem a mensagem do WhatsApp enquanto a pessoa responde.
 *
 *  - Abre em qualquer página, a partir de um link com data-orcamento (funcoes.js baixa este arquivo no primeiro uso). Sem
 *    JavaScript, ou se ele falhar, vale o endereço do link: /orcamento/, que explica as etapas e oferece a conversa no WhatsApp.
 *      data-orcamento="site"         já entra com essa solução (ids de SOLUCOES, em pedido.js); aceita mais de um, separados por
 *                                    espaço, e também um tipo de negócio (ids de NEGOCIOS); vazio: sem nada marcado
 *      data-origem="demonstracao"    leva as escolhas feitas em /demonstracoes/ (sessionStorage "mdn-demo"), o link que abre
 *                                    a mesma demonstração e o que veio marcado num link compartilhado
 *      data-retomar                  abre na etapa seguinte à última respondida, em vez da primeira
 *  - Nada é obrigatório, nada é enviado daqui e não se pede nome, telefone nem e-mail. A conversa só abre no toque final,
 *    depois de a pessoa conferir (e editar, se quiser) o texto.
 *  - As soluções e o ramo são os mesmos da folha de pedido da página (pedido.js). Hoje, objetivo e prazo ficam em
 *    sessionStorage ("mdn-orcamento"), só como ids; o que a pessoa escreve fica apenas na memória da página.
 */
import { h, trocar } from "/assets/shared/dom.js";
import { HOJE, NEGOCIOS, NUMERO, OBJETIVOS, PRAZOS, SOLUCOES, TELEFONE, conferir, definir, selecao } from "./pedido.js";

const CSS = new URL("orcamento.css", import.meta.url).href;
const CHAVE = "mdn-orcamento";

const GRUPOS = [["Presença na internet", ["landing", "site", "catalogo", "dominio"]], ["Sistemas", ["agenda", "painel", "cadastro", "sistema", "flow"]], ["Conexões", ["whatsapp", "instagram", "formulario", "links", "qr", "nfc"]]];
const ETAPAS = ["Negócio", "Objetivo", "Soluções", "Detalhes", "Revisão"];

const juntar = (l) => (l.length < 2 ? l.join("") : `${l.slice(0, -1).join(", ")} e ${l[l.length - 1]}`);
const tem = (lista, id) => Object.prototype.hasOwnProperty.call(lista, id); // ids que vêm de fora: "constructor" não é uma solução
const minuscula = (t) => t.charAt(0).toLowerCase() + t.slice(1);
const registrar = (nome, dados) => { if (window.MDNEventos) window.MDNEventos.registrar(nome, dados); };

// A data vale de hoje até daqui a cinco anos. O min do campo só limita o calendário: quem digita passa por ele.
const dia = (anos = 0) => { const d = new Date(); return `${d.getFullYear() + anos}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const dataVale = (v) => /^\d{4}-\d\d-\d\d$/.test(v) && v >= dia() && v <= dia(5);

/* ---------- Respostas ---------- */
const vazio = () => ({ negocio: "", outro: "", hoje: new Set(), quero: new Set(), itens: new Set(), prazo: "", data: "", texto: "", demo: null, demoLink: "", comDemo: false });
let R = vazio(), sugeridos = new Set(), trouxe = new Set(), escolheu = false, editado = null, etapa = 0;
let segurar = null; // a etapa à vista pode segurar o avanço: devolve false e mostra o motivo

// respostas em ids, do armazenamento ou de um link compartilhado: entram só as que existem, sem tirar as que já estavam
function somar(bruto) {
  const p = conferir(bruto);
  if (!p) return;
  p.hoje.forEach((id) => R.hoje.add(id));
  p.quero.forEach((id) => R.quero.add(id));
  p.itens.forEach((id) => { R.itens.add(id); escolheu = true; });
  if (!R.prazo) R.prazo = p.prazo;
}

(function ler() {
  try {
    somar(JSON.parse(sessionStorage.getItem(CHAVE) || "null"));
  } catch (e) { /* sem armazenamento: vale só para esta página */ }
})();

function gravar() {
  editado = null; // mudou uma resposta: o texto da revisão é refeito
  definir({ itens: [...R.itens], negocio: R.itens.size ? R.negocio : "" });
  try {
    if (R.hoje.size || R.quero.size || R.prazo) sessionStorage.setItem(CHAVE, JSON.stringify({ hoje: [...R.hoje], quero: [...R.quero], prazo: R.prazo }));
    else sessionStorage.removeItem(CHAVE);
  } catch (e) { /* idem */ }
  pintarFolha();
  pintarPe();
}

function sugerir() {
  sugeridos = new Set([...(NEGOCIOS[R.negocio] ? NEGOCIOS[R.negocio].itens.slice(0, R.quero.size ? 1 : 4) : []), ...[...R.quero].flatMap((id) => OBJETIVOS[id][1])]);
  if (sugeridos.has("site") && !R.quero.has("campanha")) sugeridos.delete("landing"); // um site já apresenta o negócio; a página única fica para campanha
  if (!escolheu) { R.itens = new Set([...trouxe, ...sugeridos]); gravar(); } // quem já marcou algo fica com o que marcou
}

/* ---------- Mensagem ---------- */
// blocos de linhas: a folha ao lado e o texto do WhatsApp saem daqui
function blocos() {
  const b = [["Olá! Vim pelo site da MDN Solutions e quero um orçamento."]], eu = [];
  const ramo = R.negocio === "outro" ? R.outro.trim() : NEGOCIOS[R.negocio] && minuscula(NEGOCIOS[R.negocio].nome);
  if (ramo) eu.push(`Meu negócio: ${ramo}`);
  if (R.hoje.size) eu.push(`Hoje: ${juntar(Object.keys(HOJE).filter((id) => R.hoje.has(id)).map((id) => minuscula(HOJE[id])))}`);
  if (R.quero.size) eu.push(`Quero: ${Object.keys(OBJETIVOS).filter((id) => R.quero.has(id)).map((id) => minuscula(OBJETIVOS[id][0])).join("; ")}`);
  if (eu.length) b.push(eu);
  if (R.itens.size) b.push(["O que pode entrar no projeto:", ...Object.keys(SOLUCOES).filter((id) => R.itens.has(id)).map((id) => `- ${SOLUCOES[id]}`)]);
  if (R.demo && R.comDemo) b.push(["Testei a demonstração do site:", ...R.demo.map((l) => `- ${l}`), ...(R.demoLink ? [`Para abrir igual: ${R.demoLink}`] : [])]);
  const fim = [];
  if (R.prazo) fim.push(`Prazo: ${R.prazo === "data" && dataVale(R.data) ? R.data.split("-").reverse().join("/") : minuscula(PRAZOS[R.prazo])}`);
  if (R.texto.trim()) fim.push(R.texto.trim());
  if (fim.length) b.push(fim);
  return b;
}
const mensagem = () => blocos().map((l) => l.join("\n")).join("\n\n");
const endereco = (texto) => `https://wa.me/${NUMERO}?text=${encodeURIComponent(texto)}`;

/* ---------- Tela ---------- */
let caixa = null, ui = {}, origem = null, folhaPronta = null;

function estilo() {
  folhaPronta = folhaPronta || new Promise((ok, falhou) => {
    const link = document.createElement("link");
    link.rel = "stylesheet"; link.href = CSS; link.onload = ok;
    link.onerror = () => { link.remove(); folhaPronta = null; falhou(new Error("orcamento.css não carregou")); };
    document.head.appendChild(link);
  });
  return folhaPronta;
}
estilo().catch(() => {}); // já vem junto com o módulo, quando o ponteiro chega perto do link

const SINAIS = { fechar: "M18 6 6 18M6 6l12 12", certo: "m5 12.500 4.500 4.500L19 7.500", zap: "M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.290a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719" };
function sinal(nome, lado = 20) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"), p = document.createElementNS("http://www.w3.org/2000/svg", "path");
  Object.entries({ viewBox: "0 0 24 24", width: lado, height: lado, fill: "none", stroke: "currentColor", "stroke-width": 1.9, "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" }).forEach(([k, v]) => svg.setAttribute(k, v));
  p.setAttribute("d", SINAIS[nome]); svg.append(p);
  return svg;
}

// uma escolha: caixa ou rádio nativo por baixo do desenho
const opcao = ({ tipo = "checkbox", nome, valor, marcado, classe = "", muda }, ...conteudo) => h("label", { class: `orc__opcao ${classe}` },
  h("input", { type: tipo, name: nome, value: valor, checked: marcado, onchange: (e) => muda(e.target.checked, e.target) }), h("span", {}, ...conteudo));
const conjunto = (titulo, classe, opcoes) => h("fieldset", { class: "orc__campo" }, h("legend", {}, titulo), h("div", { class: `orc__opcoes ${classe}` }, opcoes));
const alternar = (grupo, id) => (sim) => { if (sim) grupo.add(id); else grupo.delete(id); gravar(); };

const TELAS = [
  () => {
    const qual = h("label", { class: "orc__texto", hidden: R.negocio !== "outro" }, h("span", {}, "Qual?"), h("input", { type: "text", maxlength: "40", autocomplete: "off", value: R.outro, oninput: (e) => { R.outro = e.target.value; gravar(); } }));
    const marcar = (id) => () => { R.negocio = id; qual.hidden = id !== "outro"; gravar(); };
    return ["Qual é o seu negócio?", [
      h("fieldset", { class: "orc__campo" }, h("legend", { class: "orc__oculto" }, "Tipo de negócio"), h("div", { class: "orc__opcoes orc__opcoes--ramo" },
        Object.entries(NEGOCIOS).map(([id, n]) => opcao({ tipo: "radio", nome: "orc-ramo", valor: id, marcado: R.negocio === id, classe: "orc__opcao--ramo", muda: marcar(id) }, h("img", { src: `/assets/img/objetos/${id}-mini.webp`, alt: "", width: "56", height: "56" }), n.nome)),
        opcao({ tipo: "radio", nome: "orc-ramo", valor: "outro", marcado: R.negocio === "outro", classe: "orc__opcao--ramo orc__opcao--outro", muda: marcar("outro") }, "Outro"))),
      qual,
      conjunto("Como ele está hoje?", "", Object.entries(HOJE).map(([id, nome]) => opcao({ nome: "orc-hoje", valor: id, marcado: R.hoje.has(id), muda: alternar(R.hoje, id) }, nome))),
    ]];
  },
  () => ["O que você quer resolver primeiro?", [conjunto("Pode marcar mais de um.", "orc__opcoes--lista", Object.entries(OBJETIVOS).map(([id, [nome]]) => opcao({ nome: "orc-quero", valor: id, marcado: R.quero.has(id), muda: alternar(R.quero, id) }, nome)))]],
  () => {
    sugerir();
    return ["O que pode entrar no projeto?", [
      h("p", { class: "orc__nota" }, sugeridos.size ? (escolheu ? "As que têm a etiqueta combinam com as suas respostas. É só uma orientação, não uma proposta fechada." : "Marcamos uma sugestão a partir das suas respostas. É só uma orientação, não uma proposta fechada: tire ou inclua o que quiser.") : "Marque o que fizer sentido. Se não souber, pule: a gente conversa."),
      ...GRUPOS.map(([titulo, ids]) => conjunto(titulo, "", ids.map((id) => opcao({ nome: "orc-solucao", valor: id, marcado: R.itens.has(id), muda: (sim) => { escolheu = true; if (sim) R.itens.add(id); else R.itens.delete(id); gravar(); registrar("select_solution", { solucao: id, incluida: sim }); } }, SOLUCOES[id], sugeridos.has(id) && h("em", {}, "sugestão"))))),
    ]];
  },
  () => {
    const erro = h("p", { class: "orc__erro", id: "orc-data-erro", role: "alert" });
    const data = h("input", { type: "date", min: dia(), max: dia(5), value: R.data, "aria-describedby": "orc-data-erro", oninput: () => { R.data = data.value; gravar(); if (erro.textContent) avisar(); }, onblur: () => avisar() });
    const quando = h("div", { class: "orc__quando", hidden: R.prazo !== "data" }, h("label", { class: "orc__texto" }, h("span", {}, "Para quando?"), data), erro);
    const avisar = () => { // a data é opcional: só avisa quando há algo escrito que não serve
      const motivo = R.prazo !== "data" ? "" : data.validity.badInput ? "Complete a data com dia, mês e ano." : !data.value || dataVale(data.value) ? "" : data.value < dia() ? "Essa data já passou. Escolha de hoje em diante." : "Confira o ano da data.";
      if (erro.textContent !== motivo) erro.textContent = motivo;
      if (motivo) data.setAttribute("aria-invalid", "true"); else data.removeAttribute("aria-invalid");
      return !motivo;
    };
    segurar = () => { const pode = avisar(); if (!pode) data.focus(); return pode; };
    return ["Quer contar mais alguma coisa?", [
      h("label", { class: "orc__texto" }, h("span", {}, "O que ajuda a entender o projeto"), h("textarea", { rows: "4", maxlength: "400", placeholder: "Ex.: já tenho fotos e logo, falta organizar o cardápio.", oninput: (e) => { R.texto = e.target.value; gravar(); } }, R.texto)),
      conjunto("Tem prazo?", "", Object.entries(PRAZOS).map(([id, nome]) => opcao({ tipo: "radio", nome: "orc-prazo", valor: id, marcado: R.prazo === id, muda: () => { R.prazo = id; quando.hidden = id !== "data"; gravar(); avisar(); } }, nome))),
      quando,
      R.demo && h("div", { class: "orc__campo orc__demo" }, opcao({ nome: "orc-demo", valor: "1", marcado: R.comDemo, muda: (sim) => { R.comDemo = sim; gravar(); } }, "Levar o que testei nas demonstrações"), h("p", { class: "orc__nota" }, `${R.demo[0]}. Vão as suas escolhas de visual${R.demoLink ? " e um link que abre a mesma demonstração. O nome do negócio não entra no link" : ""}.`),
        document.querySelector("[data-bancada]") && h("button", { class: "orc__simples", type: "button", onclick: () => caixa.close() }, "Mudar a demonstração")),
    ]];
  },
  () => {
    const texto = h("textarea", { class: "orc__papel", rows: "12", "aria-label": "Mensagem do orçamento", spellcheck: "true", oninput: (e) => { editado = e.target.value; abrir_.href = endereco(editado); } });
    texto.value = editado === null ? mensagem() : editado;
    const depois = h("p", { class: "orc__nota", role: "status" });
    const abrir_ = h("a", { class: "orc__botao orc__botao--zap", href: endereco(texto.value), target: "_blank", rel: "noopener noreferrer", "data-orc-abrir": true, onclick: () => { registrar("complete_quote_assistant", { solucoes: R.itens.size, demonstracao: !!(R.demo && R.comDemo) }); depois.textContent = `Se a conversa não abriu, copie o texto e cole no WhatsApp ${TELEFONE}.`; } }, sinal("zap"), "Abrir no WhatsApp", h("span", { class: "orc__oculto" }, " (abre em nova aba)"));
    const copiar = h("button", { class: "orc__botao orc__botao--claro", type: "button", async onclick() {
      let ok = false;
      try { await navigator.clipboard.writeText(texto.value); ok = true; } catch (e) { texto.select(); try { ok = document.execCommand("copy"); } catch (e2) { ok = false; } }
      copiar.textContent = ok ? "Texto copiado" : "Selecione e copie";
      window.setTimeout(() => { copiar.textContent = "Copiar texto"; }, 2600);
    } }, "Copiar texto");
    return ["Confira antes de mandar", [
      h("p", { class: "orc__nota" }, "Você pode mudar o texto aqui. Nada foi enviado ainda: a conversa só abre quando você tocar no botão."),
      texto, h("div", { class: "orc__acoes" }, abrir_, copiar, h("button", { class: "orc__simples", type: "button", onclick: recomecar }, "Recomeçar")), depois,
    ]];
  },
];
const respondida = () => [!!(R.negocio || R.hoje.size), R.quero.size > 0, R.itens.size > 0, !!(R.texto.trim() || R.prazo || (R.demo && R.comDemo)), true][etapa];

function criar() {
  ui.passos = h("ol", { class: "orc__passos" }, ETAPAS.map((nome, i) => h("li", {}, h("button", { type: "button", onclick: () => ir(i) }, h("span", {}, nome)))));
  ui.conta = h("p", { class: "orc__conta" });
  ui.corpo = h("div", { class: "orc__corpo", "data-lenis-prevent": true });
  ui.voltar = h("button", { class: "orc__simples", type: "button", onclick: () => ir(etapa - 1) }, "Voltar");
  ui.seguir = h("button", { class: "orc__botao", type: "button", onclick: () => ir(etapa + 1) });
  ui.pe = h("div", { class: "orc__pe" }, ui.voltar, ui.seguir);
  ui.folha = h("div", { class: "orc__linhas" });
  ui.lado = h("aside", { class: "orc__folha", "aria-label": "Prévia da mensagem" }, h("p", { class: "orc__folha-titulo" }, "Sua mensagem"), ui.folha);
  caixa = h("dialog", { class: "orc", "aria-labelledby": "orc-titulo" },
    h("div", { class: "orc__principal" },
      h("div", { class: "orc__topo" }, h("p", { class: "orc__nome" }, "Orçamento"), ui.conta, h("button", { class: "orc__fechar", type: "button", "aria-label": "Fechar o orçamento", onclick: () => caixa.close() }, sinal("fechar")), ui.passos),
      ui.corpo, ui.pe),
    ui.lado);
  caixa.addEventListener("close", () => {
    document.documentElement.classList.remove("orc-aberto");
    if (window.MDNLenis) window.MDNLenis.start();
    devolverFoco();
    contar("fechado");
  });
  caixa.addEventListener("click", (e) => { // fora da caixa
    if (e.target !== caixa) return;
    const r = caixa.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) caixa.close();
  });
  document.body.appendChild(caixa);
}

// quem abriu pelo menu do celular volta para o botão do menu: o link já não está à vista, ou está saindo (o menu leva 0,2 s para sumir)
function devolverFoco() {
  const aVista = (el) => el && el.isConnected && !el.closest("[data-open='false']") && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden";
  const volta = [origem, document.querySelector(".header__menu-button")].find(aVista);
  if (volta) volta.focus({ preventScroll: true });
}

function pintarFolha() {
  if (!caixa) return;
  const antes = new Set([...ui.folha.querySelectorAll("p")].map((p) => p.textContent));
  trocar(ui.folha, blocos().map((bloco) => h("div", {}, bloco.map((l) => h("p", { "data-nova": antes.size > 0 && !antes.has(l) }, l)))));
}
function pintarPe() {
  if (!caixa) return;
  ui.voltar.hidden = etapa === 0;
  ui.pe.hidden = etapa === ETAPAS.length - 1;
  ui.seguir.textContent = etapa === ETAPAS.length - 2 ? "Revisar mensagem" : respondida() ? "Continuar" : "Pular";
}

const DETALHES = 3;
function ir(n) {
  let destino = Math.max(0, Math.min(ETAPAS.length - 1, n));
  if (destino > etapa && segurar && !segurar()) return;
  // quem salta pela barra de etapas passaria por cima do aviso da data: para em Detalhes
  const volta = destino > DETALHES && R.prazo === "data" && R.data && !dataVale(R.data);
  if (volta) destino = DETALHES;
  etapa = destino;
  segurar = null;
  const [pergunta, conteudo] = TELAS[etapa]();
  const titulo = h("h2", { class: "orc__pergunta", id: "orc-titulo", tabindex: "-1" }, pergunta);
  trocar(ui.corpo, titulo, conteudo);
  ui.corpo.scrollTop = 0;
  ui.conta.textContent = `Etapa ${etapa + 1} de ${ETAPAS.length}`;
  [...ui.passos.querySelectorAll("button")].forEach((b, i) => { b.toggleAttribute("data-feita", i < etapa); if (i === etapa) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current"); });
  caixa.dataset.etapa = etapa;
  if (etapa === ETAPAS.length - 1) ui.corpo.append(h("div", { class: "orc__volta" }, h("button", { class: "orc__simples", type: "button", onclick: () => ir(etapa - 1) }, "Voltar e mudar uma resposta")));
  pintarPe();
  pintarFolha();
  titulo.focus({ preventScroll: true });
  if (volta) segurar();
}

function recomecar() {
  const { demo, demoLink } = R;
  R = Object.assign(vazio(), { demo, demoLink }); escolheu = false; trouxe.clear(); sugeridos.clear();
  gravar();
  ir(0);
}

function lerDemonstracao(veioDeLa) {
  try {
    const d = JSON.parse(sessionStorage.getItem("mdn-demo") || "null");
    if (!d || !Array.isArray(d.resumo) || !(veioDeLa || d.levar)) return;
    R.demo = d.resumo.map((l) => String(l).slice(0, 160));
    R.demoLink = /^#ideia=\d(&[a-z]=[\w.,%-]+)*$/.test(d.link) ? `${location.origin}/demonstracoes/${d.link}` : "";
    if (veioDeLa) { R.comDemo = true; if (tem(NEGOCIOS, d.ramo)) R.negocio = d.ramo; somar(d.pedido); }
  } catch (e) { /* sem armazenamento: o orçamento segue sem as escolhas */ }
}

const contar = (o) => document.dispatchEvent(new CustomEvent("mdn:orcamento", { detail: o })); // a página Demonstrações acompanha
const respondidas = () => [R.negocio || R.hoje.size, R.quero.size, R.itens.size, R.texto.trim() || R.prazo].map(Boolean);

export async function abrir(link) {
  await estilo();
  if (!caixa) criar();
  origem = link;
  const s = selecao(), pedidos = (link.dataset.orcamento || "").split(/[\s,+]+/);
  R.itens = new Set(s.itens);
  if (s.itens.length) escolheu = true;
  if (s.negocio) R.negocio = s.negocio;
  lerDemonstracao(link.dataset.origem === "demonstracao");
  // veio do comparador, de uma linha do catálogo ou do endereço: só valem os ids conhecidos
  const novas = pedidos.filter((id) => tem(SOLUCOES, id)), ramo = pedidos.find((id) => tem(NEGOCIOS, id));
  if (novas.length) { trouxe = new Set(novas); novas.forEach((id) => R.itens.add(id)); }
  if (ramo) R.negocio = ramo;
  gravar();
  document.documentElement.classList.add("orc-aberto");
  if (window.MDNLenis) window.MDNLenis.stop();
  caixa.showModal();
  if (link.dataset.retomar === undefined) ir(etapa === ETAPAS.length - 1 ? 0 : etapa);
  else {
    ir(Math.max(etapa, respondidas().lastIndexOf(true) + 1));
    if (etapa > 0) ui.corpo.querySelector("h2").after(h("p", { class: "orc__nota orc__retomada" }, "O que você já marcou continua aqui. Para rever, use as etapas de cima."));
  }
  contar("aberto");
  registrar("start_quote_assistant", { origem: link.dataset.origem || "pagina" });
}
