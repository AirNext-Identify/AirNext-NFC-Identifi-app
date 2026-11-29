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

export const FREE_BIO_LOTE = 'LINK_BIO_GRATIS';
export const PRO_BIO_LOTE = 'LINK_BIO_PRO';
export const FREE_BIO_MAX_LINKS = 6;
export const PRO_BIO_MAX_LINKS = 30;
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

/** Chaves extras do plano Pro (capa/topo e redes sociais). Mantidas iguais à função link_bio_clean no banco. */
export const PRO_BIO_EXTRA_KEYS = ['capa', '__headerStyle', 'instagram', 'whatsapp', 'tiktok', 'youtube', 'facebook', 'linkedin', 'twitter', 'spotify', 'site'] as const;

/** Mantida igual à lista do trigger no banco. */
export const FREE_BIO_ALLOWED_KEYS = [
  'nome', 'bio', 'foto', 'linksLivres',
  '__freeBio', '__primaryColor', '__secondaryColor', '__wallpaper',
  '__buttonColor', '__buttonStyle', '__palette', '__avatarShape',
] as const;

export type FreeBioButtonStyle = 'pill' | 'round' | 'square';

export interface FreeBioData {
  nome?: string;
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
  /** Formato da foto: 'circle' | 'rounded' | 'portrait' (todos os planos). */
  __avatarShape?: string;
  /** Topo: 'clean' (Clássico, grátis) | 'hero' (Capa, Pro) | 'cover' (Banner, Pro). */
  __headerStyle?: string;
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
  const background = r.wallpaper || 'linear-gradient(160deg, #0b1b2b 0%, #050b14 100%)';
  const light = r.theme ? r.theme.light : isLightBackground(background);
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

export type BioHeader = 'clean' | 'hero' | 'cover';

/** Topo efetivo: no grátis é sempre Clássico; "Capa" precisa de foto e "Banner" mostra a faixa. */
export function resolveBioHeader(d: FreeBioData, pro: boolean): BioHeader {
  if (!pro) return 'clean';
  if (d.__headerStyle === 'hero') return d.foto ? 'hero' : d.capa ? 'cover' : 'clean';
  if (d.__headerStyle === 'cover') return 'cover';
  return 'clean';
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

/** Endereço curto exibido na landing. O link público real hoje é /u/seu-nome (veja o LEIA-ME). */
export const SHORT_DOMAIN = 'onne.link';
