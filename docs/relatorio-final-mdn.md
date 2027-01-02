# Relatório final: animações e experiência visual

02/01/2027. Ramo `restauracao/animacoes`, a partir da `main` em `46b83d2`. Nada foi publicado e nada foi juntado à `main`.

O que se perdeu, as causas, as bibliotecas e as medidas estão em [restauracao-animacoes.md](restauracao-animacoes.md). O inventário de cada
animação, em [mapa-animacoes.md](mapa-animacoes.md). Aqui fica o resultado geral: o que foi entregue, cada rota, a segurança e o que falta decidir.

## O que foi entregue

| Pedido | Situação | Onde conferir |
|---|---|---|
| Animações originais recuperadas | Feito: as seis que sumiram voltaram | [Restauração, partes 2 e 3](restauracao-animacoes.md#2-o-que-se-perdeu-e-por-quê) |
| Catálogo restaurado | Feito: título, cena, linhas, cartões, placas, formulário | ANI-004 a 006, 010; tiras do catálogo |
| Navegação consistente | Feito: a mesma troca e a mesma abertura em todas as páginas | ANI-010 a 014 |
| Transições modernas | Feito: transição do próprio navegador, com reserva para os antigos | ANI-011, 012 |
| Microinterações | Feito: botões, ícones, links, luz, perguntas, atalhos | ANI-016, 017, 025, 026 |
| Profundidade | Feito: cena da abertura segue o mouse, luz nos cartões, celular que pousa, placas em leque | ANI-006, 017 |
| Responsividade | Conferida de 320 a 1920 px | [Rota a rota](#rota-a-rota) |
| Safari | Conferido no WebKit 27.2 automatizado. **Não** em aparelho da Apple | COMP-121 a 128 |
| Acessibilidade | Reduzir movimento, pausa, teclado, sem JavaScript | ANI-019 a 022, 029 |
| Desempenho controlado | Maior pintura e peso praticamente iguais; descer o catálogo custa mais do que antes | [Restauração, parte 7](restauracao-animacoes.md#7-desempenho) |
| Arquitetura de movimento | Um arquivo comum, medidas em tokens, atributos no HTML | [Mapa](mapa-animacoes.md#como-o-movimento-é-organizado) |
| Testes | 29 casos novos, e dois fluxos novos em cada navegador | `tests/e2e/25-animacoes.spec.mjs` |
| Evidências | 14 tiras de antes e depois, e a ferramenta que as gera | `docs/evidencias-animacoes/` |

## As oito fases

| Fase | Entregável | Onde está |
|---|---|---|
| 1. Diagnóstico | Diagnóstico com evidências | Restauração, partes 1 e 2 |
| 2. Recuperação | Sistema visual recuperado | Restauração, parte 3 |
| 3. Arquitetura | Padrões de duração, curva, entrada, saída e limpeza | Mapa, primeira seção |
| 4. Evolução visual | Novas interações e transições | Restauração, parte 3 |
| 5. Responsividade e acessibilidade | Matriz de compatibilidade | Restauração, partes 6 e 8 |
| 6. Desempenho | Relatório de desempenho | Restauração, parte 7 |
| 7. Testes | Relatório de testes | Restauração, parte 9 |
| 8. Revisão | Pull request | Este documento e o pull request |

## Rota a rota

Cada página foi aberta em 320, 390, 768, 1024, 1440 e 1920 px e percorrida até o fim. Nas oito: nenhum erro ou aviso no console, nenhum arquivo
faltando, nenhum transbordo lateral, um título principal, nenhum link interno quebrado, nenhuma imagem sem texto alternativo e nenhum campo sem
rótulo.

Depois, um navegador com mouse (1440 px) e outro com toque (390 px) apertaram cada controle visível em cada altura da página: 1004 cliques e
1330 toques, nenhum perdido. Na primeira passada, três se perderam, todos em links que ainda estavam entrando. O conserto e o teste são o ANI-028.

| Rota | Blocos que entram ao descer (computador / celular) | Cliques e toques, perdidos | Formulários e erros | Nota no celular / computador |
|---|---|---|---|---|
| `/` | 6, além das cenas fixas / 47 | 487 e 369, **0** | Não tem; abre as etapas do orçamento (ORC-005 a 023) | 97 / 100 |
| `/catalogo/` | 46 / 46 | 220 e 402, **0** | Pedido pelo WhatsApp: campo vazio, só espaços, correção, envio, script que não chega (INT-019 a 036, RED-013 a 015, FAL-001 e 002) | 98 / 100 |
| `/demonstracoes/` | 9 / 9 | 119 e 205, **0** | Site, catálogo, agenda e painel de exemplo (COMP-101, 103, 104) | 96 / 100 |
| `/duvidas/` | 2 / 2 | 78 e 81, **0** | Não tem | 99 / 100 |
| `/orcamento/` | Nenhum / 1 | 17 e 35, **0** | Cinco etapas: pular, voltar, recomeçar, data inválida, módulo que não chega (ORC-005 a 023, END-001 a 005) | 100 / 100 |
| `/criacao-de-sites-olinda-recife/` | 26 / 27 | 68 e 176, **0** | Não tem | 100 / 100 |
| `/privacidade/` | 6 / 6 | 15 e 62, **0** | Não tem | 100 / 100 |
| `/404.html` | Só abertura | Três links, conferidos | Não tem; responde 404 e não entra no Google (`noindex`) | Não medida |

Rotas que o pedido citava e **não existem** como página: Serviços (é seção da inicial e áreas do catálogo), Portfólio (Projetos, na inicial e no
catálogo) e Contato (fim da inicial e do catálogo).

**SEO.** Título, descrição, endereço canônico e dados estruturados iguais aos da `main`. O título do catálogo, dividido em palavras para animar,
continua inteiro para buscadores e leitores de tela.

## Segurança e infraestrutura

| Item | Resultado |
|---|---|
| Política de conteúdo (CSP) | Mudou uma impressão digital: a do script que prepara a chegada da página. Nenhuma origem nova, nada afrouxado |
| Scripts no HTML | 10, todos com impressão digital. O teste SEG-001 reprova se um mudar sem atualizar a política |
| Bibliotecas | Nenhuma nova. As de `assets/vendor/` são idênticas às do npm. `npm audit`: nenhuma falha conhecida, nem nelas nem nas de teste |
| GitHub Actions | Sem mudança. Ações presas a um commit. Os testes só leem o repositório; o vigia também pode abrir avisos (*issues*) |
| Vercel, redirecionamentos, cabeçalhos | Sem mudança, fora a linha da CSP em `vercel.json` |
| Formulários | Sem mudança. Nada é enviado a servidor: o texto vai para o WhatsApp |
| Links externos | Todos com `noopener` |
| O que passou a ficar guardado no navegador | Um número, a altura da cortina, entre uma página e outra, na sessão. Nenhum dado de quem visita |

## O que não foi tocado

- **Textos, preços, projetos e condições:** comparação palavra por palavra com a `main`. Só entraram "Role" (indicador de rolagem), "Pausar os
  logos" (botão) e o nome da marca na cortina.
- Domínio, hospedagem, planos, regras do repositório e projetos de clientes.

## O que decidir

| Decisão | Por que importa | De quem |
|---|---|---|
| **Publicar** | O site no ar é o de 24/12. Juntar à `main` não troca o domínio: é preciso promover a versão na Vercel ([publicacao.md](publicacao.md)) | Marco e Danillo |
| **"Salvar na agenda" no ar** | Hoje, quem toca nesse link do rodapé fica com a tela coberta até recarregar. O conserto só chega com a publicação | Marco e Danillo |
| **Conferência em aparelho de verdade** | Dez minutos num iPhone e num Android simples, na prévia do pull request: abertura do catálogo, troca de página, descida rápida, menu | Quem tiver os aparelhos |
| **Preparar a página antes do clique** | No Chrome tiraria quase toda a espera da troca de página; no Safari, só a parte da rede. Custa carregar páginas que talvez ninguém abra | Marco, depois de publicar |

## Para não se repetir

1. Toda animação tem uma linha no [mapa](mapa-animacoes.md), com o teste dela. Tirou a animação, tira a linha e diz por quê no pull request.
2. Nenhum teste exige que algo fique parado por desempenho. O que se cobra é a medida: maior pintura junto da primeira (PES-004).
3. Movimento sem fim pede botão de pausa (ANI-009 reprova se faltar). Não é motivo para tirar o movimento.
