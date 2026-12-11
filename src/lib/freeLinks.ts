/**
 * Links livres do perfil (PERSONAL = Profissional e BUSINESS).
 * Guardados em `profile_data.linksLivres` — mesmo padrão dos demais campos do
 * perfil, então não precisa de migração de banco.
 */
export interface FreeLink {
  id: string;
  titulo: string;
  url: string;
  /** Emoji opcional mostrado antes do título (ex.: "📅"). */
  icone?: string;
  /** Quando true o link aparece como botão cheio, com a cor dos botões do perfil. */
  destaque?: boolean;
  /** Efeito de atenção: '', 'pulsar' ou 'balancar'. */
  efeito?: string;
  /** Alinhamento do título dentro do botão. Padrão: esquerda. */
  align?: 'left' | 'center' | 'right';
  /** Cor do título (#rrggbb). Vazio = cor do tema. */
  corTitulo?: string;
  /** Cor de fundo do botão (#rrggbb). Vazio = estilo do tema. */
  corFundo?: string;
  /** Imagem própria no lugar do ícone (URL ou data URL). */
  imagem?: string;
}

const HEX = /^#[0-9a-f]{6}$/i;
/** Só aceita cores no formato #rrggbb (evita CSS injetado por dados salvos). */
export const safeHex = (v: unknown): string | undefined => (typeof v === 'string' && HEX.test(v.trim()) ? v.trim() : undefined);
/** Só aceita imagens http(s) ou data:image. */
export const safeLinkImg = (v: unknown): string | undefined => (typeof v === 'string' && /^(https?:\/\/|data:image\/)/i.test(v.trim()) ? v.trim() : undefined);

export const MAX_FREE_LINKS = 30;

/** Categorias em que o editor mostra os links livres. */
export const FREE_LINK_CATEGORIES = ['PERSONAL', 'BUSINESS'];

export const newFreeLink = (): FreeLink => ({
  id: `lnk${Date.now()}${Math.floor(Math.random() * 1000)}`,
  titulo: '',
  url: '',
  icone: '',
  destaque: false,
});

/**
 * Converte o que o cliente digitou numa URL segura.
 * Só devolve http(s), mailto: e tel: — qualquer outro esquema (javascript:, data:…)
 * é descartado (retorna '').
 */
export function normalizeFreeLink(raw: string): string {
  let v = (raw || '').trim();
  if (!v) return '';
  // Código de incorporação colado (<iframe src="https://open.spotify.com/embed/...">): usa só o endereço do src.
  if (/^<iframe[\s>]/i.test(v)) {
    const src = v.match(/\ssrc\s*=\s*["']([^"']+)["']/i)?.[1];
    if (!src) return '';
    v = src.trim().replace(/&amp;/g, '&');
    if (!/^https:\/\//i.test(v)) return '';
  }
  // URI do Spotify (spotify:playlist:ID) vira o link normal.
  const uri = v.match(/^spotify:(track|album|playlist|artist|episode|show):([A-Za-z0-9]{22})$/i);
  if (uri) return `https://open.spotify.com/${uri[1].toLowerCase()}/${uri[2]}`;
  if (/^(javascript|data|vbscript|file):/i.test(v)) return '';
  if (/^(https?:\/\/|mailto:|tel:)/i.test(v)) return v;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return `mailto:${v}`;
  if (/^\+?[\d\s().-]{8,}$/.test(v)) return `tel:${v.replace(/[^\d+]/g, '')}`;
  if (/^[a-z][a-z0-9+.-]*:/i.test(v) && !/^[a-z0-9.-]+:\d+/i.test(v)) return '';
  return `https://${v.replace(/^\/+/, '')}`;
}

/** Lista pronta para exibir: com título e URL válida. */
export function visibleFreeLinks(list: unknown): (FreeLink & { href: string })[] {
  if (!Array.isArray(list)) return [];
  return (list as FreeLink[])
    .map(l => ({ ...l, href: normalizeFreeLink(l?.url || '') }))
    .filter(l => l && l.titulo?.trim() && l.href)
    .slice(0, MAX_FREE_LINKS);
}
