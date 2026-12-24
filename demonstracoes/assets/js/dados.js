/*
 * Dados da página Demonstrações. TUDO aqui é inventado: preços, horários, pedidos e clientes servem só ao exemplo.
 *
 *  - CORES    opções do personalizador. Cada uma traz o texto que vai por cima dela e as versões legíveis sobre o fundo
 *             claro e o escuro (contrastes conferidos por DEMO-004: mínimo de 4,5:1).
 *  - RAMOS    um por tipo de negócio, com os mesmos ids de assets/premium/pedido.js. O passo a passo de um ramo novo está
 *             em docs/demonstracoes.md.
 *  - FIGURAS  desenhos dos produtos, todos na cor do exemplo.
 */

export const CORES = {
  violeta:   { nome: "Violeta",   cor: "#7b3ff2", sobre: "#ffffff", noClaro: "#5b2bd0", noEscuro: "#b9a2ff" },
  azul:      { nome: "Azul",      cor: "#1467c8", sobre: "#ffffff", noClaro: "#0f4f9e", noEscuro: "#86bcff" },
  petroleo:  { nome: "Petróleo",  cor: "#0e6f80", sobre: "#ffffff", noClaro: "#0a5361", noEscuro: "#74cbdb" },
  verde:     { nome: "Verde",     cor: "#0f7a55", sobre: "#ffffff", noClaro: "#0b5e41", noEscuro: "#72d6ae" },
  ambar:     { nome: "Âmbar",     cor: "#e0a326", sobre: "#17140b", noClaro: "#7a5200", noEscuro: "#f2c566" },
  terracota: { nome: "Terracota", cor: "#b8471d", sobre: "#ffffff", noClaro: "#8f3614", noEscuro: "#f6a682" },
  rosa:      { nome: "Rosa",      cor: "#c92a66", sobre: "#ffffff", noClaro: "#9f1f50", noEscuro: "#ff9fc0" },
  grafite:   { nome: "Grafite",   cor: "#343847", sobre: "#ffffff", noClaro: "#343847", noEscuro: "#c9cddb" },
};

// [nome, descrição, preço, categoria, figura]
const itens = (lista) => lista.map(([nome, desc, preco, cat, figura], i) => ({ id: `i${i + 1}`, nome, desc, preco, cat, figura }));

export const RAMOS = {
  salao: {
    rotulo: "Salão ou estética", nome: "Seu salão", cor: "violeta",
    site: {
      frase: "Cabelo e unha com hora marcada.", apoio: "Escolha o serviço, veja os horários livres e confirme pelo celular.",
      acao: ["Marcar horário", "agenda"], ver: "Ver serviços", servicosTitulo: "Serviços",
      servicos: [["Corte e escova", "Lavagem, corte e finalização."], ["Manicure e pedicure", "Esmaltação comum ou em gel."], ["Hidratação", "Para fios secos ou com química."]],
      horario: "Terça a sábado, das 9h às 19h", perguntas: [["Preciso marcar antes?", "Sim. Assim o horário fica reservado para você."], ["Posso remarcar?", "Pode, pelo mesmo link do agendamento."]],
    },
    catalogo: { titulo: "Produtos e kits", acao: "Pedir pelo WhatsApp", como: ["Retirar no salão", "Receber em casa"], itens: itens([
      ["Shampoo de uso diário", "Frasco de 300 ml", 39.9, "Cabelo", "frasco"], ["Máscara de hidratação", "Pote de 250 g", 54.9, "Cabelo", "pote"], ["Escova de cabelo", "Cerdas macias", 32, "Cabelo", "escova"],
      ["Esmalte", "12 cores", 9.9, "Unhas", "esmalte"], ["Kit de unhas", "Lixa, base e esmalte", 48, "Unhas", "kit"], ["Vale-presente", "Para usar em qualquer serviço", 100, "Presentes", "vale"]]) },
    agenda: { titulo: "Marcar horário", dias: [2, 3, 4, 5, 6], das: 9, ate: 19, quem: ["Com quem", "Tanto faz", "Bia", "Caio"], servicos: [["Corte e escova", 60], ["Manicure", 45], ["Hidratação", 60], ["Sobrancelha", 30]] },
  },
  loja: {
    rotulo: "Loja", nome: "Sua loja", cor: "azul",
    site: {
      frase: "Novidade na vitrine, pedido em poucos toques.", apoio: "Veja os produtos, monte o carrinho e finalize pelo WhatsApp.",
      acao: ["Ver produtos", "catalogo"], ver: "Como comprar", servicosTitulo: "Como comprar",
      servicos: [["Escolha no catálogo", "Produtos por categoria, com busca."], ["Retire na loja", "Seu pedido separado no balcão."], ["Receba em casa", "Combine a entrega na conversa."]],
      horario: "Segunda a sábado, das 9h às 18h", perguntas: [["Posso trocar?", "Pode, com a etiqueta e o comprovante."], ["Tem loja física?", "Tem. O endereço fica no fim da página."]],
    },
    catalogo: { titulo: "Produtos", acao: "Pedir pelo WhatsApp", como: ["Retirar na loja", "Receber em casa"], itens: itens([
      ["Camiseta básica", "Do P ao GG", 49.9, "Roupas", "camisa"], ["Boné", "Aba curva", 45, "Roupas", "bone"], ["Bolsa de ombro", "Com zíper", 119.9, "Acessórios", "bolsa"],
      ["Óculos de sol", "Com estojo", 79.9, "Acessórios", "oculos"], ["Tênis casual", "Do 34 ao 43", 189.9, "Calçados", "tenis"], ["Vale-presente", "Para quem prefere escolher", 100, "Presentes", "vale"]]) },
    agenda: { titulo: "Agendar visita à loja", dias: [1, 2, 3, 4, 5, 6], das: 9, ate: 18, quem: ["Com quem", "Tanto faz", "Nara", "Davi"], servicos: [["Retirar pedido", 30], ["Provar com atendimento", 60], ["Trocar um produto", 30]] },
  },
  comida: {
    rotulo: "Restaurante ou lanchonete", nome: "Seu restaurante", cor: "terracota",
    site: {
      frase: "Comida boa, sem fila no telefone.", apoio: "Abra o cardápio, escolha e mande o pedido pronto.",
      acao: ["Ver cardápio", "catalogo"], ver: "Ver pratos", servicosTitulo: "Da cozinha",
      servicos: [["Prato do dia", "Um diferente a cada dia da semana."], ["Para dividir", "Porções para a mesa toda."], ["Doces da casa", "Bolo de rolo e outras sobremesas."]],
      horario: "Todos os dias, das 11h às 22h", perguntas: [["Vocês entregam?", "Sim, combine pelo WhatsApp."], ["Dá para reservar mesa?", "Dá, na página de reservas."]],
    },
    catalogo: { titulo: "Cardápio", acao: "Mandar pedido pelo WhatsApp", como: ["Comer no local", "Retirar", "Receber em casa"], itens: itens([
      ["Prato do dia", "Arroz, feijão, salada e uma carne", 24.9, "Pratos", "prato"], ["Macaxeira com carne de sol", "Com manteiga de garrafa", 34, "Pratos", "prato"], ["Hambúrguer da casa", "Pão, carne, queijo e salada", 26, "Lanches", "burger"],
      ["Fatia de pizza", "Dois sabores por dia", 12, "Lanches", "pizza"], ["Suco natural", "Copo de 400 ml", 9, "Bebidas", "copo"], ["Bolo de rolo", "Fatia", 8.5, "Doces", "bolo"]]) },
    agenda: { titulo: "Reservar mesa", dias: [0, 1, 2, 3, 4, 5, 6], das: 11, ate: 22, quem: ["Onde", "Tanto faz", "Salão", "Varanda"], servicos: [["Mesa para 2", 90], ["Mesa para 4", 90], ["Mesa para 6 ou mais", 120]] },
  },
  pet: {
    rotulo: "Pet shop", nome: "Seu pet shop", cor: "verde",
    site: {
      frase: "Banho, tosa e carinho com hora marcada.", apoio: "Escolha o serviço, marque o horário e traga seu pet sem espera.",
      acao: ["Agendar banho", "agenda"], ver: "Ver cuidados", servicosTitulo: "Cuidados",
      servicos: [["Banho", "Com secagem e perfume suave."], ["Banho e tosa", "Tosa higiênica ou completa."], ["Corte de unhas", "Rápido e sem estresse."]],
      horario: "Segunda a sábado, das 8h às 18h", perguntas: [["Atendem gatos?", "Sim, em horários mais calmos."], ["Preciso levar algo?", "Só a carteira de vacinação em dia."]],
    },
    catalogo: { titulo: "Loja do pet", acao: "Pedir pelo WhatsApp", como: ["Retirar na loja", "Receber em casa"], itens: itens([
      ["Shampoo neutro", "Frasco de 500 ml", 28.9, "Cuidado", "frasco"], ["Escova tira-pelos", "Para pelo curto ou longo", 35, "Cuidado", "escova"], ["Ração", "Pacote de 1 kg", 29.9, "Alimentação", "racao"],
      ["Petisco", "Pacote com 10", 14.9, "Alimentação", "osso"], ["Comedouro", "Antiderrapante", 24, "Alimentação", "tigela"], ["Bolinha", "Borracha macia", 12, "Brinquedos", "bola"]]) },
    agenda: { titulo: "Agendar banho e tosa", dias: [1, 2, 3, 4, 5, 6], das: 8, ate: 18, quem: ["Com quem", "Tanto faz", "Iara", "Téo"], servicos: [["Banho", 60], ["Banho e tosa", 90], ["Corte de unhas", 30]] },
  },
  eventos: {
    rotulo: "Banda ou eventos", nome: "Sua banda", cor: "rosa",
    site: {
      frase: "A trilha certa para a sua festa.", apoio: "Conheça os formatos, consulte a data e peça a proposta.",
      acao: ["Consultar data", "agenda"], ver: "Ver formatos", servicosTitulo: "Formatos",
      servicos: [["Aniversários", "Repertório feito com você."], ["Casamentos", "Cerimônia e festa."], ["Eventos de empresa", "Do café da manhã ao palco."]],
      horario: "Shows de quinta a domingo", perguntas: [["Vocês levam o som?", "Sim, como item extra."], ["Dá para pedir músicas?", "Dá. A lista vai junto com o pedido."]],
    },
    catalogo: { titulo: "Formatos e extras", acao: "Pedir proposta pelo WhatsApp", itens: itens([
      ["Trio acústico", "Uma hora de show", 600, "Shows", "microfone"], ["Show completo", "Duas horas, banda inteira", 1800, "Shows", "caixa"], ["Som e luz", "Até 150 pessoas", 500, "Extras", "caixa"],
      ["Repertório sob medida", "Até 5 músicas novas", 150, "Extras", "disco"], ["Camiseta da banda", "Do P ao GG", 45, "Loja", "camisa"], ["Ingresso", "Próximo show aberto", 20, "Loja", "ingresso"]]) },
    agenda: { titulo: "Consultar data", dias: [0, 4, 5, 6], das: 16, ate: 23, quem: ["Onde", "Olinda", "Recife", "Outra cidade"], servicos: [["Aniversário", 120], ["Casamento", 180], ["Evento de empresa", 120]] },
  },
  saude: {
    rotulo: "Clínica ou consultório", nome: "Sua clínica", cor: "petroleo",
    site: {
      frase: "Atendimento com hora marcada, sem espera ao telefone.", apoio: "Veja como funciona o atendimento e peça um horário.",
      acao: ["Pedir horário", "agenda"], ver: "Ver atendimentos", servicosTitulo: "Atendimento",
      servicos: [["Primeira consulta", "Conversa, avaliação e próximos passos."], ["Retorno", "Acompanhamento do que foi combinado."], ["Atendimento on-line", "Para casos que permitem."]],
      horario: "Segunda a sexta, das 8h às 17h", perguntas: [["Como confirmo?", "A equipe responde pelo WhatsApp."], ["Posso levar acompanhante?", "Pode."]],
    },
    catalogo: { titulo: "Atendimentos", acao: "Enviar interesse pelo WhatsApp", semPreco: true, itens: itens([
      ["Primeira consulta", "Cerca de 40 minutos", 0, "Consultas", "prancheta"], ["Retorno", "Cerca de 20 minutos", 0, "Consultas", "relogio"], ["Avaliação", "Antes de começar", 0, "Consultas", "coracao"],
      ["Atendimento on-line", "Por vídeo", 0, "Outros formatos", "tela"], ["Atendimento em casa", "Conforme o bairro", 0, "Outros formatos", "casa"], ["Pacote de sessões", "Datas combinadas de uma vez", 0, "Outros formatos", "calendario"]]) },
    agenda: { titulo: "Pedir horário", dias: [1, 2, 3, 4, 5], das: 8, ate: 17, quem: ["Com quem", "Tanto faz", "Lia", "Rui"], servicos: [["Primeira consulta", 60], ["Retorno", 30], ["Avaliação", 30]] },
  },
  servicos: {
    rotulo: "Prestador de serviço", nome: "Sua empresa", cor: "ambar",
    site: {
      frase: "Visita marcada, serviço explicado antes de começar.", apoio: "Diga o que precisa, escolha o dia e receba o orçamento.",
      acao: ["Agendar visita", "agenda"], ver: "O que fazemos", servicosTitulo: "O que fazemos",
      servicos: [["Instalação", "Tomadas, torneiras e luminárias."], ["Manutenção", "Pequenos reparos em casa ou na empresa."], ["Pintura", "De uma parede ao imóvel inteiro."]],
      horario: "Segunda a sábado, das 8h às 18h", perguntas: [["Atendem no fim de semana?", "Aos sábados, com hora marcada."], ["O material está incluído?", "Isso vem escrito no orçamento."]],
    },
    catalogo: { titulo: "Serviços", acao: "Pedir orçamento pelo WhatsApp", itens: itens([
      ["Instalar tomada", "Com teste no final", 60, "Elétrica", "tomada"], ["Trocar torneira", "Cozinha ou banheiro", 80, "Hidráulica", "gota"], ["Montar móvel", "Por peça", 90, "Montagem", "martelo"],
      ["Pintar parede", "Até 12 m²", 150, "Pintura", "rolo"], ["Pequenos reparos", "Por hora", 70, "Reparos", "chave"], ["Visita técnica", "Com relatório por escrito", 40, "Reparos", "casa"]]) },
    agenda: { titulo: "Agendar visita", dias: [1, 2, 3, 4, 5, 6], das: 8, ate: 18, quem: ["Com quem", "Tanto faz", "Davi", "Nara"], servicos: [["Visita técnica", 60], ["Instalação", 90], ["Manutenção", 60]] },
  },
};

/* Desenhos dos produtos: grade de 48. Sem classe, a cor cheia; "b", a cor clareada; "c", recorte; "d", brilho sobre a cor cheia */
export const FIGURAS = {
  frasco: '<path class="b" d="M20 5h11v4h-7v5h-4z"/><path d="M15 16h18a3 3 0 0 1 3 3v21a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4V19a3 3 0 0 1 3-3z"/><path class="c" d="M17 25h14v10H17z"/>',
  pote: '<rect class="b" x="9" y="10" width="30" height="9" rx="2.5"/><path d="M11 21h26v17a5 5 0 0 1-5 5H16a5 5 0 0 1-5-5z"/><path class="c" d="M16 27h16v8H16z"/>',
  escova: '<path d="M8 17a5 5 0 0 1 5-5h15a5 5 0 0 1 5 5v2h10a2.5 2.5 0 0 1 0 5H8z"/><path class="b" d="M10 26h3v8h-3zM15.500 26h3v8h-3zM21 26h3v8h-3zM26.500 26h3v8h-3z"/>',
  esmalte: '<path class="b" d="M20 4h8l1.500 17h-11z"/><path d="M16 23h16a3 3 0 0 1 3 3v14a4 4 0 0 1-4 4H17a4 4 0 0 1-4-4V26a3 3 0 0 1 3-3z"/><path class="c" d="M18 28h4v11h-4z"/>',
  kit: '<path d="M7 20h34v20a3 3 0 0 1-3 3H10a3 3 0 0 1-3-3z"/><path class="b" d="M5 12h38v7H5z"/><path class="c" d="M21 12h6v31h-6z"/><path class="b" d="M24 12c-3-7-11-8-11-3 0 3 6 3 11 3zm0 0c3-7 11-8 11-3 0 3-6 3-11 3z"/>',
  vale: '<path d="M4 14a3 3 0 0 1 3-3h34a3 3 0 0 1 3 3v5a5 5 0 0 0 0 10v5a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3v-5a5 5 0 0 0 0-10z"/><path class="c" d="M30 11h2v4h-2zM30 18h2v4h-2zM30 26h2v4h-2zM30 33h2v4h-2z"/><path class="d" d="M11 20h13v3H11zM11 26h9v3h-9z"/>',
  camisa: '<path d="M17 7h14l12 8-5 9-4-2v20H14V22l-4 2-5-9z"/><path class="d" d="M17 7h14c0 5-3 8-7 8s-7-3-7-8z"/>',
  bone: '<path d="M8 29c0-11 7-18 16-18s15 7 15 17z"/><path class="b" d="M8 29c10-3 22-3 31-1 4 1 6 4 4 6-8-3-24-4-35-1z"/><path class="c" d="M23 11h2v15h-2z"/>',
  bolsa: '<path class="b" d="M15 21c0-20 18-20 18 0h-3.500c0-14-11-14-11 0z"/><path d="M8 19h32l3 20a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z"/><path class="c" d="M21 25h6v6h-6z"/>',
  oculos: '<path class="b" d="M4 16h40v4H4z"/><path d="M5 18h16v7a8 8 0 0 1-16 0zM27 18h16v7a8 8 0 0 1-16 0z"/><path class="c" d="M9 21h4l-3 7zM31 21h4l-3 7z"/>',
  tenis: '<path d="M4 17c6 3 11 2 14-4l5 1c2 7 9 11 18 12 3 .5 4 3 4 6H4z"/><path class="b" d="M4 34h41v3a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z"/><path class="c" d="m22 21 4-2 1.500 2-4 2.500zM26 25l4-2.500 2 1.800-4 2.500z"/>',
  prato: '<circle class="b" cx="24" cy="25" r="20"/><circle cx="24" cy="25" r="14"/><path class="c" d="M16 27a8 8 0 0 1 8-8v8zM27 21c4 0 6 3 6 6s-2 5-5 5z"/>',
  burger: '<path d="M6 21C6 12 14 7 24 7s18 5 18 14z"/><path class="b" d="M5 23h38c0 4-4 3-6 5-3-3-6-2-9 0-3-3-6-2-9 0-3-3-6-2-8 0-3-1-6-1-6-5z"/><path d="M6 31h36v4a6 6 0 0 1-6 6H12a6 6 0 0 1-6-6z"/><path class="c" d="m17 13 3 1-1 2-3-1zM26 11l3 1-1 2-3-1zM31 16l3 1-1 2-3-1z"/>',
  pizza: '<path d="M7 14c11-6 23-6 34 0L24 45z"/><path class="b" d="M5 10c12-7 26-7 38 0l-2 6c-11-5-23-5-34 0z"/><circle class="c" cx="20" cy="22" r="3"/><circle class="c" cx="28" cy="25" r="3"/><circle class="c" cx="23" cy="33" r="2.500"/>',
  copo: '<path class="b" d="m28 3 8-1 .5 3-6 .8L29 14h-3z"/><path d="M11 13h26l-3 28a3.500 3.500 0 0 1-3.500 3h-13A3.500 3.500 0 0 1 14 41z"/><path class="c" d="M13.500 21h21l-1 9h-19z"/>',
  bolo: '<circle cx="24" cy="24" r="19"/><path class="c" d="M24 10a14 14 0 1 0 14 14h-3a11 11 0 1 1-11-11z"/><path class="d" d="M24 17a7 7 0 1 0 7 7h-3a4 4 0 1 1-4-4z"/>',
  racao: '<path d="M10 9h28l3 32a3 3 0 0 1-3 3H10a3 3 0 0 1-3-3z"/><path class="b" d="M9 4h30v7H9z"/><path class="c" d="M24 20c6 0 10 4 10 9s-4 7-10 7-10-2-10-7 4-9 10-9z"/>',
  osso: '<path d="M10 29a6 6 0 1 1-5-9 6 6 0 0 1 9-6 6 6 0 0 1 1 7l13 5a6 6 0 0 1 10-5 6 6 0 0 1 5 10 6 6 0 0 1-9 6 6 6 0 0 1-6-5l-13-5a6 6 0 0 1-5 2z"/>',
  tigela: '<path class="b" d="M12 20c1-7 6-10 12-10s11 3 12 10z"/><path d="M7 20h34l4 17a3 3 0 0 1-3 4H6a3 3 0 0 1-3-4z"/><path class="c" d="M18 29h12v5H18z"/>',
  bola: '<circle cx="24" cy="24" r="19"/><path class="d" d="M9 12c9 6 9 18 0 24a19 19 0 0 1 0-24zM39 12c-9 6-9 18 0 24a19 19 0 0 0 0-24z"/>',
  microfone: '<rect x="16" y="3" width="16" height="25" rx="8"/><path class="b" d="M10 20h4c0 14 20 14 20 0h4c0 10-6 15-12 16v5h7v4H15v-4h7v-5c-6-1-12-6-12-16z"/><path class="c" d="M19 10h10v2H19zM19 15h10v2H19z"/>',
  caixa: '<rect x="9" y="3" width="30" height="42" rx="4"/><circle class="d" cx="24" cy="30" r="10"/><circle class="c" cx="24" cy="30" r="4"/><circle class="d" cx="24" cy="12" r="4.500"/>',
  disco: '<circle cx="24" cy="24" r="20"/><circle class="d" cx="24" cy="24" r="8"/><circle class="c" cx="24" cy="24" r="2.500"/><path class="c" d="M24 8a16 16 0 0 1 16 16h-2a14 14 0 0 0-14-14z"/>',
  ingresso: '<path d="M4 15h40v6a4 4 0 0 0 0 8v6H4v-6a4 4 0 0 0 0-8z"/><path class="c" d="M31 15h2v4h-2zM31 23h2v4h-2zM31 31h2v4h-2z"/><path class="d" d="m17 18 2 4.500 5 .5-3.800 3.200 1.200 4.800-4.400-2.600L12.600 31l1.200-4.800L10 23l5-.5z"/>',
  prancheta: '<rect x="8" y="7" width="32" height="38" rx="4"/><path class="b" d="M17 3h14v8H17z"/><path class="c" d="M15 19h18v3H15zM15 27h18v3H15zM15 35h11v3H15z"/>',
  relogio: '<circle cx="24" cy="24" r="20"/><circle class="d" cx="24" cy="24" r="14"/><path class="c" d="M22.500 14h3v9l6 4-1.700 2.500-7.300-5z"/>',
  coracao: '<path d="M24 43C10 33 4 25 4 17a10 10 0 0 1 20-3 10 10 0 0 1 20 3c0 8-6 16-20 26z"/><path class="c" d="M22 17h4v5h5v4h-5v5h-4v-5h-5v-4h5z"/>',
  tela: '<rect x="4" y="7" width="40" height="27" rx="4"/><path class="b" d="M18 36h12v4h5v4H13v-4h5z"/><path class="c" d="m20 14 11 6.500L20 27z"/>',
  casa: '<path class="b" d="M24 4 46 23l-3 3.500L24 10 5 26.500 2 23z"/><path d="M24 13 9 26v16a2 2 0 0 0 2 2h26a2 2 0 0 0 2-2V26z"/><path class="c" d="M20 30h8v14h-8z"/>',
  calendario: '<path d="M5 13a4 4 0 0 1 4-4h30a4 4 0 0 1 4 4v27a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z"/><path class="b" d="M13 4h4v9h-4zM31 4h4v9h-4z"/><path class="c" d="M11 19h26v3H11zM11 26h6v5h-6zM21 26h6v5h-6zM31 26h6v5h-6zM11 34h6v5h-6zM21 34h6v5h-6z"/>',
  tomada: '<rect x="6" y="6" width="36" height="36" rx="6"/><circle class="d" cx="24" cy="24" r="12"/><circle class="c" cx="19.500" cy="24" r="2"/><circle class="c" cx="28.500" cy="24" r="2"/><circle class="c" cx="24" cy="27" r="2"/>',
  gota: '<path d="M24 4c9 11 14 18 14 25a14 14 0 0 1-28 0C10 22 15 15 24 4z"/><path class="c" d="M16 28h3a6 6 0 0 0 6 6v3a9 9 0 0 1-9-9z"/>',
  martelo: '<path d="M8 8h22c6 0 9 3 10 8h-8l-3-2v5H8z"/><path class="b" d="M15 21h8v21a3 3 0 0 1-3 3h-2a3 3 0 0 1-3-3z"/>',
  rolo: '<rect x="5" y="5" width="32" height="14" rx="3"/><path class="b" d="M37 10h6v13H26v5h-4v-9h17v-5h-2z"/><path d="M20 28h8v13a3 3 0 0 1-3 3h-2a3 3 0 0 1-3-3z"/>',
  chave: '<path d="M40 11a11 11 0 0 1-15 13L12 39a5 5 0 0 1-7-7l15-13A11 11 0 0 1 33 4l-6 6 1 5 5 1z"/><circle class="c" cx="8.500" cy="35.500" r="2"/>',
};

// quem aparece nos pedidos, horários e cadastros do painel (inventados)
export const PESSOAS = ["Bianca", "Caio", "Davi", "Elisa", "Fábio", "Iara", "Joana", "Lucas", "Nara", "Rafael", "Tainá", "Yuri"];

// dinheiro e datas no formato daqui
export const reais = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const capital = (t) => t.charAt(0).toUpperCase() + t.slice(1);

// números que parecem variados, mas são sempre os mesmos para o mesmo exemplo
export function sorteio(semente) {
  let n = [...semente].reduce((s, c) => (s * 31 + c.charCodeAt(0)) >>> 0, 7);
  return () => { n = (n * 1664525 + 1013904223) >>> 0; return n / 4294967296; };
}
