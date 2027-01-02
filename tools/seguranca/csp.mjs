// Monta a Content-Security-Policy a partir do que as páginas têm e grava em vercel.json.
// Uso, na raiz do projeto:  node tools/seguranca/csp.mjs        (grava)
//                           node tools/seguranca/csp.mjs --ver  (só avisa se está em dia)
//
//  - script-src   só arquivos do site e os scripts escritos dentro do HTML, cada um pelo próprio hash: mudou uma letra, rode de novo
//  - frame-src    os sites de clientes que o visor abre, lidos dos cartões [data-project]: projeto novo entra sozinho
//  - connect-src  o próprio site e, com a medição ligada (medicao, em tools/partes/dados.mjs), o Umami
//  - style-src    'unsafe-inline' só por causa dos atributos style="--i: 0" do HTML; estilo não executa código
import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { medicao, paginas } from "../partes/dados.mjs";

const raiz = new URL("../../", import.meta.url);
const ler = (arquivo) => readFile(new URL(arquivo, raiz), "utf8");
const arquivos = [...new Set([...paginas.map((p) => p.arquivo), ...(await readdir(raiz)).filter((a) => a.endsWith(".html"))])];

const hashes = new Set(), sites = new Set(), atributos = [];
for (const arquivo of arquivos) {
  const html = (await ler(arquivo)).replace(/<!--[\s\S]*?-->/g, "");
  for (const [, attrs, codigo] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
    const tipo = (attrs.match(/type="([^"]*)"/) || [])[1];
    if (/\bsrc=/.test(attrs) || (tipo && tipo !== "module" && tipo !== "text/javascript")) continue; // arquivo, ou dado (JSON-LD)
    hashes.add(`'sha256-${createHash("sha256").update(codigo).digest("base64")}'`);
  }
  // cada cartão vai até o próximo: o primeiro link de fora é o do site
  for (const cartao of html.split(/<(?:li|article)[^>]*\bdata-project\b/).slice(1)) { const link = cartao.match(/<a\b[^>]*href="(https:\/\/[^"]+)"/); if (link) sites.add(new URL(link[1]).origin); }
  for (const [achado] of html.matchAll(/\son[a-z]+="[^"]*"/g)) atributos.push(`${arquivo}:${achado}`);
}
if (atributos.length) throw new Error(`A política bloqueia código em atributo do HTML. Passe para um arquivo .js: ${atributos.join(", ")}`);

export const politica = [
  "default-src 'self'",
  `script-src 'self' ${[...hashes].sort().join(" ")}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  `connect-src 'self'${medicao ? " https://gateway.umami.is" : ""}`,
  `frame-src ${[...sites].sort().join(" ")}`,
  "form-action 'self' https://wa.me", // sem JavaScript, o formulário do catálogo abre a conversa
  "base-uri 'none'",
  "object-src 'none'",
  "frame-ancestors 'self'",
].join("; ");

// A política só vale em página: css, js, imagem e fonte não a usam, e ela somaria 1 KB em cada arquivo.
// Por isso mora numa regra própria de vercel.json, que deixa esses tipos de fora.
const chave = "Content-Security-Policy", naRegra = (texto) => JSON.parse(texto).headers.flatMap((regra) => regra.headers).filter((h) => h.key === chave).map((h) => h.value);
const antes = await ler("vercel.json"), atual = naRegra(antes);
if (atual.length !== 1) throw new Error(`vercel.json precisa de uma linha "${chave}", e só uma, na regra das páginas (achei ${atual.length})`);
const emDia = atual[0] === politica;
if (process.argv.includes("--ver")) {
  console.log(emDia ? `Em dia: ${hashes.size} scripts no HTML, ${sites.size} sites no visor, ${politica.length} caracteres.` : "Desatualizada: rode node tools/seguranca/csp.mjs");
  process.exit(emDia ? 0 : 1);
}
if (!emDia) {
  // troca só a linha da política, para o resto do arquivo ficar como foi escrito
  const depois = antes.replace(/\{ "key": "Content-Security-Policy", "value": "[^"]*" \}/, () => `{ "key": "${chave}", "value": ${JSON.stringify(politica)} }`);
  if (naRegra(depois)[0] !== politica) throw new Error("não consegui gravar a política em vercel.json");
  await writeFile(new URL("vercel.json", raiz), depois);
}
console.log(`${emDia ? "Já estava em dia" : "Gravada em vercel.json"}: ${hashes.size} scripts, ${sites.size} sites no visor.`);
