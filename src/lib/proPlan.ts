/** Comparação de planos do link na bio — usada no painel (ProPage), na loja (ProPlanSection) e na landing. */

/** Oferta: comprou um produto AirNext NFC → primeiro mês do Pro grátis. */
export const PRO_NFC_OFFER_TITLE = '1º mês do Pro grátis com qualquer produto NFC';
export const PRO_NFC_OFFER_TEXT =
  'Comprou um produto AirNext NFC? O primeiro mês do link na bio Pro é por nossa conta. Depois você decide: continuar no Pro ou voltar ao plano Grátis.';
/** Quem contrata só o link na bio: o produto NFC continua opcional, comprado à parte pelo valor do produto. */
export const NFC_OPTIONAL_TEXT =
  'Contratou só o link na bio? O produto NFC é opcional: você pode comprá-lo quando quiser, pelo valor do produto.';

export const FREE_FEATURES: [string, boolean][] = [
  ['Foto de perfil, capa e cores', true],
  ['Tema criado a partir da sua logo', true],
  ['Até 6 apps e links (Instagram, WhatsApp e qualquer outro app)', true],
  ['Acessos: visitas e cliques dos últimos 30 dias', true],
  ['Marca AirNext no rodapé', true],
  ['Cardápio, catálogo e agendamento inteligentes', false],
  ['Captação de leads', false],
  ['Modo SOS Pet e modo Sênior', false],
  ['Desempenho de cada botão, aparelhos e horários', false],
];

export const PRO_FEATURES: [string, boolean][] = [
  ['Tudo do grátis', true],
  ['Apps e links ilimitados', true],
  ['Sem a marca AirNext', true],
  ['Cardápio digital', true],
  ['Catálogo inteligente', true],
  ['Agendamento inteligente', true],
  ['Captação de leads', true],
  ['Modo SOS Pet', true],
  ['Modo Sênior (idosos e cuidadores)', true],
  ['Personalização completa', true],
  ['Review completo de acessos: desempenho de cada botão, aparelhos, horários e cidades', true],
  ['Integração com os produtos NFC AirNext', true],
];

/** O que cada recurso do Pro faz — usado nas descrições do plano. */
export const PRO_MODULES: { key: string; title: string; text: string }[] = [
  { key: 'links', title: 'Apps e links ilimitados', text: 'Adicione quantos apps e links quiser: redes sociais, WhatsApp, loja, mapa, música, o que você usar. Sem limite de botões.' },
  { key: 'cardapio', title: 'Cardápio digital', text: 'Monte o cardápio com categorias, fotos e preços, e receba pedidos no seu WhatsApp. Atualize na hora, sem reimprimir nada.' },
  { key: 'catalogo', title: 'Catálogo inteligente', text: 'Vitrine de produtos e serviços com fotos, preços e variações. O cliente escolhe e já envia o pedido montado para você.' },
  { key: 'agenda', title: 'Agendamento inteligente', text: 'O cliente escolhe serviço, dia e horário direto na sua página, e você recebe o pedido de agendamento pronto para confirmar.' },
  { key: 'leads', title: 'Captação de leads', text: 'Colete nome e contato de quem visita o seu link e retome a conversa depois, em vez de perder o cliente no scroll.' },
  { key: 'pet', title: 'Modo SOS Pet', text: 'Perfil de emergência do pet com tutor, contatos, saúde e veterinário. Quem encontrar liga ou chama no WhatsApp com um toque.' },
  { key: 'senior', title: 'Modo Sênior', text: 'Ficha de emergência para idosos e cuidadores: contatos da família, medicamentos, alergias e condições de saúde sempre à mão.' },
  { key: 'custom', title: 'Personalização completa', text: 'Topo clássico, capa ou banner, cores, fundos, estilo dos botões, ícones e fontes. A página com a cara da sua marca.' },
  { key: 'nfc', title: 'Integração com NFC', text: 'Aproximou o celular do cartão, tag, pulseira ou plaquinha AirNext e o seu link na bio abre na hora. Troque o conteúdo quando quiser, sem trocar o produto.' },
];
