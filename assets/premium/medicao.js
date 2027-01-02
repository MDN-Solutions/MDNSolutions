/*
 * Medição de visitas com o Umami Cloud, sem cookie e sem script de fora: as páginas mandam só o que está aqui.
 * Desligada enquanto "medicao" estiver vazia em tools/partes/dados.mjs; aí este arquivo nem é baixado. Para ligar: docs/eventos.md.
 *
 *  - uma visita por página aberta: o caminho, o site de onde a pessoa veio (só o domínio), a campanha (utm_), o idioma e a tela
 *  - os eventos de MDNEventos (funcoes.js), que já chegam limpos: nomes fixos e ids curtos, nada do que se digita
 *
 * Fica de fora tudo o que vem depois do # no endereço: um link de ideia compartilhada leva ali o nome do negócio.
 */
const DESTINO = "https://gateway.umami.is/api/send";
const CASA = "www.mdnsolutions.com.br"; // prévias, testes e cópias não contam
const CAMPANHA = ["utm_source", "utm_medium", "utm_campaign"];

export function iniciar(site) {
  const n = navigator;
  if (location.hostname !== CASA || n.doNotTrack === "1" || n.globalPrivacyControl) return false; // pediu para não ser seguido
  const busca = new URLSearchParams(location.search), campanha = new URLSearchParams();
  CAMPANHA.forEach((c) => { const v = busca.get(c); if (v && /^[\w.-]{1,40}$/.test(v)) campanha.set(c, v); });
  let veio = "";
  try { const r = new URL(document.referrer); if (r.host !== location.host) veio = `${r.origin}/`; } catch (e) { /* entrou direto */ }
  const visita = {
    website: site, hostname: CASA, url: location.pathname + (String(campanha) && `?${campanha}`), title: document.title,
    referrer: veio, language: n.language, screen: `${window.screen.width}x${window.screen.height}`,
  };
  const mandar = (evento) => fetch(DESTINO, {
    method: "POST", keepalive: true, credentials: "omit", referrerPolicy: "no-referrer",
    headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "event", payload: { ...visita, ...evento } }),
  }).catch(() => { /* sem internet ou bloqueado por quem visita: o site segue igual */ });
  mandar();
  window.MDNEventos.conectar((name, data) => mandar({ name, data }));
  return true;
}
