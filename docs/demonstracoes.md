# Demonstrações, orçamento em etapas, comparador e dúvidas

Como as páginas `/demonstracoes/` e `/duvidas/` funcionam, como acrescentar coisas nelas e o que não mudar sem pensar.

## O papel de cada página

| Página | Responde a | Leva para |
| --- | --- | --- |
| `/` | Quem é a MDN e o que ela já fez | Projetos, serviços, demonstrações, contato |
| `/catalogo/` | O que a MDN oferece, solução por solução | Pedido, placa NFC, MDN Flow, formulário |
| `/demonstracoes/` | Como ficaria **para o meu negócio** | Orçamento, com as escolhas já escritas |
| `/duvidas/` | O que preciso saber antes de falar com alguém | Demonstração, projeto ou orçamento |
| `/orcamento/` | Quero pedir agora | A mensagem pronta no WhatsApp |

Os projetos são trabalhos reais. As demonstrações são exemplos inventados, e a página diz isso na abertura, no endereço
(`.exemplo`, que não existe na internet), no rodapé do exemplo e na nota embaixo dele.

```
Menu (igual em todas) ── Soluções (catálogo) · Projetos · Demonstrações · Sobre · Dúvidas · [Pedir orçamento]
Início ─┬─ Testar um exemplo (abertura) ──► Demonstrações
        ├─ Veja com o nome do seu negócio ──► Demonstrações
        └─ Como funciona (rodapé)
Catálogo ── Demonstrações ─┬─ Site · Catálogo · Agenda · Painel  (/demonstracoes/#agenda abre direto)
                           ├─ Compartilhar ──► link com a ideia (/demonstracoes/#ideia=...) ──► outra pessoa continua o pedido
                           ├─ Comparador (#comparar)
                           └─ O teste ao lado de um projeto real (#projeto-real)
Dúvidas (menu, rodapé e perto de preço, domínio e contato; cada resposta leva a um exemplo, projeto ou orçamento)
Orçamento ── /orcamento/ · /orcamento/#catalogo · /orcamento/#pet,site ──► as cinco etapas, abertas
```

"Como funciona" deixou o menu do topo da página inicial para dar lugar a Demonstrações. A seção continua na página e no rodapé. O menu
é um só e sai de `tools/partes/dados.mjs`.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `demonstracoes/index.html` | A página. Traz o exemplo inicial pronto entre `<!--EXEMPLO-->` e `<!--/EXEMPLO-->` |
| `demonstracoes/assets/js/bancada.js` | Guarda as escolhas, liga os controles, recebe o link e troca o exemplo |
| `demonstracoes/assets/js/ideia.js` | O que vale em cada escolha e o link: `validar()`, `escrever()` e `ler()` |
| `demonstracoes/assets/js/visual.js` | As contas de cor e contraste, as letras e o que vai para o elemento `.ex` |
| `demonstracoes/assets/js/site.js`, `catalogo.js`, `agenda.js`, `painel.js` | Um exemplo por arquivo. Só o do site vem com a página; os outros são baixados quando a pessoa chega perto da aba |
| `demonstracoes/assets/js/dados.js` | Todos os dados inventados: cores, ramos, produtos, horários, pessoas e desenhos |
| `demonstracoes/assets/js/partilha.js`, `qr.js` | Janela de compartilhar e o QR Code do link. Baixados no uso |
| `demonstracoes/assets/js/apresentar.js` | O exemplo na tela inteira, com um celular ao lado. Baixado no uso |
| `demonstracoes/assets/js/logo.js` | Abre, confere e diminui o logo, tudo no navegador. Baixado no uso |
| `demonstracoes/assets/js/real.js` | O teste por cima da captura de um projeto real. Baixado quando a seção se aproxima |
| `demonstracoes/assets/js/guia.js` | Os 4 passos para quem chega pela primeira vez. Baixado no uso |
| `demonstracoes/assets/js/espelho.js` | Cópia parada do exemplo, usada na prévia do link, no celular da apresentação e na comparação |
| `demonstracoes/assets/js/comparador.js` | Escolhe as colunas da tabela, que já está inteira no HTML |
| `demonstracoes/assets/css/pagina.css`, `exemplos.css`, `janelas.css` | A página (cores da MDN), o que aparece dentro da tela (cores da pessoa) e as janelas, que descem no uso |
| `assets/premium/orcamento.js` e `.css` | Orçamento em etapas, em qualquer página |
| `orcamento/` | A página que abre as etapas sozinha e o que fica atrás delas (e para quem está sem JavaScript) |
| `assets/premium/prova.js` e o fim de `premium.css` | Bloco "Veja com o nome do seu negócio", na página inicial |
| `assets/shared/dom.js`, `letreiro.js` | Montagem de tela sem HTML vindo de texto e letras de monumento. Os eventos ficam em `assets/premium/funcoes.js` (`docs/eventos.md`) |
| `assets/img/objetos/` | Os sete objetos 3D, em cinza. A cor vem do CSS |
| `duvidas/` | Perguntas (no HTML) e o arquivo que abre a do endereço (`/duvidas/#prazo`) |
| `tools/` | `demonstracoes/`, `duvidas/` e `objetos/`: scripts que regravam o que é gerado. Não vão para o site |

Nenhuma biblioteca nova entrou no site: o QR Code e as contas de cor são daqui. `tools/objetos` usa Three.js só para gerar as
imagens.

## O que a pessoa pode mudar, e o limite

Nome (26 letras), ramo (7), cor (8 prontas ou qualquer código), fundo claro, colorido ou escuro, composição do site (Letreiro,
Vitrine, Cartaz), imagem da capa, letra dos títulos (3), cantos (3), marca no topo (nome, símbolo ou logo), partes de cada exemplo e
o aparelho (computador ou celular). "Voltar ao começo" limpa tudo, inclusive o logo e o link do endereço, e pode ser desfeito.

- Cor, fundo, letra, cantos, composição e capa são só atributos e variáveis no elemento `.ex`: nada é redesenhado.
- Letra e cantos começam com os da composição e mudam com ela. Só viram escolha quando a pessoa troca (`DA_COMPOSICAO`).
- O nome entra sempre como texto. `h()` nunca interpreta HTML, e o caso DEMO-002 testa isso.
- **O que fica guardado**, em `sessionStorage`, só naquela aba: as escolhas visuais e o nome ("mdn-demo"), o logo já diminuído
  ("mdn-demo-logo") e, quando a pessoa abre o link de outra, a ideia que ela já tinha ("mdn-demo-minha"). Pedidos, horários e
  clientes digitados dentro do exemplo ficam na memória e somem ao recarregar. Nada é enviado.
- Os quatro exemplos são **um** negócio: o pedido fechado no catálogo e o horário marcado na agenda aparecem no painel.

## Contraste conferido

A pessoa escolhe uma cor e o exemplo continua legível: `visual.js` faz as contas do CSS (`color-mix` em OKLab) e as da WCAG e só
entrega pares com pelo menos 4,5:1.

- **Botões:** texto branco se der leitura; se faltar pouco, o fundo do botão escurece um tom; com cor clara, o texto fica escuro.
- **Links e destaques:** a cor escurece (ou clareia, no fundo escuro) aos poucos até passar.
- **Botão quase da cor do fundo:** ganha contorno.

O painel mostra os três pares com a razão medida e diz o que foi ajustado. A cor escolhida nunca é trocada, só o tom em que ela
aparece no texto e no botão. As oito cores prontas têm os tons escritos à mão em `dados.js`. PER-001 passa 24.576 combinações pela
conta e PER-002 lê as cores pintadas na tela.

## Compartilhar por link

"Compartilhar" escreve as escolhas no próprio endereço, depois do `#`. Essa parte não é mandada ao servidor, então não existe onde
as ideias fiquem guardadas: quem tem o link tem a ideia, e quem perde o link perde a ideia.

```
/demonstracoes/#ideia=1&n=Patas&r=pet&f=tom&l=vitrine&c=0a8f6a&s=site,agenda&q=horarios
```

| Letra | O que é | Letra | O que é |
| --- | --- | --- | --- |
| `ideia` | versão do formato | `m` | marca (nome ou símbolo) |
| `n` | nome do negócio, só se a pessoa marcar | `c` | cor pronta ou código |
| `r` | ramo | `x` | partes desligadas |
| `e` | exemplo aberto | `s` | soluções marcadas no orçamento |
| `f` | fundo | `q` | objetivos marcados |
| `l`, `i` | composição e imagem da capa | `h` | como atende hoje |
| `t`, `b` | letra e cantos | `p` | prazo |

- **Vai:** escolhas visuais e os ids do que já foi marcado no orçamento. **Não vai:** logo, pedidos, horários, clientes, data e texto
  livre. A janela mostra as duas listas antes de a pessoa copiar.
- **O nome** só entra com a caixa marcada. Ao ler e ao escrever, `nomeDeLink()` recusa o que parece telefone, e-mail, endereço ou
  código. Assim um link não serve para pôr um recado de golpe dentro do site da MDN.
- **Nenhum link é de confiança.** `ler()` só aceita valores que estão nas listas de `ideia.js`; o resto vira o padrão e a página
  avisa. Links cortados, grandes demais ou de outra versão mostram "Este link não abriu a ideia", e o que já estava na tela continua.
- **Quem abre** vê a faixa "Você recebeu uma ideia". Se já tinha uma ideia nesta aba, ela fica guardada com o logo dela
  (`mdn-demo-minha`), e "Voltar à minha" a traz. A faixa continua até a pessoa escolher, mesmo que ela saia e volte pelo menu, e um
  segundo link não toma o lugar da ideia guardada.
- **"Voltar ao começo"** limpa as duas, a da tela e a guardada, e "Desfazer" devolve as duas.
- **O endereço** guarda o link até a primeira mudança. Depois ele some do endereço e a faixa avisa que para mostrar o novo é
  preciso gerar outro. Links antigos nunca mudam. O endereço e a tela não mostram ideias diferentes, nem com voltar e avançar do
  navegador.
- **O pedido continua:** com algo já marcado, o botão vira "Continuar o pedido" e o orçamento abre na etapa seguinte à última
  respondida. A mensagem do WhatsApp leva a linha "Para abrir igual", com um link sem o nome.

**Antes de mudar um valor padrão** (cor de um ramo, composição inicial, partes ligadas), suba `VERSAO` em `ideia.js`: o link só
escreve o que é diferente do padrão, e um link antigo abriria com outra cara. Acrescentar opções não pede versão nova.

A prévia do link no WhatsApp é sempre a imagem geral da MDN: o WhatsApp não vê o que vem depois do `#`.

## Logo, só no navegador

`logo.js` aceita PNG, JPG e WebP de até 5 MB. Confere o tipo pelos primeiros bytes (não pela extensão), recusa SVG, que pode levar
código, e imagens acima de 40 megapixels, que travariam a aba. Depois corta a margem vazia, diminui e redesenha: a imagem que fica
não tem mais os dados que a câmera grava (local, aparelho, data).

Ele fica só na aba e não vai no link nem no orçamento, que diz "com o logo do negócio (mando na conversa)". Se o logo some no fundo
escolhido, ganha uma placa clara ou escura; a amostra do painel usa esse mesmo fundo. "Usar a cor dele" aplica a cor dominante ao
exemplo.

## Apresentar, comparar e os 4 passos

- **Apresentar** move a barra e a tela da bancada para um `<dialog>` de tela inteira. São os mesmos elementos: abas, pedido e rolagem
  continuam. A partir de 80em, um celular ao lado mostra a mesma página e acompanha a rolagem.
- **O teste ao lado de um projeto real** mostra a pessoa a diferença entre exemplo e projeto. `DO_RAMO`, em `real.js`, liga cada ramo a
  um projeto publicado; `PARECIDO` cobre os ramos sem projeto, e a nota embaixo do quadro diz que é de outro ramo. As capturas são as
  da página inicial.
- **Os 4 passos** só abrem quando a pessoa toca no convite. Não travam a página, e quem chega por um link não vê o convite.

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

**Uma cor pronta:** um bloco em `CORES` e um `<label class="opcao opcao--cor">`. DEMO-004 exige contraste de 4,5:1 no texto por cima
e nas duas versões de texto.

**Uma composição do site:** o id em `CAMPOS.layout` (`ideia.js`), a letra e os cantos dela em `DA_COMPOSICAO` (`visual.js`), um
`<label class="opcao opcao--layout">` e as regras `.ex[data-layout="..."]` em `exemplos.css`. A marcação é a mesma para todas.

**Uma letra ou um tipo de canto:** o id em `CAMPOS` (`ideia.js`), a regra `.ex[data-letra="..."]` ou `.ex[data-cantos="..."]` em
`exemplos.css`, a opção no HTML e, para letra, a medida em `LETRAS` (`visual.js`), que o letreiro usa.

**Um projeto real na comparação:** um item em `.feitos`, no HTML, com `data-projeto`, e o ramo em `DO_RAMO` (`real.js`). As capturas
ficam em `assets/projects/`, nos mesmos tamanhos dos outros projetos.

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
| `data-origem="demonstracao"` | Leva o ramo, as escolhas feitas em Demonstrações, o link que abre igual e o que veio marcado num link |
| `data-retomar` | Abre na etapa seguinte à última respondida. Quem liga e desliga é `bancada.js` |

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
| Um exemplo, a janela de compartilhar ou a apresentação não carregou | Aviso com "Tentar de novo"; o resto continua |
| Link de ideia cortado, de outra versão ou mexido | Faixa explicando; a página abre com o que deu para ler, ou no começo |
| Imagem de logo que não serve | O motivo aparece embaixo do botão; o exemplo não muda |
| Navegador não deixa copiar | O texto do botão muda e o campo do link fica selecionado para copiar à mão |
| Sem WebGL | Nada muda: os objetos são imagens. O 3D ao vivo continua só na abertura da página inicial |
| "Reduzir movimento" | Trocas imediatas, sem animação |
| `sessionStorage` bloqueado | Tudo funciona, inclusive abrir e compartilhar links; as escolhas não passam de uma página para outra |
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
- Gilda Display (Vitrine e letra Clássica) só desce quando a pessoa abre as opções de letra ou escolhe a composição. O site da MDN
  continua com a Bricolage Grotesque. Licenças em `assets/fonts/LICENCAS.md`.
- Violeta é só para ação de conversão (orçamento). Compartilhar e Apresentar são brancos, com contorno.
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
