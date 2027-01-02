# Restauração das animações

O que se movia no site, o que se perdeu entre 24/12/2026 e 02/01/2027, por que se perdeu, o que voltou e como foi comprovado.

- Ramo: `restauracao/animacoes`, a partir da `main` em 02/01/2027 (`46b83d2`).
- Inventário de cada animação, com gatilho, condições e teste: [mapa-animacoes.md](mapa-animacoes.md).
- Resultado geral, rota a rota, segurança e decisões pendentes: [relatorio-final-mdn.md](relatorio-final-mdn.md).

## Em resumo

- **Seis animações tinham sumido, em quatro mudanças, todas escritas pelo Claude.** As duas que mais fazem falta, o título do catálogo e os logos
  dos clientes, saíram em 1º/01/2027. As outras saíram na troca do hero, em 24/12, e na unificação do menu.
- **As seis voltaram**, e duas voltaram melhores do que eram: o título da inicial não pisca mais, e os logos têm botão de pausa.
- **O catálogo nunca teve entradas abaixo da abertura**, em versão nenhuma desde 16/12. Agora tem.
- **Um defeito está no ar hoje:** no rodapé, "Salvar na agenda" sobe a cortina de troca de página e ela não sai mais. Corrigido aqui.
- Nenhuma biblioteca nova. Nenhuma origem nova na política de segurança.

## 1. Estado original

Quatorze versões do site, de 05/11/2026 a 02/01/2027, foram servidas lado a lado. Em cada uma, um registrador anotou tudo o que se move ao
abrir e ao descer a página, em 1440 e 390 px, e a abertura foi filmada quadro a quadro. Três versões contam a história:

| Versão | Data | Página inicial | Soluções (catálogo) | Troca de página |
|---|---|---|---|---|
| `b43590e` (PR #15) | 21/12 | Título linha a linha, "sob medida" sublinhado, indicador de rolagem, ilustração que se desenhava, logos andando | Título, marca, texto e botões entravam | Cortina |
| `07e73bd`, **no ar hoje** | 24/12 | Hero em 3D, título parado, logos andando | Igual | Cortina |
| `46b83d2` (PR #26), `main` | 02/01 | Hero em 3D, título parado, **logos parados** | **Título parado** | Cortina em quatro páginas; nas outras quatro, criadas depois, a chegada é um corte seco |

## 2. O que se perdeu, e por quê

| | O que sumiu | Mudança | Causa |
|---|---|---|---|
| 1 | Entrada do título e da frase do **catálogo** | `a84c94e`, 01/01, PR #26 (Claude) | Tirada para adiantar a maior pintura (LCP). O diagnóstico estava errado: quem atrasava era o texto de baixo, que nascia invisível. O título nunca custou nada |
| 2 | **Logos dos clientes** andando, e a resposta ao mouse | `56795f0`, 01/01, PR #24 (Claude) | Movimento sem fim e sem botão de pausa reprova em acessibilidade (WCAG 2.2.2). A saída certa era pôr o botão, não tirar o movimento |
| 3 | Brilho e relevo dos botões de contato | `0a63f60`, 01/01, PR #22 (Claude) | O botão trocou de classe (`button--primary` → `button--action`), e a regra ficou na antiga |
| 4 | Título da **inicial** linha a linha, "sob medida" sublinhado e indicador de rolagem | `a4d5839`, 24/12, PR #16 (Claude) | O hero novo entrou com outra estrutura, e essas três peças não foram levadas |
| 5 | Ilustração, rótulo e mascote do hero antigo | `a4d5839`, 24/12, PR #16 | Substituídos de propósito pelas letras em 3D |

**Por que os testes não avisaram.** Dois deles, PES-004 e VIT-004, *exigiam* o título e os logos parados: foram escritos junto com a mudança e
travavam a perda. Nenhum outro olhava se as coisas entravam. Hoje o [mapa](mapa-animacoes.md) lista cada animação com o teste dela.

### Defeitos que já existiam

| Defeito | Desde | Conserto |
|---|---|---|
| A abertura do catálogo acontecia **atrás da cortina**: quem vinha da inicial encontrava tudo parado | 16/12 | A abertura espera a cortina passar (`--t0`) |
| O catálogo não tinha entrada nenhuma abaixo da abertura, só os títulos | Sempre | Linhas, cartões, placas e formulário entram ao chegar à tela |
| Orçamento, Olinda e Recife, Privacidade e 404 cortavam seco, sem cortina e sem abertura | Desde que existem | Todas têm a abertura, e as três primeiras, a mesma troca de página das outras. A 404 não carrega script: quem sai dela vê a transição do navegador |
| "Salvar na agenda" (arquivo `.vcf`) sobe a cortina, e ela não sai | `859006e`, 24/12, **no ar** | A cortina só vale para link de página; e, se a página não troca, a tela volta em 12 s |
| No título antigo da inicial, as linhas apareciam, sumiam e só então entravam | 21/12 ou antes | As linhas já vêm separadas no HTML, e a entrada é CSS: nada pisca |

### O que não voltou, de propósito

- **Fibras luminosas:** retiradas a pedido do dono no PR #15.
- **Ilustração do hero antigo:** ocupava o lugar que hoje é das letras em 3D. Voltar com ela desfaria o hero atual.

## 3. O que mudou

**Restauradas** (o comportamento de antes): título e frase do catálogo; logos dos clientes e a resposta deles ao mouse; brilho dos botões de
contato; título da inicial linha a linha; "sob medida"; indicador de rolagem.

**Reconstruídas** (existiam, com defeito, e foram refeitas):

- *Troca de página.* Antes: cobre a tela, espera, navega, abre. Agora o clique acende um fio de luz e a navegação sai na mesma hora; com a
  página pronta, a cortina passa uma vez só. Nos navegadores sem transição entre páginas, continua como era. Vale em todas as páginas do site.
- *Entradas por rolagem.* Só a inicial tinha. Agora valem em todas as páginas, com um atributo no HTML (`data-reveal`) e um arquivo.
- *Luz que segue o mouse.* Eram dois códigos; é um, e chegou aos cartões do catálogo.

**Novas:**

- *Catálogo:* linhas de solução com traço de luz, cartões que se descobrem com o celular pousando depois, placas dadas como cartas, preço que
  sobe, soluções que acendem em sequência em "Qual é o seu negócio?", cena da abertura que acompanha o mouse, aviso de chegada nos atalhos.
- *Páginas de apoio:* título que acende da esquerda para a direita e blocos em ordem.
- *Resposta:* seta e ícone dos botões, sublinhado dos links do rodapé, respostas que deslizam.

### Quatro cuidados que nasceram dos testes

- **Quem desce correndo não espera.** Num arrasto forte, mais de 70% dos quadros mostravam blocos apagados. Depois de uma tela inteira acima de 2 px
  por milissegundo, tudo já chega no lugar; ao desacelerar, as entradas voltam.
- **Nada anda entre apertar e soltar.** Um bloco subindo saía de baixo do ponteiro, e o clique se perdia. Enquanto o botão está apertado, a
  entrada espera.
- **A cortina não para no meio.** Ao receber a página nova, o navegador congela a antiga até pintar a outra. A primeira versão da cortina
  começava no clique e ficava parada com 3% a 22% da altura, de 0,2 a 1,1 s. Por isso ela só passa com a página pronta.
- **Quem anda de Tab em Tab não vê piscar.** O bloco aparecia com o foco, sumia e entrava de novo. Agora o foco do teclado o põe inteiro no
  lugar.

Um defeito das entradas novas também só apareceu nos testes: na carga, os blocos abaixo da dobra levavam 0,8 s indo de visível a escondido. Agora
já nascem escondidos (ANI-001).

## 4. Arquivos envolvidos

| Arquivo | Papel |
|---|---|
| `assets/shared/movimento.css` (novo) | Troca de página, abertura, entradas e resposta de todas as páginas |
| `assets/shared/tokens.css` | Duração, curva, intervalo e distância. Menores no celular; zero com "reduzir movimento" |
| `js/main.js` | Parte 4: quando cada bloco entra. Parte 7: troca de página |
| `assets/premium/premium.js`, `funcoes.js`, `pedido.js` | Luz e cena que seguem o mouse; faixa de logos e pausa; sequência do pedido |
| `tools/partes/partes.mjs` | Script da chegada e cortina, gerados iguais em todas as páginas com script |
| `catalogo/`, `index.html`, páginas de apoio | Atributos no HTML e o que cada página tem de próprio |
| `css/base.css`, `css/motion.css`, `css/sections/`, `assets/premium/premium.css`, `js/motion/core.js` | Saiu daqui o que passou a ser comum |
| `tests/e2e/25-animacoes.spec.mjs`, `tests/evidencias.mjs` (novos) | Testes ANI-001 a ANI-029 e as tiras de antes e depois |

## 5. Bibliotecas

Pesos medidos nos pacotes do npm em 02/01/2027, comprimidos (gzip). **Nenhuma foi adicionada.**

| Biblioteca | Versão (data) | Licença | Peso | Decisão |
|---|---|---|---|---|
| GSAP, com SplitText, DrawSVG e Flip | 3.15.1 (04/11/2026) | Própria, sem custo | 27,7 KB + 15,5 sob demanda | **Fica.** Já é a mais nova. Faz o que CSS não faz: dividir texto em linhas, traçar desenhos, levar um elemento de um lugar a outro |
| SplitText | Com o GSAP | A mesma | 3,6 KB | **Fica** nos títulos de seção. Não voltou ao título da inicial: separar as linhas por script é o que o fazia piscar |
| Lenis | 1.3.31; há a 1.3.32 (18/12/2026) | MIT | 6,3 KB | **Fica na 1.3.31.** A nova só acrescenta rolagem suave pelas teclas, e o teclado deve continuar como o sistema manda |
| Three.js | 0.187 no hero; há a 0.188 (21/12/2026) | MIT | 145,4 KB, só na inicial, depois da carga e com placa de vídeo | **Fica** onde está. Não entra em outra página |
| CSS moderno (View Transitions, `::details-content`, `animation-timeline`) | Navegador | Não se aplica | 0 | **Usado** na troca de página, nas respostas e na linha de leitura. Onde falta, o site funciona sem o efeito |
| Motion | 15.1.0 (31/12/2026) | MIT | 70,1 KB | Rejeitada. Faz o mesmo que o GSAP já faz aqui; seriam duas bibliotecas disputando os mesmos elementos |
| React Three Fiber | 9.8.2 (14/10/2026) | MIT | Exige React 19 | Rejeitada. O site não usa React, e o hero já conversa direto com o Three.js |
| Lottie (`lottie-web`) | 5.13.0 (21/05/2025) | MIT | 45,3 KB, sem contar os arquivos | Rejeitada. Serve para animação pronta do After Effects, que a MDN não tem. Sem versão nova há um ano e meio |
| Lottie (`dotlottie-web`) | 0.86.0 (28/12/2026) | MIT | 32,2 KB + 479,6 de WebAssembly | Rejeitada pelo mesmo motivo, e pelo peso |
| Rive | 2.61.0 (17/12/2026) | MIT | 155,8 KB + 991,4 de WebAssembly | Rejeitada. Mais de 1 MB, e pediria afrouxar a política de segurança para aceitar WebAssembly |
| Anime.js | 5.1.0 (16/12/2026) | MIT | 44,5 KB | Rejeitada. Sobrepõe o GSAP |
| SplitType | 0.3.4 (22/10/2023) | ISC | 4,4 KB | Rejeitada. Parada desde 2023; o SplitText já está aqui |

Os arquivos de `assets/vendor/` são idênticos, byte a byte, aos publicados no npm.

## 6. Compatibilidade

Versões mínimas segundo os dados da MDN (`browser-compat-data` 8.1.14). Atuais em 02/01/2027: Chrome e Edge 159, Firefox 162, Safari 27.3.

| Efeito | Chrome, Edge | Firefox | Safari, iPhone | Sem suporte |
|---|---|---|---|---|
| Entradas e abertura | 88 | 78 | 14 | Conteúdo à vista, sem entrada |
| Deslocamento junto da entrada (`translate`) | 104 | 72 | 14.1 | Blocos usam `transform`; linhas e cartões só aparecem |
| Troca de página do navegador | 126 | 162 | 18.2 | Cortina que cobre, troca e abre |
| Voltar faz a cortina descer | 126 | 162 | 26.2 | Sobe também na volta |
| Resposta que desliza | 131 | Não tem | Não tem | Abre direto |
| Linha de leitura da inicial | 115 | 159 | 26 | Sem a linha |
| Título que acende (máscara) | 120 | 53 | 15.4 | Título aceso |

**Como foi verificado.** A suíte roda no GitHub com Chromium 160, Firefox 162 e WebKit 27.2, o motor do Safari: abertura, ida e volta entre
páginas (a transição animou, e no sentido certo), descida de seis páginas no celular, cliques em cena que entra ou sai. O caminho dos navegadores antigos é testado no Chromium com a
transição nativa desligada (MOT-009, ANI-012).

**O que não foi feito:** nenhum teste em iPhone, iPad ou Mac físico. WebKit automatizado no Linux não é o Safari do iPhone: toque real, modo de
pouca energia e a barra que encolhe ficam para uma conferência na mão.

## 7. Desempenho

Tudo medido em laboratório: máquina de dois núcleos, sem placa de vídeo, e com o processador 4× mais lento onde indicado.

**Maior pintura (LCP), em ms.** 4G lento, processador/4. `main` → agora:

| Página | 390 px | 1440 px |
|---|---|---|
| Inicial | 940 → 988 | 1264 → 1232 |
| Soluções | 1180 → 1244 | 1196 → 1300 |
| Demonstrações | 1156 → 1136 | 1272 → 1284 |
| Dúvidas | 700 → 708 | 664 → 716 |
| Orçamento | 756 → 772 | 776 → 780 |
| Olinda e Recife | 804 → 864 | 880 → 908 |
| Privacidade | 744 → 784 | 756 → 868 |

São 35 ms a mais, em média, nas 14 medidas; repetidas com o código final, 45. A maior pintura agora coincide com a primeira em todas as páginas.
A regra que garante isso: o maior texto da primeira tela nunca começa invisível.

**Lighthouse no GitHub** (uma medição, sem compressão, celular / computador). `main` → agora: inicial 98/100 → 97/100; Soluções 98/100 → 98/100;
Demonstrações 97/100 → 96/100; Dúvidas 99/100 → 99/100; Orçamento, Olinda e Recife e Privacidade 100/100 nas duas. Acessibilidade, boas práticas
e SEO: 100 em todas. A nota do celular oscila: nas três rodadas anteriores do mesmo dia, com o código ainda mudando, a inicial tirou 91, 97 e 94, e
Demonstrações, 94, 95 e 95. Medido direto, nove vezes cada, com o processador/4, o bloqueio na carga foi de 243 → 208 ms na inicial, 134 → 144 em
Demonstrações e 109 → 171 em Soluções.

**Peso da página, comprimida:** inicial 383 → 389 KB, Soluções 222 → 232, Demonstrações 285 → 294. Nenhuma imagem nova.

**Descida da página.** O catálogo não tinha entradas; agora 46 blocos entram, e isso custa. Linha principal ocupada, por
segundo de descida contínua, processador/4:

| | `main` | Agora |
|---|---|---|
| Celular, 1400 px/s | 822 ms | 917 ms |
| Celular, 3000 px/s | 947 ms | 931 ms |
| Computador, 1400 px/s | 823 ms | 796 ms, com mais tarefas acima de 50 ms (3 → 17, a pior de 81 ms) |
| Computador, processador normal | 309 ms | 403 ms, nenhuma acima de 50 ms |

O que mais baixou esse custo foi animar menos coisas ao mesmo tempo, não ajustar durações: na descida do celular, o recálculo de estilo caiu de
1212 para 940 ms só com isso. A fila ficou onde a ordem diz algo (linhas, cartões, placas), e o resto entra como bloco. No celular saem o
traço, o carimbo do ícone e a fila da lista.

**Troca de página.** Do clique ao fim, processador normal: da inicial a Soluções, 2099 → 1675 ms; de Soluções a Dúvidas, 1755 → 1488. Com o
processador/4 no celular, empata.

**Memória.** Depois de 14 idas e voltas pela página inteira: catálogo 2,40 MB (`main` 2,39), inicial 2,90 (2,89), com o mesmo número de nós e de
ouvintes do começo. Dez trocas de página: estável em 2 MB. Parada, a página não trabalha (ANI-008).

**Salto de layout (CLS):** igual ao da `main` em todas. No Lighthouse, 0, e 0,009 na inicial no computador.

<details>
<summary>Como medir de novo</summary>

- Notas: `npm run lighthouse`, em `tests/`.
- Tiras de antes e depois: sirva cada versão numa porta (`PORT=4313 node server.mjs`) e rode
  `node evidencias.mjs "Antes=http://127.0.0.1:4313" "Agora=http://127.0.0.1:4311"`.
- Descida: nas ferramentas do Chrome, *Performance*, processador em 4×, role a página inteira. Compare *Recalculate style* e as tarefas longas
  com a `main` na mesma máquina. Número solto não diz nada: a mesma página varia 30% de uma medida para outra.

</details>

## 8. Acessibilidade

- **Reduzir movimento:** nada se move e nada falta. Vale também quando a opção é ligada com a página aberta (ANI-022).
- **Pausa:** tudo o que anda sem fim tem botão de 44 px e para fora da tela: anel, esferas e faixa do catálogo; logos da inicial.
- **Teclado:** de Tab em Tab pelas páginas, nenhum bloco fica apagado com o foco dentro (ANI-029). A rolagem pelas teclas continua a do navegador.
- **Leitor de tela:** os títulos divididos em palavras têm a frase inteira num texto só; as cópias dos logos ficam fora da leitura.
- **Sem JavaScript, ou com um script que não chega:** todo o conteúdo fica à vista (ANI-020, ANI-021).
- Verificação automática (axe-core, WCAG 2.2 AA): sem violações nas páginas e nos estados testados. Leitor de tela de verdade não foi usado.

## 9. Testes

| O que precisava ser provado | Testes |
|---|---|
| Os elementos ligam e aparecem | ANI-001, 002, 003; COMP-108, 118, 128 |
| Os títulos são revelados | ANI-004, 010, 018; MOT-007 |
| Os cartões entram direito | ANI-006 |
| As animações de rolagem funcionam | ANI-005, 027; GES-001 a 006 |
| Só trabalham quando precisam | ANI-007, 008; VIT-002 |
| O catálogo tem entrada | ANI-004, 010 |
| Filtros continuam funcionando | ANI-014, 015; PED-002 |
| A navegação não perde eventos | ANI-011, 013, 014, 028; COMP-106, 116, 126 |
| O conteúdo aparece se um script falhar | ANI-020, 021 |
| Reduzir movimento e teclado funcionam | ANI-022, 029; MOT-003; VIT-003 |
| Não há erro ao iniciar | ANI-002, 003, 014, 021; COMP-107, 117, 127 |
| Nada se repete sem controle | ANI-009 |
| As bibliotecas não brigam | ANI-023 |
| Nada fica preso | ANI-002, 003, 013, 022 |
| Detalhes: pausa, luz, botões, medidas | ANI-016, 017, 019, 024, 025, 026 |

**Os testes novos reprovam o site antigo.** Dos que existiam naquele momento, 15 foram rodados contra a `main` de 02/01: os 15 falharam. Os
quatro cuidados da parte 3 também foram vistos falhando antes de cada conserto.

**Resultado no GitHub:** 871 casos nos três navegadores. 14 são leituras do site publicado e rodam num trabalho à parte. O resultado da última
rodada está no pull request.

**Mouse e toque de verdade em cada controle visível,** em toda altura da página: ver [relatorio-final-mdn.md](relatorio-final-mdn.md#rota-a-rota).

Nove testes antigos mudaram, e nenhum passou a cobrar menos do que o motivo dele:

- PES-004 e VIT-004 exigiam a página parada. Cobram o motivo: maior pintura junto da primeira, e nada andando sem botão de pausa.
- RED-019 e VIT-001 contam só o que não tem fim, porque o anel agora também tem uma entrada.
- CAT-010 e CAT-011 medem o lugar do bloco no papel, sem o deslocamento da entrada.
- MOT-009 mede a cortina no navegador sem transição própria. PRI-001 espera a página nova carregar, e PRE-001, as linhas entrarem.

## 10. Evidências

Mesmos instantes, uma linha por versão. Geradas por `tests/evidencias.mjs`.

**Catálogo, abertura.** Em 24/12 o título entrava; na `main` já nasce pronto; agora entra palavra por palavra.

![Abertura do catálogo no computador, em três versões](evidencias-animacoes/catalogo-abertura-computador.jpg)
![Abertura do catálogo no celular, em três versões](evidencias-animacoes/catalogo-abertura-celular.jpg)

**Catálogo, seções e cartões.**

![Linhas de solução entrando](evidencias-animacoes/catalogo-solucoes-computador.jpg)
![Cartões de projeto no computador](evidencias-animacoes/catalogo-projetos-computador.jpg)
![Cartões de projeto no celular](evidencias-animacoes/catalogo-projetos-celular.jpg)
![Placas NFC](evidencias-animacoes/catalogo-placas-computador.jpg)
![Cartão com o mouse em cima](evidencias-animacoes/cartao-com-mouse.jpg)

**Navegação.** Da inicial a Soluções, e entre páginas de apoio.

![Troca da inicial para Soluções](evidencias-animacoes/navegacao-inicial-para-solucoes.jpg)
![Troca para uma página de apoio](evidencias-animacoes/navegacao-para-pagina-de-apoio.jpg)
![Menu do celular, igual nas três](evidencias-animacoes/menu-celular.jpg)

**Página inicial.** Em 21/12 o título aparecia inteiro, sumia e então entrava.

![Abertura da inicial no computador](evidencias-animacoes/inicial-abertura-computador.jpg)
![Abertura da inicial no celular](evidencias-animacoes/inicial-abertura-celular.jpg)
![Logos dos clientes em quatro instantes](evidencias-animacoes/inicial-clientes.jpg)

**Rodapé.**

![Rodapé entrando em fila](evidencias-animacoes/rodape-computador.jpg)

## 11. Pendências

- **Conferir num iPhone e num Android de verdade,** de preferência um modelo simples: abertura do catálogo, troca de página, descida rápida e
  menu. É o que o laboratório não responde.
- **Espera na troca de página.** O fio de luz cobre, mas o navegador ainda leva de 0,2 a 1 s para montar a página nova. Dá para adiantar quando o
  ponteiro chega perto do link (*speculation rules*): no Chrome a página fica pronta antes do clique (*prerender*), e quase toda a espera some; no
  Safari 27.3 só o arquivo é buscado antes (*prefetch*). Não foi feito porque carrega páginas que talvez ninguém abra, roda o script delas antes da
  visita e pede uma linha nova na política de segurança: é decisão, não detalhe.
- **Botão flutuante sobre o "+" do catálogo.** Com o teclado, num monitor de 900 px de altura, o "Rolagem automática" cobre o meio do "+" quando o
  foco para no pé da tela. Já era assim; o botão continua funcionando e em parte visível.
- **Demonstrações está perto do limite** da meta de 95 no celular (97 → 96 no GitHub, onde o servidor não comprime). Com compressão, como na
  Vercel, a primeira pintura empata: 1232 ms na `main`, 1220 agora, em nove medições.
- **Um teste oscila numa máquina cheia:** VIT-010 (alto contraste) falhou 1 vez em 12 também na `main`. Não falhou nas cinco rodadas do GitHub
  conferidas, e cliques no mesmo botão, com o processador 6× mais lento, chegaram todos.
