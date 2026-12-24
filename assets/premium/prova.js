/*
 * Bloco "Veja com o nome do seu negócio" da página inicial: o que a pessoa escreve vira letreiro na hora e segue com ela
 * para /demonstracoes/, na mesma chave de sessão que a bancada usa ("mdn-demo"). Nada vai para o endereço nem para fora.
 */
import { comporLetreiro } from "/assets/shared/letreiro.js";

const CHAVE = "mdn-demo";
const ler = () => { try { return JSON.parse(sessionStorage.getItem(CHAVE) || "null") || {}; } catch (e) { return {}; } };

export function iniciar(secao) {
  const campo = secao.querySelector(".prova__campo"), palco = secao.querySelector(".prova__palco"), letreiro = palco.querySelector(".letreiro"), ir = secao.querySelector("[data-prova-ir]");
  const reflexo = letreiro.cloneNode(false);
  reflexo.classList.add("prova__reflexo");
  letreiro.after(reflexo);
  const compor = () => {
    const estilo = getComputedStyle(palco), w = palco.clientWidth, alt = palco.clientHeight - parseFloat(estilo.paddingBottom);
    if (!w) return;
    comporLetreiro(letreiro, campo.value.trim() || "Seu negócio", w * 0.985, alt * 0.94);
    reflexo.style.cssText = letreiro.style.cssText;
    reflexo.replaceChildren(...[...letreiro.children].map((linha) => linha.cloneNode(true)));
  };
  if (typeof ler().nome === "string") campo.value = ler().nome.slice(0, 26); // já escreveu nesta visita
  campo.addEventListener("input", compor);
  campo.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); ir.click(); } });
  ir.addEventListener("click", () => {
    if (!campo.value.trim()) return;
    try { sessionStorage.setItem(CHAVE, JSON.stringify({ ...ler(), nome: campo.value.trim() })); } catch (e) { /* sem armazenamento: a página abre com o exemplo inicial */ }
  });
  if ("ResizeObserver" in window) new ResizeObserver(compor).observe(palco);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(compor);
  compor();
}
