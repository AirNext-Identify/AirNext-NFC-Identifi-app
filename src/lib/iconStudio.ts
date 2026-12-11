import type { CSSProperties } from 'react';
import { normalizeFreeLink, MAX_FREE_LINKS } from './freeLinks';
import { APP_BY_ID, appHref } from './appsCatalog';

/* ════════════════════════════════════════════════════════════════
   ESTÚDIO DE ÍCONES
   Tudo é salvo dentro do próprio profileData:
     • form.__iconStudio        → configuração global + ajustes por rede
     • form.linksLivres[i].look → ajustes de cada link livre
   Perfis antigos (sem __iconStudio) continuam renderizando como antes.
   ════════════════════════════════════════════════════════════════ */

export type TileStyle = 'brand' | 'glass' | 'solid' | 'gradient' | 'soft' | 'outline' | 'none';
export type TileShape = 'circle' | 'squircle' | 'rounded' | 'square' | 'leaf';
export type TileSize = 'sm' | 'md' | 'lg' | 'xl';
export type TileSpacing = 'sm' | 'md' | 'lg';
/** Modelos extras de apresentação (os demais continuam vindo de __linkStyle + mostrarNomes). */
export type SocialModelId = 'cards' | 'big';
export type SocialPreset = 'tiles' | 'list' | 'cards' | 'big' | 'icons';

/** Ajustes de UM ícone (rede social ou link livre). Campo vazio = herda do global. */
export interface IconLook {
  /** 'lucide:Mail' (ícone da biblioteca) ou um emoji. Vazio = ícone padrão da marca. */
  icone?: string;
  /** Nome exibido embaixo/ao lado do ícone (só redes). */
  rotulo?: string;
  /** Cor do ícone. */
  cor?: string;
  /** Cor de fundo do ícone. */
  fundo?: string;
  estilo?: TileStyle;
  formato?: TileShape;
  /** Só links livres em destaque: cor de fundo e de texto do botão. */
  botaoFundo?: string;
  botaoTexto?: string;
}

export interface IconStudioConfig {
  estilo: TileStyle;
  formato: TileShape;
  tamanho: TileSize;
  colunas: 3 | 4 | 5;
  mostrarNomes: boolean;
  /** Telefone, e-mail, site e endereço do bloco "Informações" viram ícones em vez de linhas de texto. */
  contatoIcones: boolean;
  cor: string;
  fundo: string;
  /** Ordem manual das redes (chaves). Redes fora da lista seguem a ordem padrão. */
  ordem: string[];
  redes: Record<string, IconLook>;
  /** Opcionais: perfis salvos antes não têm e continuam iguais. */
  modelo?: SocialModelId;
  espaco?: TileSpacing;
}

export const DEFAULT_STUDIO: IconStudioConfig = {
  estilo: 'glass',
  formato: 'squircle',
  tamanho: 'md',
  colunas: 4,
  mostrarNomes: true,
  contatoIcones: false,
  cor: '',
  fundo: '',
  ordem: [],
  redes: {},
};

export const TILE_STYLE_OPTIONS: { id: TileStyle; label: string }[] = [
  { id: 'brand', label: 'Cor da marca' },
  { id: 'glass', label: 'Vidro' },
  { id: 'solid', label: 'Sólido' },
  { id: 'gradient', label: 'Degradê' },
  { id: 'soft', label: 'Suave' },
  { id: 'outline', label: 'Contorno' },
  { id: 'none', label: 'Sem fundo' },
];

export const TILE_SHAPE_OPTIONS: { id: TileShape; label: string }[] = [
  { id: 'circle', label: 'Círculo' },
  { id: 'squircle', label: 'Arredondado' },
  { id: 'rounded', label: 'Suave' },
  { id: 'square', label: 'Quadrado' },
  { id: 'leaf', label: 'Folha' },
];

const STYLE_IDS = TILE_STYLE_OPTIONS.map(o => o.id);
const SHAPE_IDS = TILE_SHAPE_OPTIONS.map(o => o.id);

/** Lê o valor salvo. Retorna null se o dono nunca abriu o estúdio (→ visual antigo). */
export function parseStudio(raw: any): IconStudioConfig | null {
  if (!raw || typeof raw !== 'object') return null;
  return {
    estilo: STYLE_IDS.includes(raw.estilo) ? raw.estilo : DEFAULT_STUDIO.estilo,
    formato: SHAPE_IDS.includes(raw.formato) ? raw.formato : DEFAULT_STUDIO.formato,
    tamanho: ['sm', 'md', 'lg', 'xl'].includes(raw.tamanho) ? raw.tamanho : DEFAULT_STUDIO.tamanho,
    colunas: [3, 4, 5].includes(raw.colunas) ? raw.colunas : DEFAULT_STUDIO.colunas,
    mostrarNomes: raw.mostrarNomes !== false,
    contatoIcones: raw.contatoIcones === true,
    cor: typeof raw.cor === 'string' ? raw.cor : '',
    fundo: typeof raw.fundo === 'string' ? raw.fundo : '',
    ordem: Array.isArray(raw.ordem) ? raw.ordem.filter((k: any) => typeof k === 'string') : [],
    redes: raw.redes && typeof raw.redes === 'object' ? raw.redes : {},
    ...(raw.modelo === 'cards' || raw.modelo === 'big' ? { modelo: raw.modelo as SocialModelId } : {}),
    ...(['sm', 'md', 'lg'].includes(raw.espaco) ? { espaco: raw.espaco as TileSpacing } : {}),
  };
}

export const SPACING_PX: Record<TileSpacing, number> = { sm: 6, md: 10, lg: 16 };

/**
 * Modelo extra em uso. Só vale se combinar com __linkStyle: o Estúdio Visual também troca
 * grade/lista, e a escolha mais recente do dono não pode ser ignorada.
 */
export function activeSocialModel(studio: IconStudioConfig | null, linkStyle: 'grid' | 'list'): SocialModelId | null {
  if (!studio?.modelo) return null;
  if (studio.modelo === 'cards') return linkStyle === 'list' ? 'cards' : null;
  return linkStyle === 'grid' && studio.mostrarNomes ? 'big' : null;
}

export function socialPresetOf(studio: IconStudioConfig, linkStyle: 'grid' | 'list'): SocialPreset {
  const extra = activeSocialModel(studio, linkStyle);
  if (extra) return extra;
  if (linkStyle === 'list') return 'list';
  return studio.mostrarNomes ? 'tiles' : 'icons';
}

/** Traduz um modelo para os campos salvos (mantendo __linkStyle compatível). */
export function applySocialPreset(studio: IconStudioConfig, preset: SocialPreset): { studio: IconStudioConfig; linkStyle: 'grid' | 'list' } {
  const { modelo: _drop, ...rest } = studio;
  switch (preset) {
    case 'list': return { studio: { ...rest, mostrarNomes: true }, linkStyle: 'list' };
    case 'cards': return { studio: { ...rest, mostrarNomes: true, modelo: 'cards' }, linkStyle: 'list' };
    case 'big': return { studio: { ...rest, mostrarNomes: true, modelo: 'big' }, linkStyle: 'grid' };
    case 'icons': return { studio: { ...rest, mostrarNomes: false }, linkStyle: 'grid' };
    default: return { studio: { ...rest, mostrarNomes: true }, linkStyle: 'grid' };
  }
}

/* ─── CORES ──────────────────────────────────────────────────── */

export const normHex = (v?: string): string => {
  if (!v) return '';
  const s = v.trim();
  if (/^#[0-9a-f]{6}$/i.test(s)) return s.toLowerCase();
  if (/^#[0-9a-f]{3}$/i.test(s)) return '#' + s.slice(1).split('').map(c => c + c).join('').toLowerCase();
  return '';
};

const luminance = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
};

/** Cor de texto/ícone legível sobre o fundo informado. */
export const contrastOn = (hex: string): string => (luminance(hex) > 0.62 ? '#111827' : '#ffffff');

/** Cor da marca legível sobre o fundo da página (claro/escuro); se a marca some no fundo, usa o texto padrão. */
export const legibleBrand = (hex: string | undefined, light: boolean): string | undefined => {
  const h = normHex(hex);
  if (!h) return undefined;
  const l = luminance(h);
  if (light && l > 0.82) return '#18181b';
  if (!light && l < 0.28) return '#ffffff';
  return h;
};

export const shade = (hex: string, amt: number): string => {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number) => Math.max(0, Math.min(255, v + amt));
  return '#' + [c((n >> 16) & 255), c((n >> 8) & 255), c(n & 255)].map(v => v.toString(16).padStart(2, '0')).join('');
};

export const BRAND_COLORS: Record<string, string> = {
  whatsapp: '#25d366', whatsappTutor: '#25d366', instagram: '#e1306c', facebook: '#1877f2', tiktok: '#111111',
  threads: '#111111', twitter: '#111111', youtube: '#ff0000', discord: '#5865f2', telegram: '#26a5e4',
  linkedin: '#0a66c2', pinterest: '#e60023', behance: '#1769ff', dribbble: '#ea4c89', github: '#24292f',
  gitlab: '#fc6d26', spotify: '#1db954', applemusic: '#fa243c', soundcloud: '#ff5500', twitch: '#9146ff',
  kick: '#53fc18', steam: '#171a21', snapchat: '#fffc00', skype: '#00aff0', teams: '#6264a7',
  googlemaps: '#34a853', calendly: '#006bff', patreon: '#ff424d', kofi: '#ff5e5b', onlyfans: '#00aff0',
  hotmart: '#f04e23', mercadolivre: '#ffe600', shopee: '#ee4d2d', amazon: '#ff9900', ifood: '#ea1d2c',
  cardapioSite: '#f97316', slack: '#4a154b', signal: '#3a76f0', pix: '#32bcad', site: '#3b82f6', playlist: '#1db954',
};

/* ─── REDES NOVAS (ícones da biblioteca, sem marca) ───────────── */

export interface ExtraNetwork {
  id: string;
  label: string;
  placeholder: string;
  /** Nome do ícone na biblioteca (ver ICON_MAP em StudioTile.tsx). */
  icon: string;
  color: string;
}

export const EXTRA_NETWORKS: ExtraNetwork[] = [
  { id: 'ligar', label: 'Ligar', placeholder: '(11) 99999-9999', icon: 'PhoneCall', color: '#22c55e' },
  { id: 'emailRede', label: 'E-mail', placeholder: 'voce@email.com', icon: 'Mail', color: '#ea4335' },
  { id: 'sms', label: 'SMS', placeholder: '(11) 99999-9999', icon: 'MessageSquare', color: '#0ea5e9' },
  { id: 'blog', label: 'Blog', placeholder: 'https://meublog.com', icon: 'BookOpen', color: '#f97316' },
  { id: 'portfolio', label: 'Portfólio', placeholder: 'https://meuportfolio.com', icon: 'Briefcase', color: '#14b8a6' },
  { id: 'loja', label: 'Loja virtual', placeholder: 'https://minhaloja.com', icon: 'ShoppingBag', color: '#FF5A4D' },
  { id: 'agenda', label: 'Agendar', placeholder: 'Link da sua agenda', icon: 'Calendar', color: '#3b82f6' },
  { id: 'curriculo', label: 'Currículo / PDF', placeholder: 'Link do arquivo', icon: 'FileText', color: '#64748b' },
  { id: 'newsletter', label: 'Newsletter', placeholder: 'Link de inscrição', icon: 'Send', color: '#14b8a6' },
];

export const EXTRA_BY_ID: Record<string, ExtraNetwork> = Object.fromEntries(EXTRA_NETWORKS.map(n => [n.id, n]));
export const EXTRA_IDS = EXTRA_NETWORKS.map(n => n.id);

const digitsOnly = (v: string) => v.replace(/[^\d+]/g, '');

/** Monta o href das redes novas. Retorna '' se a chave não for uma delas. */
export function extraHref(key: string, val: string): string {
  const v = (val || '').trim();
  if (!v || !EXTRA_BY_ID[key]) return '';
  if (/^(javascript|data|vbscript|file):/i.test(v)) return '#';
  if (/^(https?:|mailto:|tel:|sms:)/i.test(v)) return v;
  switch (key) {
    case 'ligar': return `tel:${digitsOnly(v)}`;
    case 'sms': return `sms:${digitsOnly(v)}`;
    case 'emailRede': return `mailto:${v}`;
    default: return `https://${v.replace(/^\/+/, '')}`;
  }
}

/** Ordena as chaves preenchidas: primeiro a ordem manual, depois a ordem padrão. */
export function sortByStudioOrder(keys: string[], ordem: string[] | undefined): string[] {
  if (!ordem || ordem.length === 0) return keys;
  const rank = (k: string) => { const i = ordem.indexOf(k); return i < 0 ? 10_000 + keys.indexOf(k) : i; };
  return [...keys].sort((a, b) => rank(a) - rank(b));
}

/* ─── LINKS LIVRES ───────────────────────────────────────────── */

export interface FreeLinkPro {
  efeito?: string;
  id: string;
  titulo: string;
  url: string;
  icone?: string;
  destaque?: boolean;
  look?: IconLook;
  /** App do catálogo (aceita @usuário ou número, como no Link na Bio). */
  app?: string;
  /** `false` = mostra botão simples em vez do banner de música/vídeo. */
  embed?: boolean;
  /** Personalização individual (aba “Links e Apps”). */
  align?: 'left' | 'center' | 'right';
  corTitulo?: string;
  corFundo?: string;
  imagem?: string;
  href: string;
}

/** Mesma regra segura do projeto (lib/freeLinks): só http(s), mailto: e tel:. */
export const resolveFreeLinkHref = (raw: string): string => normalizeFreeLink(raw);

/** Links livres prontos para exibir (preserva os campos de personalização). */
export function visibleFreeLinksPro(raw: any): FreeLinkPro[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(l => l && typeof l.titulo === 'string' && l.titulo.trim())
    .map(l => {
      const app = l.app ? APP_BY_ID[l.app] : undefined;
      return { ...l, titulo: l.titulo.trim(), href: app ? appHref(app, l.url || '') : normalizeFreeLink(l.url || '') };
    })
    .filter(l => l.href)
    .slice(0, MAX_FREE_LINKS);
}

/* ─── VISUAL DO "TILE" (quadradinho do ícone) ────────────────── */

export interface ResolvedLook {
  estilo: TileStyle;
  formato: TileShape;
  cor: string;
  fundo: string;
  icone: string;
  rotulo: string;
}

export function resolveLook(studio: IconStudioConfig | null, own?: IconLook): ResolvedLook {
  const base = studio ?? DEFAULT_STUDIO;
  return {
    estilo: own?.estilo || base.estilo,
    formato: own?.formato || base.formato,
    cor: normHex(own?.cor) || normHex(base.cor),
    fundo: normHex(own?.fundo) || normHex(base.fundo),
    icone: own?.icone || '',
    rotulo: (own?.rotulo || '').trim(),
  };
}

export const TILE_PX: Record<TileSize, { box: number; icon: number }> = {
  sm: { box: 38, icon: 18 },
  md: { box: 46, icon: 22 },
  lg: { box: 58, icon: 28 },
  xl: { box: 70, icon: 34 },
};

export const TILE_RADIUS: Record<TileShape, string> = { circle: '9999px', squircle: '30%', rounded: '18%', square: '8px', leaf: '48% 12%' };

export interface TileVisual {
  box: CSSProperties;
  /** Cor aplicada ao ícone. null = manter as cores originais da marca. */
  color: string | null;
  /** Cor para ícones da biblioteca (nunca nula). */
  lucideColor: string;
  iconPx: number;
}

export function tileVisual(
  look: ResolvedLook,
  o: { brand?: string; primary: string; secondary: string; size: TileSize; light: boolean; boxPx?: number; iconPx?: number },
): TileVisual {
  const px = TILE_PX[o.size];
  const boxPx = o.boxPx ?? px.box;
  const iconPx = o.iconPx ?? px.icon;
  const primary = normHex(o.primary) || '#4DB5FF';
  const secondary = normHex(o.secondary) || '#86D10A';
  const brand = normHex(o.brand);
  const text = o.light ? '#18181b' : '#ffffff';

  const box: CSSProperties = {
    width: boxPx, height: boxPx, borderRadius: TILE_RADIUS[look.formato],
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
    transition: 'transform .2s ease, box-shadow .2s ease',
    overflow: 'hidden',
  };

  let color: string | null = null;
  let lucideColor = look.cor || text;

  switch (look.estilo) {
    case 'brand':
    case 'solid': {
      const bg = look.fundo || (look.estilo === 'brand' ? brand || primary : primary);
      box.background = bg;
      box.boxShadow = `0 6px 16px -6px ${bg}99`;
      color = look.cor || contrastOn(bg);
      lucideColor = color;
      break;
    }
    case 'gradient': {
      const from = look.fundo || primary;
      const to = look.fundo ? shade(look.fundo, -40) : secondary;
      box.background = `linear-gradient(145deg, ${from}, ${to})`;
      box.boxShadow = `0 6px 16px -6px ${from}99`;
      color = look.cor || contrastOn(from);
      lucideColor = color;
      break;
    }
    case 'soft': {
      const accent = look.fundo || brand || primary;
      box.background = `${accent}26`;
      color = look.cor || null;
      lucideColor = look.cor || legibleBrand(accent, o.light) || accent;
      break;
    }
    case 'outline': {
      const accent = look.fundo || brand || primary;
      box.background = 'transparent';
      box.border = `2px solid ${accent}`;
      color = look.cor || null;
      lucideColor = look.cor || legibleBrand(accent, o.light) || accent;
      break;
    }
    case 'none': {
      box.background = 'transparent';
      color = look.cor || null;
      lucideColor = look.cor || legibleBrand(brand, o.light) || text;
      break;
    }
    case 'glass':
    default: {
      if (look.fundo) {
        box.background = `${look.fundo}33`;
        box.border = `1px solid ${look.fundo}55`;
      } else {
        box.background = o.light ? 'rgba(255,255,255,0.75)' : 'rgba(255,255,255,0.10)';
        box.border = `1px solid ${o.light ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.14)'}`;
      }
      box.backdropFilter = 'blur(10px)';
      (box as any).WebkitBackdropFilter = 'blur(10px)';
      color = look.cor || null;
      lucideColor = look.cor || legibleBrand(brand, o.light) || text;
    }
  }
  return { box, color, lucideColor, iconPx };
}

/** Estilo do botão de um link livre em destaque. */
export function featuredButtonStyle(look: IconLook | undefined, buttonColor: string): { background: string; color: string; glow: string } {
  const bg = normHex(look?.botaoFundo) || buttonColor || '#4DB5FF';
  const isHex = !!normHex(bg);
  const fg = normHex(look?.botaoTexto) || (isHex ? contrastOn(normHex(bg)) : '#ffffff');
  return { background: `linear-gradient(180deg, ${bg} 0%, ${bg}${isHex ? 'd9' : ''} 100%)`, color: fg, glow: `${bg}${isHex ? '88' : ''}` };
}
