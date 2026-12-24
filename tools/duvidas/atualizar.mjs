// Refaz os dados estruturados (FAQPage) de duvidas/index.html a partir das perguntas que estão no próprio HTML.
// Uso, na raiz do projeto:  node tools/duvidas/atualizar.mjs        (grava)
//                           node tools/duvidas/atualizar.mjs --ver  (só avisa se está em dia)
import { readFile, writeFile } from "node:fs/promises";

const arquivo = new URL("../../duvidas/index.html", import.meta.url);
const html = await readFile(arquivo, "utf8");
const texto = (t) => t.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();

const perguntas = [...html.matchAll(/<details[^>]*data-duvida[\s\S]*?<\/details>/g)].map(([bloco]) => ({
  "@type": "Question",
  name: texto(bloco.match(/<h3[^>]*>([\s\S]*?)<\/h3>/)[1]),
  acceptedAnswer: { "@type": "Answer", text: texto(bloco.match(/<p data-resposta>([\s\S]*?)<\/p>/)[1]) },
}));

const trecho = html.match(/(<script type="application\/ld\+json">\n)([\s\S]*?)(\n {4}<\/script>)/);
const dados = JSON.parse(trecho[2]);
dados["@graph"].find((x) => x["@type"] === "FAQPage").mainEntity = perguntas;
const novo = JSON.stringify(dados, null, 2).split("\n").map((l) => `      ${l}`).join("\n");
const emDia = novo === trecho[2];

if (process.argv.includes("--ver")) {
  console.log(emDia ? `Em dia: ${perguntas.length} perguntas.` : "Desatualizado: rode node tools/duvidas/atualizar.mjs");
  process.exit(emDia ? 0 : 1);
}
if (!emDia) await writeFile(arquivo, html.replace(trecho[0], trecho[1] + novo + trecho[3]));
console.log(`${perguntas.length} perguntas ${emDia ? "já estavam em dia" : "gravadas"}.`);
