# MDN Solutions — revisão final antes do deploy de preview

Data: 17/12/2026. Branch local `redesign-premium`, criada a partir de `main` (cc1c723). Nenhum commit, push ou deploy foi feito.

**Conclusão: a versão está pronta para um deploy de preview na Vercel.** Os itens que só podem ser conferidos no preview estão no fim deste documento.

---

## 1–2. Revisão visual dos 9 comparativos

| Comparativo | O que foi conferido | Resultado |
|---|---|---|
| 01 Hero (computador) | Alinhamento do título, CTAs, faixa "Projetos recentes" e indicador de leitura | Sem problemas |
| 02 Portfólio (computador) | Proporção das capturas, moldura e navegação do trilho | **Corrigido:** o botão "Rolagem automática" cobria o "03 Studio Monique Marques" da navegação (problema que já existia na `main`). Captura do Tio Pet trocada (item 5). Comparativo refeito |
| 03 Indicador de leitura | Rótulo, anel e contraste | Sem problemas |
| 04 Serviços (computador) | Grade das 3 categorias, botões "Pedir orçamento" alinhados na base | Sem problemas |
| 05 Hero (celular) | Quebra da faixa de projetos e botão de rolagem | Sem problemas. A faixa ocupa 2 linhas de 320 a 430 px, como previsto |
| 06 Meio da home (celular) | Cards de solução e marcas de canto | Sem problemas. O botão redondo de rolagem fica fixo e passa por cima do texto durante a rolagem (comportamento original de botão flutuante) |
| 07 e 08 Abertura do catálogo | Volta ao visual original, como você pediu | Refeitos: os anteriores mostravam a versão sem caixa alta |
| 09 Formulário com erro | Bordas, ícones e mensagens | Sem problemas |

## 3. Celular: 320, 375, 390 e 430 px (e 768 a 1920 px)

Capturas de página inteira das duas páginas, nas 9 larguras:

- **Rolagem lateral:** nenhuma.
- **Erros de console:** nenhum.

Pontos conferidos no celular:

- **Header:** a marca e o botão de menu cabem em 320 px.
- **Cases:** em coluna, com a captura do celular sobreposta sem cortar.
- **Soluções:** coluna única em 320 px e itens em 2 colunas a partir de 416 px.
- **Rodapé e formulário:** sem cortes.
- **Abertura do catálogo:** em 320 px, o título em caixa alta ocupa 4 linhas. É o layout original que você pediu de volta.

Os testes RED-020 (rolagem lateral em 320 e 430 px) e as suítes RESP e A11Y (axe-core em várias larguras) continuam passando.

## 4. Apresentação dos projetos

| Projeto | Onde aparece | Situação |
|---|---|---|
| Trio Vilela | Home (case 01), hero e catálogo | Captura nítida: em tela retina, o arquivo tem 2,8× a largura exibida |
| Tio Pet | Home (case 02), hero e animação do hero e catálogo | **Nova captura** (item 5): 2,8×, antes ficava abaixo de 2× |
| Studio Monique Marques | Home (case 03), hero e catálogo | Captura nítida (2,8×) |
| Make Express | Só no catálogo | Igual à `main`: a home original também não tinha Make Express, e não acrescentei |

Cada case foi fotografado na posição em que fica centralizado, em 1024, 1440 e 1920 px. Os três ficam inteiros na tela e a navegação do trilho aparece completa.

**Observação de design (mantida):** o título "Trabalhos reais…" acompanha a borda dos painéis do portfólio, que são mais largos que o resto do site, em vez da margem do header. Foi uma escolha do redesign para dar destaque à vitrine. Se preferir alinhado ao header, é uma linha de CSS.

## 5. Nitidez do Tio Pet

- **Causa:** a captura antiga tinha só 1200 px e não existia repositório acessível.
- **Solução:** a página publicada em `tio-pet.vercel.app` pertence ao time Vercel da MDN, e a conexão com a Vercel permitiu ler o HTML publicado. A página não depende de arquivos externos além das fontes (Bricolage Grotesque e Figtree, usadas aqui pelos pacotes @fontsource). Rodei essa página localmente e fotografei:
  - computador: mesmo enquadramento da captura antiga (janela de 1024 px), em densidade 2,5×;
  - celular: 390 px, em 3×.
- **Arquivos novos:**
  - computador: `tiopet-desktop-720/960/1600/2400.webp`;
  - celular: `tiopet-mobile-200/390/780.webp`.
  - Mesmo padrão dos outros projetos. A miniatura `tiopet-mini.webp` foi mantida.
- **Referências atualizadas:** case da home, ilustração animada do hero e catálogo. Os arquivos antigos (800, 1200 e 340) foram removidos.
- **Teste:** o RED-011 tratava o Tio Pet como exceção e agora exige dele a mesma nitidez dos outros: ≥ 1,9× a largura exibida em tela retina. Passa.
- **Conteúdo:** nada foi retocado ou inventado. É a página real, como está no ar.

## 6. Desempenho no celular (FCP)

O servidor local de testes não comprimia os arquivos e usa HTTP/1.1. A Vercel entrega com brotli e HTTP/2. Isso inflava o custo dos 24 CSS da home e do `tokens.css`. Acrescentei ao servidor de testes uma opção (`COMPRESS=1`) que comprime como a Vercel e medi as duas versões nas mesmas condições: Lighthouse no celular, mediana de 3 rodadas.

| Página | `main` | Redesign | Diferença |
|---|---|---|---|
| Home, sem compressão | — | 93 · FCP 2,56 s | — |
| **Home, com compressão** | 99 · FCP 1,66 s | **99 · FCP 1,70 s** | +36 ms |
| Catálogo, sem compressão | — | 100 · FCP 1,50 s | — |
| **Catálogo, com compressão** | 100 · FCP 1,02 s | **100 · FCP 1,04 s** | +16 ms |

- **Conclusão:** a queda que aparecia antes vinha quase toda da medição local. Nas condições da Vercel a diferença é de 2 a 3%, dentro da variação entre rodadas.
- **O que não mudei:** juntar os 24 CSS num arquivo só reduziria um pouco mais, mas exige uma etapa de build e muda a organização do projeto. Não vale para um ganho dessa ordem.
- **Identidade e animações:** intactas.

## 7. Testes

**Rodada final completa: 387 aprovados, 0 falhas e 25 pulados.**

Duas correções nos próprios testes, porque eles falhavam de vez em quando sob a carga da suíte paralela:

- **Rolagem automática (INT-003 a INT-013):**
  - medi com a CPU 6× mais lenta: o clique chegava a esperar mais de 3 s pela inicialização da cena 3D, e o teste desistia aos 6 s;
  - a rolagem em si estava correta;
  - agora o teste espera a página ficar ociosa antes de tocar no botão.
- **NAV-003 e NAV-016:**
  - a espera pela navegação começava depois do clique, o que criava uma corrida;
  - agora ela começa junto com o clique.

Depois disso, os testes INT e NAV rodaram 2 vezes seguidas, 156 de 156 aprovados, e a rodada completa fechou sem falhas.

**Os 25 pulados** dependem de recursos que este ambiente não alcança. Nenhum é falha:

| Grupo | Casos | Motivo |
|---|---|---|
| Produção (HTTP) | HTTP-025 a HTTP-036 (12) | Leem o domínio publicado (status, cabeçalhos, robots, sitemap, 404). A rede daqui bloqueia o domínio. Rodam com `PROD_URL` |
| Produção (SEO) | CONT-021 (1) | Mesmo motivo |
| Firefox e Safari (WebKit) | COMP-011 a 016 e COMP-021 a 026 (12) | Os navegadores não podem ser baixados aqui (download bloqueado). Rodam no CI |

**Validação do HTML:** sem erros nas três páginas.

## 8. Console, imagens e requisições

Auditoria com as cenas e o 3D ligados, em 390 e 1440 px:

| Página | Requisições | Erros de console | Falhas de rede | Imagens | Quebradas | Sem `alt` | Âncoras sem destino |
|---|---|---|---|---|---|---|---|
| Home | 54 | 0 | 0 | 50 | 0 | 0 | 0 |
| Catálogo | 26–27 | 0 | 0 | 16 | 0 | 0 | 0 |
| Página 404 | 5 | 1 (o próprio 404, esperado) | 0 | 1 | 0 | 0 | 0 |

- **Avisos da cena 3D:** em 1440 px aparecem avisos de desempenho do driver WebGL. Vêm da placa de vídeo simulada deste ambiente e não aparecem num navegador comum.
- **Recursos externos:** nenhum é chamado.

## 9. Formulários, botões e links comerciais

- **WhatsApp:** todos os links usam o mesmo número, 55 81 99857-6040. São 8 links na home e 21 no catálogo, cada um com a mensagem certa: orçamento por categoria, demonstração do MDN Flow e placa NFC.
- **NFC:** o preço está em **R$ 79,90** no texto e na mensagem do WhatsApp.
- **Formulário do catálogo:** erro e sucesso por campo, mensagem montada e link do WhatsApp aberto em aba interceptada. Nenhuma mensagem foi enviada.
- **Links externos:** todos abrem em nova aba com `rel="noopener"`.
- **Sites dos clientes:** todos respondem 200.
  - `trio-vilela.vercel.app`, `tio-pet.vercel.app` e `make-express.vercel.app`: conferidos pela conta Vercel da MDN.
  - `estudiomoniquemarques.com.br`: conferido pela web.
- **Domínio de destino:** `www.mdnsolutions.com.br`, usado no canonical, está no ar.
- **Instagram:** não deu para abrir daqui (rede bloqueada). O endereço é o mesmo da `main`.
- **Sem mudança (já era assim na `main`):** no rodapé do catálogo, o link "WhatsApp (81) 99857-6040" abre a conversa sem mensagem pronta.

## 10. Funcionalidades originais

Continuam cobertas pela suíte e passando:

- menu do computador e do celular, com foco, Esc e seção ativa;
- trilho de projetos e cenas fixas, e a versão leve das cenas;
- rolagem automática, que não começa sozinha;
- animações com movimento reduzido;
- formulário e montagem da mensagem;
- placas NFC;
- página 404;
- cabeçalhos de segurança e cache;
- dados estruturados e SEO;
- acessibilidade automática (axe-core) de 360 a 1920 px.

---

## Mudanças feitas nesta revisão

**Site:**
- `css/scenes/projects.css`: a navegação do trilho encolhe dos dois lados quando o botão de rolagem automática existe, para não ficar sob ele.
- `assets/projects/tiopet-*`: 7 arquivos novos, 3 antigos removidos.
- `index.html` e `catalogo/index.html`: referências do Tio Pet.

**Testes:**
- `tests/server.mjs`: opção `COMPRESS=1`. O padrão não muda.
- `tests/e2e/10-redesign.spec.mjs`: RED-011 exige a nitidez do Tio Pet.
- `tests/e2e/04-interacoes.spec.mjs` e `tests/e2e/02-navegacao.spec.mjs`: esperas corrigidas.

**Documentação:**
- `docs/qa/redesign/comparativos/`: 02, 07 e 08 refeitos.
- `docs/qa/redesign/screenshots/`: nova série (abaixo).

## Nova série de screenshots (`docs/qa/redesign/screenshots/`)

- `home-*.jpg` e `catalogo-*.jpg`: página inteira em 320, 375, 390, 430, 768, 1024, 1280, 1440 e 1920 px. Movimento reduzido, para mostrar o estado final de cada seção.
- `case-a1024-*`, `case-a1440-*` e `case-a1920-*`: os três cases da home na posição centralizada, com as cenas ligadas.
- `case-m375-tio-pet.jpg` e `case-m320-catalogo-projetos.jpg`: projetos no celular.

A pasta `docs` está no `.vercelignore` e não vai para o site publicado.

## Pendências

**Nenhuma impede o preview.** Para conferir no preview, depois do deploy:

1. Rodar os 13 testes de produção com `PROD_URL` apontando para a URL do preview.
2. Rodar Firefox e WebKit no CI (12 testes).
3. Lighthouse no preview, para confirmar os números do item 6 com a rede real.
4. Abrir os links do Instagram e um WhatsApp de verdade num celular, só até a conversa abrir.

**Menores:**
- As capturas de Trio Vilela, Studio Monique Marques e Make Express vêm do código dos repositórios. Se algum cliente mudou algo direto em produção, a captura pode não mostrar isso.
- O alinhamento do título do portfólio é uma decisão de design (item 4).

**Próximo passo, quando você autorizar:**
1. Commit na branch `redesign-premium`.
2. Push e PR para `main`.
3. Preview automático da Vercel.

Nada disso foi feito.
