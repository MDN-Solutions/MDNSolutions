// Junta o CSS da página inicial em css/inicio.css: uma folha no lugar de vinte, e a página desenha antes no celular.
// Uso, na raiz do projeto:  node tools/css/juntar.mjs        (grava)
//                           node tools/css/juntar.mjs --ver  (só avisa se está em dia)
// Mude o estilo nos arquivos de sempre (css/base.css, css/sections/…, css/scenes/…) e rode de novo. inicio.css nunca se edita à mão.
// tokens.css e partes.css ficam de fora: são das outras páginas também, e quem navega já os tem guardados.
import { readFile, writeFile } from "node:fs/promises";

// a ordem importa: o de baixo ganha do de cima
const ARQUIVOS = [
  "css/base.css", "assets/shared/movimento.css", "css/components.css",
  "css/sections/hero.css", "css/sections/projects.css", "css/sections/services.css", "css/sections/flow.css", "css/sections/process.css",
  "css/sections/about.css", "css/sections/contact.css", "css/sections/clients.css",
  "css/motion.css",
  "css/scenes/core.css", "css/scenes/hero.css", "css/scenes/projects.css", "css/scenes/services.css", "css/scenes/process.css",
  "css/scenes/flow.css", "css/scenes/about.css", "css/scenes/closing.css", "css/scenes/lite.css",
  "assets/premium/premium.css",
];
const raiz = new URL("../../", import.meta.url), saida = new URL("css/inicio.css", raiz);
// sem comentários nem recuo: o que sobra são as mesmas regras, na mesma ordem
const enxuto = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^[ \t]+|[ \t]+$/gm, "").replace(/\n{2,}/g, "\n").trim();

const partes = await Promise.all(ARQUIVOS.map(async (arquivo) => {
  const css = await readFile(new URL(arquivo, raiz), "utf8"), relativo = css.match(/url\(\s*["']?(?!["']?(?:\/|data:|#))[^)]*\)/);
  if (relativo) throw new Error(`${arquivo}: ${relativo[0]} só funciona na pasta dele; comece o endereço por /`);
  return enxuto(css);
}));
const junto = `/* gerado por tools/css/juntar.mjs; mude os arquivos de css/ e rode de novo */\n${partes.join("\n")}\n`;
const emDia = (await readFile(saida, "utf8").catch(() => "")) === junto;
if (process.argv.includes("--ver")) {
  console.log(emDia ? `Em dia: ${ARQUIVOS.length} arquivos em css/inicio.css.` : "Desatualizado: rode node tools/css/juntar.mjs");
  process.exit(emDia ? 0 : 1);
}
if (!emDia) await writeFile(saida, junto);
console.log(`css/inicio.css ${emDia ? "já estava em dia" : "gravado"}: ${ARQUIVOS.length} arquivos, ${(junto.length / 1024).toFixed(0)} KB.`);
