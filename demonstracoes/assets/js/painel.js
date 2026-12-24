/*
 * Exemplo 4: painel do negócio. Mostra o que chegou dos outros exemplos (pedidos e horários marcados) junto com
 * dados inventados, e deixa resolver: aceitar pedido, marcar quem chegou, cadastrar cliente, lançar no caixa.
 * Tudo em ctx.negocio, na memória da página.
 */
import { h, icone, trocar } from "./util.js";
import { PESSOAS, capital, reais, sorteio } from "./dados.js";
import { chaveDoDia, horarios, porExtenso } from "./agenda.js";

export const PARTES = [["pedidos", "Pedidos"], ["agenda", "Agenda"], ["clientes", "Clientes"], ["caixa", "Caixa"]];
export const ROTEIRO = [["pedido", "Avance um pedido"], ["cliente", "Cadastre um cliente"], ["caixa", "Lance uma venda no caixa"]];

const VISTAS = [["hoje", "Hoje", "grade"], ["pedidos", "Pedidos", "sacola"], ["agenda", "Agenda", "relogio"], ["clientes", "Clientes", "pessoa"], ["caixa", "Caixa", "lista"]];
const ENTREGA = [["Novos", "Aceitar"], ["Em preparo", "Marcar como pronto"], ["Prontos", "Entregar"]];
const ATENDE = [["Novos", "Responder"], ["Em andamento", "Concluir"], ["Concluídos", "Arquivar"]];
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const juntar = (l) => (l.length < 2 ? l.join("") : `${l.slice(0, -1).join(", ")} e ${l[l.length - 1]}`);

// os dados inventados: sempre os mesmos para o mesmo ramo, no mesmo dia
function inventar(ctx) {
  const { ramo, estado, negocio } = ctx, c = ramo.catalogo, a = ramo.agenda, r = sorteio(`painel-${estado.ramo}`);
  const um = (lista) => lista[Math.floor(r() * lista.length)], ordem = [...PESSOAS];
  for (let i = ordem.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [ordem[i], ordem[j]] = [ordem[j], ordem[i]]; }
  const media = c.semPreco ? 120 : c.itens.reduce((s, i) => s + i.preco, 0) / c.itens.length;

  const pedidos = [0, 0, 1, 2].map((passo, i) => {
    const itens = [um(c.itens), um(c.itens)].filter((x, k, l) => l.indexOf(x) === k).map((x) => ({ ...x, qtd: 1 + Math.floor(r() * 2) }));
    return { numero: 1040 - i, quem: ordem[i], itens, total: c.semPreco ? 0 : itens.reduce((s, x) => s + x.qtd * x.preco, 0), como: c.como ? um(c.como) : "", obs: "", estado: passo };
  });
  negocio.pedidos.push(...pedidos);

  const hoje = new Date(), semana = [];
  for (let i = 6; i > 0; i--) {
    const d = new Date(hoje); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - i);
    semana.push({ nome: ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"][d.getDay()], valor: a.dias.includes(d.getDay()) ? Math.round(media * (4 + r() * 7)) : 0 });
  }
  semana.push({ nome: "hoje", valor: 0 });

  // os horários ocupados do exemplo de agenda viram atendimentos com nome
  const dias = [];
  for (let i = 0; i < 9 && dias.length < 2; i++) {
    const d = new Date(hoje); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + i);
    const iso = chaveDoDia(d), cheios = horarios(estado.ramo, a, iso, a.servicos[0][1]).filter((x) => x.cheio);
    if (cheios.length) dias.push(...[cheios.slice(0, 5).map((x) => ({ iso, min: x.min, hora: x.hora, servico: um(a.servicos)[0], nome: um(PESSOAS), chegou: false }))]);
  }

  return {
    vista: "hoje", dia: 6, semana, horarios: dias.flat(),
    clientes: ordem.slice(0, 7).map((nome, i) => ({ nome, nota: ["Prefere sábado", "", "Paga no Pix", "", "Indicada pela Joana", "", ""][i], vezes: 1 + Math.floor(r() * 9) })),
    caixa: [["Venda no balcão", Math.round(media * 1.4)], ["Pagamento por Pix", Math.round(media)], ["Material de limpeza", -38], ["Venda no balcão", Math.round(media * 0.7)]].map(([nome, valor]) => ({ nome, valor })),
  };
}

export function montar(ctx) {
  const { negocio } = ctx, c = ctx.ramo.catalogo, fluxo = c.como ? ENTREGA : ATENDE;
  const p = (negocio.painel = negocio.painel || inventar(ctx));
  // quem veio dos exemplos entra na lista de clientes
  [...negocio.pedidos, ...negocio.reservas.map((x) => ({ quem: x.nome, meu: true }))].filter((x) => x.meu).forEach(({ quem }) => {
    if (!p.clientes.some((x) => x.nome === quem)) p.clientes.unshift({ nome: quem, nota: "Veio do exemplo", vezes: 1, novo: true });
  });
  if (negocio.pedidos.some((x) => x.meu)) ctx.feito("painel", "catalogo");
  if (negocio.reservas.length) { ctx.feito("painel", "agenda"); }

  const vendasHoje = () => p.caixa.filter((x) => x.valor > 0).reduce((s, x) => s + x.valor, 0);
  const saldo = () => p.caixa.reduce((s, x) => s + x.valor, 0);
  const atendimentos = () => [...negocio.reservas.map((x) => ({ ...x, de: x })), ...p.horarios.map((x) => ({ ...x, de: x }))].sort((x, y) => (x.iso + String(x.min).padStart(4, "0")).localeCompare(y.iso + String(y.min).padStart(4, "0")));
  const tem = (parte) => !ctx.fora("painel").has(parte);

  const nav = h("nav", { class: "ex-lateral", "aria-label": "Menu do painel de exemplo" });
  const miolo = h("div", { class: "ex-painel__miolo", tabindex: "-1" });
  const fala = h("p", { class: "visually-hidden", role: "status" });
  const el = h("div", { class: "ex ex-painel" }, nav, miolo, fala);

  /* ---------- menu ---------- */
  function desenharNav() {
    const novos = negocio.pedidos.filter((x) => x.estado === 0).length;
    trocar(nav, h("p", { class: "ex-marca", "data-nome": true }, ctx.nome()), h("ul", {}, VISTAS.filter(([id]) => id === "hoje" || tem(id)).map(([id, nome, ic]) => h("li", {}, h("button", { type: "button", "aria-current": p.vista === id ? "page" : null, "data-vista": id, onclick: () => ir(id) },
      icone(ic, 20), h("span", {}, nome), id === "pedidos" && novos > 0 && h("b", {}, String(novos), h("span", { class: "visually-hidden" }, novos === 1 ? " novo" : " novos")))))));
  }
  function ir(id) { p.vista = id; desenharNav(); desenhar(); ctx.rolar(el, true); miolo.focus({ preventScroll: true }); }

  /* ---------- pedidos ---------- */
  function avancar(pedido) {
    pedido.estado += 1;
    ctx.feito("pedido");
    const passou = fluxo[pedido.estado];
    if (passou) fala.textContent = `Pedido ${pedido.numero}: ${passou[0].toLowerCase()}`;
    else {
      if (pedido.total) p.caixa.unshift({ nome: `Pedido ${pedido.numero}, ${pedido.quem}`, valor: pedido.total, novo: true });
      ctx.avisar(pedido.total && tem("caixa") ? `Pedido ${pedido.numero}: ${reais(pedido.total)} entrou no caixa.` : `Pedido ${pedido.numero} encerrado.`, pedido.total && tem("caixa") && p.vista !== "caixa" ? ["Ver o caixa", () => ir("caixa")] : null);
    }
    desenharNav(); desenhar();
    const b = miolo.querySelector(`[data-pedido="${pedido.numero}"] button`) || miolo.querySelector("[data-pedido] button");
    (b || miolo).focus({ preventScroll: true });
  }
  const cartao = (x) => h("li", { class: "ex-cartao", "data-pedido": x.numero, "data-novo": x.meu },
    h("p", { class: "ex-cartao__topo" }, h("strong", {}, x.quem), h("span", {}, String(x.numero))),
    h("p", { class: "ex-nota" }, x.itens.map((i) => `${i.qtd}x ${i.nome}`).join(", ")),
    (x.total > 0 || x.como) && h("p", { class: "ex-cartao__pe" }, x.total > 0 && h("b", {}, reais(x.total)), x.como && h("span", {}, x.como)),
    x.meu && h("p", { class: "ex-selo" }, "Você acabou de pedir"),
    h("button", { class: "ex-botao ex-botao--mini", type: "button", "aria-label": `${fluxo[x.estado][1]}: pedido ${x.numero}, ${x.quem}`, onclick: () => avancar(x) }, fluxo[x.estado][1]));

  /* ---------- agenda ---------- */
  const quando = (iso) => { const d = new Date(), [semana, data] = porExtenso(iso).split(", "); d.setDate(d.getDate() + 1); return iso === chaveDoDia(d) ? "amanhã" : `${semana} ${parseInt(data, 10)}`; };
  const linhaHorario = (x, dia) => h("li", { class: "ex-linha", "data-novo": x.meu },
    h("strong", { class: "ex-linha__hora" }, x.hora),
    h("span", { class: "ex-linha__texto" }, h("b", {}, x.nome), h("small", {}, x.servico, dia && `, ${dia}`, x.meu && ", marcado agora por você")),
    h("button", { class: "ex-marca-chegou", type: "button", "aria-pressed": String(!!x.de.chegou), "aria-label": `${x.nome} chegou`, onclick: (e) => { x.de.chegou = !x.de.chegou; e.currentTarget.setAttribute("aria-pressed", String(x.de.chegou)); } }, icone("certo", 16), "Chegou"));

  /* ---------- vistas ---------- */
  const VER = {
    hoje() {
      const hojeIso = chaveDoDia(new Date()), novos = negocio.pedidos.filter((x) => x.estado < 1), lista = atendimentos(), deHoje = lista.filter((x) => x.iso === hojeIso);
      const proximos = lista.slice(0, 4), frase = [tem("pedidos") && plural(novos.length, "pedido novo", "pedidos novos"), tem("agenda") && plural(deHoje.length, "horário hoje", "horários hoje"), tem("caixa") && `${reais(vendasHoje())} em vendas`].filter(Boolean);
      return [
        h("h3", { class: "ex-titulo" }, capital(porExtenso(hojeIso))),
        frase.length > 0 && h("p", { class: "ex-painel__frase" }, `${juntar(frase)}.`),
        h("div", { class: "ex-duas" },
          tem("pedidos") && h("section", {}, h("h4", { class: "ex-sub" }, "Para resolver"), novos.length ? h("ul", { class: "ex-cartoes" }, novos.slice(0, 3).map(cartao)) : h("p", { class: "ex-nota" }, "Nenhum pedido novo. Feche um no exemplo de catálogo para ver chegar.")),
          tem("caixa") && grafico()),
        tem("agenda") && proximos.length > 0 && h("section", {}, h("h4", { class: "ex-sub" }, "Próximos horários"), h("ul", { class: "ex-linhas" }, proximos.map((x) => linhaHorario(x, x.iso !== hojeIso && quando(x.iso))))),
      ];
    },
    pedidos() {
      return [h("h3", { class: "ex-titulo" }, "Pedidos"), h("div", { class: "ex-colunas" }, fluxo.map(([nome], i) => {
        const meus = negocio.pedidos.filter((x) => x.estado === i);
        return h("section", {}, h("h4", { class: "ex-sub" }, nome, h("span", {}, String(meus.length))), meus.length ? h("ul", { class: "ex-cartoes" }, meus.map(cartao)) : h("p", { class: "ex-nota" }, "Nada aqui."));
      }))];
    },
    agenda() {
      const lista = atendimentos(), dias = [...new Set(lista.map((x) => x.iso))];
      return [h("h3", { class: "ex-titulo" }, "Agenda"), ...(dias.length ? dias.map((iso) => h("section", {}, h("h4", { class: "ex-sub" }, iso === chaveDoDia(new Date()) ? "Hoje" : capital(porExtenso(iso))), h("ul", { class: "ex-linhas" }, lista.filter((x) => x.iso === iso).map((x) => linhaHorario(x))))) : [h("p", { class: "ex-nota" }, "Nenhum horário marcado.")])];
    },
    clientes() {
      let termo = "";
      const lista = h("ul", { class: "ex-linhas" }), vazio = h("p", { class: "ex-nota", hidden: true }, "Ninguém com esse nome.");
      const mostrar = () => {
        const t = termo.trim().toLocaleLowerCase("pt-BR"), achados = p.clientes.filter((x) => x.nome.toLocaleLowerCase("pt-BR").includes(t));
        trocar(lista, achados.map((x) => h("li", { class: "ex-linha", "data-novo": x.novo }, h("i", { class: "ex-inicial", "aria-hidden": "true" }, x.nome.charAt(0).toLocaleUpperCase("pt-BR")), h("span", { class: "ex-linha__texto" }, h("b", {}, x.nome), x.nota && h("small", {}, x.nota)), h("span", { class: "ex-nota" }, x.vezes ? plural(x.vezes, "visita", "visitas") : "Novo"))));
        vazio.hidden = achados.length > 0;
      };
      mostrar();
      const nome = h("input", { class: "ex-entrada", name: "nome", maxlength: "40", autocomplete: "off", placeholder: "Pode inventar", "aria-describedby": "ex-erro-cliente" }), nota = h("input", { class: "ex-entrada", name: "nota", maxlength: "60", autocomplete: "off", placeholder: "Opcional" });
      const erro = h("p", { class: "ex-form__erro", id: "ex-erro-cliente", hidden: true }, "Escreva o nome do cliente.");
      return [h("h3", { class: "ex-titulo" }, "Clientes"), h("div", { class: "ex-duas ex-duas--larga" },
        h("form", { class: "ex-form ex-ficha", novalidate: true, onsubmit(e) {
          e.preventDefault();
          const ok = nome.value.trim() !== ""; erro.hidden = ok; nome.setAttribute("aria-invalid", String(!ok));
          if (!ok) { nome.focus(); return; }
          p.clientes.unshift({ nome: nome.value.trim(), nota: nota.value.trim(), vezes: 0, novo: true });
          fala.textContent = `${nome.value.trim()} na lista`; ctx.feito("cliente"); e.target.reset(); mostrar(); nome.focus();
        } }, h("h4", { class: "ex-sub" }, "Novo cliente"), h("label", { class: "ex-campo" }, h("span", {}, "Nome"), nome), erro, h("label", { class: "ex-campo" }, h("span", {}, "Anotação"), nota), h("button", { class: "ex-botao", type: "submit" }, "Cadastrar")),
        h("section", {}, h("label", { class: "ex-busca" }, icone("busca"), h("input", { class: "ex-entrada", type: "search", placeholder: "Buscar cliente", "aria-label": "Buscar cliente", oninput: (e) => { termo = e.target.value; mostrar(); } })), lista, vazio))];
    },
    caixa() {
      const nome = h("input", { class: "ex-entrada", name: "nome", maxlength: "40", autocomplete: "off", placeholder: "Ex.: venda no balcão", "aria-describedby": "ex-erro-caixa" }), valor = h("input", { class: "ex-entrada", name: "valor", inputmode: "decimal", maxlength: "10", autocomplete: "off", placeholder: "0,00", "aria-describedby": "ex-erro-caixa" });
      const erro = h("p", { class: "ex-form__erro", id: "ex-erro-caixa", hidden: true });
      return [h("div", { class: "ex-saldo" }, h("h3", { class: "ex-titulo" }, "Caixa de hoje"), h("p", {}, "Saldo ", h("strong", {}, reais(saldo())))), h("div", { class: "ex-duas ex-duas--larga" },
        h("form", { class: "ex-form ex-ficha", novalidate: true, onsubmit(e) {
          e.preventDefault();
          const n = Number(valor.value.replace(/[^\d,.]/g, "").replace(/\.(?=\d{3})/g, "").replace(",", ".")), falta = !nome.value.trim() ? "Diga o que foi." : !(n > 0) ? "Escreva um valor maior que zero, como 49,90." : n > 99999 ? "Neste exemplo o valor vai até R$ 99.999,00." : "";
          erro.hidden = !falta; erro.textContent = falta;
          nome.setAttribute("aria-invalid", String(!nome.value.trim())); valor.setAttribute("aria-invalid", String(!!falta && !!nome.value.trim()));
          if (falta) { (nome.value.trim() ? valor : nome).focus(); return; }
          const saiu = new FormData(e.target).get("tipo") === "saiu";
          p.caixa.unshift({ nome: nome.value.trim(), valor: saiu ? -n : n, novo: true });
          ctx.feito("caixa"); desenhar(); fala.textContent = `Lançado. Saldo ${reais(saldo())}`;
          const campo = miolo.querySelector("[name=nome]"); if (campo) campo.focus({ preventScroll: true });
        } }, h("h4", { class: "ex-sub" }, "Novo lançamento"),
          h("fieldset", { class: "ex-opcoes" }, h("legend", {}, "Tipo"), [["entrou", "Entrou"], ["saiu", "Saiu"]].map(([v, t], i) => h("label", {}, h("input", { type: "radio", name: "tipo", value: v, checked: i === 0 }), h("span", {}, t)))),
          h("label", { class: "ex-campo" }, h("span", {}, "O que foi"), nome), h("label", { class: "ex-campo" }, h("span", {}, "Valor em reais"), valor), erro, h("button", { class: "ex-botao", type: "submit" }, "Lançar")),
        h("ul", { class: "ex-linhas" }, p.caixa.map((x) => h("li", { class: "ex-linha", "data-novo": x.novo }, h("i", { class: "ex-inicial", "aria-hidden": "true" }, icone(x.valor > 0 ? "desce" : "sobe", 18)), h("span", { class: "ex-linha__texto" }, h("b", {}, x.nome), h("small", {}, x.valor > 0 ? "Entrou" : "Saiu")), h("strong", { class: "ex-valor" }, `${x.valor > 0 ? "+" : "−"} ${reais(Math.abs(x.valor))}`)))))];
    },
  };

  // sete barras, uma série: cada dia é um botão que mostra o valor (serve para dedo, teclado e leitor de tela)
  function grafico() {
    p.semana[6].valor = vendasHoje();
    const maior = Math.max(...p.semana.map((x) => x.valor), 1), leitura = h("p", { class: "ex-grafico__leitura", "aria-hidden": "true" }); // o valor já está no nome de cada barra
    const ler = () => { const x = p.semana[p.dia]; trocar(leitura, h("strong", {}, x.valor ? reais(x.valor) : "Fechado"), h("span", {}, ` ${x.nome}`)); };
    const barras = h("ul", { class: "ex-grafico" }, p.semana.map((x, i) => h("li", {}, h("button", {
      type: "button", "aria-pressed": String(i === p.dia),
      onclick: () => { p.dia = i; [...barras.querySelectorAll("button")].forEach((b, k) => b.setAttribute("aria-pressed", String(k === i))); ler(); },
    }, h("i", { style: `--a: ${(x.valor / maior).toFixed(3)}` }), h("span", {}, i === 6 ? "hoje" : x.nome.slice(0, 3), h("span", { class: "visually-hidden" }, `: ${x.valor ? reais(x.valor) : "fechado"}`))))));
    ler();
    return h("section", { class: "ex-semana" }, h("h4", { class: "ex-sub" }, "Vendas nos últimos 7 dias"), leitura, barras);
  }

  function desenhar() { if (p.vista !== "hoje" && !tem(p.vista)) p.vista = "hoje"; miolo.dataset.vista = p.vista; trocar(miolo, VER[p.vista]()); }

  return { el, atualizar() { desenharNav(); desenhar(); } };
}
