/**
 * SEO, compartilhamento e Google Preferred Sources — AirNext
 */

/** Domínio de produção. Override via VITE_SITE_URL. */
export const SITE_URL = (
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SITE_URL) ||
  'https://airnext.com.br'
).replace(/\/$/, '');

/**
 * Host sem protocolo — formato recomendado pelo Google no deeplink
 * https://developers.google.com/search/docs/appearance/preferred-sources
 */
export const SITE_HOST = SITE_URL.replace(/^https?:\/\//, '').replace(/\/$/, '');

export const SITE_NAME = 'AirNext';
export const SITE_TAGLINE = 'Tudo conectado, tudo em um só lugar';
export const SITE_DESCRIPTION =
  'Reúna contatos, links, cardápio, avaliações e dados do seu pet em uma única página e compartilhe com um link, QR Code, cartão ou tag NFC. Sem app. Balneário Camboriú.';

/** Título da página inicial para o Google (ideia principal, até ~60 caracteres). */
export const SEO_HOME_TITLE = 'AirNext: Todas as suas informações em uma página e um link';

/** Cidades atendidas (usadas no JSON-LD da empresa e nos textos locais). */
export const SERVICE_AREAS = ['Balneário Camboriú', 'Itajaí', 'Camboriú', 'Navegantes', 'Itapema', 'Florianópolis'];

export const SITE_KEYWORDS = [
  'AirNext',
  'todas as informações em uma página',
  'link único para compartilhar',
  'link na bio',
  'página única de links',
  'perfil digital para negócios',
  'perfil digital para pets',
  'carteirinha digital pet vacinas',
  'cartão de visita digital',
  'placa de avaliação NFC Google',
  'placa NFC Google avaliação',
  'plaquinha NFC avaliação Google',
  'avaliações no Google',
  'placa NFC Balneário Camboriú',
  'NFC Itajaí',
  'cartão de visita NFC',
  'cartão de visita digital',
  'placa NFC',
  'placa de avaliação Google',
  'cardápio digital NFC',
  'QR Code para restaurante',
  'tag NFC pet',
  'identificação pet NFC',
  'pulseira NFC',
  'perfil digital',
  'NFC Brasil',
].join(', ');

export const DEFAULT_OG_IMAGE = `${SITE_URL}/og-airnext-logo.jpg`;
export const TWITTER_HANDLE = '@airnext';

export type SeoProps = {
  title?: string;
  description?: string;
  path?: string;
  image?: string;
  type?: 'website' | 'profile' | 'article';
  noIndex?: boolean;
  keywords?: string;
  /** Perfis públicos: sem marca AirNext no título, no nome do site e nas imagens padrão. */
  brandless?: boolean;
  /** Nome exibido como "site" na prévia (perfis públicos usam o nome do próprio perfil). */
  siteName?: string;
  /** JSON-LD específico da página (Product, BreadcrumbList...). Um objeto ou uma lista. */
  jsonLd?: object | object[];
};

export function absoluteUrl(path = '/'): string {
  const base = SITE_URL.replace(/\/$/, '');
  const p = path.startsWith('/') ? path : `/${path}`;
  return `${base}${p === '/' ? '' : p}` || base;
}

export function fullTitle(title?: string): string {
  if (!title || title === SITE_NAME) return `${SITE_NAME} — ${SITE_TAGLINE}`;
  if (title.includes(SITE_NAME)) return title;
  return `${title} | ${SITE_NAME}`;
}
