# Mapa das animações

Tudo o que se move no site, por página e componente. Serve para três coisas: saber onde mexer, saber o que testar depois de mexer e perceber quando algo some.

Como era e o que foi recuperado está em [restauracao-animacoes.md](restauracao-animacoes.md).

## Como o movimento é organizado

| Camada | Onde fica | O que é dela |
|---|---|---|
| Medidas | `assets/shared/tokens.css` (`--mdn-dur-*`, `--mdn-ease-*`, `--mdn-stagger`, `--mdn-rise`) | Duração, curva, intervalo e distância. No celular são menores; com "reduzir movimento", zero |
| Comum a todas as páginas | `assets/shared/movimento.css` | Troca de página, abertura, entradas por rolagem, resposta de botões e links, luz dos cartões |
| Quem decide a hora | `js/main.js` | Parte 4: entradas por rolagem. Parte 7: troca de página |
| Com GSAP e Lenis | `assets/premium/premium.js` | Rolagem suave, âncoras, cursor, botões magnéticos, luz, títulos por linha |
| Sob demanda | `assets/premium/funcoes.js` | Baixa cada módulo quando alguém chega perto: visor, pedido, orçamento, placa, caixa, prévias, profundidade |
| Só da página inicial | `js/motion/` e `css/scenes/` | Hero 3D e cenas fixas conduzidas pela rolagem |
| Só do catálogo | `catalogo/assets/css/catalogo.css`, parte 6 | Cena da abertura e o detalhe de cada bloco |

**Para animar algo novo** não é preciso escrever animação. Basta marcar no HTML:

| No HTML | Efeito |
|---|---|
| `data-enter` (na primeira tela) | Entra ao abrir a página. Valores: vazio (sobe), `texto` (já nasce legível), `titulo` (acende da esquerda para a direita), `marca` (cresce), `itens` (os filhos, em fila). `style="--d: 3"` é a ordem |
| `data-reveal` (abaixo da dobra) | Entra quando chega à tela. Valores: `up`, `left`, `right`, `zoom`, `linha`, `cartao`, `titulo`, `itens` |
| `data-reveal-filhos="linha"` numa lista | O mesmo que escrever `data-reveal="linha"` em cada filho |
| `data-descobre` numa imagem dentro de um `cartao` | A imagem se descobre de cima para baixo |
| `<span class="sobe"><span>palavra</span></span>` com `--i` | Palavra ou linha que sobe por trás da linha de base |
| `data-spotlight="luz"` num cartão | Luz que segue o mouse |

**Duas regras que não se quebram.** O maior texto da primeira tela nunca começa com `opacity: 0` (atrasa o LCP; use `texto` ou `titulo`). E nada que anda sozinho sem fim fica sem botão de pausa (WCAG 2.2.2).

**E uma de medida.** Cada coisa que entra pesa na descida inteira, não só no instante em que aparece. Anime o bloco; deixe a fila para onde a ordem diz alguma coisa. Como medir está em [restauracao-animacoes.md](restauracao-animacoes.md#7-desempenho).

**Limpeza.** O observador das entradas se desliga quando a última entra. Os títulos por linha desligam o próprio observador e, no fim, o ouvinte de rolagem. As cenas da inicial têm `destroy()`, que solta o 3D. O que anda sem fim para fora da tela. Voltar pelo histórico (bfcache) tira a cortina.

Nas tabelas, **Calmo** é o comportamento com "reduzir movimento" ligado no sistema.

## Todas as páginas

| ID | Componente | Começa quando | Biblioteca | O que faz | Depende de | Condições | Celular | Calmo | Teste |
|---|---|---|---|---|---|---|---|---|---|
| TRO-1 | Cortina, com transição do navegador | A página seguinte fica pronta, depois de um clique em link do site; voltar e avançar | CSS View Transitions | Passa de baixo para cima uma vez só, e a página nova aparece atrás dela. Ao voltar, desce. Os cliques já valem enquanto ela passa | `movimento.css`, `main.js` parte 7, script `chegada` do `<head>` | Chrome e Edge 126, Safari 18.2 e Firefox 162 em diante | 620 ms em vez de 760 | Não existe | ANI-010, ANI-011, COMP-107, 117, 127 |
| TRO-2 | Cortina, sem transição do navegador | Clique em link de página do site | CSS | Cobre a tela em 500 ms, troca, e a seguinte abre coberta (`curtain-in`) | Os mesmos | Navegadores anteriores a esses | Igual | Não existe | MOT-009, ANI-012 |
| TRO-3 | Fio de luz | No clique | CSS (`body::after`) | Corre no alto da tela até a página trocar | TRO-1 | Só com transição do navegador | Igual | Não existe | ANI-011 |
| TRO-4 | Cortina na espera | 0,6 s sem resposta | CSS | Cobre a tela, e 1 s depois o nome começa a respirar, para a espera não parecer travamento. A página nova continua de onde ela estava | TRO-1 ou TRO-2 | Rede lenta | Igual | Não existe | ANI-011, ANI-026 |
| TRO-5 | Devolução da tela | 12 s sem a página trocar | JavaScript | Tira o fio e a cortina | TRO-1 ou TRO-2 | Pedido cancelado, rede que caiu | Igual | Não se aplica | ANI-013 |
| ABR-1 | Blocos da primeira tela (`data-enter`) | Primeira pintura, depois da cortina (`--t0`) | CSS | Sobem e aparecem em ordem | Nenhum script | Sempre | 14 px e 560 ms, em vez de 18 px e 700 ms | Já no lugar | ANI-001, ANI-020, PES-004 |
| ABR-2 | Título das páginas de apoio (`titulo`) | Primeira pintura | CSS (máscara) | Nasce apagado e acende da esquerda para a direita | Nenhum script | Demonstrações, Dúvidas, Orçamento, Sites em Olinda e Recife, Privacidade, 404 | 780 ms | Aceso | ANI-001, PES-004 |
| ROL-A | Entradas por rolagem (`data-reveal`) | O elemento entra na tela | CSS, com IntersectionObserver | Sobe, vem do lado, cresce, em fila ou como cartão | `main.js` parte 4 | Só o que nasce abaixo da dobra. Uma vez | Menos distância e intervalo | Já no lugar | ANI-002, 003, 005, 009, 021, COMP-108, 118, 128 |
| ROL-C | Descida correndo | Mais de 2 px por ms, por uma tela inteira | JavaScript | As entradas são dispensadas: o bloco já está no lugar. Ao desacelerar, voltam | ROL-A | Arrasto forte, barra puxada, âncora distante | É onde mais acontece | Não se aplica | ANI-027 |
| ROL-D | Apertar durante a entrada | Mouse ou dedo aperta um bloco que ainda se move | JavaScript (Web Animations) | A entrada espera enquanto está apertado, para o clique não cair fora do alvo | ROL-A, ABR-1 | Sempre | Igual | Não se aplica | ANI-028 |
| ROL-E | Foco do teclado | Tab chega a um bloco que ainda não entrou, ou está entrando | JavaScript | O bloco aparece inteiro, sem entrada | ROL-A | Só foco do teclado | Não se aplica | Não se aplica | ANI-029 |
| ROL-B | Rodapé | Chega à tela | CSS | Colunas em fila | ROL-A | Uma vez | Igual | Já no lugar | ANI-002, 003 |
| MEN-1 | Menu do celular | Botão do menu | CSS | O painel desce, os itens entram em fila, o ícone gira para X | `main.js` | Até 960 px | É só dele | Abre sem animar | FLU-005, ANI-014, COMP-004, 014, 024 |
| MEN-2 | Cabeçalho | Passa de 8 px de rolagem | CSS | O fundo escurece | `main.js` | Sempre | Igual | Troca direta | RED-007 |
| MEN-3 | Página e seção atuais | Carga; rolagem | CSS | O sublinhado cresce no item atual | `main.js` | A partir de 960 px | Cor do item no painel | Troca direta | VIT-011, PAR-003 |
| BOT-1 | Botões cheios | Mouse em cima | CSS | Um brilho atravessa; a seta se adianta ou o símbolo cresce | `movimento.css` | Com mouse | Não há | Sem brilho | ANI-025 |
| BOT-2 | Botões magnéticos | Mouse por perto | GSAP | O botão acompanha o ponteiro e volta com elástico | `premium.js` | Com mouse | Não há | Parado | MOT-005, 006, GES-006 |
| LIN-1 | Links do rodapé e do menu, marca | Mouse em cima | CSS | O sublinhado se refaz; o ícone e a marca respondem | `movimento.css` | Com mouse | Não há | Só cor | ANI-026 |
| CUR-1 | Cursor | Mouse se move | GSAP | Um anel segue o ponteiro, cresce em links e mostra "Explorar" no que abre um projeto. O cursor do sistema continua visível | `premium.js` | Inicial, Soluções, Demonstrações e Dúvidas, com mouse | Não há | Não há | MOT-004, 005, CAT-006, 007 |
| ROD-1 | Rolagem suave e âncoras | Roda do mouse; clique em âncora | Lenis | Suaviza a roda e leva à âncora | `premium.js` | As mesmas páginas | Toque segue nativo | Nativa | MOT-002, 010, CAT-008 |
| TIT-1 | Títulos de seção por linha | Chegam à tela | GSAP SplitText | As linhas sobem por trás da linha de base | `premium.js` | As mesmas páginas | Igual | Inteiros | MOT-007, 008, COMP-105, 115, 125 |
| WPP-1 | Botão flutuante do WhatsApp | Passa da primeira tela | CSS | Aparece e some perto de outro contato | `main.js` | Até 640 px | É só dele | Sem transição | FLU-004, INT-042 |

## Página inicial

| ID | Componente | Começa quando | Biblioteca | O que faz | Depende de | Condições | Celular | Calmo | Teste |
|---|---|---|---|---|---|---|---|---|---|
| INI-1 | Título da abertura | Primeira pintura | CSS (`.sobe--linha`) | As três linhas sobem na ordem | Nenhum script | Sempre | 780 ms | No lugar | ANI-018, HERO-012 |
| INI-2 | "sob medida" | Depois do título | CSS | Uma linha violeta se estica embaixo | INI-1 | Sempre | Igual | Linha pronta | ANI-018 |
| INI-3 | Indicador "Role" | 1 s depois da abertura | CSS | A linha desce três vezes (4,2 s) e descansa; some ao rolar | `main.js` (cabeçalho) | Telas largas com cenas fixas | Não há | Não há | ANI-018 |
| INI-4 | Projetos recentes | Depois do título | CSS | Pousam um depois do outro | Nenhum script | Sempre | Igual | No lugar | ANI-001 |
| INI-5 | Monumento MDN em 3D | Página ociosa; rolagem | three.js | Luz passa pelas letras; a câmera entra no D e pousa no primeiro projeto | `js/hero3d.min.js`, `js/motion/hero.js` | WebGL por placa de vídeo | Palco e enquadramento próprios | Imagem parada | HERO-003 a 012, MOT-012, 013 |
| INI-6 | Trilho de projetos | Rolagem, arrasto, setas, trackpad | Motor próprio | Os projetos passam de lado num palco fixo | `js/motion/` | Telas largas com mouse | Lista que sobe na vertical | Lista | GES-001 a 004, COMP-106, 116, 126 |
| INI-7 | Serviços, Como funciona, MDN Flow, Sobre, Contato | Rolagem | Motor próprio, GSAP DrawSVG nos desenhos | Cada cena monta a própria composição | `js/motion/scenes.js`, `process-art.js` | Telas largas: palco fixo. Demais: entradas simples | Modo leve (`css/scenes/lite.css`) | Página estática | GES-005, 006, HERO-010, 011 |
| INI-8 | Números de "Como funciona" | Chegam à tela | JavaScript | Contam até o valor | `js/extras.js` | Fora do palco fixo | Igual | Valor pronto | ANI-026 |
| INI-9 | Logos dos clientes | Faixa montada | CSS | Dão a volta sem emenda, a 71 px por segundo | `funcoes.js` põe as cópias e o botão | Para com o mouse, no botão e fora da tela | Igual | Parados e centralizados | ANI-019, VIT-004 |
| INI-10 | Anel do botão de contato | O contato aparece | CSS | Dois pulsos | ROL-A | Uma vez | Igual | Não há | ANI-026 |
| INI-11 | Leitura da página | Rolagem | CSS scroll-driven | Linha no cabeçalho e anel com a porcentagem | `js/extras.js` no número | Onde há `animation-timeline` | Só a linha | Só o número | RED-004 |

## Soluções (catálogo)

| ID | Componente | Começa quando | Biblioteca | O que faz | Depende de | Condições | Celular | Calmo | Teste |
|---|---|---|---|---|---|---|---|---|---|
| CAT-A | Título da abertura | Primeira pintura, com a cortina saindo | CSS (`.sobe`) | As seis palavras sobem na ordem de leitura | Nenhum script | Sempre | 780 ms, intervalo de 50 ms | No lugar | ANI-004, ANI-010, PES-004 |
| CAT-B | Trilha, marca, frase, texto, botões e atalhos | Junto do título, em ordem | CSS | Sobem, crescem ou acendem | Nenhum script | Sempre | Igual | No lugar | ANI-001 |
| CAT-C | Anel, esferas e piso | Primeira pintura | CSS | O anel se abre, as esferas nascem e o piso acende. Depois o anel gira e as esferas flutuam | `movimento.css`, botão de pausa | Andam só na tela e sem pausa | Esferas menores, na borda | Parados | VIT-001, 002, 003, ANI-009 |
| CAT-D | Cena e brilho das esferas | Mouse na abertura | GSAP | A perspectiva muda e o brilho vira para o ponteiro | `premium.js` | Com mouse | Não há | Parada | ANI-017 |
| CAT-E | Faixa de serviços | Carga | CSS | Anda em volta | Botão de pausa | Para com o mouse, no botão e fora da tela | Igual | Lista parada | VIT-001, 002, MOT-011 |
| CAT-F | Abertura que recua | Primeira rolagem | JavaScript | Esferas, anel e texto andam em velocidades diferentes | `profundidade.js` | Só quando a rolagem muda | Igual | Não há | ANI-008 (não trabalha parada) |
| CAT-G | "Qual é o seu negócio?" | Chega à tela; toque | CSS | As opções entram em fila. Ao escolher, as soluções acendem uma depois da outra e a dica aparece | `pedido.js` | Sempre | Opções rolam de lado, e só as três que cabem na tela entram | Troca direta | ANI-015, PED-002 |
| CAT-H | Categorias | Chegam à tela | CSS | A letra carimba; título, texto e prévia em fila | ROL-A | Uma vez | Igual | No lugar | ANI-002, 003 |
| CAT-I | Linhas de solução | Chegam à tela; mouse | CSS | Cada linha sobe, um traço de luz corre embaixo, o ícone carimba. No mouse, o ícone levanta e a seta anda | ROL-A | Uma vez | Só a linha sobe, sem o traço e o carimbo | No lugar | ANI-005, END-004 |
| CAT-J | Prévia da solução | Linha em foco | GSAP DrawSVG | O desenho se traça e troca com a linha | `previas.js` | A partir de 1024 px | Não há | Desenho pronto | PRE-001 |
| CAT-K | "+" e folha do pedido | Toque | CSS, GSAP Flip | O + vira ✓ e a etiqueta voa até a folha | `pedido.js` | Sempre | Folha embaixo | Sem voo | PED-001 a 004 |
| CAT-L | MDN Flow | Rolagem; toque | CSS, GSAP | O cartão sobe, os itens são conferidos em fila, a tela se endireita; a caixa soma os valores de exemplo | `profundidade.js`, `caixa.js` | Sempre | Os itens sobem juntos | Pronta | SIM-003, 004 |
| CAT-M | Cartões de projeto | Chegam à tela; mouse; foco do teclado; pressionamento | CSS | O cartão sobe, a tela se descobre, o celular pousa. No mouse e no foco, a borda acende na cor do projeto e a imagem ganha profundidade; ao pressionar, o cartão comprime levemente sem deslocar o alvo | ROL-A, `premium.js` na luz | Uma vez; luz com mouse; profundidade também no foco | Sem luz; resposta ao toque no pressionamento | No lugar; sem escala de pressão | ANI-006, ANI-017, ANI-030 |
| CAT-N | Visor de projetos | Toque em Explorar | WAAPI | Abre a partir da captura, carrega o site, troca de projeto e fecha | `visor.js` | Sempre | Tela cheia | Abre e fecha direto | VIS-003 a 010, CAT-006 |
| CAT-O | Placas NFC | Chegam à tela | CSS | São dadas como cartas; o preço sobe por trás da linha dele | ROL-A, `profundidade.js` | Uma vez | Entram ao deslizar | No lugar | ANI-002, 003 |
| CAT-P | Simulação da placa | Toque, arrasto | GSAP | O celular encosta e mostra o que abre | `nfc.js` | Sempre | Traz a placa para a tela | Passo único | SIM-001 a 006, COMP-009, 019, 029 |
| CAT-Q | Atalhos de categoria | Clique | Lenis, CSS | Leva ao lugar e um traço de luz marca o título de destino | `premium.js` | Páginas com Lenis | Igual | Salto direto, sem traço | ANI-016, MOT-010 |
| CAT-R | Formulário | Chega à tela; erro; envio | CSS | O cartão sobe; o campo com erro ganha anel e rótulo, o corrigido ganha ✓ | `catalogo.js` | Sempre | Igual | Sem transição | RED-013 a 015, INT-019 a 031 |

## Demonstrações, Dúvidas, Orçamento, Sites em Olinda e Recife, Privacidade e 404

| ID | Componente | Começa quando | Biblioteca | O que faz | Depende de | Condições | Celular | Calmo | Teste |
|---|---|---|---|---|---|---|---|---|---|
| APO-1 | Abertura | Primeira pintura | CSS | Trilha, título que acende, texto e botões em ordem | Nenhum script | Sempre | Mais curta | No lugar | ANI-001, PES-004 |
| APO-2 | Comparador e projeto real (Demonstrações) | Chegam à tela; toque | CSS | Entram como cartão; a divisória desliza até o lado escolhido | ROL-A, `comparador.js` | Uma vez | Igual | No lugar | ANI-002, 003, FAL-004, COMP-104 |
| APO-3 | Perguntas (Dúvidas, Sites em Olinda e Recife) | Toque | CSS (`::details-content`) | A resposta abre e fecha deslizando | `movimento.css` | Chrome e Edge 131 em diante. No Safari e no Firefox, abre direto | Igual | Abre direto | ANI-026, COMP-102, 112, 122 |
| APO-4 | Etapas do orçamento | Toque em Pedir orçamento | CSS | A janela sobe, as linhas da mensagem acendem | `orcamento.js` | Sempre | Tela cheia | Abre direto | ORC-005 a 023, END-001 a 005 |
| APO-5 | Casos, ramos e contas (Sites em Olinda e Recife) | Chegam à tela | CSS | Cartões se descobrem, linhas entram em fila | ROL-A | Uma vez | Igual | No lugar | ANI-002, 003 |
| APO-6 | Partes (Privacidade) | Chegam à tela | CSS | Sobem | ROL-A | Uma vez | Igual | No lugar | ANI-002, 003 |
| APO-7 | 404 | Primeira pintura | CSS | Marca, título, texto e caminhos em ordem | Nenhum script | Sempre | Igual | No lugar | ANI-001, 002 |

## Rolagem automática (inicial e Soluções)

| ID | Componente | Começa quando | Biblioteca | O que faz | Depende de | Condições | Celular | Calmo | Teste |
|---|---|---|---|---|---|---|---|---|---|
| APR-1 | Apresentação | Botão "Rolagem automática" | Lenis | Anda sozinha e para em cada parte, com painel de voltar, avançar e velocidade | `apresentacao.js` | Nunca começa sozinha | Começa pelo menu | O botão não aparece | INT-001 a 011, ROL-001 a 009, RED-016, 017, FLU-007 |
