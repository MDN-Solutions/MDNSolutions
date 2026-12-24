# 24/12/2026: Demonstrações, orçamento, comparador e dúvidas

Registro do que foi testado. Foram duas rodadas no mesmo dia:

1. **Páginas novas**, até o commit `efd337a`: Demonstrações, orçamento em etapas, comparador e dúvidas.
2. **Ideia compartilhada**, em cima da primeira: link com a demonstração, continuação do pedido, mais personalização com contraste
   conferido, logo local, apresentação, comparação com projetos reais e os 4 passos.

Os números são do site inteiro depois da segunda. Tudo rodou numa máquina de 2 núcleos, sem placa de vídeo, com o site servido por
`tests/server.mjs`. São medidas de laboratório, não de visitantes reais. Nada foi publicado no domínio oficial.

## Suíte automatizada

| | |
| --- | --- |
| Casos | 697 (eram 615 na primeira rodada e 485 antes dela) |
| Aprovados | 658: 657 na volta completa e RED-017 na repetição |
| Reprovados | 0 |
| Pulados | 39: 26 de Firefox e WebKit pelo Playwright, que rodam no CI, e 13 que leem o site publicado |
| Navegador | Chrome 159 |

Nenhum caso antigo foi removido. RED-017, de antes destas rodadas, mede a rolagem automática com o processador 20 vezes mais lento e depende
de a máquina estar livre. Na última volta completa reprovou, com outros casos rodando ao lado; sozinho, passou 5 de 5. Com outro igual ao
lado, reprova também na versão que está no ar. No GitHub passou em todas as voltas.

Na primeira rodada, três casos mudaram porque o site mudou:

- **NAV-004:** "Como funciona" saiu do menu do topo; o caso agora testa o link do rodapé.
- **COMP-040:** o menu do catálogo tem seis links, com Demonstrações.
- **SEO-015:** o sitemap tem mais duas páginas.

Na segunda, três foram ajustados sem afrouxar: DEMO-015 separa arquivo do próprio site de envio, DEMO-020 escolhe o último dia livre
(dependia da hora em que rodava) e CMP-003 olha só a tela do exemplo, porque a comparação traz uma cópia dela. ORC-016 a ORC-018
ficaram mais exigentes: conferem também se algum texto passa da própria caixa. Os casos do axe-core agora reprovam texto da mesma cor
do fundo, que ele só devolve como "incompleto".

### O que a segunda rodada precisava provar

| Pedido | Onde está |
| --- | --- |
| Links compartilhados: montar, copiar, abrir em outra sessão, continuar o pedido | IDE-001, IDE-004 a IDE-009, IDE-016, COMP-103, COMP-113 e COMP-123 |
| Configurações inválidas: link cortado, de outra versão, gigante, com código ou com soluções que não existem; cor e imagem que não servem | IDE-002, IDE-003, IDE-010, IDE-022, IDE-025, PER-003 e LOG-002 |
| Retorno à página: recarregar, sair e voltar pelo menu, voltar e avançar do navegador, abrir outro link, internet lenta, navegador sem armazenamento | IDE-011 a IDE-013, IDE-017, IDE-019, IDE-021, IDE-023, IDE-024, EST-003 e EST-005 (outro link com uma janela aberta) |
| Limpeza das personalizações, com "Desfazer" | IDE-014, IDE-018, IDE-020, LOG-003 e EST-004 (o "Desfazer" à vista em qualquer tela) |
| Nada pessoal no link nem na rede | IDE-003, IDE-007, IDE-009 e LOG-001 |
| Contraste em qualquer cor | PER-001 (24.576 combinações, todas com 4,5:1 ou mais) e PER-002 (cores lidas na tela) |
| Computador e celular | EST-010 a EST-015 (de 320 a 1920 px), EST-006 (girar o celular com uma janela aberta), PER-005 a PER-007 e as versões de 390 px dos fluxos |
| Teclado, leitor de tela e movimento reduzido | IDE-015, REA-002, GUI-001 a GUI-003, EST-020 a EST-033, EST-040, EST-041 (mouse em cima, pressionado e foco) e EST-042 (texto selecionado) |

O QR Code é feito aqui, sem biblioteca. Fora da suíte, 172 códigos (versões 1 a 20) foram lidos por outro programa: todos certos.

### O que reprovou no GitHub

O commit `efd337a` passou aqui e teve 4 reprovações no GitHub; repetindo sem mudar nada, 2. Os seguintes também passaram aqui: o
`e229d2b` teve 2 lá, o `3dda3aa` teve 1 (COMP-124 de novo, só na conferência final) e o `7075b13` teve 1 (COMP-123, com COMP-124 já
aprovado). O `1a64886` passou inteiro: 682 aprovados, nenhum reprovado, com Chromium, Firefox e WebKit.

| Caso | Causa | O que foi feito |
| --- | --- | --- |
| PERF-003 | Real: a página inicial tinha passado a fazer pedidos a mais | Dois arquivos voltaram para dentro dos que já desciam (`ef74d99`) |
| DEMO-015 | Do teste: contava como envio as imagens que chegam com a rolagem | Caso corrigido (`e762b4f`) |
| COMP-029 | Do teste: lia a tela 0,12 s antes de ela abrir | Caso corrigido (`e762b4f`) |
| Nota do Lighthouse no celular | Oscilação da máquina do GitHub: 65 numa volta e 93 na outra, com o mesmo código | Nada a mudar |
| COMP-124, logo no WebKit | Do teste, muito provavelmente: ele barra endereços de fora, e no WebKit do Playwright a imagem `blob:` da própria página também passa por essa barreira (não dá para repetir aqui, porque esse navegador não está instalado). Procurando a causa em outro WebKit, apareceu um defeito de verdade: **no Safari o logo escolhido ficava com largura zero e não aparecia** | Teste e defeito corrigidos; COMP-104, COMP-114, COMP-124 e LOG-004 medem o logo na tela, e o fluxo espera cada coisa acontecer em vez de um tempo fixo |
| COMP-123, cor do botão no WebKit | Do teste: lia a cor 0,7 s depois da troca, no meio da transição. Medido em outro WebKit: 0,3 s com a máquina livre e 0,8 s com ela ocupada | Espera a transição terminar |
| REA-003 | Do teste: contava as quatro miniaturas dos projetos, que o navegador decide quando baixar | Conta só as capturas grandes |

Depois disso, o tamanho de cada elemento foi comparado entre Chrome, Firefox e WebKit em 82 estados da página (todas as composições,
fundos, letras, cantos, marcas, exemplos e janelas, em 1440 e 390 px): nenhum some em um navegador e aparece no outro.

### Os testes também foram testados

Numa cópia do site, 60 comportamentos da segunda rodada foram quebrados de propósito, um por vez (o contraste desligado, o nome indo no
link sem perguntar, "Desfazer" que não desfaz, SVG aceito como logo), para ver se algum teste acusava. Três passaram batido e um só foi
acusado por um caso de outro assunto; os quatro ganharam caso ou reforço (IDE-015, IDE-018, IDE-025 e EST-040), e agora os 60 são
acusados. Foi procurando por que um deles passava que apareceram os defeitos de perder a própria ideia, na lista mais abaixo.

## Outros navegadores

Os quatro endereços e os fluxos inteiros das duas rodadas (nome, composição, pedido, reserva, painel e orçamento; depois cor própria,
letra, cantos, link, apresentação, 4 passos, comparação, ideia recebida, link inválido e a volta para a própria ideia) foram percorridos
à parte em:

| Motor | Telas | Resultado |
| --- | --- | --- |
| Firefox 162 | 1440, 390 e 320 px | Nenhum erro de script, sem rolagem lateral |
| WebKitGTK 2.52 (motor do Safari, no Linux) | 1440, 390 e 320 px | Nenhum erro de script, sem rolagem lateral |

**Não testado:** Safari de verdade no iPhone e no Mac, e aparelhos físicos. O WebKit do Linux não aplica o tamanho óptico da fonte,
então os textos saem mais estreitos do que no Safari.

## Lighthouse

Mediana de três rodadas, mesma máquina, mesma hora. "No ar" é o commit `28c072d`; "primeiro envio" é o `efd337a`.

| Página | Tela | Desempenho | Acessibilidade | Boas práticas | SEO | LCP | CLS | Transferido |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Início, no ar | celular | 93 | 100 | 100 | 100 | 2.568 ms | 0 | 721 KB |
| Início, agora | celular | 93 | 100 | 100 | 100 | 2.559 ms | 0 | 733 KB |
| Início, no ar | computador | 100 | 100 | 100 | 100 | 546 ms | 0,011 | 666 KB |
| Início, agora | computador | 100 | 100 | 100 | 100 | 574 ms | 0,011 | 678 KB |
| Catálogo, no ar | celular | 100 | 100 | 100 | 100 | 1.504 ms | 0 | 407 KB |
| Catálogo, agora | celular | 99 | 100 | 100 | 100 | 1.550 ms | 0 | 419 KB |
| Demonstrações, primeiro envio | celular | 97 | 100 | 100 | 100 | 2.110 ms | 0 | 508 KB |
| Demonstrações, agora | celular | 96 | 100 | 100 | 100 | 2.105 ms | 0 | 568 KB |
| Demonstrações, primeiro envio | computador | 100 | 100 | 100 | 100 | 725 ms | 0 | 571 KB |
| Demonstrações, agora | computador | 100 | 100 | 100 | 100 | 779 ms | 0 | 630 KB |
| Dúvidas, agora | celular | 100 | 100 | 100 | 100 | 1.540 ms | 0 | 334 KB |
| Dúvidas, agora | computador | 100 | 100 | 100 | 100 | 371 ms | 0 | 323 KB |

"Transferido" é sem compressão, como o servidor de teste entrega. Compactada, a abertura de Demonstrações passou de 287 para 306 KB, em
36 pedidos (eram 35). Compartilhar, apresentar, logo, QR Code, comparação e os 4 passos somam 20 KB e só descem no uso (a comparação,
quando a seção se aproxima).

Depois das últimas correções, Demonstrações foi medida de novo: 97 no celular (LCP de 2.107 ms) e 100 no computador (777 ms), com 100 nas
outras três notas.

Quem chega por um link compartilhado vê a faixa sem a página pular: CLS de até 0,017 no celular, com rede e processador lentos (até 0,1 é
considerado bom).

## Rolagem da página inicial

Página inteira, processador 4 vezes mais lento. Medida na primeira rodada; a segunda não mexeu na rolagem.

| | Computador, no ar | Agora | Celular, no ar | Agora |
| --- | --- | --- | --- | --- |
| Quadro p95 | 100 ms | 100 ms | 50 ms | 50 ms |
| Quadros por segundo | 34 | 33 | 41 | 41 |
| Quadros acima de 50 ms | 47 | 48 | 21 | 18 |
| Rodadas (mediana) | 5 | 5 | 2 | 2 |

A diferença está dentro do que varia de uma rodada para outra.

## Resposta aos toques em Demonstrações

Tempo até a tela mudar, processador 4 vezes mais lento. Até 200 ms é considerado bom. As cinco primeiras são de uma volta, na primeira
rodada; as outras, a mediana de três. O pior valor visto foi 208 ms, ao trocar a cor no computador.

| Ação | Celular | Computador |
| --- | --- | --- |
| Escrever o nome | 32 ms | 72 ms |
| Trocar o ramo | 104 ms | 128 ms |
| Trocar de exemplo (a pior aba) | 56 ms | 128 ms |
| Adicionar ao pedido | 80 ms | 48 ms |
| Mudar o comparador | 56 ms | 48 ms |
| Trocar a cor | 128 ms | 168 ms |
| Trocar a letra | 88 ms | 112 ms |
| Trocar a composição | 104 ms | 144 ms |
| Abrir Compartilhar | 56 ms | 40 ms |
| Apresentar | 48 ms | 40 ms |
| Trocar o projeto da comparação | 56 ms | 72 ms |

## O que a revisão pegou e foi corrigido

| Achado | Correção |
| --- | --- |
| A última letra do letreiro saía cortada, em todos os navegadores | Folga na caixa da letra |
| O reflexo do nome aparecia forte no WebKit e não existia no Firefox | Cópia espelhada no lugar do recurso exclusivo do Chrome |
| Linhas de 1 px sumiam no exemplo reduzido, no Firefox | `zoom` no lugar de `transform`, só nele |
| A folha de estilo do bloco novo atrasava a primeira pintura em 150 ms | Passou a ser pedida junto do bloco |
| Uma reserva de 1 hora só ocupava o primeiro horário | Ocupa o serviço inteiro (DEMO-025) |
| Se o script da página não carregasse, os controles ficavam mortos na tela | Somem, com aviso e saída (DEMO-026) |
| No catálogo, o link das etapas fugia da regra dos links de WhatsApp | Leva ao formulário quando as etapas não abrem |

Na segunda rodada:

| Achado | Correção |
| --- | --- |
| A agenda de exemplo oferecia "Lembrar um dia antes" para um horário de hoje | O lembrete some (DEMO-027) |
| No painel, um horário de amanhã aparecia sem dizer o dia | O dia vem junto (DEMO-028) |
| Um endereço como `/demonstracoes/#constructor` travava a página | Só entram os nomes da lista (IDE-010) |
| Com uma cor média, o texto do botão ficava preto | O fundo do botão escurece um tom e o texto continua branco (PER-002) |
| Arrastar a comparação com o mouse soltava no meio, porque o navegador tentava levar a imagem | Arraste da imagem desligado (REA-002) |
| Ao sair da apresentação, o exemplo voltava ao topo | A altura é guardada (APR-001) |
| Em celulares de até 375 px, a frase da capa passava por cima do objeto em alguns ramos | Os dois acompanham a largura (PER-007) |
| A cedilha de nomes como "Praça" encostava na frase de baixo | O nome abre espaço (PER-007) |
| Em 320 px, "Restaurante" passava da caixa no orçamento | Desenho e letra menores (ORC-017) |
| O controle da comparação tinha 16 px de altura | 44 px (PAG-046) |
| No Safari, o logo escolhido não aparecia no exemplo | A largura vem do topo, não do conteúdo (LOG-004 e COMP-124) |
| Um logo escuro sumia na amostra do painel, que também é escuro | A amostra usa o fundo do exemplo (LOG-004) |
| Quem tinha uma ideia, recebia outra, voltava ao começo e tocava em "Desfazer" perdia a própria | "Desfazer" devolve as duas, com o logo (IDE-018) |
| Um segundo link tomava o lugar da ideia guardada, e o logo posto numa recebida passava para a da pessoa | Cada ideia tem o seu logo; só o que a pessoa mudou é guardado (IDE-019) |
| Depois de receber uma ideia, sair e voltar pelo menu escondia o botão "Voltar à minha" | A faixa fica até a pessoa escolher (IDE-021) |
| Com um link quebrado, o único botão da faixa apagava o que já estava montado | Ele só fecha o aviso (IDE-022) |
| Voltando no navegador entre dois links, a tela mostrava uma ideia e o endereço outra | Os dois andam juntos (IDE-024) |
| Com o cursor no nome, o campo continuava com o nome antigo quando chegava uma ideia | O campo acompanha (IDE-018) |
| Tocar na aba que já estava aberta apagava o horário marcado | Só volta ao alto da tela (EST-003) |
| Em celulares baixos e deitados, o aviso com "Desfazer" ou "Tentar de novo" nascia fora da tela ou atrás do cabeçalho | Com o exemplo fora da vista, o aviso vai para o pé da janela (EST-004) |
| Com Compartilhar aberto, abrir outro link na mesma aba trocava a ideia embaixo e a janela seguia com o link antigo | As janelas fecham e a faixa aparece; o que estava marcado no orçamento continua (EST-005) |
| Ao girar o celular com Compartilhar aberto, a prévia ficava minúscula ou cortada; na apresentação, o celular ao lado também não acompanhava a janela | Cada cópia do exemplo acompanha a moldura (EST-006) |
| "Link copiado" aparecia em branco sobre o botão branco | O botão cheio só troca o texto (EST-022 e EST-023) |
| O sinal de "feito" nos 4 passos saía torto, parecendo um X | O mesmo desenho do Compartilhar |
| Texto selecionado sobre fundo claro ficava quase invisível, no site inteiro | Violeta cheio com texto branco, em todas as páginas (EST-042) |

## Telas

Em `evidencias/demonstracoes/`: `computador.webp`, `celular.webp`, `composicoes.webp`, `pedido-agenda-painel.webp`,
`orcamento-em-etapas.webp` e, da segunda rodada, `ideia-compartilhada.webp`, `ideia-compartilhada-celular.webp`,
`apresentar-e-comparar.webp`, `apresentar-e-comparar-celular.webp` e `mesmo-negocio.webp`. São capturas do site; os nomes de negócio e
os dados dentro dos exemplos são inventados. Os projetos na comparação são reais.
