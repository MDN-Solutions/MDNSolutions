/*
 * "Testar com valores de exemplo" (cartão do MDN Flow no catálogo): um caixa pequeno que funciona de verdade.
 *
 * A pessoa registra receitas e despesas (prontas ou digitadas) e vê receitas, despesas e saldo mudarem na hora. É uma
 * simulação para entender a ideia do produto: tudo fica só na memória da página e some ao fechar.
 * Contas em centavos inteiros, para o saldo nunca errar por arredondamento.
 */
const parado = window.matchMedia("(prefers-reduced-motion: reduce)");
const reais = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const dinheiro = (centavos) => reais.format(centavos / 100).replace(/\u00a0/g, " ");
const PRONTOS = [
  { nome: "Venda no balcão", valor: 12000 },
  { nome: "Serviço agendado", valor: 8000 },
  { nome: "Conta de luz", valor: -9000 },
  { nome: "Fornecedor", valor: -15000 },
];
const X = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';
const MAXIMO = 99999999; // R$ 999.999,99

// "1.234,56", "1234.56", "120" → centavos; null se não for um valor
export function lerValor(texto) {
  const limpo = texto.replace(/[R$\s]/g, "");
  if (!/^\d[\d.,]*$/.test(limpo)) return null;
  const partes = limpo.match(/^(.*?)(?:[.,](\d{1,2}))?$/);
  const inteiro = partes[1].replace(/[.,]/g, "");
  const centavos = Number(inteiro || 0) * 100 + Number((partes[2] || "0").padEnd(2, "0"));
  return centavos > 0 && centavos <= MAXIMO ? centavos : null;
}

let serie = 0;
export function abrir(figura, botao) {
  const gsap = window.gsap;
  const anima = gsap && !parado.matches;
  const antigos = Array.from(figura.children);
  const lancamentos = [];
  const mostrado = { receitas: 0, despesas: 0, saldo: 0 };

  const caixa = document.createElement("div");
  caixa.className = "caixa";
  caixa.setAttribute("role", "group");
  caixa.setAttribute("aria-labelledby", "caixa-titulo");
  caixa.innerHTML = `
    <div class="caixa__topo"><p class="caixa__titulo" id="caixa-titulo" tabindex="-1">Caixa de exemplo</p><button type="button" class="caixa__sair">Voltar às capturas</button></div>
    <dl class="caixa__totais">
      <div><dt>Receitas</dt><dd data-total="receitas"></dd></div>
      <div><dt>Despesas</dt><dd data-total="despesas"></dd></div>
      <div><dt>Saldo</dt><dd data-total="saldo"></dd></div>
    </dl>
    <div class="caixa__barras" aria-hidden="true"><i data-barra="receitas"></i><i data-barra="despesas"></i></div>
    <div class="caixa__prontos" role="group" aria-label="Lançamentos prontos">${PRONTOS.map((p, i) => `<button type="button" data-pronto="${i}" data-tipo="${p.valor > 0 ? "receita" : "despesa"}">${p.nome} <b>${p.valor > 0 ? "+" : "−"} ${dinheiro(Math.abs(p.valor)).replace(",00", "")}</b></button>`).join("")}</div>
    <form class="caixa__form" novalidate>
      <div class="caixa__tipo" role="radiogroup" aria-label="Tipo de lançamento">
        <label><input type="radio" name="tipo" value="1" checked><span>Receita</span></label>
        <label><input type="radio" name="tipo" value="-1"><span>Despesa</span></label>
      </div>
      <label class="caixa__campo"><span class="visually-hidden">Descrição (opcional)</span><input name="nome" type="text" maxlength="40" placeholder="Descrição" autocomplete="off"></label>
      <label class="caixa__campo caixa__campo--valor"><span class="visually-hidden">Valor em reais</span><input name="valor" type="text" inputmode="decimal" maxlength="12" placeholder="R$ 0,00" autocomplete="off" aria-describedby="caixa-erro"></label>
      <button type="submit" class="button button--primary button--sm">Registrar</button>
      <p class="caixa__erro" id="caixa-erro" role="alert"></p>
    </form>
    <ul class="caixa__lista" role="list" aria-label="Últimos lançamentos"></ul>
    <p class="caixa__nota">Simulação: nada fica salvo. O MDN Flow completo também tem contas, categorias, relatórios e exportação.</p>
    <p class="visually-hidden" role="status"></p>`;
  const $ = (s) => caixa.querySelector(s);
  const lista = $(".caixa__lista"), aviso = $("[role='status']"), erro = $(".caixa__erro"), form = $("form");

  function somar() {
    const receitas = lancamentos.reduce((t, l) => t + Math.max(0, l.valor), 0);
    const despesas = lancamentos.reduce((t, l) => t + Math.max(0, -l.valor), 0);
    return { receitas, despesas, saldo: receitas - despesas };
  }
  function escrever(v) {
    ["receitas", "despesas", "saldo"].forEach((k) => { $(`[data-total="${k}"]`).textContent = dinheiro(Math.round(v[k])); });
  }
  function atualizar(fala) {
    const t = somar(), maior = Math.max(t.receitas, t.despesas, 1);
    $("[data-total='saldo']").toggleAttribute("data-negativo", t.saldo < 0);
    if (anima) {
      gsap.to(mostrado, { ...t, duration: 0.7, ease: "power2.out", overwrite: true, onUpdate: () => escrever(mostrado), onComplete: () => escrever(t) });
      ["receitas", "despesas"].forEach((k) => gsap.to($(`[data-barra="${k}"]`), { scaleX: t[k] / maior, duration: 0.7, ease: "power3.out", overwrite: true }));
    } else {
      Object.assign(mostrado, t);
      escrever(t);
      ["receitas", "despesas"].forEach((k) => { $(`[data-barra="${k}"]`).style.transform = `scaleX(${t[k] / maior})`; });
    }
    if (fala) aviso.textContent = `${fala} Saldo: ${dinheiro(t.saldo)}.`;
  }
  function desenhar(novo) {
    lista.textContent = "";
    lancamentos.slice(0, 4).forEach((l) => {
      const li = document.createElement("li");
      li.dataset.tipo = l.valor > 0 ? "receita" : "despesa";
      const nome = document.createElement("span"), valor = document.createElement("b"), tirar = document.createElement("button");
      nome.textContent = l.nome;
      valor.textContent = `${l.valor > 0 ? "+" : "−"} ${dinheiro(Math.abs(l.valor))}`;
      tirar.type = "button";
      tirar.innerHTML = X;
      tirar.setAttribute("aria-label", `Tirar ${l.nome}, ${dinheiro(Math.abs(l.valor))}`);
      tirar.addEventListener("click", () => { lancamentos.splice(lancamentos.indexOf(l), 1); desenhar(); atualizar(`${l.nome} removido.`); (lista.querySelector("button") || $("[data-pronto]")).focus(); });
      li.append(nome, valor, tirar);
      lista.appendChild(li);
      if (l === novo && anima) gsap.from(li, { height: 0, opacity: 0, x: -14, duration: 0.45, ease: "power3.out", clearProps: "all" });
    });
    if (lancamentos.length > 4) { const li = document.createElement("li"); li.className = "caixa__mais"; li.textContent = `e mais ${lancamentos.length - 4}`; lista.appendChild(li); }
  }
  function registrar(nome, valor) {
    const l = { id: ++serie, nome, valor };
    lancamentos.unshift(l);
    desenhar(l);
    atualizar(`${valor > 0 ? "Receita" : "Despesa"} registrada: ${nome}, ${dinheiro(Math.abs(valor))}.`);
  }

  $(".caixa__prontos").addEventListener("click", (e) => { const b = e.target.closest("[data-pronto]"); if (b) { const p = PRONTOS[b.dataset.pronto]; registrar(p.nome, p.valor); } });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const valor = lerValor(form.elements.valor.value), sinal = Number(form.elements.tipo.value);
    erro.textContent = valor ? "" : "Informe um valor, por exemplo 120,00.";
    form.elements.valor.setAttribute("aria-invalid", String(!valor));
    if (!valor) { form.elements.valor.focus(); return; }
    registrar(form.elements.nome.value.trim() || (sinal > 0 ? "Receita" : "Despesa"), valor * sinal);
    form.elements.nome.value = form.elements.valor.value = "";
  });

  function trocar(mostrarCaixa) {
    antigos.forEach((el) => { el.hidden = mostrarCaixa; });
    if (mostrarCaixa) figura.appendChild(caixa); else caixa.remove();
    if (anima) gsap.from(mostrarCaixa ? caixa.children : antigos, { y: 16, opacity: 0, duration: 0.45, stagger: 0.05, ease: "power3.out", clearProps: "transform,opacity" });
  }
  $(".caixa__sair").addEventListener("click", () => { trocar(false); botao.focus(); }); // o foco traz o cartão de volta à tela

  trocar(true);
  atualizar();
  $("#caixa-titulo").focus({ preventScroll: true });
  // começa com dois lançamentos, para mostrar o caixa vivo; dali em diante é com a pessoa
  window.setTimeout(() => { if (caixa.isConnected && !lancamentos.length) { registrar(PRONTOS[0].nome, PRONTOS[0].valor); registrar(PRONTOS[2].nome, PRONTOS[2].valor); } }, anima ? 550 : 0);
}
