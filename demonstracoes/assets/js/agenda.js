/*
 * Exemplo 3: agenda. Serviço, com quem, dia e horário; depois o comprovante, com remarcar e cancelar.
 * Os dias são de verdade (a partir de hoje); os horários ocupados são sorteados sempre do mesmo jeito para cada dia.
 * O horário marcado fica em ctx.negocio.reservas (memória) e aparece no exemplo do painel.
 */
import { h, icone, trocar } from "./util.js";
import { sorteio } from "./dados.js";

export const PARTES = [["quem", "Com quem"], ["observacao", "Observação"], ["lembrete", "Lembrete"]];
export const ROTEIRO = [["marcar", "Marque um horário"], ["remarcar", "Remarque"], ["painel", "Veja no painel"]];

const SEMANA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const SEMANA_INTEIRA = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const MES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const TURNOS = [["Manhã", 0, 12], ["Tarde", 12, 18], ["Noite", 18, 24]];

const chave = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const data = (iso) => { const [a, m, d] = iso.split("-").map(Number); return new Date(a, m - 1, d); };
const relogio = (min) => `${Math.floor(min / 60)}h${min % 60 ? String(min % 60).padStart(2, "0") : ""}`;
export const porExtenso = (iso) => { const d = data(iso); return `${SEMANA_INTEIRA[d.getDay()]}, ${d.getDate()} de ${MES[d.getMonth()]}`; };
const duracao = (min) => (min < 60 ? `${min} min` : min % 60 ? `${Math.floor(min / 60)}h${min % 60}` : `${min / 60} hora${min > 60 ? "s" : ""}`);

// os horários do dia, com os ocupados marcados
export function horarios(ramoId, agenda, iso, minutos, reservas = [], menos = null) {
  const dia = data(iso), agora = new Date(), hoje = iso === chave(agora), r = sorteio(`${ramoId}${iso}`), passo = minutos < 60 ? 30 : 60, saida = [];
  if (!agenda.dias.includes(dia.getDay())) return saida;
  for (let m = agenda.das * 60; m + minutos <= agenda.ate * 60; m += passo) {
    const cheio = r() < 0.36 || reservas.some((x) => x !== menos && x.iso === iso && m < x.min + x.dura && x.min < m + minutos);
    if (hoje && m <= agora.getHours() * 60 + agora.getMinutes()) continue;
    saida.push({ min: m, hora: relogio(m), cheio });
  }
  return saida;
}

export function montar(ctx) {
  const { negocio } = ctx, a = ctx.ramo.agenda, ramoId = ctx.estado.ramo;
  const dias = Array.from({ length: 14 }, (_, i) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + i); return chave(d); });
  const livres = (iso) => horarios(ramoId, a, iso, minutos(), negocio.reservas, mudando).filter((x) => !x.cheio).length;
  const minutos = () => a.servicos[servico][1];
  let servico = 0, mudando = null, atual = negocio.reservas[0] || null, hora = null;
  let dia = dias.find((d) => livres(d)) || dias[0];

  const titulo = h("h3", { class: "ex-titulo" }, a.titulo);
  const campoDias = h("div", { class: "ex-dias" }), campoHoras = h("div", { class: "ex-horas" }), resumo = h("div", { class: "ex-resumo" });
  const barra = h("button", { class: "ex-botao ex-barra", type: "button", hidden: true, onclick: () => { ctx.rolar(resumo); const n = resumo.querySelector("input"); if (n) n.focus({ preventScroll: true }); } });
  const passo = (nome, corpo, classe = "") => h("fieldset", { class: `ex-passo ${classe}` }, h("legend", {}, nome), corpo);
  const opcao = (nome, valor, marcado, ...conteudo) => h("label", { class: "ex-escolha" }, h("input", { type: "radio", name: nome, value: valor, checked: marcado }), h("span", {}, ...conteudo));
  const comQuem = passo(a.quem[0], h("div", { class: "ex-escolhas" }, a.quem.slice(1).map((n, i) => opcao("quem", n, i === 0, n))), "ex-passo--quem");

  const form = h("form", { class: "ex-agenda__corpo", novalidate: true, onsubmit: confirmar, onchange: escolher },
    h("div", { class: "ex-agenda__passos" }, titulo,
      passo("Serviço", h("div", { class: "ex-escolhas ex-escolhas--servico" }, a.servicos.map(([n, m], i) => opcao("servico", i, i === 0, h("strong", {}, n), h("small", {}, duracao(m)))))),
      comQuem, passo("Dia", campoDias), passo("Horário", campoHoras)),
    resumo);
  const bilhete = h("section", { class: "ex-bilhete", tabindex: "-1", "aria-label": "Horário marcado" });
  const el = h("div", { class: "ex ex-agenda" }, h("header", { class: "ex-topo" }, h("p", { class: "ex-marca", "data-nome": true }, ctx.nome())), form, bilhete, barra);

  function escolher(e) {
    const { name, value } = e.target;
    if (name === "servico") { servico = +value; hora = null; if (!livres(dia)) dia = dias.find((d) => livres(d)) || dia; desenharDias(); desenharHoras(); }
    else if (name === "dia") { dia = value; hora = null; desenharHoras(); }
    else if (name === "hora") hora = +value;
    else return;
    desenharResumo();
  }

  function desenharDias() {
    trocar(campoDias, dias.map((iso, i) => {
      const d = data(iso), n = livres(iso);
      return h("label", { class: "ex-dia" },
        h("input", { type: "radio", name: "dia", value: iso, checked: iso === dia, disabled: !n, "aria-label": `${porExtenso(iso)}${n ? "" : ", sem horário"}` }),
        h("span", { "aria-hidden": "true" }, h("small", {}, i === 0 ? "hoje" : SEMANA[d.getDay()]), h("strong", {}, String(d.getDate()))));
    }));
  }

  function desenharHoras() {
    const lista = horarios(ramoId, a, dia, minutos(), negocio.reservas, mudando);
    trocar(campoHoras, TURNOS.map(([nome, de, ate]) => {
      const meus = lista.filter((x) => x.min >= de * 60 && x.min < ate * 60);
      return meus.length > 0 && h("div", { class: "ex-turno" }, h("p", {}, nome), h("div", {}, meus.map((x) => h("label", { class: "ex-hora" },
        h("input", { type: "radio", name: "hora", value: x.min, disabled: x.cheio, checked: x.min === hora, "aria-label": x.cheio ? `${x.hora}, ocupado` : x.hora }), h("span", { "aria-hidden": "true" }, x.hora)))));
    }));
    if (!lista.some((x) => !x.cheio)) trocar(campoHoras, h("p", { class: "ex-nota" }, "Sem horário livre neste dia. Escolha outro."));
  }

  function desenharResumo() {
    const sem = ctx.fora("agenda"), pronto = hora !== null;
    barra.hidden = !pronto;
    trocar(barra, h("span", {}, "Continuar"), pronto && h("b", {}, `${SEMANA[data(dia).getDay()]}. ${data(dia).getDate()}, ${relogio(hora)}`));
    if (!pronto) { trocar(resumo, h("p", { class: "ex-resumo__vazio" }, mudando ? "Escolha o novo dia e horário." : "Escolha um horário para continuar.")); return; }
    const antes = resumo.querySelector("[name=nome]"), nome = mudando ? mudando.nome : antes ? antes.value : negocio.rascunho.quem;
    const obs = resumo.querySelector("[name=obs]");
    trocar(resumo,
      h("p", { class: "ex-resumo__quando" }, h("strong", {}, relogio(hora)), h("span", {}, porExtenso(dia))),
      h("p", { class: "ex-nota" }, `${a.servicos[servico][0]}, ${duracao(minutos())}`),
      !mudando && h("label", { class: "ex-campo" }, h("span", {}, "Seu nome"), h("input", { class: "ex-entrada", name: "nome", maxlength: "30", autocomplete: "off", placeholder: "Pode inventar", value: nome, "aria-describedby": "ex-erro-agenda", oninput: (e) => { negocio.rascunho.quem = e.target.value; } })),
      !mudando && h("p", { class: "ex-form__erro", id: "ex-erro-agenda", hidden: true }, "Escreva um nome para o horário. Pode ser inventado."),
      !mudando && !sem.has("observacao") && h("label", { class: "ex-campo" }, h("span", {}, "Observação"), h("input", { class: "ex-entrada", name: "obs", maxlength: "80", autocomplete: "off", placeholder: "Opcional", value: obs ? obs.value : "" })),
      !mudando && !sem.has("lembrete") && dia !== dias[0] && h("label", { class: "ex-marcar" }, h("input", { type: "checkbox", name: "lembrete", checked: true }), h("span", {}, "Lembrar um dia antes")),
      h("button", { class: "ex-botao", type: "submit" }, mudando ? "Confirmar novo horário" : "Confirmar horário"),
      mudando && h("button", { class: "ex-link", type: "button", onclick: () => { mudando = null; hora = null; mostrar(true); } }, "Manter o horário de antes"));
  }

  function confirmar(e) {
    e.preventDefault();
    if (hora === null) return;
    if (mudando) {
      Object.assign(mudando, { iso: dia, min: hora, hora: relogio(hora), servico: a.servicos[servico][0], dura: minutos() });
      atual = mudando; mudando = null; hora = null;
      ctx.feito("remarcar");
      mostrar(true, "Horário trocado");
      ctx.avisar("O painel já mostra o novo horário.", ["Ver no painel", () => ctx.abrir("painel")]);
      return;
    }
    const campo = form.elements.nome, erro = resumo.querySelector("#ex-erro-agenda"), ok = campo.value.trim() !== "";
    erro.hidden = ok; campo.setAttribute("aria-invalid", String(!ok));
    if (!ok) { campo.focus(); return; }
    const quem = form.elements.quem.value;
    atual = {
      iso: dia, min: hora, hora: relogio(hora), servico: a.servicos[servico][0], dura: minutos(), nome: campo.value.trim(), meu: true,
      quem: ctx.fora("agenda").has("quem") || quem === "Tanto faz" ? "" : quem, obs: form.elements.obs ? form.elements.obs.value.trim() : "", lembrete: !!(form.elements.lembrete && form.elements.lembrete.checked),
    };
    negocio.reservas.unshift(atual);
    hora = null;
    ctx.feito("marcar");
    mostrar(true);
    ctx.avisar("O horário chegou no painel.", ["Ver no painel", () => ctx.abrir("painel")]);
  }

  function mostrar(feito, aviso, parado) {
    form.hidden = feito; bilhete.hidden = !feito; barra.hidden = true;
    if (!parado) ctx.rolar(el, true);
    if (!feito) { titulo.textContent = mudando ? "Trocar o horário" : a.titulo; comQuem.hidden = !!mudando || ctx.fora("agenda").has("quem"); desenharDias(); desenharHoras(); desenharResumo(); return; }
    const d = data(atual.iso);
    trocar(bilhete,
      h("h3", { class: "ex-titulo" }, aviso || "Horário marcado"),
      h("div", { class: "ex-bilhete__papel" },
        h("p", { class: "ex-bilhete__dia" }, h("small", {}, SEMANA_INTEIRA[d.getDay()]), h("strong", {}, String(d.getDate())), h("small", {}, MES[d.getMonth()])),
        h("dl", {}, [["Horário", `${atual.hora}, ${duracao(atual.dura)}`], ["Serviço", atual.servico], ["Nome", atual.nome], [a.quem[0], atual.quem], ["Observação", atual.obs], ["Lembrete", atual.lembrete && atual.iso !== dias[0] && "Um dia antes"]].filter(([, v]) => v).map(([k, v]) => h("div", {}, h("dt", {}, k), h("dd", {}, v))))),
      h("div", { class: "ex-bilhete__acoes" },
        h("button", { class: "ex-botao", type: "button", onclick: () => ctx.abrir("painel") }, "Ver no painel"),
        h("button", { class: "ex-botao ex-botao--claro", type: "button", onclick: remarcar }, "Remarcar"),
        h("button", { class: "ex-botao ex-botao--claro", type: "button", onclick: cancelar }, "Cancelar"),
        h("button", { class: "ex-link", type: "button", onclick: () => { atual = null; mostrar(false); focarPasso(); } }, "Marcar outro")));
    if (!parado) bilhete.focus({ preventScroll: true });
  }
  const focarPasso = () => { const r = form.querySelector("[name=servico]:checked"); if (r) r.focus({ preventScroll: true }); };

  function remarcar() {
    mudando = atual; hora = null;
    servico = Math.max(0, a.servicos.findIndex(([n]) => n === atual.servico));
    form.querySelectorAll("[name=servico]").forEach((r) => { r.checked = +r.value === servico; });
    dia = livres(atual.iso) ? atual.iso : dias.find((d) => livres(d)) || dia;
    mostrar(false); focarPasso();
  }

  function cancelar() {
    const morto = atual, onde = negocio.reservas.indexOf(morto);
    negocio.reservas.splice(onde, 1);
    atual = null;
    mostrar(false); focarPasso();
    ctx.avisar("Horário cancelado.", ["Desfazer", () => { negocio.reservas.splice(onde, 0, morto); atual = morto; mostrar(true); }]);
  }

  return { el, atualizar() { mostrar(!!atual, "", true); } };
}
export { chave as chaveDoDia };
