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

## Quem leva a versão ao domínio

Hoje é uma pessoa, no passo 4. A Vercel também pode fazer isso sozinha, de dois jeitos:

- **Com trava (recomendado).** Em *Settings* → *Environments* → *Production*, ligue *Auto-assign Custom Production Domains*. Em *Settings* →
  *Build and Deployment* → *Deployment Checks* → *Add Checks* → *GitHub*, escolha **testes**. O domínio só muda quando esse teste passa. Numa
  urgência, *Force Promote*, na página da versão, ignora a trava. Referência: <https://vercel.com/docs/deployment-checks>.
- **Sem trava.** Com a primeira opção ligada e mais nada, toda versão da `main` vai ao ar, mesmo reprovada. Não use sem a regra abaixo.

Promover uma versão depois de um *Instant Rollback* religa essa opção. Confira como ela ficou.

## Regra na main

`docs/regra-main.json` pede pull request e o trabalho **testes** aprovado, e impede apagar o ramo ou reescrever o histórico. Para ativar:
*Settings* → *Rules* → *Rulesets* → *New ruleset* → *Import a ruleset* → escolha o arquivo → *Create*.

**Urgência:** administradores podem juntar sem esperar, marcando a opção de ignorar a regra no próprio pull request. Fica registrado quem
fez. Espere o resultado do teste logo depois.

## Voltar atrás

No painel da Vercel, na página do projeto: *Instant Rollback* → a versão anterior → *Confirm Rollback*. Leva segundos e não mexe no código. No
plano Hobby só dá para voltar à versão imediatamente anterior (<https://vercel.com/docs/instant-rollback>). A partir daí o domínio deixa de
acompanhar a `main`. Depois, desfaça a mudança com *Revert* no pull request, para a `main` e o site contarem a mesma história, e promova essa
versão.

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
