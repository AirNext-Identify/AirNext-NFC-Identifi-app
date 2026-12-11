import type { ReactNode } from 'react';
import {
  Mail, Phone, PhoneCall, MessageSquare, MessageCircle, BookOpen, Briefcase, ShoppingBag, ShoppingCart,
  Calendar, FileText, Send, Globe, Link2, MapPin, Heart, Star, Camera, Music, Video, Mic, Gift, Home,
  Coffee, Utensils, Car, Plane, Gamepad2, Code, Palette, Scissors, Dumbbell, GraduationCap, Newspaper,
  Rss, Download, Users, Award, Zap, Sparkles, Shield, Bell, Image as ImageIcon, Smartphone, Wallet,
  Clock, Info, Tag, Percent, Headphones, Play, Bookmark, Building2, Stethoscope, PawPrint, QrCode,
  Share2, ExternalLink,
} from 'lucide-react';
import { BrandIcon } from '../Icons';
import { BRAND_PATHS } from '../../lib/brandGlyphs';
import { APP_BY_ID } from '../../lib/appsCatalog';
import {
  BRAND_COLORS, EXTRA_BY_ID, normHex, tileVisual,
  type ResolvedLook, type TileSize,
} from '../../lib/iconStudio';

/** Biblioteca de ícones disponíveis para personalização (o nome é o que fica salvo: "lucide:Mail"). */
export const ICON_MAP: Record<string, any> = {
  Mail, Phone, PhoneCall, MessageSquare, MessageCircle, BookOpen, Briefcase, ShoppingBag, ShoppingCart,
  Calendar, FileText, Send, Globe, Link2, MapPin, Heart, Star, Camera, Music, Video, Mic, Gift, Home,
  Coffee, Utensils, Car, Plane, Gamepad2, Code, Palette, Scissors, Dumbbell, GraduationCap, Newspaper,
  Rss, Download, Users, Award, Zap, Sparkles, Shield, Bell, ImageIcon, Smartphone, Wallet,
  Clock, Info, Tag, Percent, Headphones, Play, Bookmark, Building2, Stethoscope, PawPrint, QrCode,
  Share2, ExternalLink,
};
export const ICON_CHOICES = Object.keys(ICON_MAP);

export const lucideRef = (name: string) => `lucide:${name}`;

/** Pinta qualquer SVG com uma cor única (funciona mesmo que o ícone da marca tenha cores próprias). */
function Mono({ color, px, children }: { color: string; px: number; children: ReactNode }) {
  return (
    <span aria-hidden style={{ position: 'relative', display: 'inline-block', width: px, height: px, overflow: 'hidden' }}>
      <span style={{ position: 'absolute', left: -px, top: 0, width: px, height: px, display: 'block', filter: `drop-shadow(${px}px 0 0 ${color})` }}>
        {children}
      </span>
    </span>
  );
}

/** Chaves das redes do perfil cujo logo oficial tem outro nome no catálogo. */
const GLYPH_ALIAS: Record<string, string> = { whatsappTutor: 'whatsapp', playlist: 'spotify', x: 'twitter' };
const INSTAGRAM_GRADIENT = 'radial-gradient(circle at 30% 107%, #fdf497 0%, #fdf497 5%, #fd5949 45%, #d6249f 60%, #285aeb 90%)';

export const glyphIdOf = (key: string): string | null => {
  const id = GLYPH_ALIAS[key] || key;
  return BRAND_PATHS[id] ? id : null;
};

/** Logo oficial (Simple Icons): vetor, nítido em qualquer tamanho e na proporção original. */
export function Glyph({ id, px, color }: { id: string; px: number; color: string }) {
  return (
    <svg viewBox="0 0 24 24" width={px} height={px} fill={color} focusable="false" aria-hidden="true">
      <path d={BRAND_PATHS[id]} />
    </svg>
  );
}

/** Cor da marca sobre fundo neutro; marcas muito escuras/claras usam a cor do texto para não sumir. */
function readableBrand(hex: string, light: boolean): string {
  const h = normHex(hex);
  if (!h) return light ? '#18181b' : '#ffffff';
  const n = parseInt(h.slice(1), 16);
  const lum = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  if (!light && lum < 0.28) return '#ffffff';
  if (light && lum > 0.72) return '#18181b';
  return h;
}

export interface StudioTileProps {
  /** Chave da rede (instagram, ligar, blog…). Omitir em links livres. */
  netKey?: string;
  look: ResolvedLook;
  primary: string;
  secondary: string;
  light: boolean;
  size: TileSize;
  /** Tamanhos fixos (usados na mini-prévia do editor). */
  boxPx?: number;
  iconPx?: number;
  /** Emoji antigo dos links livres (campo "icone" legado). */
  legacyEmoji?: string;
}

export function StudioTile({ netKey, look, primary, secondary, light, size, boxPx, iconPx, legacyEmoji }: StudioTileProps) {
  const extra = netKey ? EXTRA_BY_ID[netKey] : undefined;
  const custom = look.icone || (legacyEmoji || '').trim();
  const appId = custom.startsWith('brand:') ? custom.slice(6) : '';
  const brandKey = appId || (!custom && netKey ? netKey : '');
  const brand = brandKey
    ? (extra?.color || BRAND_COLORS[brandKey] || APP_BY_ID[brandKey]?.color)
    : netKey ? (extra?.color || BRAND_COLORS[netKey]) : undefined;
  const v = tileVisual(look, { brand, primary, secondary, size, light, boxPx, iconPx });
  const glyph = brandKey ? glyphIdOf(brandKey) : null;
  const officialInstagram = glyph === 'instagram' && look.estilo === 'brand' && !look.fundo;
  if (officialInstagram) v.box.background = INSTAGRAM_GRADIENT;
  // contorno de marca quase preta (TikTok, X) sumiria no fundo escuro
  if (look.estilo === 'outline' && !look.fundo && !light && brand && readableBrand(brand, false) === '#ffffff') v.box.border = '2px solid rgba(255,255,255,0.55)';

  let content: ReactNode;

  if (glyph) {
    content = <Glyph id={glyph} px={v.iconPx} color={officialInstagram && !look.cor ? '#ffffff' : v.color || readableBrand(brand || '', light)} />;
  } else if (appId) {
    // app sem logo na biblioteca: ícone temático do catálogo
    const Cmp = ICON_MAP[APP_BY_ID[appId]?.icon || ''] || Link2;
    content = <Cmp style={{ width: v.iconPx, height: v.iconPx, color: v.lucideColor }} strokeWidth={2} aria-hidden />;
  } else if (custom.startsWith('lucide:')) {
    const Cmp = ICON_MAP[custom.slice(7)] || Link2;
    content = <Cmp style={{ width: v.iconPx, height: v.iconPx, color: v.lucideColor }} strokeWidth={2} aria-hidden />;
  } else if (custom) {
    content = <span style={{ fontSize: Math.round(v.iconPx * 0.92), lineHeight: 1 }} aria-hidden>{custom.slice(0, 4)}</span>;
  } else if (extra) {
    const Cmp = ICON_MAP[extra.icon] || Link2;
    content = <Cmp style={{ width: v.iconPx, height: v.iconPx, color: v.lucideColor }} strokeWidth={2} aria-hidden />;
  } else if (netKey) {
    const name = netKey === 'whatsappTutor' ? 'whatsapp' : netKey;
    const icon = <BrandIcon name={name} className="block h-full w-full" />;
    content = v.color
      ? <Mono color={v.color} px={v.iconPx}>{icon}</Mono>
      : <span aria-hidden style={{ display: 'block', width: v.iconPx, height: v.iconPx }}>{icon}</span>;
  } else {
    content = <Link2 style={{ width: v.iconPx, height: v.iconPx, color: v.lucideColor }} strokeWidth={2} aria-hidden />;
  }

  return <span style={v.box} aria-hidden>{content}</span>;
}
