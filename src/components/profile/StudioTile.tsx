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
import {
  BRAND_COLORS, EXTRA_BY_ID, tileVisual,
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
  const brand = netKey ? (extra?.color || BRAND_COLORS[netKey]) : undefined;
  const v = tileVisual(look, { brand, primary, secondary, size, light, boxPx, iconPx });

  const custom = look.icone || (legacyEmoji || '').trim();
  let content: ReactNode;

  if (custom.startsWith('lucide:')) {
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
