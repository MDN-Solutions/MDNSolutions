/*
 * Dados que aparecem em mais de uma página. Mudou aqui? Rode, na raiz do projeto:  node tools/partes/atualizar.mjs
 *
 *  - numero       WhatsApp da MDN, só dígitos, com 55 e DDD. Troca os links das páginas, o telefone escrito, os dados
 *                 estruturados, o cartão de contato (.vcf), o QR Code e o que os scripts usam (assets/premium/pedido.js)
 *  - menu         os itens do cabeçalho, na ordem. Cinco cabem de 960 px em diante e no menu do celular sem rolar
 *  - rodape       os links da coluna Navegação do rodapé
 *  - legais       os links ao lado do ©, na última linha
 *  - mensagens    o texto que já vai escrito em cada conversa
 *  - medicao      o id do site no Umami Cloud. Vazio, o site não mede nada. Preenchido, as páginas passam a contar visitas e a
 *                 página de privacidade explica o que é registrado. Passo a passo em docs/eventos.md
 */
export const numero = "5581998576040";
export const instagram = "mdnsolutions";
export const regiao = "Olinda/Recife, Pernambuco";
export const descricao = "Sites e sistemas para negócios locais.";
export const ano = 2027; // sem JavaScript fica este; com ele, o ano do relógio (js/main.js)

export const menu = [
  ["Soluções", "/catalogo/"],
  ["Projetos", "/#projetos"],
  ["Demonstrações", "/demonstracoes/"],
  ["Sobre", "/#sobre"],
  ["Dúvidas", "/duvidas/"],
];

export const rodape = [
  ["Soluções", "/catalogo/"],
  ["Projetos", "/#projetos"],
  ["Demonstrações", "/demonstracoes/"],
  ["Como funciona", "/#como-funciona"],
  ["Sobre", "/#sobre"],
  ["Dúvidas", "/duvidas/"],
  ["Sites em Olinda e Recife", "/criacao-de-sites-olinda-recife/"],
  ["Pedir orçamento", "/orcamento/"],
];

export const legais = [["Privacidade", "/privacidade/"]];

export const mensagens = {
  conversar: "Olá! Conheci a MDN Solutions pelo site e gostaria de conversar sobre um projeto.",
  cliente: "Olá! Já sou cliente da MDN Solutions e preciso de ajuda com o meu projeto.",
};

export const medicao = "";

/*
 * As páginas que recebem as partes.
 *  - url        endereço da página: o item do menu que leva a ela fica marcado como página atual
 *  - aqui       endereços que existem nesta mesma página e não precisam recarregar
 *  - progresso  anel "% lido" no cabeçalho (só a inicial tem js/extras.js)
 */
export const paginas = [
  { arquivo: "index.html", url: "/", aqui: { "/#projetos": "#projetos", "/#sobre": "#sobre", "/#como-funciona": "#como-funciona", "/": "#inicio" }, progresso: true },
  { arquivo: "catalogo/index.html", url: "/catalogo/", aqui: { "/#projetos": "#projetos" } }, // o catálogo tem os próprios projetos
  { arquivo: "demonstracoes/index.html", url: "/demonstracoes/" },
  { arquivo: "duvidas/index.html", url: "/duvidas/" },
  { arquivo: "orcamento/index.html", url: "/orcamento/" },
  { arquivo: "criacao-de-sites-olinda-recife/index.html", url: "/criacao-de-sites-olinda-recife/" },
  { arquivo: "privacidade/index.html", url: "/privacidade/" },
];
