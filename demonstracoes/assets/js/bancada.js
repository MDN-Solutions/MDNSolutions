/*
 * Bancada da página Demonstrações: guarda as escolhas da pessoa, liga os controles e troca o exemplo que está na tela.
 *
 *  - Cada exemplo é um módulo (site, catalogo, agenda, painel) baixado quando é aberto. Todos exportam:
 *      PARTES   [[id, nome]]  o que dá para ligar e desligar
 *      ROTEIRO  [[id, texto]] três coisas para tentar
 *      montar(ctx) → { el, atualizar(), compor?() }
 *  - Cor, fundo, letra, cantos, composição e capa são só atributos e variáveis no elemento .ex (visual.js): mudar não
 *    redesenha nada, e o contraste é conferido e corrigido na hora.
 *  - Os quatro exemplos são UM negócio: o pedido e o horário feitos neles aparecem no painel (ctx.negocio).
 *  - As escolhas ficam em sessionStorage ("mdn-demo") e somem com a aba. O que acontece dentro do exemplo (pedidos,
 *    horários, clientes) fica só na memória da página. Nada é enviado.
 *  - Um link "#ideia=…" (ideia.js) traz as escolhas de outra pessoa. Elas entram sem apagar as que já estavam nesta aba.
 *  - Compartilhar, apresentar, passo a passo, logo e comparação com projetos reais são arquivos à parte, baixados no uso.
 */
import { CORES, RAMOS } from "./dados.js";
import { PADRAO, escrever, ler, validar, validarCor } from "./ideia.js";
import { DA_COMPOSICAO, LETRAS, cantosDe, corDe, hexDaCor, leitura, letraDe, nomeDaCor, vestir as vestirEl } from "./visual.js";
import { copiar, h, icone, responder } from "./util.js";
import * as site from "./site.js";

const CHAVE = "mdn-demo", MINHA = "mdn-demo-minha", DO_LOGO = "mdn-demo-logo"; // o logo é gravado por logo.js; aqui ele só sai ou acompanha a ideia
const EXEMPLOS = { site: "Site", catalogo: "Catálogo", agenda: "Agenda", painel: "Painel" };
const CAPAS = { objeto: "com objeto na capa", trama: "com trama na capa", lisa: "sem imagem na capa" };
const FUNDOS = { claro: "claro", tom: "colorido", escuro: "escuro" };
const juntar = (l) => (l.length < 2 ? l.join("") : `${l.slice(0, -1).join(", ")} e ${l[l.length - 1]}`);

const raiz = document.querySelector("[data-bancada]");
const $ = (s, em = raiz) => em.querySelector(s), $$ = (s, em = raiz) => [...em.querySelectorAll(s)];
const tela = $("#tela"), rolo = $("[data-rolo]"), aviso = $("[data-aviso]"), campoNome = $("#nome-negocio"), ajustes = $(".painel--ajustes");
const corLivre = $("[data-cor-livre]"), corCodigo = $("[data-cor-codigo]"), corErro = $("#cor-erro");
const estreita = window.matchMedia("(width < 40em)");

/* ---------- Escolhas ---------- */
const estado = { ...PADRAO };
const extra = { pedido: null, recebida: false }; // pedido: o que veio marcado num link, até o orçamento buscar; recebida: na tela está a ideia de outra pessoa, sem mudança
let logo = null, atrasDoLogo = "";
const registrar = (nome, dados) => { if (window.MDNEventos) window.MDNEventos.registrar(nome, dados); };
const sessao = {
  ler(chave) { try { return JSON.parse(sessionStorage.getItem(chave) || "null"); } catch (e) { return null; } },
  por(chave, valor) { try { if (valor === null) sessionStorage.removeItem(chave); else sessionStorage.setItem(chave, JSON.stringify(valor)); return true; } catch (e) { return false; } }, // sem armazenamento: vale só para esta visita
};

const salvo = sessao.ler(CHAVE) || {};
{
  const antes = sessao.ler("mdn-pedido"); // já disse o ramo em outra página
  Object.assign(estado, validar({ ramo: antes && antes.negocio, ...salvo }));
  extra.pedido = salvo.pedido || null;
  extra.recebida = salvo.recebida === true;
  if (Object.keys(EXEMPLOS).includes(location.hash.slice(1))) estado.exemplo = location.hash.slice(1); // /demonstracoes/#agenda abre direto nesse exemplo
}

const mudou = () => Object.keys(PADRAO).some((k) => k !== "exemplo" && k !== "aparelho" && String(estado[k]) !== String(PADRAO[k]));
const guardar = (mais) => sessao.por(CHAVE, { ...estado, ...extra, resumo: resumo(), link: escrever(estado), ...mais });

const nomeAtual = () => estado.nome.trim() || RAMOS[estado.ramo].nome;
// nomes curtos: em 320 px as quatro abas precisam caber numa linha
const nomeExemplo = (id) => (id === "catalogo" ? ({ comida: "Cardápio", saude: "Serviços", servicos: "Serviços" }[estado.ramo] || "Catálogo") : EXEMPLOS[id]);
const fora = (exemplo) => new Set(estado.fora.filter((x) => x.startsWith(`${exemplo}.`)).map((x) => x.split(".")[1]));

// o que vai para o orçamento: uma linha por escolha
function resumo() {
  const m = modulos[estado.exemplo], linhas = [`Exemplo: ${nomeExemplo(estado.exemplo).toLowerCase()} (${RAMOS[estado.ramo].rotulo.toLowerCase()})`], pronta = CORES[corDe(estado)];
  if (estado.nome.trim()) linhas.push(`Nome do negócio: ${estado.nome.trim()}`);
  linhas.push(`Cor: ${pronta ? pronta.nome.toLowerCase() : hexDaCor(estado)}, com fundo ${FUNDOS[estado.tema]}`);
  if (estado.marca === "simbolo") linhas.push("Marca: símbolo e nome");
  if (estado.marca === "logo" && logo) linhas.push("Marca: com o logo do negócio (mando na conversa)");
  if (estado.exemplo === "site") linhas.push(`Composição: ${estado.layout}, ${CAPAS[estado.capa]}`);
  const estilo = [estado.letra && `letra ${LETRAS[estado.letra].nome.toLowerCase()}`, estado.cantos && `cantos ${estado.cantos}`].filter(Boolean);
  if (estilo.length) linhas.push(`Estilo: ${juntar(estilo)}`);
  if (m) { const sem = fora(estado.exemplo), com = partes(estado.exemplo).filter(([id]) => !sem.has(id)).map(([, nome]) => nome.toLowerCase()); if (com.length) linhas.push(`Partes: ${juntar(com)}`); }
  return linhas;
}

// o que já foi marcado para o orçamento (só ids): segue no link e muda o convite do botão
function pedidoAtual() {
  const folha = sessao.ler("mdn-pedido") || {}, etapas = sessao.ler("mdn-orcamento") || {}, veio = extra.pedido || {};
  const p = { prazo: etapas.prazo || veio.prazo || "" };
  for (const [campo, de] of [["itens", folha], ["quero", etapas], ["hoje", etapas]]) p[campo] = [...new Set([...(de[campo] || []), ...(veio[campo] || [])])];
  return p.itens.length || p.quero.length || p.hoje.length || p.prazo ? p : null;
}

/* ---------- O negócio de mentira que os quatro exemplos dividem: um por ramo, só na memória ---------- */
const negocios = {};
const negocio = () => (negocios[estado.ramo] = negocios[estado.ramo] || { carrinho: new Map(), pedidos: [], proximo: 1041, reservas: [], rascunho: { quem: "" }, painel: null });

/* ---------- Exemplo na tela ---------- */
const modulos = { site };
const feitos = new Set();
let atual = null, vez = 0;

const ctx = {
  estado, nome: nomeAtual, fora,
  get ramo() { return RAMOS[estado.ramo]; },
  get negocio() { return negocio(); },
  abrir: (id) => abrir(id, true),
  avisar,
  feito(id, exemplo = estado.exemplo) { const chave = `${exemplo}.${id}`; if (!feitos.has(chave)) { feitos.add(chave); desenharRoteiro(); } },
  // rola dentro da tela do exemplo, nunca a página
  rolar(alvo, seco) { if (alvo) rolo.scrollTo({ top: alvo.offsetTop - 64, behavior: seco || matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); },
};
const partes = (id) => modulos[id].PARTES.filter(([, , quando]) => !quando || quando(ctx.ramo));

// o navegador pode guardar a falha de um import e não pedir o arquivo de novo: "Tentar de novo" usa outro endereço
const falhas = {};
const baixar = (arquivo) => import(`./${arquivo}.js${falhas[arquivo] ? `?t=${falhas[arquivo]}` : ""}`).catch((erro) => { falhas[arquivo] = (falhas[arquivo] || 0) + 1; throw erro; });
const carregar = (id) => (modulos[id] ? Promise.resolve(modulos[id]) : baixar(id).then((m) => (modulos[id] = m)));

async function abrir(id, focar) {
  const minha = ++vez, antes = estado.exemplo, botao = $(`#aba-${id}`);
  let modulo;
  const demora = window.setTimeout(() => { botao.setAttribute("aria-busy", "true"); tela.setAttribute("aria-busy", "true"); }, 180); // só aparece se demorar
  try { modulo = await carregar(id); } catch (erro) {
    avisar("Este exemplo não carregou. Confira a internet e tente de novo.", ["Tentar de novo", () => abrir(id, focar)]);
    return;
  } finally { window.clearTimeout(demora); botao.removeAttribute("aria-busy"); tela.removeAttribute("aria-busy"); }
  if (minha !== vez) return; // a pessoa já escolheu outro
  estado.exemplo = id;
  montar(modulo);
  pintarAbas();
  desenharPartes();
  desenharRoteiro();
  guardar();
  if (id !== antes) registrar("open_demo", { exemplo: id, ramo: estado.ramo });
  if (focar) { rolo.focus({ preventScroll: true }); if (tela.getBoundingClientRect().top < 0) tela.scrollIntoView({ block: "center" }); }
}

function montar(modulo) {
  avisar("");
  atual = modulo.montar(ctx);
  vestir();
  rolo.replaceChildren(atual.el);
  rolo.scrollTop = 0;
  rolo.setAttribute("aria-label", `Exemplo de ${nomeExemplo(estado.exemplo).toLowerCase()}, com dados inventados`);
  atual.atualizar();
  delete tela.dataset.trocando; // com escolhas guardadas, o HTML esconde o exemplo inicial até este estar montado
}

// cor, fundo, letra, cantos, composição e capa: só CSS
function vestir() {
  const p = vestirEl(atual.el, estado, logo);
  raiz.style.setProperty("--cor", p.cor);
  raiz.style.setProperty("--cor-no-escuro", p.noEscuro);
  atrasDoLogo = p.atras;
  desenharLeitura();
  document.dispatchEvent(new CustomEvent("mdn:demo")); // quem espelha o exemplo (comparação) se refaz
}

function compor() { if (atual && atual.compor) atual.compor(); }

function escreverNome() {
  const nome = nomeAtual();
  $$("[data-nome]", rolo).forEach((el) => { el.textContent = nome; });
  compor();
  // endereço de mentira: ".exemplo" não existe na internet
  $("[data-endereco]").textContent = nome.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "") || "seunegocio";
}

/* ---------- Aviso ---------- */
let sumir = 0;
function avisar(texto, acao) {
  window.clearTimeout(sumir);
  aviso.replaceChildren();
  delete aviso.dataset.solto;
  if (!texto) return;
  aviso.append(h("span", {}, texto));
  if (acao) aviso.append(h("button", { type: "button", onclick: () => { avisar(""); acao[1](); } }, acao[0]));
  // o lugar dele é o pé do exemplo. Se quem tocou está longe dali (no celular, os botões ficam embaixo), vai para o pé da janela
  const { top, bottom } = aviso.getBoundingClientRect();
  if (top < 132 || bottom > window.innerHeight - 8) aviso.dataset.solto = "";
  const sair = () => { if (aviso.contains(document.activeElement)) sumir = window.setTimeout(sair, 3000); else avisar(""); }; // com o foco nele, espera
  sumir = window.setTimeout(sair, 9000);
}

/* ---------- Controles ---------- */
function pintarAbas() {
  $$("[data-exemplo]").forEach((b) => {
    const on = b.dataset.exemplo === estado.exemplo;
    b.textContent = nomeExemplo(b.dataset.exemplo);
    b.setAttribute("aria-selected", String(on));
    b.tabIndex = on ? 0 : -1;
    if (on) tela.setAttribute("aria-labelledby", b.id);
  });
  // composição e capa só existem no site
  ["layout", "capa"].forEach((g) => { const some = estado.exemplo !== "site"; $(`[data-grupo="${g}"]`).hidden = some; $(`button[data-ferramenta="${g}"]`).hidden = some; });
  if ($(`button[data-ferramenta="${ajustes.dataset.ferramenta}"]`).hidden) mostrarFerramenta("cor");
}

function pintarControles() {
  if (document.activeElement !== campoNome) campoNome.value = estado.nome;
  const marcar = (nome, valor) => $$(`input[name="${nome}"]`, raiz).forEach((r) => { if (!r.closest("[data-rolo]")) r.checked = r.value === valor; });
  marcar("ramo", estado.ramo); marcar("cor", corDe(estado)); marcar("tema", estado.tema); marcar("layout", estado.layout); marcar("capa", estado.capa);
  marcar("letra", letraDe(estado)); marcar("cantos", cantosDe(estado)); marcar("marca", estado.marca);
  pintarCor();
  pintarLogo();
  tela.dataset.aparelho = aparelho();
  $$("button[data-aparelho]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.aparelho === aparelho())));
  $("[data-restaurar]").disabled = !mudou();
  pintarConvite();
}

// com algo já marcado no orçamento, o botão convida a continuar em vez de começar
function pintarConvite() {
  const continua = !!pedidoAtual();
  $$('[data-orcamento][data-origem="demonstracao"]').forEach((a) => { a.textContent = continua ? "Continuar o pedido" : "Levar para o orçamento"; a.toggleAttribute("data-retomar", continua); });
}

// no celular os ramos rolam para o lado: o escolhido fica à vista
function centrarRamo() { const r = $(".ramos"), o = $('input[name="ramo"]:checked').parentElement; r.scrollLeft = o.offsetLeft - r.offsetLeft - (r.clientWidth - o.offsetWidth) / 2; }

const aparelho = () => estado.aparelho || (estreita.matches ? "celular" : "computador");

function desenharPartes() {
  const sem = fora(estado.exemplo);
  $("[data-partes]").replaceChildren(...partes(estado.exemplo).map(([id, nome]) => h("label", { class: "opcao opcao--parte" },
    h("input", {
      type: "checkbox", name: "parte", value: id, checked: !sem.has(id), onchange(e) {
        const chave = `${estado.exemplo}.${id}`;
        estado.fora = e.target.checked ? estado.fora.filter((x) => x !== chave) : [...estado.fora, chave];
        atual.atualizar();
        depois("partes");
      }
    }), icone("certo", 14), h("span", { class: "opcao__nome" }, nome))));
}

function desenharRoteiro() {
  $("[data-roteiro]").replaceChildren(...modulos[estado.exemplo].ROTEIRO.map(([id, texto]) => {
    const ok = feitos.has(`${estado.exemplo}.${id}`);
    return h("li", { class: "roteiro__passo", "data-feito": ok }, h("span", {}, texto, ok && h("span", { class: "visually-hidden" }, " (feito)")));
  }));
}

function mostrarFerramenta(qual) {
  ajustes.dataset.ferramenta = qual;
  $$("button[data-ferramenta]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.ferramenta === qual)));
}
function abrirGaveta(qual) {
  ajustes.dataset.aberta = qual;
  $$("button[data-abre]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.abre === qual)));
}

// a nota ao lado do nome diz em que pé está o que a pessoa fez
function anotar(salvou) {
  const nota = $("[data-guardado]"), cheio = estado.nome.length >= campoNome.maxLength;
  nota.textContent = cheio ? `Limite de ${campoNome.maxLength} letras` : !mudou() ? "Só neste aparelho" : salvou ? "Salvo nesta aba" : "Vale até recarregar";
  nota.toggleAttribute("data-ok", salvou && mudou() && !cheio);
}

// depois de cada escolha: controles, armazenamento e (se houver) medição, sem levar nenhum texto digitado
function depois(campo) {
  assumir();
  pintarControles();
  anotar(guardar());
  registrar("change_demo_customization", { campo, exemplo: estado.exemplo });
}

/* ---------- Cor da pessoa, com o contraste conferido ---------- */
function porCor(valor, digitando) {
  const cor = validarCor(valor);
  if (!cor) return false;
  estado.cor = cor === RAMOS[estado.ramo].cor ? "" : cor;
  vestir();
  pintarCor(digitando);
  return true;
}
function pintarCor(digitando) {
  const hex = hexDaCor(estado), propria = !CORES[corDe(estado)];
  $("[data-valor='cor']").textContent = nomeDaCor(estado);
  corLivre.value = hex;
  corLivre.parentElement.toggleAttribute("data-ativa", propria);
  if (!digitando) corCodigo.value = hex.toUpperCase();
  erroDeCor("");
  $$('input[name="cor"]').forEach((r) => { r.checked = r.value === corDe(estado); });
}
function erroDeCor(texto) { corErro.textContent = texto; if (texto) corCodigo.setAttribute("aria-invalid", "true"); else corCodigo.removeAttribute("aria-invalid"); }

const umaCasa = (n) => (Math.floor(n * 10) / 10).toFixed(1).replace(".", ",");
function desenharLeitura() {
  const { pares, ajustes: mudancas } = leitura(estado);
  $("[data-leitura]").replaceChildren(...pares.map((p) => h("li", {}, h("b", { style: `background: ${p.fundo}; color: ${p.frente}` }, h("i", { "aria-hidden": "true" }, "Aa"), ` ${umaCasa(p.razao)}`), ` ${p.nome}`)));
  const nota = $("[data-leitura-nota]"), texto = mudancas.length ? mudancas.join(" ") : "Tudo legível com esta cor.";
  if (nota.textContent !== texto) nota.textContent = texto; // o leitor de tela só fala quando muda
}

/* ---------- Logo: lido e guardado só aqui (logo.js) ---------- */
function pintarLogo(erro = "") {
  const area = $("[data-logo]");
  area.hidden = estado.marca !== "logo";
  $("[data-logo-pronto]").hidden = !logo;
  $("[data-logo-rotulo]").textContent = logo ? "Trocar imagem" : "Escolher imagem";
  $("[data-logo-erro]").textContent = erro;
  if (!logo) return;
  $("[data-logo-amostra]").style.cssText = `background-image: url("${logo.url}"); aspect-ratio: ${logo.prop}; background-color: ${atrasDoLogo}`; // no mesmo fundo do exemplo: um logo escuro sumia no painel
  $("[data-logo-cor]").hidden = !logo.cor;
}
async function porLogo(arquivo) {
  if (!arquivo) return;
  const area = $("[data-logo]"), rotulo = $("[data-logo-rotulo]");
  area.setAttribute("aria-busy", "true"); rotulo.textContent = "Lendo a imagem";
  try {
    logo = await (await baixar("logo")).preparar(arquivo);
    estado.marca = "logo";
    vestir(); depois("logo");
  } catch (erro) { pintarLogo(erro.amigavel ? erro.message : "Não deu para abrir esta imagem. Tente outra, em PNG ou JPG."); }
  area.removeAttribute("aria-busy");
}
async function tirarLogo() { (await baixar("logo")).esquecer(); logo = null; }

/* ---------- Voltar ao começo, com volta ---------- */
const foto = () => ({ estado: { ...estado }, logo, ...extra });
async function por({ estado: novo, logo: imagem = null, pedido = null, recebida = false }) {
  Object.assign(estado, PADRAO, { fora: [] }, novo);
  Object.assign(extra, { pedido, recebida });
  logo = imagem;
  montar(await carregar(estado.exemplo));
  campoNome.value = estado.nome; // mesmo com o cursor nele
  pintarAbas(); desenharPartes(); desenharRoteiro(); escreverNome(); fonteDosTitulos(); pintarControles(); centrarRamo(); guardar();
}
async function restaurar(texto = "Tudo de volta ao começo.") {
  const antes = foto(), { exemplo, aparelho: qual } = estado, comFaixa = !chegada.hidden && !chegada.hasAttribute("data-erro");
  const naAba = [MINHA, DO_LOGO].map((chave) => [chave, sessao.ler(chave)]); // também a ideia que esperava atrás de uma recebida
  naAba.forEach(([chave]) => sessao.por(chave, null));
  await por({ estado: { exemplo, aparelho: qual } });
  depois("restaurar");
  fecharChegada();
  avisar(texto, ["Desfazer", async () => {
    naAba.forEach(([chave, valor]) => sessao.por(chave, valor));
    await por(antes);
    if (comFaixa) { chegada.hidden = false; convite.hidden = true; }
    $("[data-restaurar]").focus({ preventScroll: true });
  }]);
  $("button", aviso).focus({ preventScroll: true }); // o botão que a pessoa apertou se desliga; o foco vai para o "Desfazer"
}

/* ---------- Ideia que veio por link ---------- */
const chegada = $("[data-chegada]"), convite = $("[data-convite]");
const noEndereco = () => /^#ideia=/.test(location.hash);
// o endereço continua com o link enquanto ele é igual ao que está na tela (dá para abrir em outro navegador ou guardar). Na
// primeira mudança ele sai, e a faixa avisa que para mostrar o novo é preciso outro link
function limparEndereco() {
  if (!noEndereco()) return;
  history.replaceState(history.state, "", location.pathname + location.search);
  if (chegada.hidden || !atual) return;
  daFaixa += 1;
  $("#chegada-titulo").textContent = "Esta versão agora é sua";
  $("[data-chegada-texto]").textContent = "O link que você recebeu continua como era. Para mostrar o que mudou, gere outro em Compartilhar.";
}

// a pessoa mudou alguma coisa: o que está na tela passa a ser dela
function assumir() { extra.recebida = false; limparEndereco(); }

// Devolve "nova" quando a ideia do endereço entrou agora, "mesma" quando já era a da tela e "" quando não entrou nada. O endereço e
// a tela nunca ficam com ideias diferentes, nem com voltar e avançar do navegador
function receber() {
  if (!noEndereco()) return "";
  const lido = ler(location.hash), jaAberto = history.state && history.state.ideia && sessao.ler(CHAVE); // recarregou ou voltou no histórico
  if (lido.erro) { limparEndereco(); pintarChegada(lido); return ""; }
  if (jaAberto && !extra.recebida) { limparEndereco(); return ""; } // a pessoa já tinha mudado algo: vale o que está nesta aba
  const mesma = jaAberto && Object.keys(PADRAO).every((k) => k === "exemplo" || k === "aparelho" || String(estado[k]) === String(lido.ideia[k]));
  if (!mesma) {
    // a que a pessoa montou nesta aba não se perde, e leva o logo junto. Se o que está na tela é só outro link, a dela continua guardada
    if (mudou() && !extra.recebida) sessao.por(MINHA, { estado: { ...estado }, pedido: extra.pedido, logo: sessao.ler(DO_LOGO) });
    sessao.por(DO_LOGO, null);
    Object.assign(estado, lido.ideia, { aparelho: estado.aparelho });
    Object.assign(extra, { pedido: lido.pedido, recebida: true });
    logo = null;
    try { history.replaceState({ ...history.state, ideia: true }, ""); } catch (e) { /* o link seria lido de novo ao recarregar; nada se perde */ }
    registrar("open_shared_demo", { exemplo: estado.exemplo, ramo: estado.ramo, pedido: !!lido.pedido });
  }
  pintarChegada(lido);
  return mesma ? "mesma" : "nova";
}

let daFaixa = 0; // com internet lenta, a conferência de um link pode terminar depois de a faixa já ter mudado
async function pintarChegada({ erro, trocados = [] }) {
  const agora = ++daFaixa, montou = mudou();
  chegada.hidden = false; convite.hidden = true;
  chegada.toggleAttribute("data-erro", !!erro);
  $("#chegada-titulo").textContent = erro ? "Este link não abriu a ideia" : "Você recebeu uma ideia";
  $("[data-orcamento]", chegada).hidden = !!erro;
  $("[data-minha]").textContent = erro && montou ? "Continuar" : !erro && sessao.ler(MINHA) ? "Voltar à minha" : "Montar a minha";
  const dizer = (n) => { $("[data-chegada-texto]").textContent = erro
    ? `Ele pode ter sido cortado na hora de copiar. Peça de novo a quem mandou${montou ? ". O que já estava aqui continua igual." : ", ou monte a sua aqui."}`
    : [`${nomeExemplo(estado.exemplo)} de ${RAMOS[estado.ramo].rotulo.toLowerCase()}, ${CORES[corDe(estado)] ? nomeDaCor(estado).toLowerCase() : `cor ${hexDaCor(estado).toUpperCase()}`}, com fundo ${FUNDOS[estado.tema]}${n ? ` e ${n} ${n === 1 ? "solução já marcada" : "soluções já marcadas"} para o orçamento` : ""}.`,
      !estado.nome && "Falta só o nome: escreva o do negócio para ver no exemplo.", trocados.length > 0 && "Uma parte do link não deu para ler e ficou no padrão."].filter(Boolean).join(" "); };
  dizer(0);
  if (erro || !extra.pedido) return;
  try { const { conferir } = await import("/assets/premium/pedido.js"); extra.pedido = extra.pedido && conferir(extra.pedido); } catch (e) { return; } // só conta o que existe: o link pode ter sido mexido. Sem o arquivo, o orçamento confere depois
  pintarConvite();
  if (agora === daFaixa && extra.pedido) dizer(extra.pedido.itens.length);
}
function fecharChegada() { daFaixa += 1; chegada.hidden = true; chegada.removeAttribute("data-erro"); convite.hidden = false; }
// a faixa sem link no endereço: a pessoa saiu e voltou pelo menu, ou recarregou depois de mudar algo, e a dela ainda espera
function mostrarGuardada() {
  if (!sessao.ler(MINHA)) { fecharChegada(); return; }
  daFaixa += 1;
  $("#chegada-titulo").textContent = chegada.dataset.titulo;
  $("[data-chegada-texto]").textContent = chegada.dataset.texto;
  $("[data-minha]").textContent = "Voltar à minha";
  $("[data-orcamento]", chegada).hidden = false;
  chegada.removeAttribute("data-erro");
  chegada.hidden = false; convite.hidden = true;
}

/* ---------- Ligação dos controles ---------- */
const PROPRIOS = { letra: (v) => (v === DA_COMPOSICAO[estado.layout].letra ? "" : v), cantos: (v) => (v === DA_COMPOSICAO[estado.layout].cantos ? "" : v) }; // igual ao da composição: segue ela

function ligar() {
  raiz.addEventListener("change", (e) => {
    const { name, value } = e.target;
    if (e.target.closest("[data-rolo]")) return; // campo de dentro do exemplo
    if (name === "ramo") { estado.ramo = value; montar(modulos[estado.exemplo]); pintarAbas(); desenharPartes(); escreverNome(); }
    else if (name === "cor") porCor(value);
    else if (["tema", "layout", "capa", "marca", "letra", "cantos"].includes(name)) {
      estado[name] = PROPRIOS[name] ? PROPRIOS[name](value) : value;
      vestir();
      if (name === "layout") ctx.feito("layout");
      compor();
      if (name === "letra" || name === "layout") fonteDosTitulos();
    } else return;
    depois(name);
  });

  document.querySelectorAll("form.painel").forEach((f) => f.addEventListener("submit", (e) => e.preventDefault())); // navegador que não conhece method="dialog"
  let pausa = 0;
  campoNome.addEventListener("input", () => {
    estado.nome = campoNome.value;
    escreverNome();
    assumir();
    anotar(guardar());
    window.clearTimeout(pausa);
    pausa = window.setTimeout(() => { if (estado.nome.trim()) feitos.add("site.nome"); desenharRoteiro(); depois("nome"); }, 500);
  });

  /* cor própria */
  corLivre.addEventListener("input", () => porCor(corLivre.value));
  corLivre.addEventListener("change", () => depois("cor"));
  corCodigo.addEventListener("input", () => { erroDeCor(""); if (corCodigo.value.replace("#", "").trim().length > 3) porCor(corCodigo.value, true); }); // três letras podem ser o começo de seis
  corCodigo.addEventListener("change", () => { if (porCor(corCodigo.value)) depois("cor"); else erroDeCor("Este código não é uma cor. Use 6 números ou letras de A a F, como #1467C8."); });

  /* logo */
  const escolher = $(".logotipo__escolher"), arquivo = $("[data-logo-arquivo]");
  arquivo.addEventListener("change", () => { porLogo(arquivo.files[0]); arquivo.value = ""; });
  ["dragenter", "dragover"].forEach((t) => escolher.addEventListener(t, (e) => { e.preventDefault(); escolher.dataset.soltar = ""; }));
  ["dragleave", "drop"].forEach((t) => escolher.addEventListener(t, (e) => { e.preventDefault(); delete escolher.dataset.soltar; if (t === "drop") porLogo(e.dataTransfer.files[0]); }));
  $("[data-logo-tirar]").addEventListener("click", async () => {
    const antes = logo;
    await tirarLogo(); vestir(); depois("logo");
    avisar("Logo retirado.", ["Desfazer", () => { logo = antes; estado.marca = "logo"; baixar("logo").then((m) => m.lembrar(antes)); vestir(); depois("logo"); }]);
    arquivo.focus();
  });
  $("[data-logo-cor]").addEventListener("click", (e) => { porCor(logo.cor); depois("cor"); responder(e.currentTarget, "Cor aplicada"); });

  /* abas dos exemplos: tocar na que já está aberta só volta ao alto (e desiste de outra que esteja chegando); o que foi marcado nela fica */
  const tocar = (id) => { if (id !== estado.exemplo) abrir(id); else { vez += 1; rolo.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); } };
  $(".abas").addEventListener("click", (e) => { const b = e.target.closest("[data-exemplo]"); if (b) tocar(b.dataset.exemplo); });
  $(".abas").addEventListener("keydown", (e) => {
    const abas = $$(".aba"), i = abas.indexOf(document.activeElement);
    const j = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: abas.length - 1 }[e.key];
    if (i < 0 || j === undefined) return;
    e.preventDefault();
    const b = abas[(j + abas.length) % abas.length];
    b.focus();
    tocar(b.dataset.exemplo);
  });
  ["pointerover", "focusin"].forEach((t) => $(".abas").addEventListener(t, (e) => { const b = e.target.closest("[data-exemplo]"); if (b) carregar(b.dataset.exemplo).catch(() => {}); }));

  rolo.addEventListener("pointerdown", () => avisar("")); // voltou a mexer no exemplo: o aviso sai da frente
  rolo.addEventListener("click", () => registrar("open_demo", { exemplo: estado.exemplo, ramo: estado.ramo }), { once: true }); // o primeiro toque; depois, só a troca de exemplo conta

  $(".aparelhos").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-aparelho]");
    if (!b || b.dataset.aparelho === aparelho()) return;
    estado.aparelho = b.dataset.aparelho;
    trocarAparelho();
    pintarControles(); guardar();
    registrar("change_demo_customization", { campo: "aparelho", exemplo: estado.exemplo });
  });
  estreita.addEventListener("change", () => { if (!estado.aparelho) trocarAparelho(); });

  $(".ferramentas").addEventListener("click", (e) => { const b = e.target.closest("[data-ferramenta]"); if (b) { mostrarFerramenta(b.dataset.ferramenta); b.scrollIntoView({ block: "nearest", inline: "center" }); } });
  $(".gavetas").addEventListener("click", (e) => { const b = e.target.closest("[data-abre]"); if (b) abrirGaveta(b.dataset.abre); });

  $("[data-restaurar]").addEventListener("click", () => restaurar());
  $("[data-copiar]").addEventListener("click", async (e) => { const b = e.currentTarget, ok = await copiar(resumo().join("\n")); responder(b, ok ? "Resumo copiado" : "Não deu para copiar", ok); });

  $("[data-minha]").addEventListener("click", async () => {
    const minha = sessao.ler(MINHA);
    if (chegada.hasAttribute("data-erro")) { mostrarGuardada(); campoNome.focus({ preventScroll: true }); return; } // o link não abriu: nada do que estava aqui muda
    if (!minha && mudou()) { restaurar(); return; } // começa do zero, com "Desfazer"
    fecharChegada(); limparEndereco(); sessao.por(MINHA, null);
    if (!minha) { extra.pedido = null; guardar(); pintarConvite(); campoNome.focus({ preventScroll: true }); return; }
    const volta = validar(minha.estado);
    sessao.por(DO_LOGO, minha.logo || null);
    await por({ estado: volta, pedido: minha.pedido, logo: volta.marca === "logo" ? await baixar("logo").then((m) => m.recuperar(), () => null) : null });
    avisar("A sua ideia voltou.");
    campoNome.focus({ preventScroll: true });
  });

  // leva as escolhas: o orçamento (assets/premium/orcamento.js) lê daqui; sem ele, o link já sai com o resumo
  $$('[data-orcamento][data-origem="demonstracao"]').forEach((a) => a.addEventListener("click", () => {
    guardar({ levar: true });
    a.dataset.orcamento = pedidoAtual() ? "" : estado.exemplo === "site" && estado.layout === "cartaz" ? "landing" : estado.exemplo; // com o pedido em andamento, vale o que a pessoa já marcou
    a.href = a.href.split("?")[0] + "?text=" + encodeURIComponent(["Olá! Testei as demonstrações no site da MDN Solutions e quero um orçamento.", "", ...resumo().map((l) => `- ${l}`), "", `Para abrir igual: ${location.origin}/demonstracoes/${escrever(estado)}`].join("\n"));
  }));
  document.addEventListener("mdn:orcamento", (e) => { // o orçamento buscou o que veio no link: a partir daqui o pedido é dele
    if (e.detail === "aberto" && extra.pedido) { extra.pedido = null; guardar(); }
    if (e.detail === "fechado") pintarConvite();
  });

  // uma janela aberta continuaria falando do que havia antes (o link antigo, por exemplo): fecha, e a apresentação devolve a tela ao lugar
  const fecharJanelas = () => Promise.all([...document.querySelectorAll("dialog[open]")].map((d) => new Promise((ok) => { d.addEventListener("close", ok, { once: true }); d.close(); })));
  window.addEventListener("hashchange", async () => {
    await fecharJanelas();
    const id = location.hash.slice(1), passeio = noEndereco() && $(".passeio__fechar");
    if (passeio) passeio.click();
    if (Object.keys(EXEMPLOS).includes(id)) tocar(id);
    else if (receber() === "nova") { por({ estado: { ...estado }, ...extra }); chegada.scrollIntoView({ block: "center" }); } // outro link colado na mesma aba, ou de volta a um anterior
  });

  // "Testar um catálogo" no comparador; a landing page é o site com uma composição e menos partes
  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-abrir]");
    if (!a) return;
    if (a.dataset.preset === "landing") { estado.layout = "cartaz"; estado.fora = [...new Set([...estado.fora, "site.galeria", "site.perguntas"])]; assumir(); }
    abrir(a.dataset.abrir).then(() => pintarControles());
  });

  /* o que só desce quando alguém usa */
  [["compartilhar", "partilha"], ["apresentar", "apresentar"], ["guia", "guia"]].forEach(([gancho, arquivo]) => $$(`[data-${gancho}]`).forEach((b) => b.addEventListener("click", () => usar(arquivo, b))));
  const real = document.querySelector("[data-real]");
  if (real && "IntersectionObserver" in window) {
    const vigia = new IntersectionObserver((r) => { if (r.some((x) => x.isIntersecting)) { vigia.disconnect(); baixar("real").then((m) => m.iniciar(api, real)).catch(() => {}); } }, { rootMargin: "700px 0px" });
    vigia.observe(real);
  }

  if ("ResizeObserver" in window) new ResizeObserver(medir).observe(rolo.parentElement);
  else window.addEventListener("resize", medir);
}

async function usar(arquivo, botao) {
  if (botao.getAttribute("aria-busy")) return;
  botao.setAttribute("aria-busy", "true");
  try { await (await baixar(arquivo)).abrir(api, botao); }
  catch (erro) { avisar("Esta parte não carregou. Confira a internet e tente de novo.", ["Tentar de novo", () => usar(arquivo, botao)]); }
  botao.removeAttribute("aria-busy");
}

// a letra escolhida pode ainda estar baixando: o letreiro mede de novo quando ela chega
function fonteDosTitulos() { if (document.fonts) document.fonts.load(LETRAS[letraDe(estado)].fonte).then(compor, () => {}); }

function trocarAparelho() {
  tela.dataset.trocando = "";
  window.setTimeout(() => { pintarControles(); medir(); rolo.scrollTop = 0; delete tela.dataset.trocando; }, 160);
}

// "Computador" monta o exemplo com 1200 px de largura e reduz para caber no palco; "Celular" usa a largura que houver.
// Na apresentação (tela dentro de um <dialog>) o desenho é o mesmo, só que maior
let medida = "";
function medir() {
  const vista = rolo.parentElement, w = vista.clientWidth, alt = vista.clientHeight, grande = !!tela.closest("dialog"), computador = aparelho() === "computador";
  if (!w || !alt) return;
  const base = computador ? (grande ? 1280 : Math.max(1200, w)) : grande && w > 390 ? 390 : w, escala = w / base, nova = [w, alt, base].join();
  if (nova === medida) return;
  medida = nova;
  rolo.style.cssText = escala === 1 ? "" : `--rolo-w: ${base}px; --rolo-h: ${(alt / escala).toFixed(1)}px; --escala: ${escala.toFixed(5)}`;
  compor();
}

const api = { raiz, estado, extra, ctx, modulos, tela, rolo, fora, resumo, nomeAtual, nomeExemplo, pedidoAtual, carregar, baixar, abrir, avisar, registrar, medir, mostrarFerramenta, abrirGaveta, usar, logo: () => logo };

/* ---------- Começo ---------- */
const recebida = receber();
if (!recebida && !chegada.hasAttribute("data-erro")) mostrarGuardada();
if (estado.marca === "logo") { try { logo = await (await baixar("logo")).recuperar(); } catch (e) { logo = null; } }
pintarControles();
medir();
ligar();
await abrir(estado.exemplo);
if (!atual) { estado.exemplo = "site"; await abrir("site"); } // o módulo salvo não veio: volta ao que já está aqui
if (recebida) guardar(); // o que veio no link passa a ser o desta aba
escreverNome();
pintarControles();
centrarRamo();
fonteDosTitulos();
raiz.dataset.pronta = "";
if (document.fonts && document.fonts.ready) document.fonts.ready.then(compor); // o letreiro mede com a fonte certa
