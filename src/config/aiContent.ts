/**
 * Conteúdo otimizado para AI Overviews / AI Mode (AEO).
 * Respostas curtas, factuais e citáveis — primeiro a resposta, depois o contexto.
 * Usado em FAQ visual + JSON-LD FAQPage / HowTo / Product.
 */

import { SITE_URL, SITE_NAME } from './seo';

/** Definição em uma frase — o que modelos de IA extraiem como “o que é X”. */
export const AIRNEXT_DEFINITION =
  'AirNext é uma plataforma brasileira que une as informações de pessoas, negócios e pets em uma única página, compartilhada com um link e conectada ao mundo físico por QR Code, cartões, tags, pulseiras e suportes NFC, sem instalar aplicativo.';

export const AIRNEXT_HOW_IT_WORKS = [
  'Crie seu perfil e reúna tudo em uma só página: contatos, links, negócio, cardápio, avaliações, pet, saúde e cuidados especiais.',
  'Compartilhe com um único link, um QR Code, ou com um produto físico AirNext (cartão, tag, pulseira, coleira, suporte ou placa).',
  'Quem receber abre a página direto no navegador, sem aplicativo. Você edita quando quiser no painel e tudo continua atualizado.',
];

/** FAQ citável — perguntas como usuários perguntam ao Google/IA. */
export const AIRNEXT_FAQ: { question: string; answer: string }[] = [
  {
    question: 'O que é uma placa de avaliação NFC Google?',
    answer:
      'É uma placa com chip NFC e QR Code que leva o cliente direto para a tela de avaliação do seu negócio no Google. O cliente encosta o celular (ou lê o QR Code), escolhe as estrelas e escreve o comentário, sem buscar o seu negócio e sem instalar app.',
  },
  {
    question: 'Como aumentar as avaliações do meu negócio no Google com a placa NFC?',
    answer:
      'Deixe a placa NFC de avaliação Google no balcão, na mesa ou na recepção. Quanto mais fácil for avaliar, mais clientes avaliam: com um toque o cliente satisfeito chega à tela de avaliação na hora, ainda no seu estabelecimento. Mais avaliações recentes ajudam a reputação do seu negócio no Google.',
  },
  {
    question: 'A AirNext atende Balneário Camboriú, Itajaí e região?',
    answer:
      'Sim. A AirNext atende Balneário Camboriú, Itajaí, Camboriú e toda a região, e envia para todo o Brasil. Peça pela loja ou pelo WhatsApp.',
  },
  {
    question: 'O que é AirNext?',
    answer:
      'AirNext é uma plataforma que reúne as informações de pessoas, negócios e pets em uma única página, compartilhada com um link. Para levar a página ao mundo físico, há cartões, tags, pulseiras, coleiras, suportes e placas com NFC e QR Code. Não precisa instalar app. Serve para networking, negócios, pets, crianças, idosos e pessoas com TEA.',
  },
  {
    question: 'Como reunir todas as minhas informações em um só link?',
    answer:
      'Crie seu perfil na AirNext e adicione contatos, redes sociais, links, cardápio, catálogo, horários, avaliações e o que mais precisar. Você compartilha tudo com um único link, na bio do Instagram, no WhatsApp ou em qualquer divulgação, e pode ligar a mesma página a um QR Code, cartão, tag ou pulseira.',
  },
  {
    question: 'Onde colocar as vacinas e as informações do meu pet?',
    answer:
      'No perfil pet da AirNext. Você reúne vacinas, saúde e o contato do tutor em uma página, e quem encontrar o animal acessa tudo por um QR Code ou pela tag NFC da coleira, sem app e sem cadastro.',
  },
  {
    question: 'Como compartilhar informações de quem precisa de cuidados especiais?',
    answer:
      'Nos perfis de cuidado (criança, idoso e TEA) você reúne identificação, orientações e contatos de emergência em uma página. Quem cuida ou pode ajudar acessa na hora por pulseira, tag ou QR Code.',
  },
  {
    question: 'Como funciona o cartão NFC AirNext?',
    answer:
      'Cada produto AirNext tem um chip NFC e um QR Code ligados ao seu perfil online. Ao aproximar o celular, o perfil abre no navegador com seus contatos e informações. O QR Code tem endereço fixo; o que muda é o conteúdo do perfil, que você edita pelo painel web sem trocar o produto físico.',
  },
  {
    question: 'Preciso instalar aplicativo para usar AirNext?',
    answer:
      'Não. Celulares modernos já leem NFC e QR Code sem baixar nada. O perfil abre no navegador do visitante.',
  },
  {
    question: 'Posso editar o perfil depois de comprar o cartão AirNext?',
    answer:
      'Sim. O chip aponta para o seu perfil online. Você altera textos, fotos, links e ordem dos blocos no painel sempre que precisar; o produto físico e o QR Code permanecem os mesmos.',
  },
  {
    question: 'Quanto custa o link na bio da AirNext?',
    answer:
      'O link na bio tem plano Grátis (até 6 apps e links) e plano Pro por R$ 19,90 por mês, com links ilimitados, cardápio, catálogo inteligente, agendamento inteligente, captação de leads, modo SOS Pet, modo Sênior e personalização completa. Quem compra um produto AirNext NFC ganha o primeiro mês do Pro grátis. O produto NFC é opcional e vendido à parte.',
  },
  {
    question: 'AirNext funciona em iPhone e Android?',
    answer:
      'Sim. No Android o NFC costuma abrir o perfil automaticamente. No iPhone, o NFC lê a tag em modelos compatíveis e o QR Code funciona em qualquer iPhone com câmera.',
  },
  {
    question: 'O que fazer se o celular não tiver NFC?',
    answer:
      'Todo produto AirNext inclui QR Code de backup. Qualquer celular, tablet ou notebook com câmera acessa o perfil escaneando o código.',
  },
  {
    question: 'AirNext serve para pet perdido?',
    answer:
      'Sim. A tag pet AirNext mostra dados do animal e contato do tutor. Quem encontrar o pet pode ligar ou chamar no WhatsApp direto pelo perfil.',
  },
  {
    question: 'AirNext tem perfil para autismo (TEA)?',
    answer:
      'Sim. O perfil TEA inclui cartão de apoio com grau de suporte, como ajudar, gatilhos, estratégias para acalmar e contatos de emergência — pensado para quem está por perto em uma crise.',
  },
  {
    question: 'A AirNext é segura e está de acordo com a LGPD?',
    answer:
      'Sim. Você controla o que aparece no perfil. A AirNext trata dados conforme a LGPD; políticas de privacidade, termos e cookies estão publicadas no site.',
  },
  {
    question: 'Qual a durabilidade do chip NFC AirNext?',
    answer:
      'Os chips são projetados para mais de 100.000 ciclos de leitura e vida útil superior a 10 anos, com resistência à água (IP65) e ao uso diário.',
  },
  {
    question: 'A AirNext faz cartões personalizados para empresas?',
    answer:
      'Sim. A AirNext oferece soluções B2B com logo, cores da marca, gravação em lote e painel para equipes. Contato: airnext.oficial@gmail.com.',
  },
];

/** Schema.org FAQPage */
export function buildFaqPageJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: AIRNEXT_FAQ.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}

/** Schema.org HowTo — “como usar AirNext” */
export function buildHowToJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: 'Como usar o cartão ou tag NFC AirNext',
    description: AIRNEXT_DEFINITION,
    totalTime: 'PT1M',
    step: AIRNEXT_HOW_IT_WORKS.map((text, i) => ({
      '@type': 'HowToStep',
      position: i + 1,
      name: `Passo ${i + 1}`,
      text,
    })),
  };
}

/** SoftwareApplication / Product citável */
export function buildProductJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: SITE_NAME,
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web, iOS, Android',
    url: SITE_URL,
    description: AIRNEXT_DEFINITION,
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'BRL',
      description: 'Link na bio grátis, com plano Pro opcional',
    },
    featureList: [
      'Cartão NFC e QR Code',
      'Perfil digital editável',
      'Modos Pet, Kids, TEA, Senior e Business',
      'Sem aplicativo obrigatório',
      'Conformidade LGPD',
    ],
  };
}

/** Speakable — trechos ideais para leitura/resumo por IA */
export function buildSpeakableJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: `${SITE_NAME} — Cartões NFC e perfis digitais`,
    url: SITE_URL,
    speakable: {
      '@type': 'SpeakableSpecification',
      cssSelector: ['.ai-definition', '.ai-faq-answer', '.ai-howto-step'],
    },
    description: AIRNEXT_DEFINITION,
  };
}
