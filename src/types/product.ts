export interface ProductStats {
  views: number;
  nfcTaps: number;
  qrScans: number;
  shares: number;
}

export interface ProfileData {
  nome?: string;
  nomeEmpresa?: string;
  bio?: string;
  descricao?: string;
  cargo?: string;
  foto?: string;
  capa?: string;
  telefone?: string;
  email?: string;
  site?: string;
  whatsapp?: string;
  instagram?: string;
  facebook?: string;
  linkedin?: string;
  twitter?: string;
  tiktok?: string;
  snapchat?: string;
  youtube?: string;
  telegram?: string;
  spotify?: string;
  playlist?: string;
  discord?: string;
  pinterest?: string;
  threads?: string;
  github?: string;
  googlemaps?: string;
  slack?: string;
  skype?: string;
  signal?: string;
  whatsappTutor?: string;
  chavePix?: string;
  contatoEmergencia?: string;
  veterinario?: string;
  vacinas?: string;
  alergias?: string;
  medicamentos?: string;
  linkAgendamento?: string;
  ultimoLocalVisto?: string;
  caracteristicasMarcantes?: string;
  contatoAlternativo?: string;
  valorRecompensa?: string;
  raca?: string;
  tipoSanguineo?: string;
  planoSaude?: string;
  medicoResponsavel?: string;
  medicacoes?: string;
  responsavel1?: string;
  responsavel2?: string;
  responsavel?: string;
  escola?: string;
  preferenciaComunicacao?: string;
  sensibilidades?: string;
  comoAjudar?: string;
  grauSuporte?: string;
  tipoTEA?: string;
  nivelComunicacao?: string;
  gatilhos?: string;
  estrategiasAcalmar?: string;
  comorbidades?: string;
  riscoFuga?: string;
  terapias?: string;
  cid?: string;
  localHabitual?: string;
  itemConforto?: string;
  telefoneResp1?: string;
  telefoneResp2?: string;
  telefoneEmerg1?: string;
  telefoneEmerg2?: string;
  telefoneResponsavel?: string;
  telefoneEmergencia?: string;
  catalogo?: string;
  endereco?: string;
  dataFundacao?: string;
  depoimentos?: { id: string; nome: string; cargo?: string; texto: string; estrelas?: number }[];
  __hiddenFields?: string[];
  __blockOrder?: string[];
  __hiddenBlocks?: string[];
  __primaryColor?: string;
  __secondaryColor?: string;
  __borderRadius?: number;
  __opacity?: number;
  __blurAmount?: number;
  __buttonStyle?: string;
  /** Formato da foto de perfil: 'rounded' (padrão) | 'circle' | 'portrait' (lib/avatarStyle). */
  __avatarShape?: string;
  /** Layout do topo: 'cover' (padrão) | 'clean' | 'hero' (lib/avatarStyle). */
  __headerStyle?: string;
  /** Logo no lugar da foto de perfil (lib/logoAvatar): URL, ligado/desligado, tamanho (%), posição (%) e moldura. */
  __logoUrl?: string;
  __logoUse?: boolean;
  __logoScale?: number;
  __logoX?: number;
  __logoY?: number;
  __logoFrame?: boolean;
  __buttonColor?: string;
  __appsColor?: string;
  /** Tema automático: com `auto`, fundo/botões/apps derivam de primária+secundária+estilo (lib/profileTheme). */
  __palette?: { auto?: boolean; mode?: 'dark' | 'light' | 'brand'; colors?: string[]; source?: 'logo' | 'preset' | 'manual' };
  __wallpaper?: string;
  __linkStyle?: string;
  /** @deprecated NÃO usar: era um toggle livre do cliente. O selo vem de Product.verified (coluna protegida, sql/34). */
  __verified?: boolean;
  /** Ramo de atividade do Business (id em config/businessSegments.ts). Ausente em perfis antigos. */
  __segment?: string;
  /** Texto livre digitado quando __segment === 'outro'. */
  __segmentOutro?: string;
  __sosMode?: boolean;
  /** @deprecated use __nameColor / __bioColor / __mainTextColor */
  __textColor?: string;
  __nameColor?: string;
  __bioColor?: string;
  __mainTextColor?: string;
  /** Cor dos títulos/labels de seção (ex.: "Telefone", "Redes & Contato"), independente da cor dos valores. */
  __labelColor?: string;
  /** Campos dedicados usados pelo botão "Salvar Contato" (vCard). Se vazios, cai nos campos padrão do perfil. */
  __vcard?: {
    nome?: string;
    empresa?: string;
    cargo?: string;
    telefone?: string;
    telefone2?: string;
    email?: string;
    site?: string;
    endereco?: string;
    observacoes?: string;
  };
  __layout?: 'center' | 'left' | 'right' | 'split';
  /** Tema do "material" do card (vidro, neon, aurora…). Ver lib/cardThemes.ts. */
  __cardTheme?: 'glass' | 'frosted' | 'solid' | 'outline' | 'gradient' | 'neon' | 'aurora' | 'minimal';
  /** Links livres (Profissional e Business): título + URL + emoji opcional. Ver lib/freeLinks.ts. */
  linksLivres?: { id: string; titulo: string; url: string; icone?: string; destaque?: boolean; look?: import('../lib/iconStudio').IconLook }[];
  /** Estúdio de Ícones: estilo geral dos ícones de redes/contato + ajustes por rede. Ver lib/iconStudio.ts. */
  __iconStudio?: Partial<import('../lib/iconStudio').IconStudioConfig>;
  /** Título editável da seção do Catálogo Profissional (padrão "Cardápio"). */
  __catalogoTitulo?: string;
  /** Texto editável do botão do link do catálogo (padrão vem do ramo, ex.: "Ver cardápio"). */
  __catalogoBotao?: string;
  /** Pedido do catálogo: entrega/retirada, taxa, pagamentos aceitos… Ver lib/catalogoPro.ts. */
  __catalogoConfig?: Partial<import('../lib/catalogoPro').CatalogConfig>;
  /** Agendamento inteligente (clínicas, salões, barbearias). Ver lib/agendamentoPro.ts. */
  __agendamento?: Partial<import('../lib/agendamentoPro').AgendaConfig>;
  /** Redes de contato rápido (ícones): Ligar, E-mail, SMS, Blog, Portfólio, Loja, Agenda, Currículo, Newsletter. */
  ligar?: string; emailRede?: string; sms?: string; blog?: string; portfolio?: string;
  loja?: string; agenda?: string; curriculo?: string; newsletter?: string;
  __fontFamily?: string;
  __wifiSsid?: string;
  __wifiPassword?: string;
  __wifiQrImage?: string;
  __wifiColor?: string;
  __pixQrImage?: string;
  /** Segundo Pix (opcional) e nomes dos cartões. */
  chavePix2?: string;
  __pixCity2?: string;
  __pixLabel?: string;
  __pixLabel2?: string;
  __horarios?: { day: number; open: string; close: string; closed: boolean }[];
  /** Quando true, ignora os horários por dia e mostra sempre "Aberto agora" (24h/7 dias). */
  __horariosAlwaysOpen?: boolean;
  /** 'tabela' mostra a lista completa dos 7 dias; 'descricao' mostra apenas um texto livre. */
  __horariosDisplayMode?: 'tabela' | 'descricao';
  __horariosDescricao?: string;
  __formasPagamento?: string[];
  __catalogoPro?: import('../lib/catalogoPro').CatalogItem[];
  mediaCarousel2?: { id: string; type: 'image' | 'video'; url: string; caption?: string; poster?: string }[];
  mediaVitrine?: { id: string; type: 'image' | 'video'; url: string; caption?: string; poster?: string }[];
  __vitrineTitulo?: string;
  /** Cartões grandes e clicáveis de destaques/atrações do negócio (ex.: um novo espaço, serviço-carro-chefe, diferencial). */
  atracoes?: { id: string; titulo: string; subtitulo?: string; imagem?: string; link?: string; tag?: string }[];
  /** Carrossel de promoções/ofertas com preço De/Por e validade. */
  promocoes?: { id: string; titulo: string; descricao?: string; imagem?: string; precoDe?: string; precoPor?: string; validade?: string; link?: string; tag?: string }[];
  /** Carrossel de notícias/novidades da empresa. */
  noticias?: { id: string; titulo: string; resumo?: string; imagem?: string; data?: string; link?: string }[];
  [key: string]: any;
}

export interface Product {
  id: string;
  activationCode?: string;
  status?: 'NAO_PROGRAMADO' | 'DISPONIVEL' | 'ATIVO' | 'EXPIRADO' | 'BLOQUEADO' | 'CANCELADO';
  ownerId?: string | null;
  category?: string | null;
  activatedAt?: string | null;
  expiresAt?: string | null;
  createdAt?: string;
  productType?: string;
  slug?: string;
  /** Selo azul: coluna products.verified, só alterada pelo fluxo de verificação (admin). */
  verified?: boolean;
  verifiedAt?: string | null;
  profileData?: ProfileData;
  theme?: string;
  stats?: ProductStats;
  visibility?: 'public' | 'private' | 'hidden';
  loteName?: string;
  /** Linha do produto, definida no banco: 'GOOGLE' só redireciona p/ avaliações (sem perfil). */
  productLine?: 'STANDARD' | 'GOOGLE';
  /** Destino do QR (somente linha GOOGLE): link de avaliações do Google. */
  redirectUrl?: string | null;
  mediaCarousel?: { id: string; type: 'image' | 'video'; url: string; caption?: string; poster?: string }[];
  mediaCarousel2?: { id: string; type: 'image' | 'video'; url: string; caption?: string }[];
}
