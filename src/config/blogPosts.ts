import petThor from '../assets/airnext/pet-thor.webp';
import googlePlaca from '../assets/products/google-branca-mesa.webp';
import nfcToque from '../assets/airnext/nfc-tag-toque.webp';
import vitrine from '../assets/airnext/vitrine-airnext-nfc.webp';

/** Posts do blog da AirNext. Para publicar um novo, acrescente um item no topo da lista (os mais novos aparecem primeiro). */
export type BlogBlock =
  | { t: 'h2'; text: string }
  | { t: 'p'; text: string }
  | { t: 'ul'; items: string[] }
  | { t: 'quote'; text: string };

export interface BlogPost {
  slug: string;
  title: string;
  excerpt: string;
  category: 'Link na bio' | 'Google' | 'Pets' | 'Tecnologia' | 'AirNext';
  date: string; // AAAA-MM-DD
  readMin: number;
  image: string;
  imageAlt: string;
  blocks: BlogBlock[];
}

export const BLOG_CATEGORIES = ['Link na bio', 'Google', 'Pets', 'Tecnologia', 'AirNext'] as const;

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: 'tag-nfc-pet-identificacao-inteligente',
    title: 'Tag NFC para pet: identificação inteligente que ajuda seu cachorro a voltar para casa',
    excerpt: 'Plaquinha de metal com telefone desbota e some. Uma tag com NFC e QR Code abre uma página com o contato do tutor, a saúde e as vacinas do pet, e você atualiza quando quiser.',
    category: 'Pets',
    date: '2026-12-08',
    readMin: 5,
    image: petThor,
    imageAlt: 'Cachorro usando coleira com a tag inteligente AirNext',
    blocks: [
      { t: 'p', text: 'Quando um pet se perde, o que decide o final da história quase sempre é a rapidez com que alguém consegue falar com o tutor. A plaquinha tradicional resolve isso só em parte: o espaço é pequeno, a gravação desgasta e, se você muda de número, a plaquinha vira informação errada.' },
      { t: 'h2', text: 'O que é uma tag de identificação inteligente' },
      { t: 'p', text: 'É uma tag presa à coleira com um chip NFC e um QR Code. Quem encontra o animal aproxima o celular da tag, ou lê o QR Code com a câmera, e abre uma página no navegador. Não precisa instalar aplicativo nem ter conta.' },
      { t: 'h2', text: 'O que pode aparecer na página do pet' },
      { t: 'ul', items: [
        'Nome do pet, foto e características fáceis de reconhecer.',
        'Botão para ligar ou chamar o tutor no WhatsApp.',
        'Informações de saúde, como alergias e medicamentos.',
        'Vacinas e orientações para quem for ajudar.',
        'Um aviso de pet perdido, para destacar o contato quando for preciso.',
      ] },
      { t: 'h2', text: 'Mudou o telefone? Edite a página, não a tag' },
      { t: 'p', text: 'O endereço gravado na tag continua o mesmo. O que muda é o conteúdo da página, que você edita pelo painel. Na próxima vez que alguém tocar a tag, já vê o contato novo.' },
      { t: 'h2', text: 'Dicas para a tag durar e funcionar' },
      { t: 'ul', items: [
        'Teste a leitura no seu próprio celular depois de prender a tag na coleira.',
        'Deixe o QR Code visível: ele é a reserva para celulares sem NFC ou com NFC desligado.',
        'Revise as informações de contato sempre que algo mudar.',
        'Coloque o endereço do perfil também no microchip e nos cadastros do pet, se você os tiver.',
      ] },
      { t: 'quote', text: 'A tag não substitui o cuidado do dia a dia, mas dá a quem encontra o seu pet o caminho mais curto até você.' },
    ],
  },
  {
    slug: 'plaquinha-google-qr-code-nfc-avaliacoes',
    title: 'Plaquinha do Google com QR Code e NFC: como pedir avaliações sem constranger o cliente',
    excerpt: 'Avaliações no Google ajudam seu negócio a ser encontrado. O difícil é lembrar de pedir. Uma placa no balcão faz o pedido por você, com um toque ou uma leitura de câmera.',
    category: 'Google',
    date: '2026-12-03',
    readMin: 4,
    image: googlePlaca,
    imageAlt: 'Placa de avaliação do Google com NFC sobre uma mesa',
    blocks: [
      { t: 'p', text: 'Quem procura um restaurante, uma clínica ou uma barbearia pelo Google olha a nota e os comentários antes de decidir. Ter avaliações recentes e variadas conta muito, mas poucos clientes avaliam por conta própria.' },
      { t: 'h2', text: 'O problema do pedido manual' },
      { t: 'p', text: 'Pedir avaliação no fim do atendimento exige que o cliente abra o Google, procure o seu negócio e encontre o botão certo. Cada passo a mais derruba o número de pessoas que chegam até o final.' },
      { t: 'h2', text: 'Como a placa resolve' },
      { t: 'ul', items: [
        'O cliente encosta o celular na placa (NFC) ou aponta a câmera para o QR Code.',
        'O celular abre direto a tela de avaliar o seu negócio no Google.',
        'Ele escolhe as estrelas, escreve se quiser e envia. Sem busca, sem cadastro no seu site.',
      ] },
      { t: 'h2', text: 'Onde colocar a placa' },
      { t: 'p', text: 'Perto do ponto em que o cliente já está com o celular na mão: o caixa, a mesa, a recepção, a bancada de entrega. Uma frase curta ao lado, como “Gostou? Avalie com um toque”, ajuda a explicar o gesto.' },
      { t: 'h2', text: 'Boas práticas' },
      { t: 'ul', items: [
        'Peça a avaliação depois que o cliente teve uma boa experiência, não antes.',
        'Responda os comentários, os bons e os ruins, com educação.',
        'Não ofereça desconto ou brinde em troca de nota: as regras do Google não permitem incentivar avaliações.',
      ] },
      { t: 'p', text: 'A placa não escolhe a nota que o cliente dá. O que ela faz é tirar o atrito entre quem gostou do atendimento e a tela de avaliação.' },
    ],
  },
  {
    slug: 'link-na-bio-o-que-e-e-como-montar',
    title: 'Link na bio: o que é, como montar o seu e o que colocar nele',
    excerpt: 'O Instagram só deixa um link no perfil. O link na bio reúne tudo o que você faz em uma página: WhatsApp, redes, catálogo, Pix, agenda e o que mais precisar.',
    category: 'Link na bio',
    date: '2026-11-26',
    readMin: 5,
    image: nfcToque,
    imageAlt: 'Celular encostando em uma tag NFC e abrindo um perfil digital',
    blocks: [
      { t: 'p', text: 'Redes sociais costumam permitir um único endereço no perfil. Para quem tem um negócio ou vários projetos, isso é pouco: WhatsApp, cardápio, catálogo, localização, agenda, Pix. O link na bio resolve isso com uma página que reúne tudo e abre no navegador, sem app.' },
      { t: 'h2', text: 'O que colocar na página' },
      { t: 'ul', items: [
        'Quem você é, em uma ou duas linhas, com foto ou logo.',
        'O botão principal: aquilo que você mais quer que o visitante faça, como chamar no WhatsApp.',
        'Seus canais: Instagram, TikTok, YouTube, site e e-mail.',
        'Para negócios: horários, endereço no mapa, catálogo ou cardápio e Pix.',
        'Vídeos e músicas que tocam na própria página.',
      ] },
      { t: 'h2', text: 'Como montar em poucos minutos' },
      { t: 'ul', items: [
        'Crie a conta e escolha o tipo de perfil: pessoa, negócio ou pet.',
        'Adicione foto, nome e os links que importam.',
        'Escolha as cores e confira como ficou no celular.',
        'Publique e coloque o endereço na bio das suas redes.',
      ] },
      { t: 'h2', text: 'Um link, vários caminhos de acesso' },
      { t: 'p', text: 'O mesmo perfil pode ser aberto por link, por QR Code impresso e por cartão ou tag NFC. Quem recebe o seu cartão encosta o celular e vê a mesma página que você mantém atualizada.' },
      { t: 'h2', text: 'Erros comuns' },
      { t: 'ul', items: [
        'Colocar links demais: o visitante se perde. Priorize três a cinco.',
        'Deixar a página desatualizada, com promoção vencida ou telefone antigo.',
        'Não conferir no celular, que é onde quase todo mundo vai abrir.',
      ] },
    ],
  },
  {
    slug: 'qr-code-ou-nfc-quando-usar-cada-um',
    title: 'QR Code ou NFC: quando usar cada um (e por que o melhor é ter os dois)',
    excerpt: 'Os dois levam a pessoa para a mesma página, mas funcionam de jeitos diferentes. Entenda onde cada um brilha e por que os produtos AirNext trazem ambos.',
    category: 'Tecnologia',
    date: '2026-11-18',
    readMin: 4,
    image: vitrine,
    imageAlt: 'Vitrine com tag NFC e QR Code abrindo um perfil digital no celular',
    blocks: [
      { t: 'p', text: 'NFC e QR Code são parecidos no resultado: o celular abre um endereço. A diferença está em como a pessoa chega até lá.' },
      { t: 'h2', text: 'NFC: encostar e pronto' },
      { t: 'p', text: 'O chip NFC não tem bateria. Ele responde ao sinal do celular quando a distância é de poucos centímetros. Não é preciso abrir a câmera, e a leitura é quase imediata. É ótimo para cartões de visita, tags de pet e pulseiras.' },
      { t: 'h2', text: 'QR Code: serve para qualquer celular com câmera' },
      { t: 'p', text: 'Funciona mesmo em aparelhos sem NFC e pode ser lido à distância, como em um cartaz, uma vitrine ou uma embalagem. O custo de impressão é baixo.' },
      { t: 'h2', text: 'Quando preferir cada um' },
      { t: 'ul', items: [
        'Cartão de visita, encontro presencial e balcão: NFC, pela rapidez.',
        'Cartaz, vitrine, material impresso e embalagem: QR Code.',
        'Para quem pode ter um celular sem NFC, ou com capa grossa: QR Code como reserva.',
      ] },
      { t: 'h2', text: 'Por que juntar os dois' },
      { t: 'p', text: 'Quando o produto tem NFC e QR Code apontando para o mesmo perfil, ninguém fica de fora. Você escolhe um endereço, mantém uma página e deixa cada pessoa acessar do jeito mais fácil.' },
    ],
  },
  {
    slug: 'airnext-uma-pagina-todas-as-informacoes',
    title: 'Por dentro da AirNext: uma página, todas as suas informações',
    excerpt: 'Somos de Balneário Camboriú, em Santa Catarina. A AirNext nasceu para reunir contato, negócio e cuidados com o pet em um perfil que se compartilha com um toque.',
    category: 'AirNext',
    date: '2026-11-10',
    readMin: 3,
    image: vitrine,
    imageAlt: 'Produtos AirNext: tag, cartão e stand com NFC',
    blocks: [
      { t: 'p', text: 'Pense em quantos lugares você precisa para se apresentar: Instagram, WhatsApp, site, cardápio, catálogo, endereço, avaliações. Agora pense no seu pet: onde ficam as vacinas e o contato para quando ele se perder? A AirNext existe para responder a essas perguntas com uma única página.' },
      { t: 'h2', text: 'O que fazemos' },
      { t: 'ul', items: [
        'Link na bio, com plano Grátis e plano Pro.',
        'Cartões, tags, pulseiras, stands e placas com NFC e QR Code.',
        'Perfis para pessoas, negócios, pets e quem precisa de cuidados especiais.',
      ] },
      { t: 'h2', text: 'Como pensamos o produto' },
      { t: 'p', text: 'Sem aplicativo para instalar, sem papel para reimprimir. Você edita o perfil e todo mundo que tocar na sua tag, ler o seu QR Code ou abrir o seu link vê a versão mais recente.' },
      { t: 'p', text: 'Quer conhecer os produtos? Visite a loja ou fale com a gente pelo WhatsApp. Estamos em Balneário Camboriú e atendemos todo o Brasil.' },
    ],
  },
];

export const getPost = (slug?: string) => BLOG_POSTS.find(p => p.slug === slug);

export const fmtPostDate = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
