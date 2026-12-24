/*
 * Exemplo 1: site. Uma marcação só para as três composições (Letreiro, Vitrine e Cartaz): quem muda é o CSS, por
 * data-layout. O botão da capa leva ao exemplo que o negócio usaria em seguida (agenda ou catálogo).
 */
import { comporLetreiro } from "/assets/shared/letreiro.js";
import { h, objeto } from "./util.js";
import { LETRAS, letraDe } from "./visual.js";

export const PARTES = [["servicos", "Serviços"], ["galeria", "Galeria"], ["perguntas", "Perguntas"], ["contato", "Contato"]];
export const ROTEIRO = [["nome", "Escreva o nome do negócio"], ["layout", "Troque a composição"], ["capa", "Use o botão da capa"]];

export function montar(ctx) {
  const { ramo, estado } = ctx, s = ramo.site;
  const descer = (parte) => () => { const alvo = el.querySelector(`[data-parte="${parte}"]`); ctx.rolar(alvo); };
  const agir = () => { ctx.feito("capa"); ctx.abrir(s.acao[1]); };

  const letreiro = h("p", { class: "letreiro ex-letreiro" });
  const resposta = h("p", { class: "ex-form__resposta", role: "status" });
  const erro = h("p", { class: "ex-form__erro", id: "ex-erro-nome", hidden: true }, "Escreva um nome. Pode ser inventado.");
  const quem = h("input", { class: "ex-entrada", id: "ex-nome", name: "nome", maxlength: "40", autocomplete: "off", placeholder: "Pode inventar", "aria-describedby": "ex-erro-nome" });

  const el = h("div", { class: "ex ex-site" },
    h("header", { class: "ex-topo" },
      h("p", { class: "ex-marca", "data-nome": true }, ctx.nome()),
      h("nav", { class: "ex-nav", "aria-label": "Menu do site de exemplo" }, PARTES.map(([id, nome]) => h("button", { type: "button", "data-ir": id, onclick: descer(id) }, id === "servicos" ? s.servicosTitulo : nome))),
      h("button", { class: "ex-botao ex-botao--mini", type: "button", onclick: agir }, s.acao[0])),

    h("section", { class: "ex-capa", "aria-label": "Abertura" },
      h("div", { class: "ex-capa__cena", "aria-hidden": "true" }, letreiro, objeto(estado.ramo)),
      h("div", { class: "ex-capa__texto" },
        h("p", { class: "ex-capa__nome", "data-nome": true }, ctx.nome()),
        h("h3", { class: "ex-capa__frase" }, s.frase),
        h("p", { class: "ex-capa__apoio" }, s.apoio),
        h("div", { class: "ex-capa__acoes" },
          h("button", { class: "ex-botao", type: "button", onclick: agir }, s.acao[0]),
          h("button", { class: "ex-link", type: "button", onclick: descer("servicos"), "data-ir": "servicos" }, s.ver))),
      h("p", { class: "ex-capa__horario" }, s.horario)),

    h("section", { class: "ex-secao ex-servicos", "data-parte": "servicos" },
      h("h4", { class: "ex-titulo" }, s.servicosTitulo),
      h("ul", {}, s.servicos.map(([nome, texto]) => h("li", {}, h("strong", {}, nome), h("span", {}, texto))))),

    h("section", { class: "ex-secao ex-galeria", "data-parte": "galeria", "aria-label": "Galeria" },
      h("div", { class: "ex-foto ex-foto--perto" }, objeto(estado.ramo)), h("div", { class: "ex-foto ex-foto--trama" }), h("div", { class: "ex-foto ex-foto--nome" }, h("span", { "data-nome": true }, ctx.nome())), h("div", { class: "ex-foto ex-foto--detalhe" }, objeto(estado.ramo)),
      h("p", { class: "ex-nota" }, "No seu site, aqui entram as suas fotos.")),

    h("section", { class: "ex-secao ex-perguntas", "data-parte": "perguntas" },
      h("h4", { class: "ex-titulo" }, "Perguntas"),
      h("div", {}, s.perguntas.map(([p, r]) => h("details", {}, h("summary", {}, p), h("p", {}, r))))),

    h("section", { class: "ex-secao ex-contato", "data-parte": "contato" },
      h("div", {},
        h("h4", { class: "ex-titulo" }, "Contato"),
        h("p", { class: "ex-contato__linha" }, s.horario),
        h("p", { class: "ex-contato__linha" }, "Rua do Exemplo, 100, Olinda")),
      h("form", {
        class: "ex-form", novalidate: true, onsubmit(e) {
          e.preventDefault();
          const ok = quem.value.trim() !== "";
          erro.hidden = ok; quem.setAttribute("aria-invalid", String(!ok));
          resposta.textContent = ok ? "Mensagem de exemplo pronta. No seu site, ela chegaria no WhatsApp ou no e-mail que você escolher." : "";
          if (!ok) quem.focus(); else e.target.reset();
        }
      },
        h("label", { class: "ex-campo", for: "ex-nome" }, h("span", {}, "Nome"), quem), erro,
        h("label", { class: "ex-campo" }, h("span", {}, "Mensagem"), h("textarea", { class: "ex-entrada", name: "mensagem", rows: "3", maxlength: "200", placeholder: "O que você quer saber?" })),
        h("button", { class: "ex-botao", type: "submit" }, "Enviar mensagem de teste"), resposta)),

    h("footer", { class: "ex-rodape" }, h("span", { "data-nome": true }, ctx.nome()), h("span", {}, "Site de exemplo, com dados inventados")));

  // o nome ocupa a largura toda no celular e divide a cena com o objeto no computador
  const compor = () => {
    const w = el.clientWidth, larga = w >= 720, margem = larga ? 56 : 20, util = w - 2 * margem;
    if (w) comporLetreiro(letreiro, ctx.nome(), util * (larga && estado.capa !== "lisa" ? 0.62 : 0.97), larga ? 330 : 160, LETRAS[letraDe(estado)]);
  };

  return {
    el,
    atualizar() {
      const fora = ctx.fora("site");
      PARTES.forEach(([id]) => { el.querySelector(`section[data-parte="${id}"]`).hidden = fora.has(id); el.querySelectorAll(`[data-ir="${id}"]`).forEach((b) => { b.hidden = fora.has(id); }); });
      compor();
    },
    compor,
  };
}
