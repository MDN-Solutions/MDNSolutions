# Eventos do site

O bloco "Eventos" de `assets/premium/funcoes.js` anota o que acontece nas páginas. **Hoje nada sai do navegador:** a medição vem pronta e
desligada. A lista abaixo é o contrato; ligar é preencher um id, e é uma decisão da MDN.

## O que é anotado

| Evento | Quando | Propriedades |
| --- | --- | --- |
| `view_catalog` | Abriu o catálogo | nenhuma |
| `view_project` | Abriu o visor ou o site de um projeto | `projeto` (id do cartão) |
| `open_demo` | Primeiro toque num exemplo, ou troca de exemplo | `exemplo`, `ramo` |
| `change_demo_customization` | Mudou nome, ramo, cor, fundo, composição, capa, letra, cantos, marca, logo, partes, aparelho ou restaurou | `campo` (qual, nunca o valor), `exemplo` |
| `share_demo` | Copiou o link, abriu o WhatsApp ou a lista do aparelho na janela de compartilhar | `canal` (`copiar`, `whatsapp` ou `aparelho`), `nome` e `pedido` (se foram no link: sim ou não) |
| `open_shared_demo` | Abriu a página por um link de ideia | `exemplo`, `ramo`, `pedido` (sim ou não) |
| `open_presentation` | Abriu a apresentação | `exemplo` |
| `compare_real_project` | Mexeu na comparação com um projeto real (uma vez por projeto) | `projeto` (id do cartão) |
| `start_demo_tour`, `end_demo_tour` | Abriu e fechou os 4 passos | `passo` (em qual parou), `completo` (sim ou não) |
| `start_quote_assistant` | Abriu o orçamento em etapas | `origem` (`cabecalho`, `menu`, `rodape`, `inicio`, `pedido`, `catalogo`, `contato`, `demonstracao`, `comparador`, `fechamento`, `duvidas`, `local` ou `link`, quando abriu por `/orcamento/`) |
| `complete_quote_assistant` | Tocou em "Abrir no WhatsApp" na revisão | `solucoes` (quantas), `demonstracao` (sim ou não) |
| `select_solution` | Marcou ou tirou uma solução | `solucao`, `incluida` |
| `compare_solutions` | Mudou o comparador e ficaram duas ou mais | `solucoes` (ids separados por vírgula) |
| `click_whatsapp` | Clicou num link do WhatsApp | `origem` (id da seção, `header`, `footer`, `aside`, que é o botão do canto, ou `orcamento-em-etapas`) |
| `contact_support` | Clicou em "Já sou cliente" | `origem` (id da seção, `header` ou `footer`) |
| `faq_open` | Abriu uma dúvida | `pergunta` (id) |

`click_whatsapp` diz que o link foi clicado, não que a mensagem foi enviada: o site não tem como saber. O mesmo vale para
`share_demo`. `contact_support` conta à parte porque é pedido de ajuda de quem já contratou, não interesse em contratar.

## O que não entra

Só passam os nomes e as propriedades da tabela, e só ids curtos, números e verdadeiro ou falso. O nome do negócio, o texto do
orçamento, telefone, observações e tudo o que se digita são barrados antes de virar evento, e o link compartilhado nunca é anotado.
O caso EVT-001 tenta passar esses textos e confere que nenhum entra.

## Para ver acontecendo

No console do navegador:

```js
document.addEventListener("mdn:evento", (e) => console.log(e.detail.nome, e.detail.dados));
MDNEventos.fila; // o que já foi anotado nesta página
```

## Para ligar a medição

O envio está pronto para o [Umami Cloud](https://umami.is) em `assets/premium/medicao.js`. Ele não usa cookie nem carrega script de fora: as
páginas mandam só o que está escrito ali. Confira o limite do plano gratuito antes de criar a conta.

1. Crie a conta no Umami Cloud, adicione o site `www.mdnsolutions.com.br` e copie o *Website ID*.
2. Ponha o id em `medicao`, no arquivo `tools/partes/dados.mjs`, e rode `node tools/partes/atualizar.mjs` e
   `node tools/seguranca/csp.mjs`. O primeiro liga o envio e troca o trecho "Medição de visitas" de `/privacidade/`, para o aviso nunca dizer
   uma coisa e o site fazer outra. O segundo libera o endereço do Umami na política de segurança; sem ele, o navegador barra o envio e
   SEG-001 reprova.
3. Leia `/privacidade/`, rode os testes e abra o pull request.
4. Depois de publicar, abra o site, toque em "Falar no WhatsApp" e veja os dois registros no painel do Umami.

Para desligar, apague o id e rode os mesmos comandos.

### O que é enviado

| Quando | O que vai |
| --- | --- |
| Cada página aberta | Caminho, título, domínio de onde a pessoa veio, `utm_source`, `utm_medium` e `utm_campaign`, idioma e tamanho da tela |
| Cada evento da tabela acima | O mesmo, mais o nome do evento e as propriedades |

Fica de fora tudo o que vem depois do `#` (um link de ideia compartilhada leva ali o nome do negócio) e qualquer outro parâmetro do
endereço. Quem usa Do Not Track ou Global Privacy Control não é contado, e prévias e cópias do site também não. Os casos MED-001 a MED-005 e
PRI-002 conferem isso.

### O que acompanhar

| Pergunta | Onde olhar |
| --- | --- |
| Quantas pessoas chegam, e de onde | Visitas por página e por origem |
| Quem quer conversar | `click_whatsapp`, por `origem` |
| Quem começa e quem termina o orçamento | `start_quote_assistant` e `complete_quote_assistant` |
| Se as demonstrações ajudam | `open_demo` e `share_demo`, e quantos orçamentos saem com `demonstracao` |
| Se a página de Olinda e Recife traz gente | Visitas de `/criacao-de-sites-olinda-recife/` e `start_quote_assistant` com origem `local` |

Para saber de qual publicação a visita veio, divulgue os links com a campanha no endereço:
`https://www.mdnsolutions.com.br/?utm_source=instagram&utm_medium=bio`.

### Para usar outra ferramenta

`MDNEventos.conectar(fn)` entrega o que já foi anotado e o que vier depois. Antes de trocar, confirme se a ferramenta usa cookies ou identifica a
pessoa (aí o site precisa pedir consentimento antes de carregar), e mude o texto em `textoDaMedicao`, no arquivo `tools/partes/partes.mjs`. Não
acrescente propriedades com texto livre: se faltar um dado, crie um id novo na lista `EVENTOS`.
