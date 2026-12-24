/*
 * Exemplo 2: catálogo (cardápio, serviços…). Busca, categorias, pedido com quantidade e a mensagem que sairia pronta.
 * No computador a lista e o pedido ficam lado a lado; no celular são duas telas da mesma marcação (data-vista).
 * O pedido fica em ctx.negocio (memória) e, ao ser fechado, aparece no exemplo do painel.
 */
import { h, icone, figura, trocar } from "./util.js";
import { reais } from "./dados.js";

export const PARTES = [["busca", "Busca"], ["categorias", "Categorias"], ["precos", "Preços", (r) => !r.catalogo.semPreco], ["entrega", "Forma de receber", (r) => !!r.catalogo.como], ["observacao", "Observação"]];
export const ROTEIRO = [["carrinho", "Ponha dois itens no pedido"], ["enviar", "Feche o pedido"], ["painel", "Veja o pedido no painel"]];

const semAcento = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const plural = (n) => `${n} ${n === 1 ? "item" : "itens"}`;

export function montar(ctx) {
  const { negocio } = ctx, c = ctx.ramo.catalogo, carrinho = negocio.carrinho;
  let busca = "", categoria = "", fechado = null;
  const comPreco = () => !c.semPreco && !ctx.fora("catalogo").has("precos");
  const itens = () => c.itens.filter((i) => carrinho.has(i.id)).map((i) => ({ ...i, qtd: carrinho.get(i.id) }));
  const quantos = () => itens().reduce((s, i) => s + i.qtd, 0);
  const total = () => itens().reduce((s, i) => s + i.qtd * i.preco, 0);

  const lista = h("ul", { class: "ex-itens" });
  const vazio = h("p", { class: "ex-vazio", hidden: true });
  const chips = h("div", { class: "ex-chips", role: "group", "aria-label": "Categorias" });
  const conta = h("p", { class: "visually-hidden", role: "status" });
  const barra = h("button", { class: "ex-botao ex-barra", type: "button", onclick: () => verPedido(true) });
  const lado = h("aside", { class: "ex-pedido", "aria-label": "Pedido", tabindex: "-1" });
  const campo = h("input", { class: "ex-entrada", type: "search", placeholder: "Buscar", "aria-label": `Buscar em ${c.titulo.toLowerCase()}`, oninput: (e) => { busca = e.target.value; desenharLista(); } });

  const el = h("div", { class: "ex ex-loja", "data-vista": "lista" },
    h("header", { class: "ex-topo" }, h("p", { class: "ex-marca", "data-nome": true }, ctx.nome())),
    h("div", { class: "ex-loja__corpo" },
      h("section", { class: "ex-loja__lista", "aria-label": c.titulo },
        h("div", { class: "ex-loja__cabeca" }, h("h3", { class: "ex-titulo" }, c.titulo), h("label", { class: "ex-busca" }, icone("busca"), campo)),
        chips, lista, vazio),
      lado),
    barra, conta);

  function mudar(id, d) {
    const n = (carrinho.get(id) || 0) + d;
    if (n > 0) carrinho.set(id, Math.min(n, 20)); else carrinho.delete(id);
    fechado = null;
    if (quantos() >= 2) ctx.feito("carrinho");
    conta.textContent = quantos() ? `${plural(quantos())} no pedido` : "Pedido vazio";
    desenharPedido();
    // troca só o controle da linha mexida, para o foco e a rolagem ficarem no lugar
    const linha = lista.querySelector(`[data-id="${id}"]`);
    if (linha) { const tinha = linha.contains(document.activeElement); linha.querySelector(".ex-qtd").replaceWith(controle(c.itens.find((i) => i.id === id))); if (tinha) focar(linha, d); }
  }
  const focar = (onde, d) => { const b = onde.querySelector(d > 0 ? "[data-mais]" : "[data-menos]") || onde.querySelector("[data-mais]"); if (b) b.focus({ preventScroll: true }); };

  function controle(i) {
    const n = carrinho.get(i.id) || 0;
    if (!n) return h("div", { class: "ex-qtd" }, h("button", { class: "ex-qtd__por", type: "button", "data-mais": true, "aria-label": `Adicionar ${i.nome}`, onclick: () => mudar(i.id, 1) }, icone("mais", 18), h("span", {}, "Adicionar")));
    return h("div", { class: "ex-qtd ex-qtd--aberta" },
      h("button", { type: "button", "data-menos": true, "aria-label": `Tirar um: ${i.nome}`, onclick: () => mudar(i.id, -1) }, icone("menos", 18)),
      h("span", {}, String(n)),
      h("button", { type: "button", "data-mais": true, "aria-label": `Mais um: ${i.nome}`, onclick: () => mudar(i.id, 1) }, icone("mais", 18)));
  }

  function desenharLista() {
    const termo = semAcento(busca.trim()), comBusca = !ctx.fora("catalogo").has("busca"), comCat = !ctx.fora("catalogo").has("categorias");
    const achados = c.itens.filter((i) => (!comCat || !categoria || i.cat === categoria) && (!comBusca || !termo || semAcento(`${i.nome} ${i.desc} ${i.cat}`).includes(termo)));
    trocar(lista, achados.map((i) => h("li", { class: "ex-item", "data-id": i.id },
      h("div", { class: "ex-item__foto" }, figura(i.figura)),
      h("div", { class: "ex-item__texto" }, h("strong", {}, i.nome), h("span", {}, i.desc), comPreco() && h("b", {}, reais(i.preco))),
      controle(i))));
    vazio.hidden = achados.length > 0;
    if (!achados.length) trocar(vazio, `Nada com “${busca.trim()}” por aqui. `, h("button", { class: "ex-link", type: "button", onclick: () => { busca = ""; categoria = ""; campo.value = ""; desenharChips(); desenharLista(); campo.focus(); } }, "Ver tudo"));
  }

  function desenharChips() {
    trocar(chips, ["", ...new Set(c.itens.map((i) => i.cat))].map((nome) => h("button", {
      class: "ex-chip", type: "button", "aria-pressed": String(nome === categoria),
      onclick: (e) => { categoria = nome; [...chips.children].forEach((b) => b.setAttribute("aria-pressed", String(b === e.currentTarget))); desenharLista(); },
    }, nome || "Tudo")));
  }

  // como a mensagem chegaria: é o que o botão mandaria no WhatsApp do negócio
  function mensagem(p) {
    return [`Olá! ${c.semPreco ? "Tenho interesse em:" : "Quero fazer este pedido:"}`, ...p.itens.map((i) => `${i.qtd}x ${i.nome}${p.total ? `: ${reais(i.qtd * i.preco)}` : ""}`), p.total && `Total: ${reais(p.total)}`, p.como, p.obs && `Obs.: ${p.obs}`, `Nome: ${p.quem}`].filter(Boolean);
  }

  function desenharPedido() {
    const meus = itens(), n = quantos(), sem = ctx.fora("catalogo");
    barra.hidden = !n || !!fechado;
    trocar(barra, h("span", {}, `Ver pedido, ${plural(n)}`), comPreco() && h("b", {}, reais(total())));
    const voltar = h("button", { class: "ex-link ex-pedido__voltar", type: "button", onclick: () => verPedido(false) }, `Voltar para ${c.titulo.toLowerCase()}`);
    const titulo = h("h4", { class: "ex-pedido__titulo" }, fechado ? `Pedido ${fechado.numero} fechado` : "Seu pedido");

    if (fechado) {
      trocar(lado, titulo,
        h("p", { class: "ex-nota" }, "No seu catálogo, esta mensagem abriria no WhatsApp do seu negócio:"),
        h("div", { class: "ex-balao" }, mensagem(fechado).map((l) => h("p", {}, l))),
        h("button", { class: "ex-botao", type: "button", onclick: () => ctx.abrir("painel") }, "Ver no painel"),
        h("button", { class: "ex-botao ex-botao--claro", type: "button", onclick: () => { fechado = null; desenharPedido(); verPedido(false); } }, "Fazer outro pedido"));
      return;
    }
    if (!n) { trocar(lado, voltar, titulo, h("p", { class: "ex-nota" }, "Ainda vazio. Adicione um item da lista.")); return; }

    const erro = h("p", { class: "ex-form__erro", id: "ex-erro-pedido", hidden: true }, "Escreva um nome para o pedido. Pode ser inventado.");
    const quem = h("input", { class: "ex-entrada", name: "quem", maxlength: "30", autocomplete: "off", placeholder: "Pode inventar", value: negocio.rascunho.quem, "aria-describedby": "ex-erro-pedido", oninput: (e) => { negocio.rascunho.quem = e.target.value; } });
    trocar(lado, voltar, titulo,
      h("ul", { class: "ex-pedido__lista" }, meus.map((i) => h("li", { "data-id": i.id },
        h("span", {}, i.nome, comPreco() && h("small", {}, reais(i.qtd * i.preco))),
        h("div", { class: "ex-qtd ex-qtd--aberta" },
          h("button", { type: "button", "data-menos": true, "aria-label": `Tirar um: ${i.nome}`, onclick: () => noPedido(i.id, -1) }, icone("menos", 18)),
          h("span", {}, String(i.qtd)),
          h("button", { type: "button", "data-mais": true, "aria-label": `Mais um: ${i.nome}`, onclick: () => noPedido(i.id, 1) }, icone("mais", 18)))))),
      comPreco() && h("p", { class: "ex-pedido__total" }, h("span", {}, "Total"), h("strong", {}, reais(total()))),
      h("form", {
        class: "ex-form", novalidate: true, onsubmit(e) {
          e.preventDefault();
          const ok = quem.value.trim() !== "";
          erro.hidden = ok; quem.setAttribute("aria-invalid", String(!ok));
          if (!ok) { quem.focus(); return; }
          const f = new FormData(e.target);
          fechado = { numero: negocio.proximo++, quem: quem.value.trim(), itens: meus, total: comPreco() ? total() : 0, como: f.get("como") || "", obs: (f.get("obs") || "").toString().trim(), estado: 0, meu: true };
          negocio.pedidos.unshift(fechado);
          carrinho.clear();
          ctx.feito("enviar");
          desenharLista(); desenharPedido();
          verPedido(true);
          lado.focus({ preventScroll: true });
          ctx.avisar("O pedido chegou no painel.", ["Ver no painel", () => ctx.abrir("painel")]);
        }
      },
        c.como && !sem.has("entrega") && h("fieldset", { class: "ex-opcoes" }, h("legend", {}, "Como quer receber"), c.como.map((nome, i) => h("label", {}, h("input", { type: "radio", name: "como", value: nome, checked: i === 0 }), h("span", {}, nome)))),
        h("label", { class: "ex-campo" }, h("span", {}, "Seu nome"), quem), erro,
        !sem.has("observacao") && h("label", { class: "ex-campo" }, h("span", {}, "Observação"), h("input", { class: "ex-entrada", name: "obs", maxlength: "80", autocomplete: "off", placeholder: "Opcional" })),
        h("button", { class: "ex-botao", type: "submit" }, c.acao)));
  }

  function noPedido(id, d) {
    mudar(id, d);
    const linha = lado.querySelector(`[data-id="${id}"]`);
    if (linha) focar(linha, d); else if (quantos()) lado.focus({ preventScroll: true }); else { verPedido(false); }
  }

  function verPedido(sim) {
    el.dataset.vista = sim ? "pedido" : "lista";
    if (el.clientWidth < 720) { ctx.rolar(el, true); if (sim) lado.focus({ preventScroll: true }); }
  }

  return {
    el,
    atualizar() {
      const sem = ctx.fora("catalogo");
      el.querySelector(".ex-busca").hidden = sem.has("busca");
      chips.hidden = sem.has("categorias");
      desenharChips(); desenharLista(); desenharPedido();
    },
  };
}
