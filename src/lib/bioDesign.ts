/**
 * Personalização avançada do link na bio (inspirada no Linktree).
 *
 * Tudo vive em `profileData.__layout.design` — o `__layout` já é uma chave permitida no banco
 * (ver FREE_BIO_ALLOWED_KEYS), então salvar esses campos não exige migração.
 * Cada campo é opcional e `resolveDesign` devolve sempre valores válidos: o que vier fora da lista
 * cai no padrão, então dados antigos continuam renderizando exatamente como antes.
 */
import { sanitizeCssBackground } from './background';

export type ButtonFill = 'solid' | 'outline' | 'soft' | 'glass';
export type ButtonShadow = 'none' | 'soft' | 'hard';
export type TextSize = 'sm' | 'md' | 'lg';
export type TitleWeight = 'semibold' | 'bold' | 'black';
export type LinkSpacing = 'compact' | 'normal' | 'airy';
export type SocialsPosition = 'top' | 'bottom';
export type CoverMode = 'auto' | 'none';
export type PhotoSize = 'sm' | 'md' | 'lg';
export type BgTone = 'dark' | 'light';
/** Fundo das seções: 'none' = sem faixa (padrão: só o fundo do perfil); 'auto' = tom automático do tema; 'custom' = cor própria. */
export type SectionBgMode = 'auto' | 'none' | 'custom';
export type TitleAlign = 'left' | 'center' | 'right';
/** Selo verificado: 'pill' = selo + palavra "Verificado" (padrão); 'icon' = só o ícone. */
export type VerifiedStyle = 'pill' | 'icon';
export type VerifiedIconPos = 'photo' | 'name';

export interface BioDesign {
  /** Logo no lugar do nome (URL da imagem) e altura em px. */
  nameImage?: string;
  nameImageSize?: number;
  /** Foto de perfil visível? (por padrão sim). */
  showPhoto?: boolean;
  photoSize?: PhotoSize;
  photoBorder?: boolean;
  /** Capa: 'auto' mantém o comportamento antigo; 'none' tira a capa e deixa o fundo limpo. */
  cover?: CoverMode;
  /** Capa livre: altura em px (0 = padrão), quanto desce na página (px), enquadramento vertical (0–100, -1 = padrão)
   *  e a mistura em degradê com o fundo embaixo e em cima (0–100). Sem limite de tamanho. */
  coverH?: number;
  coverTop?: number;
  coverFocus?: number;
  coverBlend?: number;
  coverTopBlend?: number;
  /** Imagem de fundo, escurecimento (0–85) e desfoque (0–20). */
  bgImage?: string;
  bgDim?: number;
  bgBlur?: number;
  bgTone?: BgTone;
  /** Botões. */
  btnFill?: ButtonFill;
  btnShadow?: ButtonShadow;
  /** Cor do texto dos botões ('' = automática) e da sombra/borda forte. */
  btnText?: string;
  btnShadowColor?: string;
  /** Opacidade (10–100) dos botões não preenchidos e dos cartões. */
  surfaceOpacity?: number;
  /** Tipografia. */
  fontTitle?: string;
  fontBody?: string;
  textSize?: TextSize;
  titleWeight?: TitleWeight;
  upperCargo?: boolean;
  /** Mostra o cargo/categoria abaixo do nome (por padrão sim). Desligado, o texto continua salvo mas fica oculto. */
  showCargo?: boolean;
  /** Links. */
  spacing?: LinkSpacing;
  socials?: SocialsPosition;
  /** Fundo das seções (faixas atrás de Links, Contato, etc.): automático, nenhum ou uma cor própria. */
  secBg?: SectionBgMode;
  secBgColor?: string;
  /** Opacidade (0–100) da cor própria das seções. */
  secBgOpacity?: number;
  /** Aplica o mesmo fundo também ao topo (foto, nome e bio). Só vale com cor própria; sem fundo, o topo sempre acompanha. */
  secBgHeader?: boolean;
  /** Painel (fundo + desfoque) atrás da foto, nome e bio. Desligado por padrão: o fundo escolhido aparece limpo. */
  headerPanel?: boolean;
  /** Alinhamento dos títulos das seções (Links, Contato, Informações…). */
  titleAlign?: TitleAlign;
  /** Selo verificado: só o ícone (no canto da foto/logo ou ao lado do nome) e/ou no rodapé. Só aparece em conta verificada. */
  verifiedStyle?: VerifiedStyle;
  verifiedPos?: VerifiedIconPos;
  verifiedFooter?: boolean;
}

export type ResolvedDesign = Required<Omit<BioDesign, 'nameImage' | 'bgImage' | 'btnText' | 'btnShadowColor' | 'fontTitle' | 'fontBody' | 'secBgColor'>> & {
  secBgColor: string;
  nameImage: string;
  bgImage: string;
  btnText: string;
  btnShadowColor: string;
  fontTitle: string;
  fontBody: string;
};

const oneOf = <T extends string>(v: unknown, list: readonly T[], fallback: T): T => (list.includes(v as T) ? (v as T) : fallback);
const num = (v: unknown, min: number, max: number, fallback: number): number => {
  const n = typeof v === 'number' && Number.isFinite(v) ? v : fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
};
const httpUrl = (v: unknown): string => (typeof v === 'string' && /^https?:\/\//i.test(v.trim()) ? v.trim() : '');
const hex = (v: unknown): string => (typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v.trim()) ? v.trim().toLowerCase() : '');

export const FILLS: { id: ButtonFill; name: string }[] = [
  { id: 'solid', name: 'Preenchido' },
  { id: 'outline', name: 'Contornado' },
  { id: 'soft', name: 'Suave' },
  { id: 'glass', name: 'Vidro' },
];
export const SHADOWS: { id: ButtonShadow; name: string }[] = [
  { id: 'none', name: 'Sem sombra' },
  { id: 'soft', name: 'Sutil' },
  { id: 'hard', name: 'Marcada' },
];
export const SPACINGS: { id: LinkSpacing; name: string; gap: number }[] = [
  { id: 'compact', name: 'Compacto', gap: 8 },
  { id: 'normal', name: 'Padrão', gap: 12 },
  { id: 'airy', name: 'Espaçado', gap: 18 },
];
export const TEXT_SIZES: { id: TextSize; name: string; scale: number }[] = [
  { id: 'sm', name: 'Pequeno', scale: 0.92 },
  { id: 'md', name: 'Médio', scale: 1 },
  { id: 'lg', name: 'Grande', scale: 1.12 },
];
export const PHOTO_SIZES: { id: PhotoSize; name: string; px: number }[] = [
  { id: 'sm', name: 'Pequena', px: 88 },
  { id: 'md', name: 'Média', px: 112 },
  { id: 'lg', name: 'Grande', px: 144 },
];
export const TITLE_WEIGHTS: { id: TitleWeight; name: string; css: number }[] = [
  { id: 'semibold', name: 'Leve', css: 600 },
  { id: 'bold', name: 'Negrito', css: 700 },
  { id: 'black', name: 'Extra', css: 900 },
];

export function resolveDesign(d?: BioDesign | null): ResolvedDesign {
  const x = (d && typeof d === 'object' ? d : {}) as BioDesign;
  return {
    nameImage: httpUrl(x.nameImage),
    nameImageSize: num(x.nameImageSize, 28, 160, 72),
    showPhoto: x.showPhoto !== false,
    photoSize: oneOf(x.photoSize, ['sm', 'md', 'lg'] as const, 'md'),
    photoBorder: x.photoBorder !== false,
    cover: oneOf(x.cover, ['auto', 'none'] as const, 'auto'),
    coverH: num(x.coverH, 0, 3000, 0),
    coverTop: num(x.coverTop, 0, 3000, 0),
    coverFocus: num(x.coverFocus, -1, 100, -1),
    coverBlend: num(x.coverBlend, 0, 100, 66),
    coverTopBlend: num(x.coverTopBlend, 0, 100, 0),
    bgImage: httpUrl(x.bgImage),
    bgDim: num(x.bgDim, 0, 85, 35),
    bgBlur: num(x.bgBlur, 0, 20, 0),
    bgTone: oneOf(x.bgTone, ['dark', 'light'] as const, 'dark'),
    btnFill: oneOf(x.btnFill, ['solid', 'outline', 'soft', 'glass'] as const, 'solid'),
    btnShadow: oneOf(x.btnShadow, ['none', 'soft', 'hard'] as const, 'soft'),
    btnText: hex(x.btnText),
    btnShadowColor: hex(x.btnShadowColor),
    surfaceOpacity: num(x.surfaceOpacity, 10, 100, 70),
    fontTitle: typeof x.fontTitle === 'string' ? x.fontTitle.slice(0, 40) : '',
    fontBody: typeof x.fontBody === 'string' ? x.fontBody.slice(0, 40) : '',
    textSize: oneOf(x.textSize, ['sm', 'md', 'lg'] as const, 'md'),
    titleWeight: oneOf(x.titleWeight, ['semibold', 'bold', 'black'] as const, 'bold'),
    upperCargo: x.upperCargo !== false,
    showCargo: x.showCargo !== false,
    spacing: oneOf(x.spacing, ['compact', 'normal', 'airy'] as const, 'normal'),
    socials: oneOf(x.socials, ['top', 'bottom'] as const, 'top'),
    secBg: oneOf(x.secBg, ['auto', 'none', 'custom'] as const, 'none'),
    secBgColor: hex(x.secBgColor),
    secBgOpacity: num(x.secBgOpacity, 0, 100, 40),
    secBgHeader: x.secBgHeader === true,
    headerPanel: x.headerPanel === true,
    titleAlign: oneOf(x.titleAlign, ['left', 'center', 'right'] as const, 'left'),
    verifiedStyle: oneOf(x.verifiedStyle, ['pill', 'icon'] as const, 'pill'),
    verifiedPos: oneOf(x.verifiedPos, ['photo', 'name'] as const, 'photo'),
    verifiedFooter: x.verifiedFooter === true,
  };
}

/** Remove do objeto o que está igual ao padrão, para o JSON salvo ficar enxuto. */
export function compactDesign(d: BioDesign): BioDesign {
  const base = resolveDesign({});
  const cur = resolveDesign(d);
  const out: Record<string, unknown> = {};
  (Object.keys(cur) as (keyof ResolvedDesign)[]).forEach(k => {
    if (cur[k] !== base[k]) out[k] = cur[k];
  });
  // mantém o tamanho do logo só quando há logo
  if (!cur.nameImage) delete out.nameImageSize;
  if (!cur.bgImage) { delete out.bgDim; delete out.bgBlur; delete out.bgTone; }
  if (cur.secBg !== 'custom') { delete out.secBgColor; delete out.secBgOpacity; delete out.secBgHeader; }
  if (cur.verifiedStyle !== 'icon') delete out.verifiedPos;
  // O alinhamento dos títulos tem padrões diferentes por página (centralizado no link na bio, à esquerda no perfil completo):
  // quando o cliente escolhe, guardamos mesmo que seja igual ao padrão do modelo.
  if (d && typeof d === 'object' && (d as BioDesign).titleAlign) out.titleAlign = cur.titleAlign;
  return out as BioDesign;
}

/** Cor efetiva da sombra/borda: a escolhida pelo dono ou, sem escolha, preto (fundo claro) / branco (fundo escuro). */
export const shadowColorOf = (D: { btnShadowColor: string }, light: boolean): string => D.btnShadowColor || (light ? '#0f172a' : '#ffffff');

/** box-shadow dos botões. A cor escolhida vale para "Sutil" e "Marcada" (antes só a Marcada respeitava). */
export function buttonShadowCss(D: { btnShadow: ButtonShadow; btnShadowColor: string }, light: boolean): string {
  if (D.btnShadow === 'hard') return `3px 4px 0 0 ${shadowColorOf(D, light)}`;
  if (D.btnShadow === 'soft') {
    return D.btnShadowColor
      ? `0 10px 24px -8px color-mix(in srgb, ${D.btnShadowColor} 75%, transparent)`
      : '0 8px 20px -10px rgba(0,0,0,0.5)';
  }
  return 'none';
}

/**
 * Fundo CSS de uma seção (faixa atrás de Links, Contato…).
 * `auto` devolve o tom de sempre (`light`/`dark` passados por quem chama, que variam por seção);
 * `none` devolve transparente; `custom` devolve a cor escolhida com a opacidade escolhida.
 */
export function sectionBgCss(D: Pick<ResolvedDesign, 'secBg' | 'secBgColor' | 'secBgOpacity'>, isLight: boolean, autoLight: string, autoDark: string): string {
  if (D.secBg === 'none') return 'transparent';
  if (D.secBg === 'custom' && D.secBgColor) return `color-mix(in srgb, ${D.secBgColor} ${D.secBgOpacity}%, transparent)`;
  return isLight ? autoLight : autoDark;
}

/** Fundo do topo (foto, nome e bio). `undefined` = manter o do cartão. */
export function headerBgCss(D: Pick<ResolvedDesign, 'secBg' | 'secBgColor' | 'secBgOpacity' | 'secBgHeader' | 'headerPanel'>): string | undefined {
  if (D.secBg === 'custom' && D.secBgColor && D.secBgHeader) return `color-mix(in srgb, ${D.secBgColor} ${D.secBgOpacity}%, transparent)`;
  if (D.headerPanel) return undefined; // painel do cartão ligado: mantém o fundo automático dele
  return 'transparent';
}

export const TITLE_ALIGNS: { id: TitleAlign; name: string }[] = [
  { id: 'left', name: 'Esquerda' },
  { id: 'center', name: 'Centro' },
  { id: 'right', name: 'Direita' },
];
/** Cada alinhamento, como `justify-content` (para títulos dentro de linhas flex). */
export const TITLE_JUSTIFY: Record<TitleAlign, 'flex-start' | 'center' | 'flex-end'> = { left: 'flex-start', center: 'center', right: 'flex-end' };

export const hasCustomDesign = (d: BioDesign | undefined, keys: (keyof BioDesign)[]): boolean => {
  const base = resolveDesign({});
  const cur = resolveDesign(d);
  return keys.some(k => (cur as any)[k] !== (base as any)[k]);
};

/** Fundo CSS seguro (só hex/degradê estrito). */
export const safeWallpaper = (v?: string | null) => sanitizeCssBackground(v);

/* ───────── Combinações tipográficas por categoria ───────── */

export interface TypePairing {
  id: string;
  name: string;
  /** Para quem combina. */
  fit: string;
  title: string;
  body: string;
}

export const TYPE_PAIRINGS: TypePairing[] = [
  { id: 'moderna', name: 'Moderna', fit: 'Marcas e negócios', title: 'sora', body: 'inter' },
  { id: 'editorial', name: 'Editorial', fit: 'Moda, beleza e lifestyle', title: 'playfair', body: 'dm-sans' },
  { id: 'premium', name: 'Premium', fit: 'Joias, gastronomia e serviços de luxo', title: 'fraunces', body: 'manrope' },
  { id: 'impacto', name: 'Impacto', fit: 'Música, eventos e streetwear', title: 'archivo-black', body: 'inter' },
  { id: 'criativa', name: 'Criativa', fit: 'Designers, artistas e criadores', title: 'bricolage', body: 'dm-sans' },
  { id: 'tech', name: 'Tech', fit: 'Programação, startups e games', title: 'space-grotesk', body: 'space-mono' },
  { id: 'delicada', name: 'Delicada', fit: 'Saúde, bem-estar e casamentos', title: 'cormorant', body: 'lexend' },
  { id: 'amigavel', name: 'Amigável', fit: 'Educação, pets e comunidade', title: 'outfit', body: 'plus-jakarta' },
];
