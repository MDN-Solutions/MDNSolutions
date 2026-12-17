# MDN Solutions — relatório do redesign

Branch local `redesign-premium`, criada a partir de `main` (cc1c723). Nada foi commitado, enviado ao GitHub ou publicado na Vercel.

Comparativos de antes e depois: `docs/qa/redesign/comparativos/` (9 imagens, lista no fim).

---

## 1. Diagnóstico da interface original

Problemas encontrados na versão no ar, medidos nas capturas de 320 a 1920 px:

- **Duas identidades.** A home usava Bricolage Grotesque. O catálogo usava Manrope e Space Grotesk, com outra escala, outro violeta e título todo em caixa alta. Pareciam dois sites diferentes.
- **Violeta sem papel.** O violeta aparecia em decoração, links e botões ao mesmo tempo, e o botão de contratar não se destacava.
- **Capturas do portfólio pequenas.** Os arquivos tinham 1200 px e eram ampliados no desktop, o que deixava o texto dos sites dos clientes borrado. As mesmas imagens também estavam duplicadas em `catalogo/assets/img/portfolio`.
- **Serviços.** O fim da seção era um parágrafo longo listando tudo, sem categoria, sem benefício e sem um caminho para pedir orçamento.
- **Header em 1024 px.** Os itens quebravam em duas linhas (problema que já existia).
- **Abertura do catálogo.** Esferas animadas e um anel girando sem parar, e o título em 4 linhas no celular.
- **Bugs 01 a 04 do briefing**, confirmados (ver item 9).
- **Testes.** Na `main` havia 5 testes falhando, todos de rolagem automática ou animação de títulos.

## 2. Redesign realizado

- **Um sistema visual só:** `assets/shared/tokens.css`, usado pela home, pelo catálogo e pela 404.
  - Cores, escala de tipo, espaçamento em múltiplos de 4 px, raios, sombras e durações de movimento.
  - Uma única família tipográfica: Bricolage Grotesque Variable.
- **Regra de cor.** O violeta (#7b3ff2) fica reservado às ações de conversão: `.button--action` em "Falar no WhatsApp", "Pedir orçamento" e no CTA do header. O tom "papel" aparece em uma seção por página.
- **Contraste medido e anotado no arquivo:**

  | Combinação | Contraste |
  |---|---|
  | Texto secundário | 8,0:1 |
  | Branco sobre violeta | 5,5:1 |
  | Hover | 6,8:1 |
  | Violeta claro | 8,7:1 |
  | Sucesso | 10,8:1 |
  | Erro | 9,2:1 |

- **Durações.** Com `prefers-reduced-motion`, todas vão a zero.

## 3. Melhorias na homepage

- **Header:**
  - nunca quebra linha de 1024 a 1920 px;
  - mantém o estado ativo da seção e o menu mobile que já existiam;
  - CTA na cor de conversão.
- **Hero:**
  - nova faixa "Projetos recentes" com miniaturas reais de Trio Vilela, Tio Pet e Studio Monique Marques, levando aos cases;
  - em telas baixas com cenas fixas, a faixa some para não ficar sob o header.
- **Portfólio em formato de case:**
  - trilho mais largo (até 86 rem) e grade 9/5 entre a captura do computador e a do celular;
  - capturas novas e nítidas (ver item 5).
- **Serviços:**
  - o parágrafo final virou o link "Ver todas as soluções";
  - nova seção **"Escolha por onde começar."** (`#solucoes`) com 3 categorias reais: Presença digital (4 itens), Sistemas e gestão (5) e Comunicação (5);
  - cada categoria traz o benefício e um "Pedir orçamento" que abre o WhatsApp com a mensagem já escrita para aquela categoria;
  - nenhum serviço foi inventado: os itens são os mesmos que já estavam no site.

## 4. Melhorias no catálogo

- Adota os mesmos tokens e a mesma fonte da home. A Manrope foi removida.
- **Abertura mantida como a original, por escolha do Marco:** título em caixa alta com Space Grotesk, esferas flutuando e anel girando. Tudo para quando o sistema pede movimento reduzido.
- O portfólio usa as mesmas capturas da home (`/assets/projects/`), sem cópias, e ganhou um hover discreto.
- MDN Flow e placa NFC mantidos como estavam: **R$ 79,90**, sem novos modelos e sem recursos novos.
- Formulário com erro e sucesso por campo (bugs 01 e 02).
- O botão flutuante de WhatsApp no celular virou um círculo de 52 px só com o ícone, para não cobrir o conteúdo.

## 5. Melhorias das imagens e screenshots

- As capturas foram refeitas **a partir do código real dos clientes**, executado localmente:
  - Trio Vilela;
  - Studio Monique Marques (build Angular, pulando a abertura em vídeo);
  - Make Express.
- Nenhuma imagem foi inventada ou retocada.
- Tamanhos do computador: 720, 960, 1600 e 2400 px. Tamanhos do celular: 200, 390 e 780 px. Todos em WebP, com `srcset` e `sizes`. O navegador baixa só o tamanho necessário.
- As miniaturas do hero usam arquivos `*-mini.webp` de 112 px.
- **Tio Pet:** na revisão final, a captura foi refeita a partir da página publicada em tio-pet.vercel.app (lida pela conta Vercel da MDN), com o mesmo enquadramento da antiga e densidade 2,5×. Agora segue o mesmo padrão de tamanhos dos outros projetos.
- Os arquivos antigos e as duplicatas do catálogo foram removidos.

## 6. Animações implementadas

- **Indicador de leitura:** um anel que se preenche e o texto "N% lido" no header (≥ 1200 px).
- **Títulos com SplitText:** um título que você pula na rolagem agora aparece completo, em vez de ficar invisível. O IntersectionObserver ganhou um apoio na rolagem.
- **Hover:**
  - cards de solução sobem com marcas de "planta" nos cantos;
  - cases do catálogo dão zoom de 3% e o celular sobe 6 px.
- **Formulário:** transições de estado de 160–280 ms.
- **Sem dependências novas:** GSAP, Lenis e o 3D leve já estavam no projeto.
- **Movimento reduzido:** tudo respeita `prefers-reduced-motion` (teste RED-021).

## 7. Melhorias da experiência mobile

- Testado em 320, 375, 390, 430 e 768 px. Nenhuma rolagem lateral nas duas páginas (testes RED-020).
- Botão de rolagem automática com 44 × 44 px, só o ícone e nome acessível.
- O WhatsApp flutuante no catálogo é compacto.
- Categorias de solução em coluna única e itens em 2 colunas a partir de 416 px.
- Capturas do celular em 390/780 px, nítidas em telas 2x.

## 8. Melhorias da experiência desktop

- Testado em 1024, 1280, 1440 e 1920 px.
- O header não quebra linha (testes RED-005 em 4 larguras).
- As capturas de 1600/2400 px deixam o texto dos sites legível em 1440 e 1920 px. O teste mede a largura real do arquivo carregado.
- Trilho do portfólio mais largo e o indicador de leitura visível.

## 9. Bugs corrigidos

| Bug | Correção | Teste |
|---|---|---|
| 01 — "Solução desejada" sem destaque de erro | Borda de 2 px vermelha, anel, rótulo vermelho e ícone de alerta. O vermelho se mantém com o foco. Em sucesso, borda verde e ✓ | RED-013, RED-014, RED-015 |
| 02 — Validação genérica | Mensagens por campo ("Informe seu nome.", "Selecione uma solução."). O aviso geral lista o que falta e se atualiza enquanto a pessoa digita | RED-013, INT-020 |
| 03 — Indicador de progresso pouco claro | Anel e texto "N% lido", com título "Progresso de leitura da página" | RED-004 |
| 04 — Rolagem automática | Ícones de play e pausa, `aria-pressed`, rótulo que muda, estado visual violeta, ícone só no celular. Não inicia sozinha. A velocidade se mantém em aparelho lento (antes caía a menos da metade) | RED-016, RED-017, INT-003/007/008/013 |

Outros problemas corrigidos:

- header quebrando em 1024 px;
- hero sob o header em 1024 × 768;
- títulos invisíveis após rolagem rápida (MOT-008);
- duplicatas de imagem e fonte não usada (Manrope).

## 10. Arquivos alterados

48 arquivos, +666 e −213 linhas, sem contar imagens e evidências.

**Novos:**
- `assets/shared/tokens.css`
- `assets/projects/*` (novas capturas)
- `tests/e2e/10-redesign.spec.mjs`
- `docs/qa/redesign/*`

**Alterados:**
- Home: `index.html`, `404.html`, `vercel.json`
- CSS:
  - `css/base.css`, `css/components.css`, `css/header.css`, `css/motion.css`
  - `css/scenes/projects.css`, `css/sections/hero.css`, `css/sections/services.css`
- JS: `js/autoplay.js`, `js/extras.js`, `assets/premium/premium.js`
- Catálogo: `catalogo/index.html`, `catalogo/assets/css/catalogo.css`, `catalogo/assets/js/catalogo.js`
- Testes atualizados: `01-http`, `02-navegacao`, `04-interacoes`, `06-conteudo-seo`, `09-movimento`

**Removidos ou unificados:**
- `css/autoplay.css` e `css/sections/solutions.css` (o conteúdo foi para outros arquivos);
- fonte Manrope;
- capturas antigas e as cópias do portfólio no catálogo.

## 11. Dependências adicionadas

Nenhuma. A captura dos sites dos clientes usou o Playwright e as fontes @fontsource só na máquina de trabalho, fora do site.

## 12. Testes executados

- Suíte Playwright (Chromium), com 21 casos novos de redesign (RED-001 a RED-021, incluindo variações por largura).
- Os casos novos foram rodados contra a `main` antiga para provar que detectam o problema: 21 de 27 falharam lá. RED-011 e RED-020 passam nas duas versões.
- html-validate, com a configuração do projeto, em `index.html`, `404.html` e `catalogo/index.html`.
- Lighthouse antes e depois, no celular e no computador.
- Capturas em 9 larguras nas duas páginas, verificando rolagem lateral e erros de console.
- WhatsApp testado só até a abertura do link `wa.me`, interceptado. Nenhuma mensagem foi enviada.

## 13. Resultados dos testes

| Execução | Passaram | Falharam | Pulados |
|---|---|---|---|
| `main` antes | 355 | 5 | — |
| Redesign, rodada final | **387** | **0** | 25 (casos de outra largura de tela, por design) |

Conjunto instável repetido 4 vezes: 48 de 48. html-validate: sem erros.

## 14. Resultado do build

O site é estático, sem etapa de build. A verificação de produção foi:

- validação HTML sem erros;
- `vercel.json` válido;
- todos os recursos das páginas responderam 200 no servidor local de testes (suíte HTTP).

Nenhum deploy foi feito.

## 15. Métricas Lighthouse

| Página | Antes (`main`) | Depois |
|---|---|---|
| Home, celular | 94–96 · FCP ≈ 2,26 s | 90–93 · FCP ≈ 2,56 s |
| Home, computador | 100 | 100 |
| Catálogo, celular | 100 · FCP ≈ 1,22 s | 98–99 · FCP ≈ 1,55 s |
| Catálogo, computador | 100 | 100 |
| Acessibilidade, boas práticas e SEO | 100 | 100 em todas |

**A queda de 2 a 5 pontos no celular é uma escolha consciente.**

- Cerca de 200–300 ms vêm do `tokens.css` como arquivo separado. Um teste com ele embutido no CSS do catálogo trouxe o FCP para 1,35 s.
- Mantive o arquivo único porque ele garante um sistema só e fica em cache entre as páginas.
- Se a nota for prioridade, dá para gerar o CSS embutido numa etapa de build.

Uma rodada isolada da home no celular marcou 82 (LCP 4,2 s). Três rodadas seguidas deram 90–93, então foi variação da máquina.

JSONs completos: `lighthouse-antes.json` e `lighthouse-depois.json`.

## 16. Pendências identificadas

Atualizado na revisão final (ver `REVISAO-FINAL.md`):

1. **Tio Pet:** resolvido. As capturas foram refeitas a partir do site publicado.
2. **Capturas de Trio Vilela, Studio Monique Marques e Make Express:** foram feitas a partir do código dos repositórios. Se algum cliente mudou algo direto em produção, a captura pode não mostrar isso.
3. **FCP no celular:** com compressão igual à da Vercel, a diferença para a `main` cai para cerca de 30 ms (item 15 da revisão final).
4. **MDN Flow e NFC no catálogo:** textos e imagens mantidos como estavam.

---

## Comparativos (antes × depois)

| Arquivo | Mostra |
|---|---|
| `01-hero-computador.jpg` | Hero e faixa de projetos recentes |
| `02-portfolio-computador.jpg` | Case com capturas novas |
| `03-indicador-de-leitura.jpg` | Bug 03 |
| `04-servicos-computador.jpg` | Parágrafo × "Escolha por onde começar." |
| `05-hero-celular.jpg` | Hero no celular |
| `06-meio-da-home-celular.jpg` | Portfólio e serviços no celular |
| `07-catalogo-abertura-computador.jpg` | Abertura do catálogo |
| `08-catalogo-abertura-celular.jpg` | Abertura do catálogo no celular |
| `09-formulario-erro.jpg` | Bugs 01 e 02 |
