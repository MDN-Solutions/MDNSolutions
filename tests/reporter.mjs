// Reporter do Playwright que grava docs/qa/resultados.json com um registro por caso de teste.
// PASS = executado e aprovado; FAIL = executado e reprovado; BLOCKED = não pôde ser executado neste
// ambiente (motivo registrado); NOT RUN = não executado.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const raiz = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const pasta = path.join(raiz, "docs", "qa");
const semAnsi = (texto) => String(texto || "").replace(/\u001b\[[0-9;]*m/g, "");

export default class Relatorio {
  constructor() { this.casos = []; }
  onBegin(config) { this.versao = config.version; this.inicio = new Date(); }
  onTestEnd(test, result) {
    const todas = [...test.annotations, ...(result.annotations || [])];
    const vistas = new Set();
    const anotacoes = todas.filter((a) => { const k = a.type + "|" + a.description; if (vistas.has(k)) return false; vistas.add(k); return true; });
    const pega = (tipo) => anotacoes.filter((a) => a.type === tipo).map((a) => a.description);
    const [id, ...resto] = test.title.split(" ");
    const motivo = pega("skip")[0];
    let status = { passed: "PASS", failed: "FAIL", timedOut: "FAIL", interrupted: "NOT RUN", skipped: motivo ? "BLOCKED" : "NOT RUN" }[result.status];
    if (status === "BLOCKED" && motivo.startsWith("NAO_EXECUTADO")) status = "NOT RUN";
    let evidencia = "";
    if (status === "FAIL") {
      const foto = result.attachments.find((a) => a.name === "screenshot" && a.path);
      if (foto) {
        fs.mkdirSync(path.join(pasta, "evidencias"), { recursive: true });
        evidencia = `evidencias/${id}.png`;
        fs.copyFileSync(foto.path, path.join(pasta, evidencia));
      }
    }
    this.casos.push({
      id,
      descricao: resto.join(" "),
      categoria: pega("categoria")[0] || "",
      pre: pega("pre")[0] || "",
      procedimento: pega("proc")[0] || "",
      esperado: pega("esperado")[0] || "",
      real: pega("real").join("; ") || (motivo ? (status === "NOT RUN" ? `Não executado: ${motivo.replace(/^NAO_EXECUTADO:\s*/, "")}` : `Bloqueado: ${motivo}`) : ""),
      status,
      erro: status === "FAIL" ? semAnsi(result.error?.message).split("\n").slice(0, 6).join(" ").slice(0, 600) : "",
      evidencia,
      duracaoMs: result.duration
    });
  }
  onEnd(result) {
    fs.mkdirSync(pasta, { recursive: true });
    this.casos.sort((a, b) => a.id.localeCompare(b.id, "pt-BR", { numeric: true }));
    const contagem = {};
    for (const c of this.casos) contagem[c.status] = (contagem[c.status] || 0) + 1;
    const destino = process.env.QA_RESULTADOS || path.join(pasta, "resultados.json");
    fs.writeFileSync(destino, JSON.stringify({
      geradoEm: new Date().toISOString(),
      inicio: this.inicio.toISOString(),
      playwright: this.versao,
      statusGeral: result.status,
      total: this.casos.length,
      contagem,
      casos: this.casos
    }, null, 2));
  }
}
