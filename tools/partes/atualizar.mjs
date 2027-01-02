// Grava o script da chegada, a cortina, o cabeçalho, o botão de WhatsApp e o rodapé em todas as páginas, o número da MDN em todos os lugares onde ele aparece e a
// medição (liga ou desliga o envio e troca o texto da página de privacidade).
// Uso, na raiz do projeto:  node tools/partes/atualizar.mjs        (grava)
//                           node tools/partes/atualizar.mjs --ver  (só avisa se está em dia)
// Os dados estão em dados.mjs e o HTML em partes.mjs. Nas páginas, cada parte fica entre dois comentários: o que está entre eles é
// sempre refeito, então mudanças feitas ali à mão se perdem.
import { readFile, readdir, writeFile } from "node:fs/promises";
import { matriz } from "../../demonstracoes/assets/js/qr.js";
import { medicao, numero, paginas } from "./dados.mjs";
import { cabecalho, chegada, cortina, flutuante, rodape, telefone, textoDaMedicao } from "./partes.mjs";

const raiz = new URL("../../", import.meta.url);
const ler = (arquivo) => readFile(new URL(arquivo, raiz), "utf8");
const mudou = [];
async function gravar(arquivo, antes, depois) {
  if (antes === depois) return;
  mudou.push(arquivo);
  if (!process.argv.includes("--ver")) await writeFile(new URL(arquivo, raiz), depois);
}

/* ---------- Partes ---------- */
const PARTES = { chegada, cortina, cabecalho, flutuante, rodape };
function comPartes(html, pagina, partes = PARTES) {
  for (const [nome, montar] of Object.entries(partes)) {
    const trecho = new RegExp(`([ \\t]*)<!-- parte: ${nome} [^>]*-->[\\s\\S]*?<!-- fim: ${nome} -->`);
    const achado = html.match(trecho);
    if (!achado) throw new Error(`${pagina.arquivo}: faltam os comentários da parte "${nome}"`);
    const linhas = [`<!-- parte: ${nome} (tools/partes; não mude aqui) -->`, ...montar(pagina).split("\n"), `<!-- fim: ${nome} -->`];
    // dentro de um script nada é recuado: com o mesmo texto em toda página, a política de segurança leva uma impressão digital só
    let noScript = false;
    const recuar = (l) => { const solta = noScript; if (/<script\b/.test(l)) noScript = true; if (/<\/script>/.test(l)) noScript = false; return l && !solta ? achado[1] + l : l; };
    html = html.replace(trecho, () => linhas.map(recuar).join("\n"));
  }
  return html;
}

/* ---------- Número ---------- */
const noHtml = (html) => html
  .replace(/wa\.me\/\d+/g, `wa.me/${numero}`)
  .replace(/\(\d{2}\) \d{4,5}-\d{4}/g, telefone(numero))
  .replace(/("telephone": ")[^"]*/g, `$1+${numero.replace(/^(55)(\d{2})(\d{4,5})(\d{4})$/, "$1-$2-$3-$4")}`);

// só o desenho: a margem clara vem do estilo (.footer__qr img)
function codigo(texto) {
  const m = matriz(texto);
  let d = "";
  m.forEach((linha, y) => { for (let x = 0; x < linha.length; x += 1) if (linha[x]) { let w = 1; while (linha[x + w]) w += 1; d += `M${x} ${y}h${w}v1h-${w}z`; x += w; } });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${m.length} ${m.length}" shape-rendering="crispEdges"><path fill="#16151c" d="${d}"/></svg>\n`;
}

/* ---------- Gravação ---------- */
if (medicao && !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(medicao)) throw new Error("medicao: o id do site no Umami tem o formato 00000000-0000-0000-0000-000000000000");
const feitas = new Set(paginas.map((p) => p.arquivo));
for (const p of paginas) { const html = await ler(p.arquivo); await gravar(p.arquivo, html, noHtml(comPartes(html, p))); }
// páginas que não recebem as partes (404) também podem citar o número
for (const arquivo of (await readdir(raiz)).filter((a) => a.endsWith(".html") && !feitas.has(a))) { const html = await ler(arquivo); await gravar(arquivo, html, noHtml(html)); }

const aviso = { arquivo: "privacidade/index.html" }, politica = await ler(aviso.arquivo);
await gravar(aviso.arquivo, politica, comPartes(politica, aviso, { medicao: textoDaMedicao }));
const funcoes = await ler("assets/premium/funcoes.js");
await gravar("assets/premium/funcoes.js", funcoes, funcoes.replace(/(const MEDICAO = ")[^"]*/, `$1${medicao}`));

const pedido = await ler("assets/premium/pedido.js");
await gravar("assets/premium/pedido.js", pedido, pedido.replace(/(export const NUMERO = ")\d+/, `$1${numero}`));
const cartao = await ler("assets/mdn-solutions.vcf");
await gravar("assets/mdn-solutions.vcf", cartao, cartao.replace(/(TEL[^:\r\n]*:\+)\d+/, `$1${numero}`));
const qr = await ler("assets/img/qr-whatsapp.svg");
await gravar("assets/img/qr-whatsapp.svg", qr, codigo(`https://wa.me/${numero}`));

if (process.argv.includes("--ver")) {
  console.log(mudou.length ? `Desatualizado: ${mudou.join(", ")}. Rode node tools/partes/atualizar.mjs` : `Em dia: ${paginas.length} páginas, ${telefone(numero)}.`);
  process.exit(mudou.length ? 1 : 0);
}
console.log(mudou.length ? `Gravado: ${mudou.join(", ")}.` : "Tudo já estava em dia.");
