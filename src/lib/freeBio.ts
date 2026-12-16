/**
 * Link na bio GRÁTIS.
 *
 * É uma linha normal de `products` marcada com lote_name = 'LINK_BIO_GRATIS' (ver
 * supabase/link_bio_gratis.sql). Reaproveita a página pública /u/:slug, as visitas e o
 * painel — só muda o que pode ser editado e o rodapé com a marca AirNext (sempre exibido).
 */
import { isLightBackground } from './background';
import { readableText } from './palette';
import { resolveProfileColors, type PaletteMeta } from './profileTheme';
import { normalizeFreeLink, type FreeLink } from './freeLinks';
import { resolveDesign, type BioDesign, type ResolvedDesign } from './bioDesign';
import type { BioHours, BioSecondary } from './bioExtras';
import { SITE_URL } from '../config/seo';

export const FREE_BIO_LOTE = 'LINK_BIO_GRATIS';
export const PRO_BIO_LOTE = 'LINK_BIO_PRO';
export const FREE_BIO_MAX_LINKS = 6;
/** Pro: sem limite de apps e links. */
export const PRO_BIO_MAX_LINKS = Number.POSITIVE_INFINITY;
export const PRO_PRICE_CENTS = 1990;
export const PRO_PRICE_LABEL = 'R$ 19,90';
/** WhatsApp da AirNext: o Pro é liberado manualmente depois do pagamento combinado por aqui. */
export const PRO_WHATSAPP = '5547996287761';

export function proWhatsappUrl(i: { slug?: string; email?: string; name?: string }): string {
  const text = [
    'Olá! Quero assinar o AirNext Pro (R$ 19,90/mês).',
    i.name ? `Nome: ${i.name}` : '',
    i.email ? `E-mail da conta: ${i.email}` : '',
    i.slug ? `Meu link: ${typeof window !== 'undefined' ? window.location.origin : ''}/u/${i.slug}` : '',
  ].filter(Boolean).join('\n');
  return `https://wa.me/${PRO_WHATSAPP}?text=${encodeURIComponent(text)}`;
}
export const FREE_BIO_MAX_NAME = 60;
export const FREE_BIO_MAX_BIO = 200;
export const FREE_BIO_MAX_CARGO = 60;

/** Chaves extras do plano Pro (redes sociais). Mantidas iguais à função link_bio_clean no banco. */
export const PRO_BIO_EXTRA_KEYS = ['instagram', 'whatsapp', 'tiktok', 'youtube', 'facebook', 'linkedin', 'twitter', 'spotify', 'site'] as const;

/** Mantida igual à lista do trigger no banco. */
export const FREE_BIO_ALLOWED_KEYS = [
  'nome', 'cargo', 'bio', 'foto', 'capa', 'linksLivres',
  '__freeBio', '__primaryColor', '__secondaryColor', '__wallpaper',
  '__buttonColor', '__buttonStyle', '__palette', '__layout',
] as const;

export type FreeBioButtonStyle = 'pill' | 'round' | 'square';

/** Como os links e apps são organizados na página (como no Linktree). */
export type LinksLayout = 'list' | 'wide' | 'cards' | 'grid' | 'icons';
/** Forma da foto de perfil. */
export type PhotoShape = 'round' | 'squircle' | 'square';
export interface FreeBioLayout {
  links?: LinksLayout;
  photo?: PhotoShape;
  /** Personalização avançada (logo, fundo, botões, fontes). */
  design?: BioDesign;
  /** Horário de atendimento (lib/bioExtras). */
  hours?: BioHours;
  /** Apps secundários: posição e título (lib/bioExtras). */
  secondary?: BioSecondary;
  /** Nomes das abas Links | Shop (vazio = padrão). */
  tabs?: { home?: string; shop?: string; first?: 'home' | 'shop' };
}

export const LINKS_LAYOUTS: { id: LinksLayout; name: string; hint: string }[] = [
  { id: 'list', name: 'Lista', hint: 'Um botão embaixo do outro, com ícone' },
  { id: 'wide', name: 'Botões largos', hint: 'Botões altos e grandes, texto em destaque' },
  { id: 'cards', name: 'Cartões', hint: 'Ícone, título e destino em cada linha' },
  { id: 'grid', name: 'Grade', hint: '2 por linha, ícone grande no topo' },
  { id: 'icons', name: 'Ícones', hint: 'Só os ícones, bem compacto' },
];
export const PHOTO_SHAPES: { id: PhotoShape; name: string }[] = [
  { id: 'round', name: 'Redonda' },
  { id: 'squircle', name: 'Suave' },
  { id: 'square', name: 'Quadrada' },
];
export const PHOTO_RADIUS: Record<PhotoShape, string> = { round: '9999px', squircle: '32%', square: '14px' };

/** Valores seguros (o que vier fora da lista cai no padrão). */
export function resolveLayout(d: { __layout?: FreeBioLayout }): Required<Omit<FreeBioLayout, 'design' | 'hours' | 'secondary' | 'tabs'>> & { design: ResolvedDesign } {
  const l = d.__layout;
  return {
    design: resolveDesign(l?.design),
    links: LINKS_LAYOUTS.some(x => x.id === l?.links) ? (l!.links as LinksLayout) : 'list',
    photo: PHOTO_SHAPES.some(x => x.id === l?.photo) ? (l!.photo as PhotoShape) : 'round',
  };
}

/** Rodapé da marca: link com UTM e Instagram oficial da AirNext. */
export const AIRNEXT_BRAND_URL = `${SITE_URL}/?utm_source=link_bio&utm_medium=gratis&utm_campaign=marca_rodape`;
export const AIRNEXT_PRIVACY_URL = `${SITE_URL}/politica-de-privacidade`;
export const AIRNEXT_STORE_URL = `${SITE_URL}/loja?utm_source=link_bio&utm_medium=gratis&utm_campaign=rodape_explorar`;
export const AIRNEXT_INSTAGRAM_URL = 'https://www.instagram.com/airnext.com.br/';
export const AIRNEXT_INSTAGRAM_HANDLE = '@airnext.com.br';

export interface FreeBioData {
  nome?: string;
  /** Cargo ou profissão, aparece abaixo do nome. */
  cargo?: string;
  bio?: string;
  foto?: string;
  capa?: string;
  linksLivres?: FreeLink[];
  __freeBio?: boolean;
  __primaryColor?: string;
  __secondaryColor?: string;
  __wallpaper?: string;
  __buttonColor?: string;
  __buttonStyle?: FreeBioButtonStyle;
  __palette?: PaletteMeta;
  /** Organização dos links e forma da foto. */
  __layout?: FreeBioLayout;
  /** Só Pro: redes sociais (usuário, número ou link). */
  instagram?: string; whatsapp?: string; tiktok?: string; youtube?: string; facebook?: string;
  linkedin?: string; twitter?: string; spotify?: string; site?: string;
}

type LoteLike = { loteName?: string | null } | null | undefined;
/** Link na bio no plano grátis. */
export const isFreeBio = (p?: LoteLike): boolean => !!p && p.loteName === FREE_BIO_LOTE;
/** Link na bio no plano Pro (assinante). */
export const isProBio = (p?: LoteLike): boolean => !!p && p.loteName === PRO_BIO_LOTE;
/** Qualquer link na bio (grátis ou Pro): usa a página e o editor enxutos. */
export const isLinkBio = (p?: LoteLike): boolean => isFreeBio(p) || isProBio(p);
/**
 * Rota certa para EDITAR qualquer perfil (pessoal, business, pet, kids, senior, TEA e link na bio): /dashboard/perfil/:id.
 * Perfil.tsx é o único editor: no link na bio grátis abre o painel enxuto (recursos Pro bloqueados); no Pro abre o editor completo.
 * Use sempre este helper: apontar um link na bio para /perfil/:id causava um redirecionamento extra
 * e a tela "piscava" (o editor abria e logo em seguida trocava de layout).
 */
export const profileEditPath = (p?: { id: string; loteName?: string | null } | null): string =>
  !p ? '/dashboard/produtos' : `/dashboard/perfil/${p.id}`;
/** Insights de um perfil: página própria (/dashboard/insights/:id), nunca a tela de edição. */
export const profileInsightsPath = (p?: any): string =>
  !p?.id ? '/dashboard/insights' : `/dashboard/insights/${p.id}`;
export const maxBioLinks = (pro: boolean) => (pro ? PRO_BIO_MAX_LINKS : FREE_BIO_MAX_LINKS);

/** Só o que o plano permite (o banco faz o mesmo no servidor). */
export function pickFreeBioData(data: Record<string, any> | undefined | null, pro = false): FreeBioData {
  const out: Record<string, any> = {};
  const keys: readonly string[] = pro ? [...FREE_BIO_ALLOWED_KEYS, ...PRO_BIO_EXTRA_KEYS] : FREE_BIO_ALLOWED_KEYS;
  for (const k of keys) if (data && data[k] !== undefined) out[k] = data[k];
  out.__freeBio = true;
  if (Array.isArray(out.linksLivres)) out.linksLivres = out.linksLivres.slice(0, maxBioLinks(pro));
  return out as FreeBioData;
}

export interface SocialLink { key: string; label: string; href: string }

const trimAt = (v: string) => v.trim().replace(/^@+/, '');
/** Redes do Pro → links prontos. Aceita @usuário, número (WhatsApp) ou link completo. */
export function socialLinks(d: FreeBioData): SocialLink[] {
  const out: SocialLink[] = [];
  const url = (v?: string) => normalizeFreeLink(v || '');
  const handle = (v: string | undefined, base: string) => {
    const t = (v || '').trim();
    if (!t) return '';
    return /^https?:\/\//i.test(t) ? url(t) : `${base}${trimAt(t)}`;
  };
  const push = (key: string, label: string, href: string) => { if (href) out.push({ key, label, href }); };
  push('instagram', 'Instagram', handle(d.instagram, 'https://instagram.com/'));
  const wa = (d.whatsapp || '').replace(/\D/g, '');
  push('whatsapp', 'WhatsApp', wa.length >= 8 ? `https://wa.me/${wa}` : '');
  push('tiktok', 'TikTok', handle(d.tiktok, 'https://tiktok.com/@'));
  push('youtube', 'YouTube', handle(d.youtube, 'https://youtube.com/@'));
  push('facebook', 'Facebook', url(d.facebook));
  push('linkedin', 'LinkedIn', url(d.linkedin));
  push('twitter', 'X', handle(d.twitter, 'https://x.com/'));
  push('spotify', 'Spotify', url(d.spotify));
  push('site', 'Site', url(d.site));
  return out;
}

export const SLUG_ERRORS: Record<string, string> = {
  NOT_AUTHENTICATED: 'Entre na sua conta para criar o link.',
  INVALID_SLUG: 'Use de 3 a 30 letras minúsculas, números ou hífen (sem espaços).',
  RESERVED_SLUG: 'Este nome é reservado. Escolha outro.',
  SLUG_TAKEN: 'Este link já está em uso. Tente outro.',
  ALREADY_HAS_FREE_BIO: 'Você já tem um link na bio grátis.',
};

export const sanitizeSlug = (v: string) => v.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 30);
export const isValidSlug = (v: string) => /^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$/.test(v);

export interface FreeBioTheme {
  background: string;
  light: boolean;
  text: string;
  muted: string;
  buttonBg: string;
  buttonText: string;
  surface: string;
  border: string;
  accent: string;
}

/** Cores finais do link na bio, derivadas da paleta + ajustes manuais, sempre legíveis. */
export function resolveFreeBioTheme(d: FreeBioData): FreeBioTheme {
  const r = resolveProfileColors({
    primary: d.__primaryColor,
    secondary: d.__secondaryColor,
    wallpaper: d.__wallpaper,
    buttonColor: d.__buttonColor,
    palette: d.__palette,
  });
  const background = r.wallpaper || '#ffffff';
  // Com imagem de fundo o texto segue o "tom" escolhido (escurecer → texto claro; clarear → texto escuro).
  const design = resolveDesign(d.__layout?.design);
  const light = design.bgImage ? design.bgTone === 'light' : (r.theme ? r.theme.light : isLightBackground(background));
  const buttonBg = r.buttonColor;
  return {
    background,
    light,
    text: light ? '#0f172a' : '#ffffff',
    muted: light ? 'rgba(15,23,42,0.65)' : 'rgba(255,255,255,0.7)',
    buttonBg,
    buttonText: readableText(buttonBg),
    surface: light ? 'rgba(255,255,255,0.7)' : 'rgba(255,255,255,0.08)',
    border: light ? 'rgba(15,23,42,0.12)' : 'rgba(255,255,255,0.14)',
    accent: r.primary,
  };
}

export const BUTTON_RADIUS: Record<FreeBioButtonStyle, string> = { pill: '9999px', round: '18px', square: '6px' };

export const newBioLink = (): FreeLink => ({
  id: `lnk${Date.now()}${Math.floor(Math.random() * 1000)}`,
  titulo: '',
  url: '',
  icone: '',
  destaque: true,
});

export { normalizeFreeLink };
