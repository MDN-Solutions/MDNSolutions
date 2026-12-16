// Gera docs/qa/CASOS-DE-TESTE.md a partir de docs/qa/resultados.json (suíte automática) e de
// docs/qa/execucao-manual.json (verificações de produção feitas à mão, só leitura).
// Um caso BLOCKED/NOT RUN na suíte só recebe o resultado manual se ele existir para o mesmo ID.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const pasta = path.resolve(fileURLToPath(new URL("../../docs/qa", import.meta.url)));
const auto = JSON.parse(fs.readFileSync(path.join(pasta, "resultados.json"), "utf8"));
const manual = fs.existsSync(path.join(pasta, "execucao-manual.json")) ? JSON.parse(fs.readFileSync(path.join(pasta, "execucao-manual.json"), "utf8")) : { casos: {} };
const ordem = ["HTTP, domínios e rotas", "Navegação", "Responsividade", "Interações e conversão", "Acessibilidade e movimento reduzido", "Conteúdo, imagens, assets e SEO", "Performance, rede e segurança", "Compatibilidade e regressão", "Movimento e animações"];
const unir = { "Conteúdo, imagens e assets": "Conteúdo, imagens, assets e SEO", "SEO e metadados": "Conteúdo, imagens, assets e SEO" };

const casos = auto.casos.map((c) => {
  const m = manual.casos[c.id];
  const base = { ...c, categoria: unir[c.categoria] || c.categoria, execucao: "automática" };
  if (m && (c.status === "BLOCKED" || c.status === "NOT RUN")) return { ...base, status: m.status, real: m.real, execucao: "manual (Vercel, só leitura)" };
  return base;
});
const cont = (lista) => lista.reduce((acc, c) => ((acc[c.status] = (acc[c.status] || 0) + 1), acc), {});
const total = cont(casos);
const celula = (t) => String(t || "").replace(/\|/g, "\\|").replace(/\s*\n\s*/g, " ").trim();
const chromium = (casos.find((c) => c.id === "COMP-001")?.real.match(/Chromium [\d.]+/) || ["Chromium"])[0];

let md = `# Casos de teste: MDN Solutions\n\n`;
md += `Gerado em ${new Date(auto.geradoEm).toLocaleString("pt-BR", { timeZone: "America/Recife" })} (horário de Recife) a partir da execução da suíte em \`tests/\` (Playwright ${auto.playwright}, ${chromium}) e das verificações de produção registradas em \`docs/qa/execucao-manual.json\`.\n\n`;
md += `**${casos.length} casos.** PASS ${total.PASS || 0} · FAIL ${total.FAIL || 0} · BLOCKED ${total.BLOCKED || 0} · NOT RUN ${total["NOT RUN"] || 0}\n\n`;
md += `- PASS: executado e aprovado. FAIL: executado e reprovado (evidência na coluna própria). BLOCKED: não pôde ser executado neste ambiente, com o motivo. NOT RUN: não executado.\n`;
md += `- Execução "manual (Vercel, só leitura)": casos de produção que a suíte não alcança daqui (sem rede para o domínio); foram conferidos com a ferramenta da Vercel. ${celula(manual.descricao)}\n`;
md += `- Os FAIL de produção registram defeitos que existem no site publicado hoje e já estão corrigidos na branch \`auditoria-qa\` (o caso automático equivalente aparece como PASS).\n\n`;
md += `| Categoria | Casos | PASS | FAIL | BLOCKED | NOT RUN |\n|---|---:|---:|---:|---:|---:|\n`;
for (const cat of ordem) { const l = casos.filter((c) => c.categoria === cat); const k = cont(l); md += `| ${cat} | ${l.length} | ${k.PASS || 0} | ${k.FAIL || 0} | ${k.BLOCKED || 0} | ${k["NOT RUN"] || 0} |\n`; }
md += `| **Total** | **${casos.length}** | **${total.PASS || 0}** | **${total.FAIL || 0}** | **${total.BLOCKED || 0}** | **${total["NOT RUN"] || 0}** |\n\n`;
for (const cat of ordem) {
  const l = casos.filter((c) => c.categoria === cat);
  md += `## ${cat} (${l.length})\n\n| ID | Caso | Pré-condição | Procedimento | Esperado | Resultado real | Status | Evidência |\n|---|---|---|---|---|---|---|---|\n`;
  for (const c of l) {
    const evid = c.status === "FAIL" ? [c.evidencia ? `[captura](${c.evidencia})` : "", c.erro ? celula(c.erro).slice(0, 220) : "", c.execucao !== "automática" ? c.execucao : ""].filter(Boolean).join("; ") : c.execucao !== "automática" ? c.execucao : "";
    md += `| ${c.id} | ${celula(c.descricao)} | ${celula(c.pre)} | ${celula(c.procedimento)} | ${celula(c.esperado)} | ${celula(c.real)} | **${c.status}** | ${evid} |\n`;
  }
  md += `\n`;
}
const outros = casos.filter((c) => !ordem.includes(c.categoria));
if (outros.length) md += `## Sem categoria (${outros.length})\n\n${outros.map((c) => `- ${c.id} ${c.descricao}: ${c.status}`).join("\n")}\n`;
fs.writeFileSync(path.join(pasta, "CASOS-DE-TESTE.md"), md);
fs.writeFileSync(path.join(pasta, "resumo.json"), JSON.stringify({ geradoEm: auto.geradoEm, total: casos.length, contagem: total, porCategoria: Object.fromEntries(ordem.map((cat) => [cat, { casos: casos.filter((c) => c.categoria === cat).length, ...cont(casos.filter((c) => c.categoria === cat)) }])) }, null, 2));
console.log(`${casos.length} casos`, total);
