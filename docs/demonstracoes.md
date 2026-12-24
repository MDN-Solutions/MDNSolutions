# Demonstrações, orçamento em etapas, comparador e dúvidas

Como as páginas `/demonstracoes/` e `/duvidas/` funcionam, como acrescentar coisas nelas e o que não mudar sem pensar.

## O papel de cada página

| Página | Responde a | Leva para |
| --- | --- | --- |
| `/` | Quem é a MDN e o que ela já fez | Projetos, serviços, demonstrações, contato |
| `/catalogo/` | O que a MDN oferece, solução por solução | Pedido, placa NFC, MDN Flow, formulário |
| `/demonstracoes/` | Como ficaria **para o meu negócio** | Orçamento, com as escolhas já escritas |
| `/duvidas/` | O que preciso saber antes de falar com alguém | Demonstração, projeto ou orçamento |

Os projetos são trabalhos reais. As demonstrações são exemplos inventados, e a página diz isso na abertura, no endereço
(`.exemplo`, que não existe na internet), no rodapé do exemplo e na nota embaixo dele.

```
Início ─┬─ Projetos, Serviços, Sobre, Contato (seções)
        ├─ Veja com o nome do seu negócio ──► Demonstrações
        └─ Como funciona (rodapé)
Catálogo ── Demonstrações ─┬─ Site · Catálogo · Agenda · Painel  (/demonstracoes/#agenda abre direto)
                           └─ Comparador (#comparar)
Dúvidas (rodapé das quatro páginas; cada resposta leva a um exemplo, projeto ou orçamento)
```

"Como funciona" deixou o menu do topo da página inicial para dar lugar a Demonstrações. A seção continua na página e no rodapé.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `demonstracoes/index.html` | A página. Traz o exemplo inicial pronto entre `<!--EXEMPLO-->` e `<!--/EXEMPLO-->` |
| `demonstracoes/assets/js/bancada.js` | Guarda as escolhas, liga os controles e troca o exemplo |
| `demonstracoes/assets/js/site.js`, `catalogo.js`, `agenda.js`, `painel.js` | Um exemplo por arquivo. Só o do site vem com a página; os outros são baixados quando a pessoa chega perto da aba |
| `demonstracoes/assets/js/dados.js` | Todos os dados inventados: cores, ramos, produtos, horários, pessoas e desenhos |
| `demonstracoes/assets/js/comparador.js` | Escolhe as colunas da tabela, que já está inteira no HTML |
| `demonstracoes/assets/css/pagina.css` e `exemplos.css` | A página (cores da MDN) e o que aparece dentro da tela (cores da pessoa) |
| `assets/premium/orcamento.js` e `.css` | Orçamento em etapas, em qualquer página |
| `assets/premium/prova.js` e o fim de `premium.css` | Bloco "Veja com o nome do seu negócio", na página inicial |
| `assets/shared/dom.js`, `letreiro.js` | Montagem de tela sem HTML vindo de texto e letras de monumento. Os eventos ficam em `assets/premium/funcoes.js` (`docs/eventos.md`) |
| `assets/img/objetos/` | Os sete objetos 3D, em cinza. A cor vem do CSS |
| `duvidas/` | Perguntas (no HTML) e o arquivo que abre a do endereço (`/duvidas/#prazo`) |
| `tools/` | `demonstracoes/`, `duvidas/` e `objetos/`: scripts que regravam o que é gerado. Não vão para o site |

Nenhuma biblioteca nova entrou no site. `tools/objetos` usa Three.js só para gerar as imagens.

## O que a pessoa pode mudar, e o limite

Nome (26 letras), ramo (7), cor (8), fundo claro ou escuro, composição do site (Letreiro, Vitrine, Cartaz), imagem da capa,
símbolo junto do nome, partes de cada exemplo e o aparelho (computador ou celular). "Voltar ao começo" desfaz tudo.

- Cor, fundo, composição e capa são só atributos e variáveis no elemento `.ex`: nada é redesenhado.
- Não há envio de imagem nem de logo, de propósito: não existe onde guardar com segurança.
- O nome entra sempre como texto. `h()` nunca interpreta HTML, e o caso DEMO-002 testa isso.
- **O que fica guardado:** as escolhas visuais e o nome, em `sessionStorage` ("mdn-demo"), só naquela aba. Pedidos, horários e
  clientes digitados dentro do exemplo ficam na memória e somem ao recarregar. Nada vai para o endereço nem para fora.
- Os quatro exemplos são **um** negócio: o pedido fechado no catálogo e o horário marcado na agenda aparecem no painel.

## Dados inventados

Tudo em `dados.js`. Preços, pratos, horários, pedidos e pessoas não vêm de cliente nenhum. O painel sorteia valores com uma
semente fixa (`sorteio`), então o mesmo ramo mostra sempre os mesmos números. O ramo Clínica não tem preço e não pede dado de
saúde (DEMO-020). Ao mexer: nada de nome de cliente, depoimento, nota ou resultado de vendas "real".

## Como acrescentar

**Um ramo de negócio** (ex.: academia)

1. `dados.js`: copie um bloco de `RAMOS` e troque os textos. São seis itens no catálogo e um desenho de `FIGURAS` para cada.
2. `assets/premium/pedido.js`: o mesmo id em `NEGOCIOS`, com nome e soluções sugeridas. O orçamento em etapas usa essa lista.
3. `tools/objetos/objetos.src.js`: a forma do objeto e o id em `OBJETOS`. Depois `cd tools/objetos && npm install && npm run build`.
4. `demonstracoes/index.html`: mais um `<label class="opcao opcao--ramo">`.
5. Se ele também entrar nas sugestões, um botão `data-negocio` na página inicial e no catálogo.
6. Rode os testes: DEMO-023 confere se o ramo está completo (e o número de ramos esperado muda lá).

**Uma cor:** um bloco em `CORES` e um `<label class="opcao opcao--cor">`. DEMO-004 exige contraste de 4,5:1 no texto por cima e
nas duas versões de texto.

**Uma composição do site:** um id em `LAYOUTS` (`bancada.js`), um `<label class="opcao opcao--layout">` e as regras
`.ex[data-layout="..."]` em `exemplos.css`. A marcação é a mesma para todas.

**Um exemplo inteiro:** um módulo que exporte `PARTES`, `ROTEIRO` e `montar(ctx)` (o contrato está no topo de `bancada.js`), o id
em `EXEMPLOS` e uma aba. Use só `h()` para montar a tela e `ctx.negocio` para o que os exemplos dividem.

**Mudou `site.js` ou os textos do ramo Salão?** Rode `node tools/demonstracoes/atualizar.mjs`. Ele regrava o exemplo que vem
pronto no HTML; se os dois ficarem diferentes, a página pula ao carregar (DEMO-003 avisa).

**Uma dúvida:** escreva no HTML de `duvidas/index.html`, no formato das outras, e rode `node tools/duvidas/atualizar.mjs`, que
refaz os dados estruturados. DUV-002 confere.

## Orçamento em etapas

Abre a partir de qualquer `<a data-orcamento>`. O endereço do link é a saída sem JavaScript, ou se o módulo falhar: quase sempre
a conversa no WhatsApp, como antes.

| Atributo | Efeito |
| --- | --- |
| `data-orcamento=""` | Abre sem nada marcado |
| `data-orcamento="site"` | Já entra com essa solução (ids de `SOLUCOES`, em `pedido.js`) |
| `data-origem="demonstracao"` | Leva o ramo e as escolhas feitas em Demonstrações |

São cinco etapas (negócio, objetivo, soluções, detalhes e revisão) e nenhuma é obrigatória. As sugestões vêm de `NEGOCIOS` e
`OBJETIVOS`, aparecem como sugestão e podem ser tiradas. Não se pede nome, telefone nem e-mail. A conversa só abre no último
toque, depois de a pessoa conferir e editar o texto. As soluções marcadas são as mesmas da folha de pedido da página.

## Comparador

Landing page, site profissional, catálogo digital e sistema personalizado, por sete critérios: para que serve, com quem combina,
o que costuma ter, o que separar antes, do que depende, projeto real e próximo passo. Os critérios ajudam a escolher; preço e
prazo ficaram fora porque variam com o projeto, e a nota embaixo da tabela diz que não são pacotes fechados.

No celular começa com duas colunas, que é o que se lê bem lado a lado. Sem JavaScript aparece a tabela inteira.

## Dúvidas: de onde vem cada resposta

Só do que o site já afirmava: custos de domínio e hospedagem, preço da placa (R$ 79,90) e recursos do MDN Flow no catálogo;
etapas do trabalho, região atendida e o pedido da Make Express na página inicial. O resto é definição (o que é domínio, por
exemplo). Quando a resposta depende do projeto, o texto diz que depende.

## Quando algo falta

| Situação | O que acontece |
| --- | --- |
| Sem JavaScript, ou `bancada.js` não carregou | Fica o exemplo inicial parado, um aviso e os links de projetos e WhatsApp. Os controles somem |
| Um exemplo não carregou | Aviso com "Tentar de novo"; os outros continuam |
| Sem WebGL | Nada muda: os objetos são imagens. O 3D ao vivo continua só na abertura da página inicial |
| "Reduzir movimento" | Trocas imediatas, sem animação |
| `sessionStorage` bloqueado | Tudo funciona; as escolhas não passam de uma página para outra |
| Firefox | O exemplo reduzido usa `zoom` no lugar de `transform`, que apagava linhas de 1 px |

Pelos recursos de CSS usados (`color-mix`, `:has`, consultas de contêiner e `(width >= ...)`), o desenho completo pede Chrome 111,
Safari 16.4 ou Firefox 121. Versões mais antigas não foram testadas.

## Desenho: o que segurar

- **O nome da pessoa é o monumento.** Na abertura do site, as letras são MDN; aqui, são as do visitante. O letreiro é CSS
  (`.letreiro`, em `premium.css`) e o tamanho sai de `comporLetreiro()`, que escolhe a quebra de linha em que o nome fica maior.
- **Duas linguagens separadas.** Fora da tela vale a MDN (preto, papel, violeta como luz). Dentro, a cor é da pessoa.
- **As composições são diferentes de verdade:** outra fonte, outro alinhamento, outra capa. Se uma nova parecer uma das três com
  outra cor, não vale a pena.
- Os objetos 3D têm a luz e o material das letras MDN (`tools/hero3d`), para tudo parecer do mesmo lugar.
- Gilda Display (Vitrine) e Space Grotesk (Cartaz) só descem quando a composição é escolhida. O site da MDN continua com a
  Bricolage Grotesque. Licenças em `assets/fonts/LICENCAS.md`.
- Tokens novos: nenhum global. As variáveis dos exemplos (`--cor`, `--tinta`, `--fundo`, `--raio`...) vivem no `.ex`.

## O que ficou para depois

| Item | Por quê |
| --- | --- |
| Estudos de caso | Falta saber quais clientes autorizam |
| Prazo, pagamento, garantia e suporte nas dúvidas | A MDN precisa definir a resposta |
| Artigos | Precisam de autor e revisão; não faz sentido publicar texto genérico |
| Agenda de reuniões de verdade | Precisa de uma agenda conectada; a do exemplo é só exemplo |
| Área do cliente | Precisa de login e servidor |
| Calculadora de preço | O site trabalha com valor sob consulta |
| Fornecedor de estatísticas | A camada está pronta (`docs/eventos.md`); ligar é uma decisão da MDN |
