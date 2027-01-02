// O HTML do cabeçalho, do botão de WhatsApp e do rodapé. Quem grava nas páginas é atualizar.mjs; os dados estão em dados.mjs.
import { ano, descricao, instagram, legais, medicao, mensagens, menu, numero, regiao, rodape as linksDoRodape } from "./dados.mjs";

// (81) 99857-6040
export const telefone = (n) => n.replace(/^55(\d{2})(\d{4,5})(\d{4})$/, "($1) $2-$3");
// encodeURIComponent deixa passar ! ' ( ) *: dentro de um atributo é melhor que não passem
export const conversa = (texto) => `https://wa.me/${numero}?text=${encodeURIComponent(texto).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)}`;
const fora = 'target="_blank" rel="noopener noreferrer"';
const icone = (nome, lado) => `<svg class="icon" width="${lado}" height="${lado}" aria-hidden="true"><use href="#icon-${nome}" /></svg>`;
const oculto = (texto) => `<span class="visually-hidden">${texto}</span>`;

const destino = (p, url) => (p.aqui && p.aqui[url]) || url;
const etapas = (url) => (url === "/orcamento/" ? ' data-orcamento="" data-origem="rodape"' : ""); // abre ali mesmo, sem trocar de página (funcoes.js)
const link = (p, classe, [nome, url]) => `<li><a class="${classe}" href="${destino(p, url)}"${etapas(url)}${url === p.url ? ' aria-current="page"' : ""}>${nome}</a></li>`;

// os desenhos que as partes usam (Lucide, licença ISC). Os da página ficam no sprite dela
const SIMBOLOS = {
  whatsapp: '<path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719" />',
  instagram: '<rect width="20" height="20" x="2" y="2" rx="5" ry="5" /><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" /><line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />',
  menu: '<path d="M4 5h16M4 12h16M4 19h16" />',
  close: '<path d="M18 6 6 18M6 6l12 12" />',
  "map-pin": '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" /><circle cx="12" cy="10" r="3" />',
  "user-plus": '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M19 8v6M22 11h-6" /><circle cx="9" cy="7" r="4" />',
  cliente: '<path d="M3 11h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zm0 0a9 9 0 1 1 18 0m0 0v5a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2zM21 16v2a4 4 0 0 1-4 4h-5" />',
};
const sprite = () => `<svg class="sprite" hidden>
${Object.entries(SIMBOLOS).map(([nome, d]) => `  <symbol id="icon-${nome}" viewBox="0 0 24 24">${d}</symbol>`).join("\n")}
</svg>`;

const progresso = `
      <!-- Progresso de leitura (visual; leitores de tela já informam a posição na página) -->
      <span class="header__pct" title="Progresso de leitura da página" aria-hidden="true" hidden>
        <svg class="header__pct-ring" width="18" height="18" viewBox="0 0 20 20"><circle cx="10" cy="10" r="8" /><circle class="header__pct-fill" cx="10" cy="10" r="8" pathLength="100" /></svg>
        <span class="header__pct-text"><span data-read-pct>0</span>% lido</span>
      </span>`;

// No <head>, antes da primeira pintura: diz ao CSS como a pessoa chegou (assets/shared/movimento.css, "Troca de página").
//   troca-nativa  o navegador anima a troca entre páginas; chegou: veio por ela, e a abertura espera a cortina passar
//   --de          onde a cortina estava quando a página anterior saiu (js/main.js a deixa em "mdn-cortina", apagada aqui mesmo)
//   curtain-in    o navegador não anima: a página abre coberta e a cortina sai
// volta/avanca: voltar pelo histórico inverte o sentido da cortina.
export const chegada = () => `<script>(function (w, d) {
  if (!w.matchMedia || w.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if ("onpagereveal" in w && "CSSViewTransitionRule" in w) {
    d.classList.add("troca-nativa");
    w.addEventListener("pagereveal", function (e) {
      var t = e.viewTransition, a = w.navigation && w.navigation.activation, de = null;
      try { de = sessionStorage.getItem("mdn-cortina"); sessionStorage.removeItem("mdn-cortina"); } catch (x) { /* sem armazenamento */ }
      if (!t) return;
      if (t.types) t.types.add(a && a.navigationType === "traverse" && a.from && a.entry && a.entry.index < a.from.index ? "volta" : "avanca");
      if (de) d.style.setProperty("--de", Number(de) || 0); else d.style.removeProperty("--de");
      d.classList.add("chegou");
    });
    return;
  }
  try {
    var de = document.referrer && new URL(document.referrer), n = performance.getEntriesByType("navigation")[0], p = function (c) { return c.replace(/\\/index\\.html$/, "/").replace(/\\/?$/, "/"); };
    if (de && de.origin === location.origin && p(de.pathname) !== p(location.pathname) && (!n || n.type === "navigate")) d.classList.add("curtain-in");
  } catch (e) { /* sem referência: abre direto */ }
})(window, document.documentElement);</script>`;

export const cortina = () => `<div class="curtain" aria-hidden="true"><span class="curtain__mark">MDN <b>Solutions</b></span></div>`;

export const cabecalho = (p) => `${sprite()}
<header class="header" data-solid="false">
  <div class="container header__bar">
    <a class="header__brand" href="${destino(p, "/")}">
      <span class="header__brand-mark"><img class="logo" src="/assets/img/logo-256.webp" alt="" width="256" height="256" /></span>
      <span class="header__brand-name">MDN Solutions</span>
    </a>
    <nav class="header__nav" aria-label="Principal">
      <ul class="header__nav-list">
        ${menu.map((item) => link(p, "header__nav-link", item)).join("\n        ")}
      </ul>
    </nav>
    <div class="header__actions">${p.progresso ? progresso : ""}
      <a class="button button--action button--sm header__cta" href="/orcamento/" data-orcamento="" data-origem="cabecalho"><span class="header__cta-verbo">Pedir </span><span class="header__cta-nome">orçamento</span></a>
      <button class="header__menu-button" type="button" aria-expanded="false" aria-controls="menu-mobile" aria-label="Abrir menu">
        <svg class="icon header__icon-open" width="22" height="22" aria-hidden="true"><use href="#icon-menu" /></svg>
        <svg class="icon header__icon-close" width="22" height="22" aria-hidden="true"><use href="#icon-close" /></svg>
      </button>
    </div>
  </div>
  <div class="header__panel" id="menu-mobile" data-open="false">
    <nav class="container header__panel-inner" aria-label="Menu">
      <ul class="header__panel-list">
        ${menu.map((item) => link(p, "header__panel-link", item)).join("\n        ")}
      </ul>
      <div class="header__panel-footer">
        <a class="button button--action button--lg button--block" href="/orcamento/" data-orcamento="" data-origem="menu">Pedir orçamento</a>
        <a class="button button--secondary button--lg button--block" href="${conversa(mensagens.conversar)}" ${fora}>${icone("whatsapp", 20)}<span>Falar no WhatsApp</span>${oculto("(abre em nova aba)")}</a>
        <!-- A rolagem automática entra aqui quando assets/premium/apresentacao.js roda -->
        <div class="header__panel-extras">
          <a class="header__panel-extra" href="${conversa(mensagens.cliente)}" ${fora} data-cliente>${icone("cliente", 18)}Já sou cliente${oculto("(abre o WhatsApp em nova aba)")}</a>
          <a class="header__panel-extra" href="https://www.instagram.com/${instagram}/" ${fora}>${icone("instagram", 18)}${instagram}${oculto("no Instagram (abre em nova aba)")}</a>
        </div>
      </div>
    </nav>
  </div>
</header>`;

export const flutuante = () => `<aside aria-label="Contato rápido">
  <a class="wa-float" href="${conversa(mensagens.conversar)}" ${fora}>${icone("whatsapp", 24)}${oculto("WhatsApp da MDN (abre em nova aba)")}</a>
</aside>`;

export const rodape = (p) => `<footer class="footer" data-sem-flutuante data-parada="Fim da página">
  <div class="container footer__grid" data-reveal="itens">
    <div class="footer__brand-column">
      <a class="footer__brand" href="${destino(p, "/")}">
        <span class="footer__mark"><img class="logo" src="/assets/img/logo-256.webp" alt="" width="256" height="256" loading="lazy" /></span>
        <span class="footer__name">MDN Solutions</span>
      </a>
      <p class="footer__description">${descricao}</p>
      <p class="location footer__location">${icone("map-pin", 16)}${regiao}</p>
    </div>
    <nav aria-label="Rodapé">
      <h2 class="footer__column-title">Navegação</h2>
      <ul class="footer__links footer__links--duas">
        ${linksDoRodape.map((item) => link(p, "footer__link", item)).join("\n        ")}
      </ul>
    </nav>
    <div>
      <h2 class="footer__column-title">Contato</h2>
      <ul class="footer__links">
        <li><a class="footer__link" href="${conversa(mensagens.conversar)}" ${fora}>${icone("whatsapp", 16)}${telefone(numero)}${oculto("no WhatsApp (abre em nova aba)")}</a></li>
        <li><a class="footer__link" href="${conversa(mensagens.cliente)}" ${fora} data-cliente>${icone("cliente", 16)}Já sou cliente${oculto("(abre o WhatsApp em nova aba)")}</a></li>
        <li><a class="footer__link" href="https://www.instagram.com/${instagram}/" ${fora}>${icone("instagram", 16)}${instagram}${oculto("no Instagram (abre em nova aba)")}</a></li>
        <li><a class="footer__link" href="/assets/mdn-solutions.vcf" type="text/vcard">${icone("user-plus", 16)}Salvar na agenda${oculto("o contato da MDN Solutions (arquivo vCard)")}</a></li>
      </ul>
    </div>
    <!-- Só no computador: passa a conversa para o celular -->
    <p class="footer__qr">
      <img src="/assets/img/qr-whatsapp.svg" alt="QR Code que abre a conversa com a MDN Solutions no WhatsApp" width="112" height="112" loading="lazy" decoding="async" />
      <span>Prefere falar pelo celular? Aponte a câmera.</span>
    </p>
  </div>
  <div class="container footer__bottom">
    <p>© <span data-year>${ano}</span> MDN Solutions. Todos os direitos reservados.</p>
    <ul class="footer__legais">
      ${legais.map((item) => link(p, "footer__link", item)).join("\n      ")}
    </ul>
  </div>
</footer>`;

// o trecho "Medição de visitas" da página de privacidade: acompanha a chave, para o texto nunca dizer uma coisa e o site fazer outra
export const textoDaMedicao = () => (medicao
  ? `<p>O site conta visitas com o Umami, um serviço que não usa cookies. Cada visita registra a página aberta, o site de onde você veio, o idioma e o tamanho da tela. Pela conexão, o serviço também sabe o país, o navegador e o tipo de aparelho.</p>
<p>Alguns toques são contados, como “Falar no WhatsApp” e “Pedir orçamento”, só com o nome da ação e a parte da página. Nome, telefone, mensagem e nome do negócio nunca são enviados.</p>
<p>Se o seu navegador pede para não ser seguido (Do Not Track ou Global Privacy Control), nada é contado.</p>`
  : `<p>Hoje o site não conta visitas nem toques. Se isso mudar, este trecho passa a dizer qual serviço é usado e o que ele registra.</p>`);
