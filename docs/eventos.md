# Eventos do site

`assets/shared/eventos.js` anota o que acontece nas páginas. **Hoje nada sai do navegador:** não há fornecedor ligado, cookie nem
pedido de rede. A lista abaixo é o contrato; ligar uma ferramenta é uma linha, e é uma decisão da MDN.

## O que é anotado

| Evento | Quando | Propriedades |
| --- | --- | --- |
| `view_catalog` | Abriu o catálogo | nenhuma |
| `view_project` | Abriu o visor ou o site de um projeto | `projeto` (id do cartão) |
| `open_demo` | Primeiro toque num exemplo, ou troca de exemplo | `exemplo`, `ramo` |
| `change_demo_customization` | Mudou nome, ramo, cor, fundo, composição, capa, marca, partes, aparelho ou restaurou | `campo` (qual, nunca o valor), `exemplo` |
| `start_quote_assistant` | Abriu o orçamento em etapas | `origem` (`inicio`, `catalogo`, `demonstracao`, `comparador`, `fechamento` ou `duvidas`) |
| `complete_quote_assistant` | Tocou em "Abrir no WhatsApp" na revisão | `solucoes` (quantas), `demonstracao` (sim ou não) |
| `select_solution` | Marcou ou tirou uma solução | `solucao`, `incluida` |
| `compare_solutions` | Mudou o comparador e ficaram duas ou mais | `solucoes` (ids separados por vírgula) |
| `click_whatsapp` | Clicou num link do WhatsApp | `origem` (id da seção, `header`, `footer` ou `orcamento-em-etapas`) |
| `faq_open` | Abriu uma dúvida | `pergunta` (id) |

`click_whatsapp` diz que o link foi clicado, não que a mensagem foi enviada: o site não tem como saber.

## O que não entra

Só passam os nomes e as propriedades da tabela, e só ids curtos, números e verdadeiro ou falso. O nome do negócio, o texto do
orçamento, telefone, observações e tudo o que se digita são barrados antes de virar evento. O caso EVT-001 tenta passar esses
textos e confere que nenhum entra.

## Para ver acontecendo

No console do navegador:

```js
document.addEventListener("mdn:evento", (e) => console.log(e.detail.nome, e.detail.dados));
MDNEventos.fila; // o que já foi anotado nesta página
```

## Para ligar uma ferramenta

`MDNEventos.conectar(fn)` entrega o que já foi anotado e o que vier depois. Exemplo com o Vercel Web Analytics, depois de
ativado no projeto (eventos personalizados dependem do plano da conta):

```html
<script defer src="/_vercel/insights/script.js"></script>
<script>
  window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
  addEventListener("load", function () {
    import("/assets/shared/eventos.js").then(function () {
      MDNEventos.conectar(function (nome, dados) { va("event", { name: nome, data: dados }); });
    });
  });
</script>
```

Antes de ligar:

1. Confirme se a ferramenta usa cookies ou identifica a pessoa. Se usar, o site precisa pedir consentimento antes de carregar.
2. Escreva numa página de privacidade o que é medido e por quem.
3. Não acrescente propriedades com texto livre. Se faltar um dado, crie um id novo na lista `EVENTOS`.
