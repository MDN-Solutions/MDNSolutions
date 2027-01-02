# MDN Solutions

<p align="center">
  <img src="./og-image.png" alt="MDN Solutions — soluções digitais" width="860">
</p>

<p align="center">
  <strong>Site institucional, catálogo de soluções e demonstrações interativas da MDN Solutions.</strong>
</p>

<p align="center">
  <a href="https://www.mdnsolutions.com.br/">Site oficial</a> ·
  <a href="https://www.mdnsolutions.com.br/catalogo/">Catálogo</a> ·
  <a href="https://www.mdnsolutions.com.br/demonstracoes/">Demonstrações</a> ·
  <a href="https://www.mdnsolutions.com.br/duvidas/">Dúvidas</a>
</p>

<p align="center">
  <strong>Stack:</strong> HTML5 · CSS3 · JavaScript · CSS Motion · Playwright · axe-core · Lighthouse · Vercel
  <br>
  <a href="https://github.com/MDN-Solutions/MDNSolutions/actions/workflows/qa.yml">Ver workflow de QA no GitHub Actions</a>
</p>

---

## Visão visual

As imagens abaixo são arquivos reais versionados neste repositório. Como o README fica na raiz, as referências usam caminhos relativos do próprio repositório para que o GitHub resolva os arquivos diretamente.

<table>
  <tr>
    <td align="center" width="50%">
      <a href="./assets/projects/trio-desktop-720.webp">
        <img src="./assets/projects/trio-desktop-720.webp" alt="Captura desktop do projeto Trio Vilela apresentado no portfólio" width="100%">
      </a>
      <strong>Trio Vilela</strong><br>Projeto apresentado na seção de portfólio.
    </td>
    <td align="center" width="50%">
      <a href="./assets/projects/tiopet-desktop-720.webp">
        <img src="./assets/projects/tiopet-desktop-720.webp" alt="Captura desktop do projeto Tio Pet apresentado no portfólio" width="100%">
      </a>
      <strong>Tio Pet</strong><br>Projeto apresentado na seção de portfólio.
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <a href="./assets/projects/monique-desktop-720.webp">
        <img src="./assets/projects/monique-desktop-720.webp" alt="Captura desktop do site do Studio Monique Marques" width="100%">
      </a>
      <strong>Studio Monique Marques</strong><br>Projeto apresentado na seção de portfólio.
    </td>
    <td align="center" width="50%">
      <a href="./assets/projects/makeexpress-desktop-720.webp">
        <img src="./assets/projects/makeexpress-desktop-720.webp" alt="Captura desktop da loja Make Express" width="100%">
      </a>
      <strong>Make Express</strong><br>Projeto apresentado na seção de portfólio.
    </td>
  </tr>
</table>


> **Sobre o GIF animado:** o repositório ainda não contém uma gravação da página em movimento. Para evitar publicar uma animação fabricada ou um arquivo quebrado, esta revisão inclui um gerador local de GIF que grava a página pública de verdade com Playwright e FFmpeg. As instruções estão em [Gerar uma captura animada do site](#gerar-uma-captura-animada-do-site).

## Navegação rápida

- [Visão visual](#visão-visual)
- [Visão geral e páginas públicas](#visão-geral)
- [Arquitetura e tecnologias](#arquitetura-e-tecnologias)
- [Estrutura e organização do repositório](#estrutura-do-repositório)
- [Executar localmente](#executar-localmente)
- [Testes, qualidade e captura animada](#testes-e-qualidade)
- [Segurança, privacidade e acessibilidade](#segurança-privacidade-e-comportamento)
- [SEO e publicação](#seo-e-publicação)
- [Documentação complementar](#documentação-complementar)
- [Guia técnico detalhado](#guia-técnico-detalhado)

## Visão geral

Este repositório contém o frontend do site institucional da **MDN Solutions**. A aplicação é construída com HTML, CSS e JavaScript e publicada como site estático na Vercel. A raiz do projeto não exige etapa de build nem instalação de dependências para servir o site; as dependências de automação ficam isoladas em `tests/`.

O site apresenta a empresa, seus projetos, seu catálogo de soluções e experiências interativas que ajudam visitantes a entender possibilidades para o próprio negócio e iniciar uma solicitação de orçamento.

## Páginas públicas

| Rota | Finalidade |
| --- | --- |
| [`/`](https://www.mdnsolutions.com.br/) | Apresentação da MDN Solutions, projetos, serviços, processo de trabalho, MDN Flow e contato. |
| [`/catalogo/`](https://www.mdnsolutions.com.br/catalogo/) | Catálogo das soluções e caminhos para conhecer ou solicitar uma proposta. |
| [`/demonstracoes/`](https://www.mdnsolutions.com.br/demonstracoes/) | Experiências configuráveis para visualizar exemplos de site, catálogo, agenda e painel. |
| [`/duvidas/`](https://www.mdnsolutions.com.br/duvidas/) | Respostas para dúvidas comuns antes do contato. |
| [`/orcamento/`](https://www.mdnsolutions.com.br/orcamento/) | O orçamento em cinco etapas, aberto direto: o endereço para compartilhar. |
| [`/criacao-de-sites-olinda-recife/`](https://www.mdnsolutions.com.br/criacao-de-sites-olinda-recife/) | Para quem procura "criação de sites" na região: projetos daqui, por onde começar em cada ramo e o que muda preço e prazo. |
| [`/privacidade/`](https://www.mdnsolutions.com.br/privacidade/) | O que fica no navegador, o que vai para o WhatsApp e como está a medição. |
| `404.html` | Página apresentada para endereços não encontrados. |

## Principais experiências

- **Projetos:** apresentação de trabalhos como Trio Vilela, Tio Pet, Studio Monique Marques e Make Express. As informações exibidas devem continuar limitadas ao que pode ser confirmado nos projetos.
- **Catálogo:** organização das soluções oferecidas, incluindo experiências relacionadas a pedidos, placa NFC e MDN Flow.
- **Demonstrações interativas:** exemplos configuráveis por tipo de negócio, identidade visual e composição. Os dados usados nos exemplos são fictícios e servem apenas para demonstração.
- **Orçamento guiado:** fluxo em etapas que organiza as escolhas do visitante e prepara uma mensagem para contato pelo WhatsApp.
- **Exploração de projetos:** visualização dos projetos dentro da experiência do site, além dos links para abrir os endereços publicados.
- **Perguntas frequentes:** conteúdo de apoio que conecta dúvidas a páginas, exemplos ou caminhos de contato.

## Arquitetura e tecnologias

| Camada | Implementação |
| --- | --- |
| Estrutura | HTML estático, com páginas independentes. |
| Estilos | CSS organizado em base, componentes, seções e cenas de movimento. |
| Interações | JavaScript dividido entre funcionalidades gerais, movimento e módulos carregados sob demanda. |
| Movimento e animação | CSS, Three.js no hero quando o dispositivo atende aos requisitos, além de GSAP e Lenis em experiências específicas. |
| Hospedagem | Vercel. |
| Qualidade | Playwright, axe-core, html-validate e Lighthouse, mantidos em `tests/`. |



### Fluxo de execução

```mermaid
flowchart TD
    A[Visitante] --> B[HTML da rota]
    B --> C[CSS base e componentes]
    B --> D[JavaScript principal]
    D --> E[Motor de movimento]
    D --> F[Módulos sob demanda]
    F --> G[Pedido e orçamento]
    F --> H[Visor e demonstrações]
    G --> I[Mensagem preparada para revisão]
    I --> J[WhatsApp]
    H --> K[Estado da sessão e link compartilhável]
    B --> L[Assets estáticos]
    C --> L
    E --> M[Fallback sem movimento]
```

**Leitura do fluxo:** o HTML fornece estrutura e conteúdo; CSS e JavaScript acrescentam a experiência visual. Os módulos de maior escopo são carregados quando necessários. O fluxo de orçamento prepara o texto para revisão antes de abrir o WhatsApp. As demonstrações trabalham com dados fictícios e não devem ser tratadas como cadastros reais.

A aplicação prioriza carregamento progressivo e alternativas: recursos visuais mais pesados são adiados quando possível, o hero possui alternativa em HTML/imagem e o movimento respeita `prefers-reduced-motion`. A ausência de um recurso avançado não deve impedir o acesso ao conteúdo principal.

## Estrutura do repositório

```text
.
├── index.html                 # Página inicial
├── 404.html                   # Página de endereço não encontrado
├── catalogo/                  # Catálogo de soluções
├── demonstracoes/             # Experiências interativas
├── duvidas/                   # Perguntas frequentes
├── orcamento/                 # Orçamento em etapas com endereço próprio
├── criacao-de-sites-olinda-recife/ # Página de serviço local
├── privacidade/               # Aviso de privacidade
├── css/                       # Estilos globais, componentes, seções e cenas
├── js/                        # Navegação, interações e motor de movimento
├── assets/                    # Fontes, imagens, ícones e recursos locais
├── tests/                     # Suíte automatizada e servidor local de teste
├── tools/                     # Scripts de geração e atualização de conteúdo
├── docs/                      # Guias, eventos e documentação de QA
├── .github/workflows/         # Testes de cada mudança (qa.yml) e vigia do site no ar (vigia.yml)
├── robots.txt                 # Regras para robôs de busca
├── sitemap.xml                # Mapa das páginas públicas
└── vercel.json                # Cabeçalhos de segurança, cache e redirecionamento na Vercel
```

### Organização por responsabilidade

| Diretório | Responsabilidade | Quando consultar |
| --- | --- | --- |
| `assets/clients/` | Marcas dos clientes, na faixa que anda no fim da página inicial, com botão de pausa. Até 32 KB cada (PES-002). | Ao atualizar a lista de clientes e suas autorizações de uso. |
| `assets/flow/` | Tela do MDN Flow usada nas duas páginas. `flow-exemplo-*` sai de `tools/flow/gerar.mjs`: a tela real com lançamentos de exemplo por cima. | Ao atualizar as telas ilustrativas do produto. |
| `assets/fonts/` | Arquivos tipográficos locais e respectivas licenças. | Ao trocar fontes ou revisar redistribuição. |
| `assets/hero/` | Imagens estáticas e alternativas visuais do hero. | Ao alterar a arte da abertura ou seu fallback. |
| `assets/img/` | Logo, favicon, ícones e QR Code. | Ao atualizar identidade visual ou contatos. |
| `assets/premium/` | Funcionalidades carregadas sob demanda: pedido, orçamento, visor, NFC e caixa. | Ao mudar uma interação específica. |
| `assets/projects/` | Capturas WebP desktop e mobile dos projetos. | Ao incluir ou revisar um projeto do portfólio. |
| `assets/shared/` | Tokens, `partes.css` (botões, cabeçalho, botão de WhatsApp e rodapé de todas as páginas) e `movimento.css` (troca de página, entradas e resposta ao mouse de todas as páginas). | Ao alterar comportamento ou estilo reutilizado. |
| `assets/vendor/` | Bibliotecas de terceiros locais e licenças. | Ao atualizar GSAP, SplitText, Flip ou Lenis. |
| `css/inicio.css` | O CSS da página inicial numa folha só, gerado por `tools/css/juntar.mjs`. | Nunca se edita: mude os arquivos abaixo e rode o gerador. |
| `css/sections/` | Estilos de cada seção de conteúdo. | Ao alterar aparência ou layout de uma seção. |
| `css/scenes/` | Layouts e adaptações das cenas ligadas à rolagem. | Ao alterar palco, trilho ou fallback visual. |
| `js/motion/` | Motor, gestos, cenas e desenhos do movimento. | Ao mudar a coreografia ou o cálculo de progresso. |
| `docs/` | Guias funcionais, eventos e documentação de QA. | Antes de alterar regras documentadas. |
| `tests/e2e/` | Casos Playwright organizados por área de comportamento. | Ao criar ou corrigir testes ponta a ponta. |
| `tests/scripts/` | Utilitários para relatórios, Lighthouse e capturas. | Ao automatizar uma tarefa de manutenção. |
| `tools/partes/` | Menu, rodapé, número do WhatsApp, mensagens e a chave da medição: um lugar para todas as páginas. | Ao mudar qualquer um deles. |
| `tools/atualizar.mjs` | Roda todos os geradores de página, CSS e política de segurança. | Antes de enviar qualquer mudança. |
| `tools/seguranca/` | Monta a política de conteúdo (CSP) de `vercel.json`. | Ao mudar um script escrito no HTML ou incluir um projeto. |
| `tools/vigia/` | Abre as páginas no ar e diz o que não respondeu. | Ao mudar o que o vigia confere. |
| `tools/` | Fontes e geradores de conteúdo/arte. | Ao regenerar assets derivados. |
| `.github/workflows/` | Testes de cada mudança e vigia do site. | Ao mudar o pipeline de QA ou a frequência do vigia. |

Os testes, documentos internos e ferramentas de geração são excluídos do conteúdo publicado por meio de `.vercelignore`.

## Executar localmente

### Pré-visualização rápida

Para uma conferência simples da página inicial, abra `index.html` no navegador. Essa opção não reproduz todas as regras de roteamento, headers e respostas da Vercel.

### Simular a publicação local

Use Node.js 22 ou compatível com o ambiente de CI. Na raiz do repositório, execute:

```bash
node tests/server.mjs
```

Depois, acesse `http://127.0.0.1:4173/`. Esse servidor de teste reproduz comportamentos importantes da publicação, incluindo `/catalogo` e `/catalogo/`, a resposta 404 e os headers definidos em `vercel.json`.

## Testes e qualidade

A suíte automatizada fica isolada em `tests/`, com dependências próprias. Ela não é necessária para publicar o site.

| Ferramenta | Uso no projeto |
| --- | --- |
| Playwright | Fluxos funcionais, navegação, responsividade, compatibilidade e regressões. |
| axe-core | Verificações automatizadas de acessibilidade integradas aos testes. |
| html-validate | Validação estrutural das páginas HTML. |
| Lighthouse | Relatórios de performance, acessibilidade, SEO e boas práticas. |

### Instalação e execução

Em um terminal:

```bash
cd tests
npm ci
npx playwright install chromium firefox webkit
```

Para validar o HTML e executar a suíte, ainda dentro de `tests/`:

```bash
npm run validate:html
npx playwright test
npm run report
```

Para gerar o relatório Lighthouse, mantenha o servidor local ativo em outro terminal (`cd tests && node server.mjs`) e execute:

```bash
cd tests
npm run lighthouse
```

Os resultados automatizados são registrados em `docs/qa/`. Os casos documentam pré-condições, passos, resultado esperado e resultado observado; situações não executadas devem permanecer identificadas como bloqueadas ou não executadas.

### Verificações no site publicado

O projeto também possui um conjunto separado de verificações de produção. Ele faz somente leituras do site publicado e não deve enviar formulários, abrir conversas reais nem alterar dados.

```bash
cd tests
npm ci
npx playwright install chromium
npm run test:prod
```

### Gerar uma captura animada do site

O repositório inclui um script para gravar a página pública real em uma animação GIF. A captura percorre a página de cima para baixo e retorna ao início, mantendo o movimento vinculado à rolagem. Ela é gerada localmente: não depende de TinyFish, serviço externo de captura ou API paga.

Pré-requisitos: Node.js compatível com a suíte de testes, Chromium do Playwright e FFmpeg instalado no sistema.

```bash
cd tests
npm ci
npx playwright install chromium
npm run capture:gif
```

Por padrão, o arquivo é salvo em `docs/media/site-overview.gif`. Para gravar uma URL diferente, defina `SITE_URL` antes do comando:

```bash
SITE_URL=https://www.mdnsolutions.com.br/catalogo/ npm run capture:gif
```

O gerador não envia formulários nem interage com WhatsApp: ele apenas abre a página e registra quadros durante a rolagem. Depois de conferir o resultado, adicione o GIF ao Git e use um link absoluto no README para que a visualização também funcione fora do clone local.

Instalação do FFmpeg, caso ainda não esteja disponível:

```bash
# macOS com Homebrew
brew install ffmpeg

# Fedora
sudo dnf install ffmpeg

# Debian ou Ubuntu
sudo apt-get install ffmpeg
```

### GitHub Actions

O workflow [`QA do site`](.github/workflows/qa.yml) executa validações em pull requests e atualizações da branch `main`. Também oferece execução manual e uma rotina agendada de verificações somente de leitura em produção. Os relatórios são publicados como artefatos do workflow.

**O workflow de QA não faz deploy, não publica alterações e não modifica o ambiente de produção.**

O [`Vigia do site`](.github/workflows/vigia.yml) abre as páginas no ar a cada 15 minutos e cria um aviso (*issue*) quando alguma não responde. As ações usadas nos dois arquivos ficam fixadas pelo hash da versão (SEG-008).

## Segurança, privacidade e comportamento

- `vercel.json` configura headers HTTP para as rotas do site: `Content-Security-Policy`, `Cross-Origin-Opener-Policy`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` e `X-Frame-Options`.
- A política de conteúdo só deixa rodar arquivos do próprio site e os scripts escritos no HTML, cada um pelo hash. Ela sai de `node tools/seguranca/csp.mjs`: nada de `onclick` ou `onsubmit` no HTML, e projeto novo no visor entra sozinho (SEG-001 a SEG-005). Vai só nas páginas: em script, estilo, imagem e fonte ela não age e somaria 1 KB por arquivo.
- A configuração de headers é uma camada de proteção e não representa, isoladamente, uma auditoria completa de segurança.
- Os testes automatizados interceptam navegações externas para não abrir WhatsApp, redes sociais ou sites de clientes durante a execução.
- Nas demonstrações, os dados de negócio são fictícios. As escolhas visuais e o nome ficam no armazenamento da sessão do navegador; links compartilhados codificam apenas os parâmetros previstos pelo formato da demonstração.
- O fluxo de orçamento prepara a mensagem para o visitante revisar antes de abrir o WhatsApp. Não introduza envio automático de mensagens ou coleta de dados sem revisar o fluxo e a política de privacidade.
- Não adicione credenciais, tokens, chaves privadas ou dados pessoais ao repositório.

## Design, movimento e acessibilidade

A linguagem visual combina preto, grafite e branco, com violeta como cor de destaque. A tipografia principal é Bricolage Grotesque. A composição usa elementos de interface, linhas técnicas, projetos apresentados em molduras e cenas de rolagem para comunicar o trabalho da MDN.

O movimento deve complementar a informação, nunca bloquear a navegação. Respeite `prefers-reduced-motion`, preserve o conteúdo sem JavaScript sempre que previsto e mantenha os estados de foco e os alvos de toque utilizáveis. Antes de alterar uma cena, confira desktop, telas baixas e dispositivos móveis.

A presença do axe-core e do Lighthouse ajuda a encontrar problemas, mas não comprova sozinha conformidade integral com WCAG. Navegação por teclado, leitura do conteúdo e comportamento em dispositivos reais também precisam de validação.

## SEO e publicação

- Como uma mudança vai ao ar, a regra da `main`, como voltar atrás e o vigia: [`docs/publicacao.md`](docs/publicacao.md).
- O domínio canônico do projeto é `https://www.mdnsolutions.com.br/`.
- `robots.txt` aponta para `sitemap.xml`; atualize o sitemap quando uma página pública for adicionada ou removida.
- `og-image.png` é a imagem de compartilhamento. Preserve a proporção de 1200 × 630 px ao substituí-la. As de `/orcamento/` e `/criacao-de-sites-olinda-recife/` saem de `tools/compartilhar/gerar.mjs`.
- Canonical, Open Graph e dados estruturados devem permanecer coerentes com o conteúdo visível e com o domínio publicado.
- `vercel.json` concentra as regras de headers e cache. Confira o impacto de cache ao substituir arquivos mantendo o mesmo nome.

### Regras para imagens no README

- Prefira imagens rastreadas neste repositório e use caminhos relativos a partir da raiz do README (por exemplo, `./assets/imagem.webp`).
- Evite depender de `raw.githubusercontent.com` para imagens incorporadas quando o próprio repositório já contém os arquivos.
- Evite badges hospedados em serviços externos quando uma linha de texto ou link direto para o workflow resolver o mesmo problema.
- Toda imagem deve ter texto alternativo descritivo; não repita o mesmo texto em todas as imagens.
- Antes de adicionar uma captura, confirme que o arquivo existe no Git e que a URL pública responde com sucesso. Mantenha os arquivos de imagem otimizados e prefira WebP para capturas de interface.
- Não publique telas de demonstração como se fossem dados reais de clientes. Preserve as autorizações e as orientações da seção [Segurança, privacidade e comportamento](#segurança-privacidade-e-comportamento).

## Documentação complementar

| Documento | Conteúdo |
| --- | --- |
| [`docs/demonstracoes.md`](docs/demonstracoes.md) | Arquitetura das demonstrações, orçamento em etapas, comparador, compartilhamento e como adicionar opções. |
| [`docs/eventos.md`](docs/eventos.md) | Eventos registrados no navegador e integração com ferramentas de estatísticas. |
| [`docs/publicacao.md`](docs/publicacao.md) | Do ramo ao ar: testes, regra na `main`, promoção na Vercel, como voltar atrás e vigia. |
| [`docs/qa/`](docs/qa/) | Relatórios, casos de teste e resultados da auditoria de qualidade. |
| [`tests/package.json`](tests/package.json) | Scripts e dependências de desenvolvimento da suíte de testes. |
| [`.github/workflows/qa.yml`](.github/workflows/qa.yml) | Configuração da automação de QA. |

## Fluxo recomendado para mudanças

1. Identifique a página, seção ou componente afetado antes de editar.
2. Preserve o comportamento existente e confira se a informação continua correta.
3. Cabeçalho, botão de WhatsApp e rodapé saem de `tools/partes/`; o CSS da inicial, de `css/`. Mude lá e rode `node tools/atualizar.mjs`, que refaz tudo o que é gerado.
4. Se adicionar uma página pública, atualize navegação, metadados, canonical, `robots.txt` quando necessário e `sitemap.xml`.
5. Execute `npm run validate:html` e os testes Playwright relevantes.
6. Confira a mudança visualmente em desktop e mobile, com e sem movimento reduzido.
7. Não publique números, depoimentos, prazos, avaliações ou informações de clientes sem confirmação e autorização.

## Guia técnico detalhado

As seções a seguir preservam as instruções operacionais do projeto: edição de conteúdo, manutenção dos projetos, sistema visual, cenas de rolagem, orçamento, demonstrações, funções do site e detalhes do motor de animação.

---

## Como editar

- **Textos e links:** em `index.html`. Os links do WhatsApp seguem o formato
  `https://wa.me/5581998576040?text=<mensagem codificada>`.
- **Menu, rodapé e número do WhatsApp:** em `tools/partes/dados.mjs`. Depois, `node tools/partes/atualizar.mjs`: ele regrava as
  páginas, o `.vcf`, o QR Code, os dados estruturados e o número usado pelos scripts. O que está entre
  `<!-- parte: … -->` e `<!-- fim: … -->` é sempre refeito (PAR-001 avisa se alguém mudar à mão).
- **Cores e espaçamentos globais:** variáveis no topo de `assets/shared/partes.css` (ex.: `--c-violet`).
- **Botões:** `.button` só existe em `partes.css`. Violeta (`--action`) é para pedir orçamento, falar no WhatsApp e enviar; branco
  (`--primary`) leva a outra parte do site; o de contorno (`--secondary`) é o segundo caminho. "Pedir orçamento" sempre abre as
  etapas e "Falar no WhatsApp" sempre abre a conversa (ROT-001 e ROT-002).
- **Estilo de uma seção:** arquivo com o nome dela em `css/sections/`. A coreografia de rolagem de
  cada uma fica em `css/scenes/` (veja "Cenas de rolagem" abaixo). Depois, `node tools/css/juntar.mjs`: a página carrega a folha única
  `css/inicio.css`, que sai desses arquivos.
  As classes seguem o padrão `bloco__elemento--modificador` (ex.: `.case__title`).
- **Classes compartilhadas** (em `base.css`): `.section` (espaço do topo), `.section-head` e
  `.section-kicker` (legenda + título de seção), `.section-title`, `.lead`, `.location` e `.icon`.
- **Ícones:** ficam num sprite no início do `<body>`. Para usar:
  `<svg class="icon" width="20" height="20" aria-hidden="true"><use href="#icon-whatsapp" /></svg>`
- **Animação de entrada:** adicione `data-reveal="up"` a qualquer elemento.
- **Alvo de toque:** links e botões usam `min-height: var(--tap)` (44px). Mantenha em novos links.

## Projetos (seção "Projetos" e cena do hero)

São quatro, nas duas páginas: Trio Vilela, Tio Pet, Studio Monique Marques e Make Express. Na página inicial cada um é um
`<li class="case">`; no catálogo, um `<article class="project">`. As capturas ficam em `assets/projects/`:
`<nome>-desktop-{480,720,960,1600,2400}.webp` (16:10) e `<nome>-mobile-{200,390,780}.webp`. Mantenha-as leves (WebP,
qualidade ~70): elas são a maior parte do peso da página.

- **Cor de cada projeto:** `--p` no `style` do cartão (canais RGB, tirados do site do cliente). Ela acende a moldura, a luz
  do fundo e o visor.
- **Marcações na captura** (`.case__pin` e `.case__legend`, só na página inicial): apontam o que existe de verdade na tela.
  `--x` e `--y` são a posição em % da captura. Confira de novo se trocar a imagem.
- **Visor:** `data-project` no cartão e `data-visor` nos botões. Ele lê nome, tipo, capturas e link do próprio cartão; não há
  lista à parte. O site do cliente precisa aceitar ser aberto num quadro (sem `X-Frame-Options`). Projeto novo? Rode
  `node tools/atualizar.mjs`: o endereço dele entra na política de segurança.

- **Só entra o que dá para comprovar.** Os textos e a ficha ("Seções", "Estado") foram conferidos no
  código de cada site. Ao atualizar um projeto, confira de novo; não acrescente números, depoimentos
  ou prazos que o cliente não tenha confirmado.
- **Link para o site no ar:** cada projeto tem "Abrir o site" (`.case__link`, abre em nova aba) ao lado de "Explorar aqui".
  Trio Vilela (`https://trio-vilela.vercel.app/`), Tio Pet (`https://tio-pet.vercel.app/`) e Make Express
  (`https://make-express.vercel.app/`) vêm dos nomes dos projetos no Vercel da MDN e foram conferidos pelo conteúdo de cada
  página; Studio Monique
  Marques usa o domínio próprio `https://www.estudiomoniquemarques.com.br/` (o mesmo do catálogo;
  o endereço `monique-megahair.vercel.app` continua respondendo, mas não é o oficial). Só publique um endereço confirmado; se um site mudar de endereço ou sair do ar,
  atualize ou remova o link do projeto.
- **Prévias no hero:** `.hero__recent-link` usa `<nome>-desktop-480.webp` (reduzida da captura de 1600 px). A
  primeira prévia precisa ser o primeiro projeto da lista: é ela que voa para dentro do D e pousa na captura.
- **Novo projeto:** copie um `<li class="case">`, troque textos e imagens e use `case--flip` para alternar o lado da
  imagem (a numeração é automática). Depois: `data-rail-panel` e `--i` com a posição, `data-stations` em `#projetos`, um link em
  `.rail-nav__list`, uma prévia no hero e a altura do trilho em `css/scenes/projects.css` (cerca de 1,1 tela por projeto).
  No catálogo, copie um `<article class="project" data-project>`.
- **Autorização:** nomes, marcas e capturas de clientes precisam do OK deles. Isso vale em especial
  para o Studio Monique Marques (a captura mostra a própria cliente).

## Páginas e menu

| Página | Papel |
| --- | --- |
| `/` | Quem é a MDN e os projetos feitos |
| `/catalogo/` | As soluções, uma a uma, com pedido, placa NFC e MDN Flow ("Soluções" no menu) |
| `/demonstracoes/` | Como ficaria para o negócio de quem visita, e o comparador de soluções |
| `/duvidas/` | Perguntas antes de contratar |
| `/orcamento/` | As cinco etapas abertas de uma vez; sem JavaScript, o caminho do WhatsApp |
| `/criacao-de-sites-olinda-recife/` | A busca por "criação de sites" em Olinda e Recife. Só fatos confirmados: preço, prazo em dias, endereço e horário entram quando a MDN informar |
| `/privacidade/` | O que o site guarda e envia. PRI-002 compara o texto com o que o navegador registra |

- Um menu só, igual nas cinco páginas: Soluções, Projetos, Demonstrações, Sobre, Dúvidas e o botão "Pedir orçamento". Cinco itens
  cabem numa linha a partir de 960 px e no menu do celular sem rolagem (FLU-005). Antes de pôr o sexto, tire um.
- No catálogo, "Projetos" leva aos projetos de lá. As partes dele têm atalhos na abertura.
- "Como funciona" fica no rodapé. "Já sou cliente" está no menu do celular, no contato e no rodapé, com mensagem própria.
- A página atual é marcada no HTML com `aria-current="page"` (o gerador faz isso); as seções, por `js/main.js`.
- **Contato no celular:** o botão do cabeçalho aparece de 360 px em diante e o do WhatsApp, no canto, depois da abertura. Este
  sai de cima de `[data-sem-flutuante]`: marque assim qualquer bloco novo com botões na borda direita ou com contato próprio.

### Endereços para compartilhar

| Endereço | Abre |
| --- | --- |
| `/orcamento/` | As etapas, do começo |
| `/orcamento/#catalogo` | As etapas com essa solução marcada (ids de `SOLUCOES`, em `assets/premium/pedido.js`) |
| `/orcamento/#pet,site` | Com o tipo de negócio e a solução (ids de `NEGOCIOS`, no mesmo arquivo) |
| `/catalogo/#nfc`, `#mdn-flow`, `#presenca`, `#sistemas`, `#comunicacao` | O catálogo na parte certa |
| `/demonstracoes/#agenda` (`site`, `catalogo`, `painel`) | O exemplo certo |
| `/duvidas/#prazo` | A pergunta já aberta |

O que vem depois do `#` só vale se for um id conhecido; o resto é ignorado (END-002).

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
cenas ficam paradas). Sem JavaScript o conteúdo e os links do WhatsApp aparecem normalmente; o
menu do celular, a inclinação das cenas e as funções do site dependem dele. O que se move
responde ao ponteiro ou à rolagem, ou acontece uma vez, na entrada. As exceções são a abertura do catálogo (faixa de serviços, anel e
esferas) e os logos dos clientes na página inicial, que andam sozinhos: têm botão para parar e param fora da tela (VIT-001 a VIT-004,
ANI-019).

**O inventário completo**, com o que liga cada animação, como ela se comporta no celular e com "reduzir movimento" e qual teste a cobre,
está em [docs/mapa-animacoes.md](docs/mapa-animacoes.md). Para animar algo novo, comece por ele: quase sempre basta um atributo no HTML.
Ao tirar uma animação, tire a linha dela de lá e diga por quê no pull request; foi a falta disso que deixou algumas se perderem em
dezembro e janeiro ([docs/restauracao-animacoes.md](docs/restauracao-animacoes.md)).

| Efeito | Objetivo | Mobile | Fallback |
| --- | --- | --- | --- |
| Hero "Monumento": letras MDN em 3D real (Three.js), desenhadas só quando algo muda | Presença de marca na primeira dobra | Mesma cena, enquadrada no D | Imagem parada da mesma cena (`assets/hero/`) |
| Cenas dos projetos (captura + celular em perspectiva) | Dar noção de tela e de profundidade | Inclina ao rolar | Composição parada |
| Brilho no vidro e no fundo (`--gx`, `--mx`) | Mostrar o que está em foco | Só com mouse | Sem brilho |
| Troca de página: a cortina sobe no clique, continua na página seguinte e desce ao voltar | Ligar uma página à outra, sem tela branca | Mais curta | Sem transição no navegador, a cortina cobre, troca e abre; com movimento reduzido, troca direta |
| Entrada do hero (uma vez, ~1,2 s): título linha a linha, "sob medida" sublinhado | Guiar o olhar do título para a cena | Igual | Aparece pronto |
| Abertura do catálogo: título palavra por palavra, anel que se abre, esferas e piso | Dar entrada à vitrine | Mais curta | Aparece pronto |
| Catálogo ao rolar: linhas de solução, cartões que se descobrem, placas dadas como cartas | Mostrar um serviço de cada vez | Mais curtas e com menos peças | Aparece pronto |
| Logos dos clientes em volta contínua | Mostrar quem já confiou, sem ocupar mais altura | Igual | Parados e centralizados |
| Passagem do hero para Projetos: a prévia do primeiro projeto entra no D, a câmera atravessa a letra e a tela pousa na captura | Ligar a marca ao trabalho num só gesto | Igual, com trilho mais curto | Sem WebGL a prévia em HTML cresce até o mesmo lugar; com movimento reduzido, fluxo normal |
| Entrada ao rolar (`data-reveal`) | Guiar a leitura | Igual | Conteúdo visível sem JS ou com movimento reduzido |
| Linha de "Como funciona" | Mostrar a ordem das etapas | Linha vertical | Linha já desenhada |
| Os três desenhos de "Como funciona": o mesmo site em rascunho, planta e pronto (GSAP DrawSVG) | Mostrar o que acontece em cada etapa | Um embaixo de cada etapa | Desenhos completos |
| Prévias das soluções no catálogo: um desenho de planta do serviço em foco | Explicar cada serviço sem abrir nada | Não aparecem | Troca sem animar |
| Profundidade no catálogo: esferas, tela do MDN Flow, celulares dos projetos, placas | Dar camadas à página | Igual | Tudo no lugar |
| Giroscópio 3D da seção "Sobre" (3 anéis em planos diferentes cruzando a logo) | Dar vida ao símbolo da marca | Os anéis giram ao rolar e inclinam com o dedo | Composição 3D parada |
| Entradas escalonadas dos projetos, títulos que se revelam, ícones que "saltam" (`css/motion.css`) | Guiar a leitura | Igual | Aparece pronto |
| Entradas laterais e com zoom (`left`/`right`/`zoom` em `data-reveal`) | Narrativa de leitura por seção | Igual | Aparece pronto |
| Fio violeta que se desenha no topo de cada seção | Transição entre blocos | Igual | Linha estática |
| Cards de projeto/serviço: elevação, borda e brilho no hover/foco | Feedback e hierarquia | Só foco por teclado | Sem movimento |
| MDN Flow: tela "Receitas e despesas" com lançamentos de exemplo, em camadas 3D (`assets/flow/`: a tela e dois destaques tirados dela, menu Financeiro e totais) | Mostrar o produto de verdade | Mesma tela; no celular só o destaque do menu | Estático |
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
recua junto com ele e pára quando a rolagem pára. A rolagem em si nunca é travada. O que existe a mais, só em telas largas com
mouse (`js/motion/gestures.js`), termina um gesto que a pessoa começou: se ela para entre dois projetos ou serviços, a
página anda até o mais próximo no sentido em que ela ia; deslizar para o lado, arrastar o trilho e as setas ← → também passam
os projetos. Qualquer novo gesto vale mais que o encaixe.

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
| 2 | Projetos | Trilho horizontal (Trio Vilela, Tio Pet, Studio Monique Marques, Make Express) conduzido pela rolagem vertical, com pausa em cada projeto, perspectiva e profundidade; a navegação inferior vira links para cada painel | Lista vertical (sem trilho) com imagem e texto em velocidades diferentes |
| 3 | Transições | A folha seguinte sobe cobrindo o palco: hero → projetos (o fundo do hero se abre e Projetos já está embaixo), projetos → serviços (a folha se deita em perspectiva), processo → MDN Flow (mudança de tom para índigo), Sobre → Contato (cúpula que se achata) | Rolagem normal |
| 4 | Serviços | Seção em papel: o serviço em foco acende (barra violeta) e a janela ilustrativa dele (wireframe genérico, não é projeto) vem à frente em 3D, com etiquetas numeradas | Cada serviço acende ao passar pelo centro |
| 5 | Como funciona | Linha horizontal em zigue-zague que se desenha com a rolagem; marcador com a logo na ponta; cada etapa liga quando a linha passa e o desenho dela se faz | Linha vertical que se desenha, com o desenho embaixo de cada etapa |
| 6 | MDN Flow | Tela real do sistema que vem de longe, avança ao primeiro plano e abre em profundidades diferentes (tela ao fundo, menu e totais à frente); texto e botão "Solicitar demonstração" ficam inteiros desde a chegada | Mesmo avanço, mais contido |
| 7 | Sobre | Anéis em planos diferentes giram com a rolagem, a "câmera" dá a volta e se aproxima, o brilho muda de lado e o texto acende na ordem de leitura | Anéis e câmera ligados à passagem pela tela |
| 8 | Encerramento | O Contato sobe e fica fixo; símbolo, celular e a conversa do hero e anéis convergem para o botão do WhatsApp, que acende no fim; título palavra por palavra | Os elementos saem de uma faixa abaixo do botão e entram nele |

As ilustrações são decorativas (`aria-hidden`) e não mostram métricas, telas ou funções inventadas.
O MDN Flow usa a tela real com lançamentos de exemplo por cima, o que a legenda e a própria imagem dizem (`tools/flow/gerar.mjs`); os wireframes de serviços são esquemas genéricos.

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
5. Navegue só pelo teclado (Tab/Shift+Tab: foco sempre visível, inclusive nos botões "Explorar aqui" e
   no botão do MDN Flow), use os links do menu, o botão Voltar do navegador e links com `#`
   (ex.: `/#tio-pet`).

## Rolagem automática

`assets/premium/apresentacao.js`, nas duas páginas: uma apresentação guiada, que só começa quando a pessoa pede: no botão fixo
"Rolagem automática", no computador, ou no item de mesmo nome do menu, no celular e no tablet. A página anda de parada em parada (acelera e freia com suavidade), espera o tempo de leitura e segue. O
painel mostra o nome da parte, "3 de 15", voltar, avançar e a velocidade (1×, 1,5×, 2×). O mesmo botão pausa e continua.

- **Paradas:** `data-parada="Nome"` no HTML, na ordem da página. O lugar sai do layout:
  - num palco fixo, `data-rail-panel` ou `data-parada-i` (número da estação), ou `data-parada-q="0.1 0.9"` (trecho da história
    que se desenrola em velocidade de leitura);
  - nas outras seções, o bloco fica no meio da tela; se for mais alto que ela, a página desce por ele.
- **Devolve o controle** em qualquer toque fora do painel, roda, tecla de navegação, clique em link ou botão, arrasto da barra,
  foco em outro elemento, troca de aba ou visor aberto. Com "reduzir movimento" o botão nem aparece.
- **Tempos:** `tempoViagem`, `tempoLeitura` e `porSegundo` no arquivo. Vêm do relógio, então duram o mesmo em aparelho lento.
  Durante a leitura nenhum quadro é gasto.
- Para desligar: remova o `<script>` das páginas.

## Funções do site

`assets/premium/funcoes.js` é a porta de entrada: cada função é baixada quando a parte dela chega perto da tela ou no primeiro
uso. O HTML já traz o lugar de cada uma com o tamanho final (`data-com-js`), então nada empurra a página quando o arquivo chega.
Sem JavaScript, ou se um módulo falhar, essas partes somem e ficam os links de antes. Quando a pessoa já tocou num botão (caixa de
exemplo) ou a função tem botões próprios (placa NFC), a página avisa no lugar. O formulário do catálogo depende de `catalogo.js`: o
botão de enviar nasce travado e só abre quando o script assume; se ele não chegar, o formulário dá lugar aos outros caminhos.

| Função | Onde | Arquivo |
| --- | --- | --- |
| Visor de projetos: o site do cliente ao vivo dentro da página, como computador ou celular | "Explorar aqui" e a captura, nas duas páginas | `visor.js` |
| Pedido: marcar várias soluções e levar todas para as etapas, ou direto para o WhatsApp; no catálogo ele também preenche o formulário | "Todas as soluções" e "Soluções" | `pedido.js` |
| Orçamento em cinco etapas, com a mensagem se escrevendo ao lado; leva o que foi testado nas demonstrações | Links com `data-orcamento`, em todas as páginas, e `/orcamento/` | `orcamento.js` |
| "Veja com o nome do seu negócio": o que a pessoa escreve vira letreiro e segue com ela para as demonstrações | Página inicial | `prova.js` |
| Simulação da placa NFC (o que abre no celular) | Catálogo, NFC | `nfc.js` |
| Caixa de exemplo do MDN Flow (receitas, despesas e saldo) | Catálogo, MDN Flow | `caixa.js` |
| Prévias das soluções | Catálogo, telas largas | `previas.js` |
| Contato na agenda e QR Code do WhatsApp | Rodapés | `assets/mdn-solutions.vcf`, `assets/img/qr-whatsapp.svg` |

- **Sugestões por tipo de negócio:** os botões (`data-negocio`) estão no HTML das duas páginas; o que cada um marca está em
  `NEGOCIOS`, no começo de `pedido.js`. São um ponto de partida: revise quando a oferta mudar.
- **O que fica guardado:** os códigos das soluções marcadas, do tipo de negócio e das respostas do orçamento, na própria aba
  (`sessionStorage`), para o pedido passar de uma página a outra. Nas demonstrações, também as escolhas visuais, o nome do
  negócio e o logo escolhido. Nada é enviado, e tudo some quando a aba fecha. Para guardar ou mostrar uma ideia, a pessoa usa
  Compartilhar: as escolhas vão escritas no próprio link (formato em `docs/demonstracoes.md`).
- **Visor:** o site do cliente roda isolado (`sandbox`): não troca a página da MDN nem baixa arquivos. O navegador diz "carregou"
  também quando o site não abriu, então a frase do visor serve para os dois casos. A verificação semanal de produção visita os quatro
  sites (HTTP-037).
- **Data do prazo:** o orçamento aceita de hoje até daqui a cinco anos (`dataVale`, em `orcamento.js`). Fora disso o campo avisa e a
  data não entra na mensagem.
- **Trocou o telefone?** Mude `numero` em `tools/partes/dados.mjs` e rode `node tools/partes/atualizar.mjs` (PAR-002).

### Desempenho da rolagem

Medianas de 3 passadas pela página inicial inteira no Chrome com CPU 4x mais lenta, sem placa de vídeo, tudo na mesma máquina e
na mesma hora (24/12/2026). "Antes" é o site com `js/scenes.js`; "Agora" é o motor de `js/motion/` com o quarto projeto e as
funções novas (a página ficou 10% mais longa no computador e 15% no celular).

| Métrica | Computador (1440×900) antes | Agora | Celular (390×844, com toque) antes | Agora |
| --- | --- | --- | --- | --- |
| Tarefas longas (> 50 ms) | 46 | 14 | 2 | 1 |
| Recalcular estilo | 2.757 ms | 1.005 ms | 5.864 ms | 1.745 ms |
| Quadro p95 | 133 ms | 83 ms | 50 ms | 33 ms |
| Quadros desenhados | 229 | 404 | 817 | 989 |

É a versão que essa máquina recebe (hero em HTML, porque o 3D é recusado sem aceleração de vídeo). O 3D precisa ser conferido
em aparelho com placa de vídeo.

O bloco "Veja com o nome do seu negócio", as páginas novas e o orçamento em etapas entraram depois dessa tabela. A comparação com a
versão anterior, no mesmo método, está em `docs/qa/DEMONSTRACOES.md`.

Três cuidados que valem para mudanças futuras:

- Nada de `inherit` em filhos de elementos que a rolagem anima: o navegador recalcula todos os filhos a cada quadro.
- O que fica abaixo da primeira tela sai do HTML quando pesa. O HTML da página inicial cabe na primeira leva de pacotes da
  rede, e isso aparece no tempo da primeira pintura.
- A abertura não pode ser pintada pela metade, senão o texto pula quando o resto do HTML chega. O `<link rel="expect">` no
  `<head>` das duas páginas aponta para a seção logo depois dela, e `.hero__grid` reserva a altura das quatro prévias. Mudou a
  ordem das seções ou o número de prévias? Ajuste os dois (HERO-012, PERF-038 e PERF-039 avisam).

## Testes e QA

Os testes ficam em `tests/`, com o próprio `package.json`: nada disso vai para o site publicado
(`.vercelignore`) e a raiz continua sem dependências e sem build.

```
cd tests
npm ci                                   # instala Playwright, axe-core, html-validate e Lighthouse
npx playwright install chromium          # ou: CHROME_PATH=/usr/bin/google-chrome para usar um Chrome já instalado
npm run validate:html                    # HTML válido (todas as páginas e a 404)
node server.mjs & npm run lighthouse     # Lighthouse de todas as páginas, celular e computador → docs/qa/lighthouse/resumo.json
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
- Firefox e WebKit: `npx playwright install firefox webkit`; os casos COMP-011 a COMP-029 e COMP-111 a COMP-126 usam esses
  navegadores e ficam BLOCKED quando eles não estão instalados. No CI, um motor que não abre faz o caso falhar.
- Servidor local em outra porta: `PORT=4311 node server.mjs` e `BASE_URL=http://127.0.0.1:4311` nos testes. Evite a 4190, que o
  Safari e o WebKit bloqueiam.
- No GitHub, `.github/workflows/qa.yml` roda tudo isso em cada pull request e envia os resultados como
  artefato. O workflow não publica, não faz deploy e não muda a produção.

## Movimento (GSAP, Lenis e hero 3D)

- `assets/premium/premium.css` e `premium.js` (em todas as páginas): rolagem suave (Lenis), cursor, botões
  magnéticos, títulos por linha (SplitText) e a luz dos cartões. Com "reduzir movimento"
  nada disso roda. A troca de página e as entradas não dependem deles: são CSS (`assets/shared/movimento.css`). Na página inicial o Lenis roda dentro do laço de `js/motion/core.js` e só com mouse.
- `assets/vendor/`: GSAP (com SplitText, DrawSVG e Flip) e Lenis copiados dos pacotes npm, sem CDN (licenças em LICENCAS.md).
  DrawSVG e Flip são baixados só por quem usa.
- O rótulo do cursor vem do HTML: `data-cursor="Explorar"` no elemento que abre alguma coisa. Sem o atributo, só o anel cresce.
- `js/hero3d.min.js`: letras MDN em Three.js, geradas de `tools/hero3d/hero3d.src.js`
  (`cd tools/hero3d && npm install && npm run build`). O módulo não tem laço nem ouvintes: `criar()` devolve
  `medir`, `desenhar`, `reduzir` e `destruir`, e quem chama é `js/motion/hero.js`.
  - Baixa só depois do load, com WebGL 2 acelerado, sem economia de dados e com mais de 2 GB de memória informada.
  - Sem isso, ou se o aparelho não acompanhar nem na resolução menor, fica a versão em HTML da mesma história.
  - Para testar o 3D sem placa de vídeo: `window.MDN_WEBGL_POR_SOFTWARE = true` antes da página carregar.
- `assets/hero/monumento-*.webp`: imagem parada da mesma cena. Se mudar letras, luz ou câmera, gere de novo a partir
  do canvas no ponto 0, para a troca continuar imperceptível.
- A faixa de serviços do catálogo está no HTML (`.ticker`); se a oferta mudar, atualize a lista ali. O botão ao lado (`data-pausa`) para
  a faixa, o anel e as esferas.

