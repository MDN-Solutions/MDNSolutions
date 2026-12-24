# MDN Solutions — site estático

Abra `index.html` direto no navegador. Não precisa de build nem de servidor. Para testar do jeito
que a Vercel serve (inclusive `/catalogo` sem barra, a página 404 e os cabeçalhos de `vercel.json`),
use `node tests/server.mjs` e abra `http://127.0.0.1:4173/`.

```
index.html                 Conteúdo da página (seções marcadas com <!-- ===== NOME ===== -->)
404.html                   Página de endereço não encontrado (a Vercel usa este arquivo sozinha)
catalogo/                  Catálogo de soluções (página própria, com CSS, JS, fontes e imagens em catalogo/assets/)
robots.txt                 Libera a indexação e aponta para o sitemap
sitemap.xml                Páginas do site para o Google (página inicial e catálogo)
og-image.png               Imagem que aparece ao compartilhar o link (1200×630)
vercel.json                Cabeçalhos: segurança em todas as rotas e cache de fontes e imagens
.vercelignore              Deixa tests/, docs/ e .github/ fora do site publicado
tests/                     Testes automatizados (Playwright, axe-core, html-validate, Lighthouse); ver "Testes e QA"
docs/qa/                   Relatório da auditoria, casos de teste e resultados
.github/workflows/qa.yml   Roda os testes no GitHub a cada pull request (não publica nada)
css/
  base.css                 Fontes, variáveis (cores, tamanhos, espaçamentos), reset e utilitários
  components.css           Botões, logo e molduras de dispositivo (navegador e celular)
  header.css               Header fixo e menu mobile
  footer.css               Rodapé
  sections/                Um arquivo por seção: hero, projects, services, flow (MDN Flow), process, about, contact,
                           clients (faixa de logos de clientes)
  motion.css               Movimento extra (entradas escalonadas, micro-interações, barra de progresso)
  scenes/                  Cenas de rolagem (scrollytelling): core + hero, projects, services, process,
                           flow, about, closing e lite (movimentos extras do celular)
js/main.js                 Header, menu, link ativo, entrada ao rolar, ano no rodapé
js/motion/core.js          Núcleo de movimento: um só laço de quadros, progresso das cenas, inclinação pelo ponteiro
js/motion/scenes.js        Coreografia das seções (as fórmulas do movimento de cada cena)
js/motion/hero.js          Hero "Monumento" e a passagem para Projetos (3D ou versão em HTML)
js/hero3d.min.js           Cena Three.js do hero, gerada de tools/hero3d/ (baixada só depois do carregamento)
js/extras.js               Numerais que contam e % de leitura
js/autoplay.js             Rolagem automática opcional (só começa pelo botão; para ao tocar/rolar/teclar/focar)
css/autoplay.css           Botão da rolagem automática
assets/                    Fontes, logo, ícones, capturas dos projetos (assets/projects/), imagem de reserva do hero
                           (assets/hero/) e logos de clientes (assets/clients/)
```

## Como editar

- **Textos e links:** em `index.html`. Os links do WhatsApp seguem o formato
  `https://wa.me/5581998576040?text=<mensagem codificada>`.
- **Cores e espaçamentos globais:** variáveis no topo de `css/base.css` (ex.: `--c-violet`).
- **Estilo de uma seção:** arquivo com o nome dela em `css/sections/`. A coreografia de rolagem de
  cada uma fica em `css/scenes/` (veja "Cenas de rolagem" abaixo).
  As classes seguem o padrão `bloco__elemento--modificador` (ex.: `.case__title`).
- **Classes compartilhadas** (em `base.css`): `.section` (espaço do topo), `.section-head` e
  `.section-kicker` (legenda + título de seção), `.section-title`, `.lead`, `.location` e `.icon`.
- **Ícones:** ficam num sprite no início do `<body>`. Para usar:
  `<svg class="icon" width="20" height="20" aria-hidden="true"><use href="#icon-whatsapp" /></svg>`
- **Animação de entrada:** adicione `data-reveal="up"` a qualquer elemento.
- **Alvo de toque:** links e botões usam `min-height: var(--tap)` (44px). Mantenha em novos links.

## Projetos (seção "Projetos" e cena do hero)

Cada projeto é um `<li class="case">` em `index.html`, com capturas em `assets/projects/`:
`<nome>-desktop.webp` (1200×750, telas retina), `<nome>-desktop-sm.webp` (800×500, usada pelo
`srcset` e pelo hero) e `<nome>-mobile.webp` (300×649). Mantenha as capturas leves (WebP, qualidade
~70): elas são a maior parte do peso da página.

- **Só entra o que dá para comprovar.** Os textos e a ficha ("Seções", "Estado") foram conferidos no
  código de cada site. Ao atualizar um projeto, confira de novo; não acrescente números, depoimentos
  ou prazos que o cliente não tenha confirmado.
- **Link para o site no ar:** cada projeto tem o botão "Visitar site" (`.case__link`, abre em nova aba).
  Trio Vilela (`https://trio-vilela.vercel.app/`) e Tio Pet (`https://tio-pet.vercel.app/`) vêm dos
  nomes dos projetos no Vercel da MDN e foram conferidos pelo conteúdo de cada página; Studio Monique
  Marques usa o domínio próprio `https://www.estudiomoniquemarques.com.br/` (o mesmo do catálogo;
  o endereço `monique-megahair.vercel.app` continua respondendo, mas não é o oficial). Só publique um endereço confirmado; se um site mudar de endereço ou sair do ar,
  atualize ou remova o link do projeto. Modelo (dentro de `.case__body`, depois da ficha):
  `<div class="case__actions"><a class="button button--secondary button--sm case__link" href="https://…" target="_blank" rel="noopener noreferrer"><span>Visitar site</span><svg class="icon" width="16" height="16" aria-hidden="true"><use href="#icon-arrow-up-right" /></svg><span class="visually-hidden">do NOME (abre em nova aba)</span></a></div>`
- **Prévias no hero:** `.hero__recent-link` usa `<nome>-desktop-480.webp` (reduzida da captura de 1600 px). A
  primeira prévia precisa ser o primeiro projeto da lista: é ela que voa para dentro do D e pousa na captura.
- **Novo projeto:** copie um `<li class="case">`, troque textos e imagens e use `case--flip` para
  alternar o lado da imagem. A numeração (01, 02…) é automática.
- **Autorização:** nomes, marcas e capturas de clientes precisam do OK deles. Isso vale em especial
  para o Studio Monique Marques (a captura mostra a própria cliente).

## Endereço do site, Google e compartilhamento

- O endereço `https://www.mdnsolutions.com.br/` aparece em `index.html` (canonical, `og:url`,
  `og:image` e dados estruturados), em `robots.txt` e em `sitemap.xml`. Se o domínio principal
  mudar, troque nesses lugares.
- `og-image.png` deve ficar em 1200×630 (proporção 1,91:1) e leve; a atual tem 177 KB. Para trocar
  a arte, substitua o arquivo mantendo o nome. Redes sociais guardam a imagem antiga em cache por um
  tempo.
- A metatag `google-site-verification` no `<head>` mantém o site verificado no Google Search Console.
  Não remova.
- Ao incluir novas páginas, acrescente-as ao `sitemap.xml` e atualize o `<lastmod>`.
- `vercel.json` define o cache: fontes por 1 ano; imagens de `assets/` por 7 dias. Ao trocar uma
  imagem mantendo o nome, quem já visitou pode ver a antiga por até 7 dias (troque o nome do arquivo
  se precisar que mude na hora).
- Os dados estruturados (`Organization` + `ProfessionalService`, com os 3 serviços) só trazem informações que já estão no site. Não acrescente
  endereço, avaliações ou horários que não sejam reais e visíveis na página.

## Sistema visual

Linguagem: preto, grafite e branco, com violeta só como luz (brilhos e pontos de destaque). Detalhes de
"planta de projeto": linhas de cota (legendas e sublinhado do hero), quadriculado fino, marcas de
canto e fichas técnicas, para reforçar a ideia de solução feita sob medida.

Ritmo de cor ao longo da página (para não repetir a mesma seção escura com brilho e cartões): hero,
Projetos e Como funciona em preto; **Serviços em tom papel** (respiro claro); **MDN Flow em índigo**
(o produto próprio ganha um palco de outra cor); Sobre em preto com anéis em 3D; Contato num cartão
de vidro escuro.

| Item | Valor | Uso |
| --- | --- | --- |
| `--c-ink` | `#000` | Fundo da página |
| `--c-graphite`, `--c-graphite-2` | `#101010`, `#161616` | Cards e painéis |
| `--c-line`, `--c-line-strong` | `#242424`, `#3b3b3b` | Divisores e bordas |
| `--c-pencil` | `#9b9b9b` | Texto secundário (7,5:1 sobre o fundo; ainda passa de 4,5:1 com ~25% de apagado na cortina entre seções) |
| `--c-chalk` | `#c4c4c4` | Texto corrido (12:1 sobre o fundo) |
| `--c-paper`, `--c-white` | `#f3f3f3`, `#fff` | Títulos e botão principal |
| `--c-violet` | `139 108 255` | Acento da marca: brilhos e destaques, nunca como cor de texto |
| `--grid-line` | branco a 5,5% | Quadriculado dos fundos |
| `[data-tone="paper"]` | `--c-ink #efece4`, `--c-graphite #e6e2d8`, `--c-paper #1a1921` (texto), `--c-white #0c0b11` (texto mais forte), `--c-violet 92 58 240` | Seção clara (Serviços): os mesmos tokens são reatribuídos no escopo, então os componentes não mudam. Contrastes: texto 10,6:1, secundário 6:1, violeta 5,4:1 |

- **Tipografia:** Bricolage Grotesque (variável, pesos 200–800), escala fluida com `clamp()`
  (`--fs-*`; o título do hero tem a escala própria em `css/sections/hero.css`). Legendas em caixa alta com espaçamento largo. O mascote da logo
  nunca muda de cor.
- **Formas:** raios `--r-sm` 12px, `--r-md` 20px, `--r-lg` 32px e `--r-pill`.
- **Espaço:** `--space-section` entre seções; container de `75rem`.

## Movimento e 3D

Todo movimento fica desligado com `prefers-reduced-motion: reduce` (o conteúdo aparece pronto e as
cenas ficam paradas). Sem JavaScript o conteúdo e os links do WhatsApp aparecem normalmente; só o
menu do celular e a inclinação das cenas dependem dele. Nenhuma animação se repete sozinha: o que
se move responde ao ponteiro ou à rolagem (ou acontece uma vez, na entrada).

| Efeito | Objetivo | Mobile | Fallback |
| --- | --- | --- | --- |
| Hero "Monumento": letras MDN em 3D real (Three.js), desenhadas só quando algo muda | Presença de marca na primeira dobra | Mesma cena, enquadrada no D | Imagem parada da mesma cena (`assets/hero/`) |
| Cenas dos projetos (captura + celular em perspectiva) | Dar noção de tela e de profundidade | Inclina ao rolar | Composição parada |
| Brilho no vidro e no fundo (`--gx`, `--mx`) | Mostrar o que está em foco | Só com mouse | Sem brilho |
| Entrada do hero (uma vez, ~1,2 s) | Guiar o olhar do título para a cena | Igual | Aparece pronto |
| Passagem do hero para Projetos: a prévia do primeiro projeto entra no D, a câmera atravessa a letra e a tela pousa na captura | Ligar a marca ao trabalho num só gesto | Igual, com trilho mais curto | Sem WebGL a prévia em HTML cresce até o mesmo lugar; com movimento reduzido, fluxo normal |
| Entrada ao rolar (`data-reveal`) | Guiar a leitura | Igual | Conteúdo visível sem JS ou com movimento reduzido |
| Linha de "Como funciona" | Mostrar a ordem das etapas | Linha vertical | Linha já desenhada |
| Giroscópio 3D da seção "Sobre" (3 anéis em planos diferentes cruzando a logo) | Dar vida ao símbolo da marca | Os anéis giram ao rolar e inclinam com o dedo | Composição 3D parada |
| Entradas escalonadas dos projetos, títulos que se revelam, ícones que "saltam" (`css/motion.css`) | Guiar a leitura | Igual | Aparece pronto |
| Entradas laterais e com zoom (`left`/`right`/`zoom` em `data-reveal`) | Narrativa de leitura por seção | Igual | Aparece pronto |
| Fio violeta que se desenha no topo de cada seção | Transição entre blocos | Igual | Linha estática |
| Cards de projeto/serviço: elevação, borda e brilho no hover/foco | Feedback e hierarquia | Só foco por teclado | Sem movimento |
| MDN Flow: tela real "Receitas e despesas" em camadas 3D (`assets/flow/`: a tela recortada e dois destaques tirados dela, menu Financeiro e totais) | Mostrar o produto de verdade | Mesma tela; no celular só o destaque do menu | Estático |
| Serviços: janelas ilustrativas em 3D com etiquetas numeradas que acendem junto com o serviço em foco | Explicar o que cada serviço entrega | Não aparecem (cada serviço acende ao passar pelo centro) | Lista em papel |
| Barra de progresso de leitura no header | Mostrar onde se está na página | Igual (navegadores com `animation-timeline`) | Sem barra |
| Anel que se expande no botão do contato (2 ciclos, ~4,8 s) | Chamar atenção sem distrair | Igual | Parado |
| Brilho que atravessa o botão principal | Feedback de interação | Só com mouse | Sem brilho |
| Numerais "01, 02, 03" de "Como funciona" contam a partir de 0 (uma vez) | Dar ritmo à entrada da seção | Igual | Numerais prontos |
| Porcentagem de leitura no header (só telas largas) | Mostrar onde se está na página | Não aparece | Não aparece |
| Faixa de luz que segue o mouse nos serviços | Feedback de foco | Só com mouse | Sem brilho |
| Hover de links e botões | Feedback de interação | Não existe em toque | Mudança de cor e borda |

Fora do hero, o 3D é só CSS (`perspective`, `preserve-3d`, `translate3d`), com os valores escritos por
`js/motion/scenes.js` direto em cada elemento que se move.

**Cuidado ao mexer nas cenas:** elementos com `overflow`, `filter`, `opacity < 1` ou `contain`
"achatam" o 3D dos filhos. Entre `.about__world` ou `.case__scene` e as camadas não coloque nenhum desses.

## Cenas de rolagem (scrollytelling)

A página conta a história pela rolagem: o movimento acompanha a posição real do scroll, avança e
recua junto com ele e pára quando a rolagem pára. A rolagem em si nunca é capturada, travada ou
simulada (nada de `preventDefault` em `wheel`/`touch`, nada de "scroll jacking").

**Como funciona.** `js/motion/core.js` (JavaScript puro, sem biblioteca) tem o único laço de quadros da página. A cada
quadro ele lê `window.scrollY`, calcula o progresso de cada trilho `[data-scene]` e chama a coreografia da cena
(`js/motion/scenes.js` e `js/motion/hero.js`), que escreve `transform`, `translate`, `scale`, `rotate` e `opacity`
direto nos elementos que se movem. Parado, o laço dorme: nenhum quadro é pedido. O CSS de `css/scenes/` cuida só do
layout dos palcos.

| Valor | Significado |
| --- | --- |
| `e` | entrada: 0 a 1 enquanto o topo do trilho sobe do rodapé ao topo da tela |
| `q` | história: 0 a 1, o avanço da cena (com o palco fixo, é a distância rolada com ele preso) |
| `x` | saída: 0 a 1 (com `data-tail`, é a "cortina": a próxima seção sobe e cobre o palco) |
| `st` | só com `data-stations="N"`: posição de 0 a N-1, com pausas (`data-hold`) em cada item |

**Regra principal: nunca grave valor de rolagem em variável CSS de uma seção.** Variáveis são herdadas, e cada escrita
recalculava o estilo da seção inteira; era a causa das travadas da versão anterior. O caso de teste HERO-010 confere.

**Modos**, definidos em `html[data-scenes]` por `window.MDNMotion` (script no `<head>`, antes da primeira
pintura; `js/motion/core.js` só o reaplica quando a tela muda). Cada recurso tem o seu requisito, e faltar um só
não desliga tudo:

| Modo | Quando | O que é |
|---|---|---|
| `pin` | ≥ 60em de largura, ≥ 36em de altura e `svh`, `cqw` e `overflow: clip` | Trilhos `[data-pin]` altos; o palco (`[data-pinbox]`) fica fixo (`position: sticky`) durante a história |
| `lite` | qualquer outra tela, com `translate`/`scale`/`rotate` individuais | Nada fixo; as mesmas cenas viram efeitos na rolagem normal (linha do processo vertical, serviços que acendem no centro, projetos que chegam à tela). Sem `svh`, `cqw` ou `overflow: clip` o CSS usa alternativas (`@supports not`) |
| (sem o atributo) | "reduzir movimento" ligado, sem transformações individuais, sem `matchMedia`, sem JS ou motor com erro | Página estática, em fluxo normal, com todo o conteúdo e os links. Sem "reduzir movimento", as entradas por observador (`data-reveal`) continuam, com `transform` no lugar de `translate` se preciso |

O **motivo** fica em `<html data-scenes-why>` e no console (`[MDN] Cenas de rolagem: ...`; aviso quando falta
recurso ou há erro): `pin`, `lite:tela-pequena`, `lite:sem-cqw` (e `svh`, `overflow-clip`),
`off:movimento-reduzido`, `off:sem-transformacoes-individuais`, `off:sem-matchMedia`, `off:motor-nao-iniciou`,
`off:erro-no-motor`, `off:sem-detector`. Para depurar, abra o console e leia `document.documentElement.dataset`
(`scenes`, `scenesWhy`, `engine`) e `window.MDNMotion.features`.

Plano B das entradas (`js/main.js`): sem `IntersectionObserver`, ou se ele não responder em 2 s, ou se o
`matchMedia` não tiver `addEventListener` (Safari 13 e anteriores), nada fica escondido. Cada parte do
`main.js` (menu, entradas) roda isolada, para um erro em uma não impedir a outra.

Movimentos do celular em `css/scenes/lite.css`: caso de projeto sobe e cresce até o centro (celular da captura
em outra velocidade), serviço em foco desliza e o ícone gira, etapas do processo entram pela esquerda quando
a linha chega, anéis do Sobre giram mais, botão do contato ganha presença. Textos dos projetos entram cada
um quando aparecem (`data-reveal` em cada bloco), não pelo cartão inteiro.

| # | Cena | O que a rolagem faz (telas largas) | Celular (`lite`) |
| --- | --- | --- | --- |
| 1 | Hero | Palco fixo; o texto sai, a prévia do Trio Vilela voa até o vão do D, a câmera atravessa a letra e a tela pousa na captura do projeto, enquanto o fundo se abre | A mesma história, também com o palco fixo, em trilho mais curto |
| 2 | Projetos | Trilho horizontal (Trio Vilela, Tio Pet, Studio Monique Marques) conduzido pela rolagem vertical, com pausa em cada projeto, perspectiva e profundidade; a navegação inferior vira links para cada painel | Lista vertical (sem trilho) com imagem e texto em velocidades diferentes |
| 3 | Transições | A folha seguinte sobe cobrindo o palco: hero → projetos (o fundo do hero se abre e Projetos já está embaixo), projetos → serviços (a folha se deita em perspectiva), processo → MDN Flow (mudança de tom para índigo), Sobre → Contato (cúpula que se achata) | Rolagem normal |
| 4 | Serviços | Seção em papel: o serviço em foco acende (barra violeta) e a janela ilustrativa dele (wireframe genérico, não é projeto) vem à frente em 3D, com etiquetas numeradas | Cada serviço acende ao passar pelo centro |
| 5 | Como funciona | Linha horizontal em zigue-zague que se desenha com a rolagem; marcador com a logo na ponta; cada etapa liga quando a linha passa | Linha vertical que se desenha |
| 6 | MDN Flow | Tela real do sistema que vem de longe, avança ao primeiro plano e abre em profundidades diferentes (tela ao fundo, menu e totais à frente); texto e botão "Solicitar demonstração" ficam inteiros desde a chegada | Mesmo avanço, mais contido |
| 7 | Sobre | Anéis em planos diferentes giram com a rolagem, a "câmera" dá a volta e se aproxima, o brilho muda de lado e o texto acende na ordem de leitura | Anéis e câmera ligados à passagem pela tela |
| 8 | Encerramento | O Contato sobe e fica fixo; símbolo, celular e a conversa do hero e anéis convergem para o botão do WhatsApp, que acende no fim; título palavra por palavra | Os elementos saem de uma faixa abaixo do botão e entram nele |

As ilustrações são decorativas (`aria-hidden`) e não mostram métricas, telas ou funções inventadas.
O MDN Flow usa uma tela real (com `alt` descritivo e sem dados de clientes); os wireframes de serviços são esquemas genéricos.

**Ajustes comuns.**

- *Duração de uma cena fixa:* `height: calc(100svh * N)` do trilho, no arquivo da cena em
  `css/scenes/` (1 tela é o palco; o resto é rolagem de história; com `data-tail`, a última tela é a
  cortina da próxima seção).
- *Durações do hero:* 3,45 telas no computador e 2,5 no celular (`css/scenes/hero.css`). Projetos começa por baixo do
  hero (`margin-top` negativo e `data-lead`); se mudar uma altura, ajuste a outra e rode os casos HERO-001 a HERO-007.
- *Seção clara:* `data-tone="paper"` na `<section>` reatribui os tokens de cor (veja "Sistema
  visual"); evite `#fff`/`#000` fixos nos componentes dessa seção.
- *Pausa de cada projeto/serviço:* `data-hold` (0 a 0,45) no trilho; *quantidade de itens:* `data-stations`.
- *Quando o movimento começa/termina:* as fórmulas usam `q`, `e` e `x`
  (ex.: `clamp((q - 0.2) / 0.5)` = "de 20% a 70% da história").
- *Última seção da página:* `data-q="end"` (+ `data-q-anchor="<seletor>"`) faz o progresso ir da
  chegada do elemento até um pouco acima do meio da tela (ou o fim do documento).
- *Telas baixas (notebook com barras do navegador, ~600 a 740 px de altura):* o conteúdo de cada
  palco precisa caber entre o header e o pé da tela. Por isso tamanhos e espaços dos palcos usam
  `svh` (`clamp(mín, n svh, máx)`, com o máximo igual ao layout original) e há faixas
  `@media (max-height: 46em)` / `(max-height: 40em)` (ex.: o "Como funciona" vira uma linha reta, o
  "Serviços" esconde a chamada). Ao criar ou mexer numa cena, confira de 576 a 1080 px de altura e de
  960 a 1920 de largura; abaixo de 36em de altura a página usa o modo `lite`.
- *Desligar tudo:* tire o script do `<head>` que define `window.MDNMotion`, os três de `js/motion/` e os links de
  `css/scenes/`; a página volta ao layout estático. Só os extras do celular: tire `css/scenes/lite.css`.

**Cuidado:** o palco fixo usa `overflow: clip`. O que sair do palco (ex.: blocos que crescem com a
rolagem) é cortado; em `lite`, quem pode estourar a largura precisa de `overflow: clip` no pai.

**Teste de recursos ausentes:** para simular um navegador sem `cqw`, `svh`, `overflow: clip` ou `translate`, injete
um script antes da página que faça `CSS.supports` devolver `false` para o recurso (no Playwright:
`context.add_init_script`) e confira `data-scenes-why` e a rolagem. Para o plano B das entradas, apague
`window.IntersectionObserver`.

## Como conferir uma mudança

Rode os testes automatizados (seção "Testes e QA") e faça a conferência visual:

1. `node tests/server.mjs` e abra `http://127.0.0.1:4173/`.
2. Percorra a página de cima a baixo, depois de baixo para cima, parando no meio das animações e
   rolando devagar e rápido: nada pode ficar sumido, cortado ou sobreposto.
3. Teste de 960×576 a 1920×1080 (modo `pin`) e em celular (~390×844, modo `lite`): sem rolagem
   horizontal e com o texto de cada palco cabendo entre o header e o pé da tela.
4. Ligue "Reduzir movimento" no sistema (a página vira estática) e desligue o JavaScript (todo o
   conteúdo e os links continuam lá).
5. Navegue só pelo teclado (Tab/Shift+Tab: foco sempre visível, inclusive nos links "Visitar site" e
   no botão do MDN Flow), use os links do menu, o botão Voltar do navegador e links com `#`
   (ex.: `/#tio-pet`).

## Rolagem automática

`js/autoplay.js`: opcional. A página só desce sozinha depois que a pessoa toca no botão fixo "Rolagem automática"; o mesmo
botão pausa ("Pausar rolagem"). Para em qualquer toque, roda do mouse, tecla de navegação (inclusive Tab e Esc com o foco no
próprio botão), clique em link/botão, arrasto da barra ou quando o foco vai para outro elemento. Para no fim da página e com a
aba em segundo plano; com "reduzir movimento" o botão nem aparece. Velocidade: ~28% da altura da
tela por segundo (entre 170 e 380 px/s), ajustável em `speed()`. Para desligar: remova o `<script>` e o `<link>` do `index.html`.

### Desempenho da rolagem

Medianas de 5 passadas pela página inteira no Chrome com CPU 4x mais lenta, sem placa de vídeo (dezembro de 2026), antes e
depois da troca de `js/scenes.js` pelos módulos de `js/motion/`. Computador em 1440×900, celular em 390×844 com toque.

| Métrica | Computador antes | Computador depois | Celular antes | Celular depois |
| --- | --- | --- | --- | --- |
| Tarefas longas (> 50 ms) | 40 | 4 | 1 | 0 |
| Recalcular estilo | 2.606 ms | 690 ms | 4.857 ms | 909 ms |
| Quadro p95 | 150 ms | 66,7 ms | 49,9 ms | 33,4 ms |
| Quadros desenhados | 233 | 432 | 809 | 888 |

"Depois" é a versão que essa máquina recebe (hero em HTML, porque o 3D é recusado sem aceleração de vídeo). O 3D precisa ser
conferido em aparelho com placa de vídeo.

## Testes e QA

Os testes ficam em `tests/`, com o próprio `package.json`: nada disso vai para o site publicado
(`.vercelignore`) e a raiz continua sem dependências e sem build.

```
cd tests
npm ci                                   # instala Playwright, axe-core, html-validate e Lighthouse
npx playwright install chromium          # ou: CHROME_PATH=/usr/bin/google-chrome para usar um Chrome já instalado
npm run validate:html                    # HTML válido (index.html, catalogo/index.html, 404.html)
node server.mjs & npm run lighthouse     # Lighthouse celular e computador → docs/qa/lighthouse/resumo.json
npx playwright test                      # suíte completa (sobe o servidor local sozinha)
npm run report                           # gera docs/qa/CASOS-DE-TESTE.md a partir dos resultados
```

- `tests/server.mjs` imita a Vercel: `/catalogo` e `/catalogo/` servem o catálogo, rota inexistente
  devolve `404.html` com status 404 e os cabeçalhos de `vercel.json` são aplicados.
- Cada caso tem ID, pré-condição, procedimento, resultado esperado e resultado real; o resultado
  sai em `docs/qa/resultados.json` (PASS, FAIL, BLOCKED com motivo ou NOT RUN).
- Toda navegação para fora do site é interceptada: os testes nunca abrem o WhatsApp, o Instagram ou
  os sites de clientes de verdade; só conferem o endereço e a mensagem gerados.
- Casos de produção (prefixo "Produção" no nome) só leem o site publicado e rodam com
  `PROD_URL=https://www.mdnsolutions.com.br npx playwright test -g "Produção"`.
- Firefox e WebKit: `npx playwright install firefox webkit`; os casos COMP-011 a COMP-026 usam esses
  navegadores e ficam BLOCKED quando eles não estão instalados.
- No GitHub, `.github/workflows/qa.yml` roda tudo isso em cada pull request e envia os resultados como
  artefato. O workflow não publica, não faz deploy e não muda a produção.

## Movimento (GSAP, Lenis e hero 3D)

- `assets/premium/premium.css` e `premium.js` (nas duas páginas): rolagem suave (Lenis), cursor, botões
  magnéticos, títulos por linha (SplitText) e a cortina entre página inicial e catálogo. Com "reduzir movimento"
  nada disso roda. Na página inicial o Lenis roda dentro do laço de `js/motion/core.js` e só com mouse.
- `assets/vendor/`: GSAP, SplitText e Lenis copiados dos pacotes npm, sem CDN (licenças em LICENCAS.md).
- `js/hero3d.min.js`: letras MDN em Three.js, geradas de `tools/hero3d/hero3d.src.js`
  (`cd tools/hero3d && npm install && npm run build`). O módulo não tem laço nem ouvintes: `criar()` devolve
  `medir`, `desenhar`, `reduzir` e `destruir`, e quem chama é `js/motion/hero.js`.
  - Baixa só depois do load, com WebGL 2 acelerado, sem economia de dados e com mais de 2 GB de memória informada.
  - Sem isso, ou se o aparelho não acompanhar nem na resolução menor, fica a versão em HTML da mesma história.
  - Para testar o 3D sem placa de vídeo: `window.MDN_WEBGL_POR_SOFTWARE = true` antes da página carregar.
- `assets/hero/monumento-*.webp`: imagem parada da mesma cena. Se mudar letras, luz ou câmera, gere de novo a partir
  do canvas no ponto 0, para a troca continuar imperceptível.
- A faixa de serviços do catálogo está no HTML (`.ticker`); se a oferta mudar, atualize a lista ali.

