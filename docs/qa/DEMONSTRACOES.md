# Rodada de 24/12/2026: Demonstrações, orçamento, comparador e dúvidas

Registro do que foi testado antes da entrega. Tudo rodou numa máquina de 2 núcleos, sem placa de vídeo, com o site servido por
`tests/server.mjs`. São medidas de laboratório, não de visitantes reais. Nada foi publicado.

## Suíte automatizada

| | |
| --- | --- |
| Casos | 615 (eram 485) |
| Aprovados | 580 |
| Reprovados | 0 |
| Pulados | 35: 22 de Firefox e WebKit pelo Playwright, que rodam no CI, e 13 que leem o site publicado |
| Navegador | Chrome 159 |

Nenhum caso antigo foi removido. Três mudaram, porque o site mudou:

- **NAV-004:** "Como funciona" saiu do menu do topo; o caso agora testa o link do rodapé.
- **COMP-040:** o menu do catálogo tem seis links, com Demonstrações.
- **SEO-015:** o sitemap tem mais duas páginas.

Novos: `15-demonstracoes`, `16-orcamento`, `17-duvidas-eventos`, `18-paginas-novas` e dois fluxos por motor em `08-compatibilidade`
(COMP-101 a COMP-122). A lista completa sai em `docs/qa/` como artefato do CI.

## Outros navegadores

Os quatro endereços e o fluxo inteiro (nome, composição, pedido, reserva, painel, orçamento até a revisão) foram percorridos à parte em:

| Motor | Telas | Resultado |
| --- | --- | --- |
| Firefox 162 | 1440, 390 e 320 px | Nenhum erro no console, exceção ou arquivo faltando |
| WebKitGTK 2.52 (motor do Safari, no Linux) | 1440, 390 e 320 px | Nenhum erro ou aviso no console |

**Não testado:** Safari de verdade no iPhone e no Mac, e aparelhos físicos. O WebKit do Linux não aplica o tamanho óptico da fonte,
então os textos saem mais estreitos do que no Safari.

## Lighthouse

Mediana de três rodadas, mesma máquina, mesma hora. "No ar" é o commit `28c072d`.

| Página | Tela | Desempenho | Acessibilidade | Boas práticas | SEO | LCP | CLS | Transferido |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Início, no ar | celular | 93 | 100 | 100 | 100 | 2.567 ms | 0 | 721 KB |
| Início, agora | celular | 93 | 100 | 100 | 100 | 2.565 ms | 0 | 734 KB |
| Início, no ar | computador | 100 | 100 | 100 | 100 | 541 ms | 0,011 | 666 KB |
| Início, agora | computador | 100 | 100 | 100 | 100 | 534 ms | 0,011 | 679 KB |
| Catálogo, no ar | celular | 99 | 100 | 100 | 100 | 1.550 ms | 0 | 407 KB |
| Catálogo, agora | celular | 99 | 100 | 100 | 100 | 1.552 ms | 0 | 415 KB |
| Demonstrações | celular | 98 | 100 | 100 | 100 | 1.956 ms | 0 | 508 KB |
| Demonstrações | computador | 100 | 100 | 100 | 100 | 723 ms | 0 | 571 KB |
| Dúvidas | celular | 100 | 100 | 100 | 100 | 1.505 ms | 0 | 331 KB |
| Dúvidas | computador | 100 | 100 | 100 | 100 | 337 ms | 0 | 320 KB |

## Rolagem da página inicial

Página inteira, processador 4 vezes mais lento.

| | Computador, no ar | Agora | Celular, no ar | Agora |
| --- | --- | --- | --- | --- |
| Quadro p95 | 100 ms | 100 ms | 50 ms | 50 ms |
| Quadros por segundo | 34 | 33 | 41 | 41 |
| Quadros acima de 50 ms | 47 | 48 | 21 | 18 |
| Rodadas (mediana) | 5 | 5 | 2 | 2 |

A diferença está dentro do que varia de uma rodada para outra.

## Resposta aos toques em Demonstrações

Tempo até a tela mudar, processador 4 vezes mais lento, uma rodada. Até 200 ms é considerado bom. Em outra rodada, trocar o ramo
no celular levou 176 ms, o pior valor visto.

| Ação | Celular | Computador |
| --- | --- | --- |
| Escrever o nome | 32 ms | 72 ms |
| Trocar o ramo | 104 ms | 128 ms |
| Trocar de exemplo (a pior aba) | 56 ms | 128 ms |
| Adicionar ao pedido | 80 ms | 48 ms |
| Mudar o comparador | 56 ms | 48 ms |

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

## Telas

Em `evidencias/demonstracoes/`: `computador.webp`, `celular.webp`, `composicoes.webp`, `pedido-agenda-painel.webp` e
`orcamento-em-etapas.webp`. São capturas do site; os nomes de negócio e os dados dentro dos exemplos são inventados.
