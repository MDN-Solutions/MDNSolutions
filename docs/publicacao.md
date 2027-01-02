# Publicação

Como uma mudança sai do ramo e chega a quem visita, e o que fazer quando algo dá errado.

## O caminho

1. Abra um ramo e um pull request para a `main`. A Vercel monta uma prévia para cada envio, atrás do login da conta.
2. O GitHub roda o trabalho **testes** (cerca de 15 minutos): HTML, Lighthouse e a suíte nos três navegadores.
3. Com o teste aprovado, junte o pull request.
4. **Promova a versão.** Em 1º/01/2027, juntar não trocava o site: cada envio à `main` montava uma versão de produção, mas o domínio
   continuava na de 24/12. No painel da Vercel: projeto `mdnsolutions` → *Deployments* → a versão da `main` → *Promote to Production*.
5. Abra o site e confira a página que mudou. Pelo GitHub: *Actions* → *QA do site* → *Run workflow* roda também as verificações de
   produção, que só leem.

Quem decide se o domínio acompanha a `main` sozinho é a opção *Auto-assign Custom Production Domains*, nas configurações do projeto. Promover
depois de um *Instant Rollback* também religa esse acompanhamento. Se ele estiver ligado, ative antes a regra abaixo: sem ela, uma versão
reprovada vai ao ar.

## Regra na main

`docs/regra-main.json` pede pull request e o trabalho **testes** aprovado, e impede apagar o ramo ou reescrever o histórico. Para ativar:
*Settings* → *Rules* → *Rulesets* → *New ruleset* → *Import a ruleset* → escolha o arquivo → *Create*.

**Urgência:** administradores podem juntar sem esperar, marcando a opção de ignorar a regra no próprio pull request. Fica registrado quem
fez. Espere o resultado do teste logo depois.

## Voltar atrás

No painel da Vercel: *Deployments* → a versão que estava boa → *Promote to Production*. Leva segundos e não mexe no código. Depois,
desfaça a mudança com *Revert* no pull request, para a `main` e o site contarem a mesma história.

## Vigia

`.github/workflows/vigia.yml` abre as páginas a cada 15 minutos e cria um aviso (*issue*) quando alguma não responde em três tentativas. Uma
vez por dia ele também confere os sites mostrados no visor e avisa 45 dias antes de o domínio vencer. Quando tudo volta, o aviso é fechado
sozinho. Para receber no celular, instale o aplicativo do GitHub e acompanhe o repositório (*Watch* → *All activity* ou *Issues*).

O GitHub pode atrasar horários agendados e pausa agendamentos em repositórios parados há 60 dias. Para saber em poucos minutos, some um
monitor externo, como o plano gratuito do UptimeRobot, apontado para `https://www.mdnsolutions.com.br/`.

Para testar o aviso: *Actions* → *Vigia do site* → *Run workflow* e um endereço que não existe.

## Cabeçalhos de segurança

Ficam em `vercel.json`. A política de conteúdo (CSP) é montada por `node tools/seguranca/csp.mjs`, a partir dos scripts que estão no HTML e dos
sites mostrados no visor. Mudou um script dentro do HTML ou entrou um projeto novo? Rode de novo; SEG-001 reprova se ficar para trás.

A política e o `Cross-Origin-Opener-Policy` valem para as páginas e ficam numa regra própria, que deixa de fora `css`, `js`, `png`, `jpg`, `webp`, `ico` e
`woff2`. Nesses tipos eles não têm efeito, e cada arquivo sairia 1 KB maior. Os outros cabeçalhos vão em tudo.

Na prévia da Vercel, a barra de comentários da plataforma vem de outro endereço e a política a bloqueia: o aviso no console é esperado ali e não
existe no site publicado.
