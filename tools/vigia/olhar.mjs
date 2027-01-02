// O vigia: abre as páginas no endereço público e diz o que não respondeu como devia. Só lê (GET) e não conta visita.
// Uso:  node tools/vigia/olhar.mjs             as páginas da MDN
//       node tools/vigia/olhar.mjs --dia       também os sites mostrados no visor e o vencimento do domínio
//       SITE=https://outro.endereco node …     para simular uma queda
// Sai com 1 quando há falha. Quem abre e fecha o aviso é .github/workflows/vigia.yml.
import { readFile } from "node:fs/promises";

const SITE = (process.env.SITE || "https://www.mdnsolutions.com.br").replace(/\/$/, "");
const TENTATIVAS = 3, ESPERA = Number(process.env.ESPERA || 15) * 1000, LIMITE = 15000, DIAS_ANTES = 45;
const mapa = await readFile(new URL("../../sitemap.xml", import.meta.url), "utf8");
const caminhos = [...mapa.matchAll(/<loc>https?:\/\/[^/]+([^<]*)<\/loc>/g)].map((m) => m[1]);
const esperar = (ms) => new Promise((ok) => setTimeout(ok, ms));

// uma falha só vale depois de três tentativas: rede de robô também oscila
async function abrir(url, conferir = () => "") {
  let motivo = "";
  for (let i = 0; i < TENTATIVAS; i += 1) {
    if (i) await esperar(ESPERA);
    try {
      const r = await fetch(url, { headers: { "User-Agent": "vigia-mdn (GitHub Actions)" }, signal: AbortSignal.timeout(LIMITE) });
      motivo = r.status === 200 ? conferir(await r.text()) : `respondeu ${r.status}`;
    } catch (e) { motivo = e.name === "TimeoutError" ? `não respondeu em ${LIMITE / 1000} s` : `não abriu (${e.cause?.code || e.message})`; }
    if (!motivo) return "";
  }
  return motivo;
}

const falhas = [];
const anotar = (oque, motivo) => { console.log(`${motivo ? "✘" : "✓"} ${oque}${motivo ? `: ${motivo}` : ""}`); if (motivo) falhas.push(`- ${oque}: ${motivo}`); };
// o rodapé está no HTML de todas: se ele veio, a página veio inteira
for (const c of caminhos) anotar(SITE + c, await abrir(SITE + c, (html) => (html.includes("MDN Solutions") && html.includes("</html>") ? "" : "veio incompleta")));

if (process.argv.includes("--dia")) {
  const inicial = await readFile(new URL("../../index.html", import.meta.url), "utf8");
  const clientes = new Set(inicial.split(/<li[^>]*\bdata-project\b/).slice(1).map((c) => (c.match(/href="(https:\/\/[^"]+)"/) || [])[1]).filter(Boolean));
  for (const url of clientes) anotar(`${url} (aberto no visor)`, await abrir(url));
  try { // vencimento do domínio, na consulta pública do Registro.br
    const dados = await (await fetch(`https://rdap.registro.br/domain/${new URL(SITE).host.replace(/^www\./, "")}`, { signal: AbortSignal.timeout(LIMITE) })).json();
    const vence = new Date(dados.events.find((e) => e.eventAction === "expiration").eventDate), dias = Math.floor((vence - Date.now()) / 864e5);
    anotar(`Domínio vence em ${vence.toISOString().slice(0, 10)}`, dias < DIAS_ANTES ? `faltam ${dias} dias para renovar` : "");
  } catch (e) { console.log(`? Não deu para ler o vencimento do domínio (${e.message})`); } // consulta fora do ar não é queda do site
}
if (falhas.length) { console.log(`\n${falhas.join("\n")}`); process.exit(1); }
