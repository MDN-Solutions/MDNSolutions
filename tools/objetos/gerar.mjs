// Empacota objetos.src.js, renderiza no Chromium (sem placa de vídeo) e grava os WebP usados pela página.
// CHROME_PATH aponta para um Chrome já instalado; sem ele, usa o do Playwright.
import { build } from "esbuild";
import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";

const destino = new URL("../../assets/img/objetos/", import.meta.url);
const { outputFiles } = await build({ entryPoints: ["objetos.src.js"], bundle: true, write: false, format: "iife", globalName: "Objetos" });
const navegador = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const pagina = await navegador.newPage();
await pagina.setContent("<!doctype html><title>objetos</title>");
await pagina.addScriptTag({ content: outputFiles[0].text });
await mkdir(destino, { recursive: true });
for (const [tamanho, sufixo] of [[840, ""], [144, "-mini"]]) {
  const fotos = await pagina.evaluate((t) => Object.entries(window.Objetos.fotografar(t, Math.max(1200, t * 2))).map(([nome, tela]) => [nome, tela.toDataURL("image/webp", 0.84)]), tamanho);
  for (const [nome, url] of fotos) {
    const dados = Buffer.from(url.split(",")[1], "base64");
    await writeFile(new URL(`${nome}${sufixo}.webp`, destino), dados);
    console.log(`${nome}${sufixo}.webp`, dados.length, "bytes");
  }
}
await navegador.close();
