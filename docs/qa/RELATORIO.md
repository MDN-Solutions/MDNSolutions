# Auditoria técnica do site MDN Solutions

16/12/2026 · branch `auditoria-qa`, criada a partir da `main` no commit `6cd54d0` (o mesmo em produção, deploy `dpl_sFkiVTHJW7iZD8dFRRsXrNRiPb8Y`).
Nada foi publicado: sem push, merge ou deploy, e sem mudanças em DNS ou variáveis de ambiente.

## A. Resumo executivo

- **13 problemas encontrados e corrigidos.** Três deles estão visíveis em produção hoje:
  1. as placas NFC aparecem com "Foto oficial … a inserir";
  2. `/catalogo` sem barra abre sem CSS, JS, fontes e imagens;
  3. a rolagem automática da página inicial começa sozinha.
- **370 casos de teste** em 8 categorias. Resultado: 354 PASS, 3 FAIL e 13 BLOCKED.
  - Os 3 FAIL são verificações feitas no site publicado e confirmam os defeitos de produção acima. Na branch, os casos automáticos equivalentes passam.
  - Os 13 BLOCKED são 12 casos de Firefox/WebKit (o download desses navegadores é bloqueado neste ambiente; eles rodam no CI) e 1 caso de redirecionamento http→https que não pôde ser observado.
- **Linha de base:** 16 casos-chave rodados contra a `main` antes das correções. 15 falharam (`linha-de-base-main.json`), o que comprova que os testes detectam os defeitos.
- **Lighthouse local:** 97 a 100 em todas as categorias. axe-core: 0 violações WCAG 2.2 AA em 24 varreduras. HTML: 0 erros.

## B. Testes executados

| Ferramenta | Versão |
|---|---|
| Playwright | 1.66.0 |
| Chromium | Google Chrome for Testing 158.0.8127.107 |
| axe-core / @axe-core/playwright | 4.14.1 |
| html-validate | 11.29.0 |
| Lighthouse | 13.8.0 |
| Node | 22 |

**Ambiente:**
- `tests/server.mjs` imita a Vercel: `/catalogo` sem barra, 404 e cabeçalhos de `vercel.json`.
- Toda navegação externa é interceptada. O tráfego para fora vai para um proxy inexistente, então nenhuma mensagem real de WhatsApp foi aberta ou enviada.
- Produção foi verificada só por leitura, pela ferramenta da Vercel (`execucao-manual.json`).

**Matriz de telas:** 360×800, 375×812, 390×844, 414×896, 768×1024, 1024×768, 1280×800, 1440×900 e 1920×1080. Também foram emulados iPhone 13, Pixel 7, iPad e Galaxy S9+ no Chromium.

| Categoria | Casos | PASS | FAIL | BLOCKED |
|---|---:|---:|---:|---:|
| HTTP, domínios e rotas | 36 | 33 | 2 (produção) | 1 |
| Navegação | 35 | 35 | 0 | 0 |
| Responsividade | 62 | 62 | 0 | 0 |
| Interações e conversão | 43 | 43 | 0 | 0 |
| Acessibilidade e movimento reduzido | 50 | 50 | 0 | 0 |
| Conteúdo, imagens, assets e SEO | 46 | 45 | 1 (produção) | 0 |
| Performance, rede e segurança | 51 | 51 | 0 | 0 |
| Compatibilidade e regressão | 47 | 35 | 0 | 12 |
| **Total** | **370** | **354** | **3** | **13** |

O detalhe de cada caso (pré-condição, procedimento, esperado, real, status e evidência) está em [CASOS-DE-TESTE.md](CASOS-DE-TESTE.md). O resultado bruto está em `resultados.json`.

## C. Bugs corrigidos

| # | Arquivo | Problema | Causa | Solução | Teste |
|---|---|---|---|---|---|
| 1 | `catalogo/index.html`, `catalogo/assets/img/nfc/` | NFC com espaços reservados em produção | O commit das fotos entrou na branch depois do merge do PR #10 | Fotos oficiais (Google, WhatsApp, Instagram) trazidas para a branch, com `object-fit: contain` e alt descritivo | CONT-001 a 005, CONT-018 |
| 2 | `catalogo/index.html` | `/catalogo` sem barra abre sem estilo | Caminhos relativos (`assets/…`); a Vercel serve a página sem redirecionar | 30 caminhos trocados por absolutos `/catalogo/assets/…` | HTTP-004, HTTP-027 |
| 3 | `js/autoplay.js` | Rolagem automática começava sozinha em 2,5 s | Temporizador de início automático | Removido: a rolagem só começa pelo botão | INT-001 a 003 |
| 4 | `js/autoplay.js` | Tab, Esc e setas com o foco no botão não paravam a rolagem | `if (event.target === button) return` ignorava qualquer tecla | Só Enter e Espaço ficam com o botão; foco em outro elemento também para | INT-007, INT-013 |
| 5 | `catalogo/index.html`, `catalogo.js` | Catálogo sem pedido de orçamento organizado | Recurso ausente | Formulário acessível descrito no item D | INT-019 a 036 |
| 6 | `index.html` | Monique "Em desenvolvimento" com endereço vercel.app | Texto antigo | Domínio oficial, situação "No ar, com domínio próprio", seções atuais e capturas novas | CONT-007 a 009 |
| 7 | `catalogo/index.html` | Categorias diferentes entre páginas (Tio Pet, Monique) | Textos escritos em momentos diferentes | Alinhadas às da página inicial | CONT-010 |
| 8 | `index.html`, `services.css` | Página inicial mostrava 3 serviços sem caminho para o restante | Oferta completa só no catálogo | Parágrafo com os demais serviços e link para `/catalogo/#solucoes`; Catálogo também no rodapé | CONT-011, NAV-013, NAV-014 |
| 9 | `404.html` (novo) | 404 padrão da Vercel, sem caminho de volta | Arquivo inexistente | Página 404 da MDN com `noindex` e links para início e catálogo | HTTP-006, HTTP-007, SEO-018 |
| 10 | `catalogo.css` | Hover do botão principal com contraste 4,1:1 | Tom mais claro no hover | Hover mais escuro (#6A2FE0), contraste 6,2:1 | A11Y-020 |
| 11 | `index.html`, `catalogo/index.html` | Twitter Card só com `twitter:card`; catálogo sem dados estruturados | Metadados incompletos | Título, descrição e imagem nas duas páginas; JSON-LD WebPage, BreadcrumbList e Product (NFC R$ 79,90) | SEO-009, 010, 012 |
| 12 | `vercel.json` | Sem cabeçalhos de segurança; imagens e fontes do catálogo sem regra de cache | Configuração ausente | nosniff, Referrer-Policy, Permissions-Policy, X-Frame-Options e cache para `/catalogo/assets` | HTTP-017 a 023 |
| 13 | `sitemap.xml` | `lastmod` da página inicial de 05/11 | Não atualizado | 16/12/2026 | SEO-015 |

## D. Melhorias implementadas

- **Pedido de orçamento no catálogo:**
  - campos Nome\*, Solução\*, Empresa, Segmento e Descrição;
  - validação acessível: foco no primeiro erro, `aria-invalid`, mensagens ligadas por `aria-describedby` e região de status;
  - prévia da mensagem organizada e botão "Abrir no WhatsApp" com URL codificada;
  - nada é salvo nem enviado antes de a pessoa tocar no botão (sem requisição, sem armazenamento);
  - os 13 botões diretos de serviço continuam; sem JavaScript, o formulário some e os botões ficam.
- **Oferta e dados estruturados:** JSON-LD da página inicial ampliado só com serviços que o catálogo já oferece.
- **Testes e CI:**
  - suíte em `tests/` com `package.json` próprio, fora do site publicado (`.vercelignore`); a raiz continua sem build;
  - workflow `.github/workflows/qa.yml`: HTML, Lighthouse e Playwright em Chromium, Firefox e WebKit a cada PR;
  - verificação semanal de produção, somente leitura.
- **README** atualizado: estrutura, rolagem opcional, domínio da Monique e comandos de teste.

## E. Validação final

| Lighthouse (local) | Desempenho | Acessibilidade | Boas práticas | SEO | LCP | TBT | CLS |
|---|---:|---:|---:|---:|---:|---:|---:|
| Página inicial, celular | 97 | 100 | 100 | 100 | 2,1 s | 17 ms | 0 |
| Página inicial, computador | 100 | 100 | 100 | 100 | 0,5 s | 0 ms | 0,003 |
| Catálogo, celular | 100 | 100 | 100 | 100 | 1,1 s | 7 ms | 0 |
| Catálogo, computador | 100 | 100 | 100 | 100 | 0,3 s | 0 ms | 0 |

Os valores são de laboratório, com a limitação simulada padrão do Lighthouse numa máquina de 2 núcleos sem GPU.

- **axe-core:** 0 violações em 18 combinações de página e tela e em 6 estados (erros do formulário, mensagem pronta, menus abertos, 404, movimento reduzido).
- **HTML:** 0 erros no html-validate (preset `standard`) em `index.html`, `catalogo/index.html` e `404.html`.
- **Navegadores:** Chromium executado. Firefox e WebKit estão configurados no CI e ficaram BLOCKED aqui.
- **Git:** branch `auditoria-qa`, com commit local e sem push.

## F. Pendências e riscos

1. **Publicação.** Enviar a branch ao GitHub cria uma prévia na Vercel, e o merge na `main` publica o site. Os dois passos dependem de autorização. Depois do deploy, os casos HTTP-027, HTTP-031 e CONT-021 devem passar.
2. **Token do GitHub.** Para enviar `.github/workflows/qa.yml`, o token pode precisar da permissão `workflow`.
3. **Testes que faltam rodar:**
   - Firefox e WebKit, no CI ou com `npx playwright install firefox webkit`;
   - Safari e Android em aparelho real (os testes daqui são emulação);
   - redirecionamento http→https (HTTP-033).
4. **Site da Monique** (outro repositório): o canonical aponta para `monique-megahair.vercel.app`, não para o domínio próprio.
5. **Decisões para a MDN:**
   - Make Express e a demonstração de cadastro aparecem só no catálogo; a página inicial mantém três casos com capturas.
   - A tela do MDN Flow corta pela borda direita em 1280 px. O CSS documenta esse corte como intencional.
6. **Melhorias opcionais:**
   - O botão de rolagem automática fica no fim da ordem do teclado.
   - Ainda não há Content-Security-Policy; ela exige testar os scripts inline antes.

## G. Camada de movimento (branch `motion-premium`, sobre a `auditoria-qa`)

Inspirada nas técnicas de Lamborghini, Cuberto, Refokus, Landing Love e Awwwards. Nenhuma arte, modelo ou texto delas foi copiado.

- **Hero 3D:** monograma MDN em Three.js com uma rede de partículas. Só carrega no computador com mouse e WebGL, depois do evento `load`. No celular e com "reduzir movimento", a ilustração SVG original continua.
- **Rolagem suave (Lenis):** convive com o motor de cenas. As âncoras chegam ao mesmo ponto da âncora nativa, e o Lenis descansa enquanto a rolagem automática anda.
- **Cursor e botões:** cursor que segue o mouse ("Abrir" sobre projetos) e botões magnéticos, só com mouse.
- **Títulos:** revelados linha a linha (GSAP SplitText), com o texto preservado para leitores de tela.
- **Navegação entre páginas:** cortina na ida e volta entre a página inicial e o catálogo.
- **Catálogo:** faixa infinita com os serviços oficiais.
- **Bibliotecas:** GSAP 3.15.1, SplitText, Lenis 1.3.31 e three 0.187.0, servidas pelo próprio site (`assets/vendor/`, licenças em `LICENCAS.md`).

**Peso:**
- Página inicial: +~120 KB comprimidos de scripts de movimento.
- Hero 3D: 574 KB sem compressão (cerca de 148 KB com gzip), baixado só no computador.

**Testes:** 15 casos novos (MOT-001 a MOT-015). Total de 385 casos: 369 PASS, 3 FAIL (os mesmos defeitos de produção já corrigidos) e 13 BLOCKED.

| Lighthouse | Desempenho | Acessibilidade | Boas práticas | SEO |
|---|---:|---:|---:|---:|
| Página inicial, celular | 96 | 100 | 100 | 100 |
| Página inicial, computador | 100 | 100 | 100 | 100 |
| Catálogo, celular | 100 | 100 | 100 | 100 |
| Catálogo, computador | 100 | 100 | 100 | 100 |

Para gerar o hero de novo: `cd tools/hero3d && npm install && npm run build` (o resultado vai para `js/hero3d.min.js`).
