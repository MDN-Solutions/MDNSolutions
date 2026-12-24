/*
 * A ideia: as escolhas da pessoa, o que vale em cada uma e o endereço que leva tudo para outra pessoa.
 *
 *  - validar(bruto)   fica só com o que existe nas listas daqui; o resto vira o padrão. Serve para o armazenamento e para o
 *                     link: nenhum dos dois é de confiança.
 *  - escrever(...)    → "#ideia=1&r=pet&c=1467c8". Fica depois do # de propósito: essa parte do endereço não é mandada ao
 *                     servidor, então as escolhas não passam nem pela hospedagem.
 *  - ler(hash)        → { ideia, nome, pedido, trocados }, { erro } ou null (não é link de ideia).
 *
 * Nunca entram no link: pedidos, horários e clientes do exemplo, logotipo e textos do orçamento. O nome do negócio só entra
 * se a pessoa marcar. Se um valor padrão mudar, VERSAO sobe: os links antigos passam a avisar em vez de abrir diferente.
 */
import { CORES, RAMOS } from "./dados.js";

export const VERSAO = "1";
export const PADRAO = { exemplo: "site", ramo: "salao", nome: "", cor: "", tema: "claro", layout: "letreiro", capa: "objeto", letra: "", cantos: "", marca: "nome", aparelho: "", fora: [] };

// escolha: [letra no link, valores aceitos]
const CAMPOS = {
  ramo: ["r", Object.keys(RAMOS)],
  exemplo: ["e", ["site", "catalogo", "agenda", "painel"]],
  tema: ["f", ["claro", "tom", "escuro"]],
  layout: ["l", ["letreiro", "vitrine", "cartaz"]],
  capa: ["i", ["objeto", "trama", "lisa"]],
  letra: ["t", ["moderna", "classica", "geometrica"]],
  cantos: ["b", ["retos", "suaves", "redondos"]],
  marca: ["m", ["nome", "simbolo"]],
};
const PEDIDO = { itens: "s", quero: "q", hoje: "h" }; // só ids; quem confere se existem é o orçamento, que tem as listas
const texto = (v) => (typeof v === "string" ? v : "");
const unicos = (l) => [...new Set(l)];

// "azul", "#1467C8" ou "18c" → "azul" (se for uma das prontas) ou "#1188cc"; "" se não for cor
export function validarCor(v) {
  const c = texto(v).trim().toLowerCase().replace(/^#/, ""), prontas = Object.keys(CORES);
  if (prontas.includes(c)) return c;
  const hex = /^[0-9a-f]{3}$/.test(c) ? `#${[...c].map((x) => x + x).join("")}` : /^[0-9a-f]{6}$/.test(c) ? `#${c}` : "";
  return prontas.find((id) => CORES[id].cor === hex) || hex;
}
const validarFora = (l) => unicos(l.map(texto).filter((x) => /^[a-z]{2,12}\.[a-z]{2,12}$/.test(x) && CAMPOS.exemplo[1].includes(x.split(".")[0]))).slice(0, 20);

export function validar(bruto) {
  const b = bruto && typeof bruto === "object" ? bruto : {}, x = { ...PADRAO };
  for (const [campo, [, valores]] of Object.entries(CAMPOS)) if (valores.includes(b[campo])) x[campo] = b[campo];
  if (b.marca === "logo") x.marca = "logo"; // só do armazenamento desta aba: no link não existe
  if (b.aparelho === "computador" || b.aparelho === "celular") x.aparelho = b.aparelho;
  x.cor = validarCor(b.cor);
  x.nome = texto(b.nome).slice(0, 26);
  x.fora = Array.isArray(b.fora) ? validarFora(b.fora) : [];
  return x;
}

// Num link o nome vem de outra pessoa: não passa nada com cara de código, telefone, e-mail ou endereço, e saem os caracteres
// invisíveis e os que invertem o texto. Na tela ele ainda entra só como texto.
export function nomeDeLink(v) {
  const bruto = texto(v).slice(0, 200).normalize("NFC");
  if (/[<>{}[\]\\`|=;]|\uFFFD|@|\/\/|www\.|\.(com|net|org|info|br|co|app|dev|io|me|ly|gg|xyz|top|shop|store|site|online|website|page|link|click|live|vip|bet)\b/i.test(bruto) || (bruto.match(/\p{Nd}/gu) || []).length > 6) return "";
  return [...bruto.replace(/[\p{C}"^~]/gu, " ").replace(/\s+/g, " ").trim()].slice(0, 26).join("").trim();
}

const seguro = (v) => encodeURIComponent(v).replace(/[!'()*~.-]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`); // nada que um aplicativo tire do fim do link
const ids = (l) => unicos((l || []).map(texto).filter((x) => /^[a-z]{2,12}$/.test(x))).slice(0, 15);

// nome: só quando a pessoa marcou; pedido: { itens, quero, hoje, prazo }, em ids
export function escrever(ideia, { nome = "", pedido = null } = {}) {
  const p = [`ideia=${VERSAO}`], curto = nomeDeLink(nome);
  if (curto) p.push(`n=${seguro(curto)}`);
  for (const [campo, [letra, valores]] of Object.entries(CAMPOS)) if (valores.includes(ideia[campo]) && (campo === "ramo" || ideia[campo] !== PADRAO[campo])) p.push(`${letra}=${ideia[campo]}`);
  const cor = validarCor(ideia.cor), fora = validarFora(ideia.fora || []);
  if (cor) p.push(`c=${cor.replace("#", "")}`);
  if (fora.length) p.push(`x=${fora.join(",")}`);
  if (pedido) {
    for (const [campo, letra] of Object.entries(PEDIDO)) { const l = ids(pedido[campo]); if (l.length) p.push(`${letra}=${l.join(",")}`); }
    if (ids([pedido.prazo]).length) p.push(`p=${pedido.prazo}`);
  }
  return `#${p.join("&")}`;
}

export function ler(hash) {
  if (!/^#ideia=/.test(hash)) return null;
  if (hash.length > 900) return { erro: "grande" };
  const p = new URLSearchParams(hash.slice(1).replace(/\+/g, "%2B")), bruto = {}, trocados = [];
  if (p.get("ideia") !== VERSAO) return { erro: "versao" };
  for (const [campo, [letra, valores]] of Object.entries(CAMPOS)) { const v = p.get(letra); if (v !== null) { if (valores.includes(v)) bruto[campo] = v; else trocados.push(campo); } }
  if (p.has("c")) { bruto.cor = validarCor(p.get("c")); if (!bruto.cor) trocados.push("cor"); }
  if (p.has("x")) { const pedidas = p.get("x").split(","); bruto.fora = validarFora(pedidas); if (bruto.fora.length !== unicos(pedidas).length) trocados.push("partes"); }
  const nome = nomeDeLink(p.get("n"));
  if (p.has("n") && !nome) trocados.push("nome");
  const pedido = { itens: [], quero: [], hoje: [], prazo: ids([p.get("p")])[0] || "" };
  for (const [campo, letra] of Object.entries(PEDIDO)) pedido[campo] = ids((p.get(letra) || "").split(","));
  return { ideia: validar({ ...bruto, nome }), nome, pedido: pedido.itens.length || pedido.quero.length || pedido.hoje.length || pedido.prazo ? pedido : null, trocados };
}
