import { useParams, Link } from 'react-router-dom';
import { getPublicProfile, recordVisit as recordVisitReal } from '../lib/publicApi';

/** No modo prévia (editor) nenhuma visita ou clique é registrado. */
const recordVisitNoop: typeof recordVisitReal = async () => {};

import { PREVIEW_MSG, PREVIEW_READY, previewOriginOk, previewTargetOrigin } from '../lib/previewBridge';
import { isLinkBio, isProBio } from '../lib/freeBio';
import { VerifiedPill, VerifiedBadge } from '../components/VerifiedBadge';
import { OPEN_COOKIE_SETTINGS_EVENT } from '../lib/cookieConsent';

import {
  Wifi,
  Mail,
  Globe,
  UserPlus,
  Play,
  Copy,
  ArrowLeft,
  Lock,
  MapPin,
  AlertTriangle,
  Phone,
  Heart,
  ExternalLink,
  Link2,
  ChevronLeft,
  ChevronRight,
  Star,
  PawPrint,
  Cake,
  Weight,
  Palette,
  Fingerprint,
  Droplet,
  Pill,
  Syringe,
  Stethoscope,
  Shield,
  ClipboardList,
  GraduationCap,
  MessageCircle,
  Info,
  ShoppingBag,
  X,
  Maximize2,
  Quote,
  Gift,
  Compass,
  Puzzle,
  Brain,
  MessageSquareWarning,
  HeartHandshake,
  Footprints,
  BadgeAlert,
  Sparkles,
  Clock,
  CalendarClock,
  Megaphone,
  Newspaper,
  Flame,
  ArrowUpRight
} from 'lucide-react';

const DAY_LABELS_FULL = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
const PAYMENT_METHOD_LABELS: Record<string, string> = {
  pix: 'Pix',
  dinheiro: 'Dinheiro',
  debito: 'Cartão de Débito',
  credito: 'Cartão de Crédito',
  vr_va: 'VR / VA',
  boleto: 'Boleto',
  transferencia: 'Transferência',
};

// Calcula se o estabelecimento está aberto agora com base em __horarios
// (array de 7 dias com open/close em HH:mm e flag closed). Se alwaysOpen for
// true, ignora os horários e considera sempre aberto (24h, todos os dias).
function computeOpenStatus(
  horarios: { day: number; open: string; close: string; closed: boolean }[] | undefined,
  alwaysOpen?: boolean
) {
  if (alwaysOpen) return { open: true, today: undefined, alwaysOpen: true };
  if (!Array.isArray(horarios) || horarios.length !== 7) return null;
  const now = new Date();
  const today = horarios.find(h => h.day === now.getDay());
  if (!today || today.closed) return { open: false, today };
  const [oh, om] = (today.open || '00:00').split(':').map(Number);
  const [ch, cm] = (today.close || '23:59').split(':').map(Number);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const openMinutes = oh * 60 + om;
  const closeMinutes = ch * 60 + cm;
  const isOpen = closeMinutes > openMinutes
    ? nowMinutes >= openMinutes && nowMinutes < closeMinutes
    : (nowMinutes >= openMinutes || nowMinutes < closeMinutes); // atravessa a meia-noite
  return { open: isOpen, today };
}

import { BrandIcon } from '../components/Icons';
import { useToast } from '../components/Toast';
import { useState, useEffect, useRef, lazy, Suspense, type CSSProperties } from 'react';
import { Seo } from '../components/Seo';
import { SITE_NAME } from '../config/seo';
import { getSegment, getSegmentPreset, getSegmentDisplayName, suggestBlockOrder } from '../config/businessSegments';
import { getLayoutClasses, ProfileLayout } from '../lib/layout';
import { avatarRadius, avatarSizeClass, normAvatarShape, normHeaderStyle } from '../lib/avatarStyle';
import { readActiveLogo, frameless, framed } from '../lib/logoAvatar';
import { profilePreview, profileInvite } from '../config/shareText';
import ShareSheet from '../components/ShareSheet';
import AirNextTopButton from '../components/AirNextTopButton';
import ScanLoader from '../components/ScanLoader';
import { parseServicos } from '../utils/servicos';
import { prefetchVcardPhoto, foldVcardLine } from '../utils/vcardPhoto';
import { cardThemeClass, getCardThemeStyle } from '../lib/cardThemes';
import { FREE_LINK_CATEGORIES, safeHex, safeLinkImg } from '../lib/freeLinks';
import { sectionBgCss, headerBgCss, TITLE_JUSTIFY, type TitleAlign } from '../lib/bioDesign';
import { getEmbed } from '../lib/mediaEmbed';
import { fxClass } from '../lib/attention';
import FloatingSaveButton, { type SaveBtnConfig } from '../components/profile/FloatingSaveButton';
import ChatContato from '../components/profile/ChatContato';
import MediaBanner from '../components/freebio/MediaBanner';
import CustomBlockView from '../components/profile/CustomBlockView';
import LocationBanner from '../components/profile/LocationBanner';
import { isCustomBlockId, normalizeBlocks, toBlockId, visibleItems } from '../lib/customBlocks';
import ProfileTabs from '../components/profile/ProfileTabs';
import { StudioTile } from '../components/profile/StudioTile';
import SocialModels from '../components/profile/SocialModels';
import { coverFadeStyle, coverIsCustom, coverMaskStyle } from '../lib/coverFade';
import ProfileBanner from '../components/profile/ProfileBanner';
import { parseBanner, hasBanner, bannerRatio } from '../lib/banner';
import { activeSocialModel, SPACING_PX } from '../lib/iconStudio';
import {
  EXTRA_NETWORKS, extraHref, parseStudio, resolveLook, sortByStudioOrder, visibleFreeLinksPro, featuredButtonStyle,
} from '../lib/iconStudio';
import { getFontOption, ensureFontReady, loadGoogleFont } from '../lib/fonts';
import { PRO_DESIGN_KEY, readProDesign, proTouched, proTypography, proGap, proPhotoPx, proButtonStyle } from '../lib/proDesign';
import { PUZZLE_PATTERN_BG } from '../lib/patterns';
import { isLightBackground, getDefaultBackground, sanitizeCssBackground, backgroundSamples } from '../lib/background';
import { readableText, normHex as normHexColor, ensureContrast, contrastRatio } from '../lib/palette';
import { resolveProfileColors, cardSurface } from '../lib/profileTheme';
import { detectPixKey, buildPixPayload } from '../lib/pix';
import { buildWifiPayload, normalizeWifiColor, readableOn } from '../lib/wifi';
import { PixLinkCard, WifiLinkCard } from '../components/profile/LinktreeCards';
import { SnapCarousel } from '../components/profile/SnapCarousel';
import CatalogoProPublic from '../components/profile/CatalogoProPublic';
import { parseCatalogo, pickWhatsapp } from '../lib/catalogoPro';
import AgendamentoProPublic from '../components/profile/AgendamentoProPublic';
import { parseAgenda } from '../lib/agendamentoPro';

/*
 * Não existe mais um "tema" pré-definido separado das cores customizadas.
 * O fundo (gradiente / cor sólida / imagem) escolhido pelo usuário é a
 * única fonte de verdade, e a cor do texto (claro ou escuro) é derivada
 * automaticamente dele — isso elimina o desencontro entre o que é
 * configurado no editor e o que aparece no perfil público.
 */
const DARK_TH = { text: 'text-white', muted: 'text-zinc-400', accent: 'text-neon-400' };
const LIGHT_TH = { text: 'text-zinc-900', muted: 'text-zinc-500', accent: 'text-neon-800' };

/* ─── ÍCONE POR CAMPO (corrige ícones repetidos nas Informações) ─── */
const FIELD_ICONS: Record<string, any> = {
  raca: PawPrint,
  idade: Cake,
  peso: Weight,
  sexo: Info,
  cor: Palette,
  microchip: Fingerprint,
  tipoSanguineo: Droplet,
  alergias: AlertTriangle,
  medicamentos: Pill,
  medicacoes: Pill,
  vacinas: Syringe,
  veterinario: Stethoscope,
  clinica: Stethoscope,
  planoSaude: Shield,
  observacoes: ClipboardList,
  escola: GraduationCap,
  medicoResponsavel: Stethoscope,
  contatoEmergencia1: Phone,
  telefoneEmerg1: Phone,
  contatoEmergencia2: Phone,
  telefoneEmerg2: Phone,
  sensibilidades: AlertTriangle,
  preferenciaComunicacao: MessageCircle,
  comoAjudar: Heart,
  dataNascimento: Cake,
  enderecoTutor: MapPin,
  recompensa: Gift,
  localHabitual: Compass,
  grauSuporte: Puzzle,
  tipoTEA: Brain,
  cid: ClipboardList,
  nivelComunicacao: MessageSquareWarning,
  gatilhos: BadgeAlert,
  estrategiasAcalmar: HeartHandshake,
  itemConforto: Sparkles,
  riscoFuga: Footprints,
  comorbidades: Stethoscope,
  terapias: HeartHandshake,
};
const getFieldIcon = (key: string) => FIELD_ICONS[key] || Info;

const SOCIAL_KEYS = [
  'whatsapp', ...EXTRA_NETWORKS.map(n => n.id), 'instagram','facebook','tiktok','threads','twitter','youtube',
  'discord','telegram','linkedin','pinterest','behance','dribbble','github',
  'gitlab','spotify','applemusic','soundcloud','twitch','kick','steam',
  'googlemaps','skype','teams','snapchat','calendly','patreon','kofi',
  'onlyfans','pix','hotmart','mercadolivre','shopee','amazon','ifood','cardapioSite',
  'site','email','telefone','whatsappTutor','playlist','slack','signal',
];

const SOCIAL_LABELS: Record<string, string> = {
  ...Object.fromEntries(EXTRA_NETWORKS.map(n => [n.id, n.label])),
  whatsapp: 'WhatsApp', whatsappTutor: 'WhatsApp Tutor', instagram: 'Instagram',
  facebook: 'Facebook', tiktok: 'TikTok', threads: 'Threads', twitter: 'X / Twitter',
  youtube: 'YouTube', discord: 'Discord', telegram: 'Telegram', linkedin: 'LinkedIn',
  pinterest: 'Pinterest', behance: 'Behance', dribbble: 'Dribbble', github: 'GitHub',
  gitlab: 'GitLab', spotify: 'Spotify', applemusic: 'Apple Music', soundcloud: 'SoundCloud',
  twitch: 'Twitch', kick: 'Kick', steam: 'Steam', googlemaps: 'Google Maps',
  skype: 'Skype', teams: 'Teams', snapchat: 'Snapchat', calendly: 'Calendly',
  patreon: 'Patreon', kofi: 'Ko-fi', onlyfans: 'OnlyFans', pix: 'PIX',
  hotmart: 'Hotmart', mercadolivre: 'Mercado Livre', shopee: 'Shopee',
  amazon: 'Amazon', ifood: 'iFood', cardapioSite: 'Cardápio online', site: 'Website', email: 'E-mail',
  telefone: 'Telefone', playlist: 'Playlist', slack: 'Slack', signal: 'Signal',
};

/* ─── SOCIAL URL ─────────────────────────────────────────── */
const getSocialUrl = (key: string, val: string): string => {
  if (!val) return '#';
  const extra = extraHref(key, val);
  if (extra) return extra;
  if (val.startsWith('http')) return val;
  if (/^(www\.|m\.|music\.|open\.)?(youtube\.com|youtu\.be|spotify\.com)\//i.test(val)) return `https://${val}`;
  switch (key) {
    case 'whatsapp': case 'whatsappTutor': return `https://wa.me/${val.replace(/\D/g, '')}`;
    case 'instagram': return `https://instagram.com/${val.replace('@', '')}`;
    case 'facebook': return `https://facebook.com/${val}`;
    case 'linkedin': return `https://linkedin.com/in/${val}`;
    case 'twitter': return `https://x.com/${val.replace('@', '')}`;
    case 'tiktok': return `https://tiktok.com/@${val.replace('@', '')}`;
    case 'threads': return `https://threads.net/@${val.replace('@', '')}`;
    case 'youtube': return `https://youtube.com/@${val.replace('@', '')}`;
    case 'telegram': return `https://t.me/${val.replace('@', '')}`;
    case 'github': return `https://github.com/${val}`;
    case 'gitlab': return `https://gitlab.com/${val}`;
    case 'discord': return `https://discord.gg/${val}`;
    case 'spotify': return `https://open.spotify.com/user/${val}`;
    case 'applemusic': return `https://music.apple.com/${val}`;
    case 'soundcloud': return `https://soundcloud.com/${val}`;
    case 'twitch': return `https://twitch.tv/${val}`;
    case 'kick': return `https://kick.com/${val}`;
    case 'steam': return `https://steamcommunity.com/id/${val}`;
    case 'pinterest': return `https://pinterest.com/${val}`;
    case 'behance': return `https://behance.net/${val}`;
    case 'dribbble': return `https://dribbble.com/${val}`;
    case 'snapchat': return `https://snapchat.com/add/${val}`;
    case 'skype': return `https://join.skype.com/invite/${val}`;
    case 'calendly': return `https://calendly.com/${val}`;
    case 'patreon': return `https://patreon.com/${val}`;
    case 'kofi': return `https://ko-fi.com/${val}`;
    case 'onlyfans': return `https://onlyfans.com/${val}`;
    case 'mercadolivre': return `https://mercadolivre.com.br/${val}`;
    case 'shopee': return `https://shopee.com.br/${val}`;
    case 'amazon': return `https://amazon.com.br/${val}`;
    case 'hotmart': return `https://hotmart.com/${val}`;
    case 'googlemaps': return `https://maps.google.com/?q=${encodeURIComponent(val)}`;
    case 'email': return `mailto:${val}`;
    case 'telefone': return `tel:${val}`;
    case 'pix': return '#';
    case 'site': return val.startsWith('http') ? val : `https://${val}`;
    default: return val.startsWith('http') ? val : `https://${val}`;
  }
};

/* ─── PEÇAS SOB DEMANDA ───────────────────────────────────────
   Só carregam quando o visitante abre (QR, aviso, tela cheia, Pix/Wi-Fi). Assim o perfil abre mais rápido:
   o pacote inicial não leva framer-motion (Modal) nem a biblioteca de QR Code. */
const Modal = lazy(() => import('../components/Modal').then(m => ({ default: m.Modal })));
const MediaLightbox = lazy(() => import('../components/profile/MediaLightbox').then(m => ({ default: m.MediaLightbox })));
const QRCodeSVG = lazy(() => import('qrcode.react').then(m => ({ default: m.QRCodeSVG })));
/** Mini aba “Denunciar perfil”: também carrega só quando o visitante abre. */
/** Aba “Sobre esta conta”: carrega só quando o visitante abre. */
const AboutAccountSheet = lazy(() => import('../components/profile/AboutAccountSheet').then(m => ({ default: m.AboutAccountSheet })));
const ReportProfileSheet = lazy(() => import('../components/profile/ReportProfileSheet').then(m => ({ default: m.ReportProfileSheet })));
/** Banner de cookies (LGPD): carrega à parte para não pesar na abertura do perfil. */
const CookieConsent = lazy(() => import('../components/legal/CookieConsent').then(m => ({ default: m.CookieConsent })));

/* ─── LOADING SCREEN ──────────────────────────────────────── */
const FreeBioPublic = lazy(() => import('../components/freebio/FreeBioPublic'));

function LoadingScreen() {
  return <ScanLoader />;
}

/* ─── MAIN COMPONENT ──────────────────────────────────────── */
export default function PublicProfile({ previewMode = false }: { previewMode?: boolean } = {}) {
  const recordVisit = previewMode ? recordVisitNoop : recordVisitReal;
  const { slug } = useParams<{ slug: string }>();
  const toast = useToast();

  const [product, setProduct] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [isPrivate, setIsPrivate] = useState(false);
  const [carIdx, setCarIdx] = useState(0);
  const carRef = useRef<HTMLDivElement>(null);
  const [depIdx, setDepIdx] = useState(0);
  const depRef = useRef<HTMLDivElement>(null);
  const [inAppHelp, setInAppHelp] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [agendaSignal, setAgendaSignal] = useState(0);
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const isInApp = /Instagram|FBAN|FBAV|FB_IAB|Messenger|TikTok|musical_ly|Snapchat|LinkedInApp|Line\//i.test(ua);
  const isAndroid = /Android/i.test(ua);
  const openInChrome = () => {
    const { host, pathname, search } = window.location;
    window.location.href = `intent://${host}${pathname}${search}#Intent;scheme=https;package=com.android.chrome;end`;
  };
  const [showHorarios, setShowHorarios] = useState(false);
  const [showApoioTEA, setShowApoioTEA] = useState(true);
  const [showQR, setShowQR] = useState(false);
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [contactSent, setContactSent] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [lightbox2Index, setLightbox2Index] = useState<number | null>(null);
  const [lightbox3Index, setLightbox3Index] = useState<number | null>(null);
  const [gal2Idx, setGal2Idx] = useState(0);
  const gal2Ref = useRef<HTMLDivElement>(null);
  const [atrIdx, setAtrIdx] = useState(0);
  const atrRef = useRef<HTMLDivElement>(null);
  const [promoIdx, setPromoIdx] = useState(0);
  const promoRef = useRef<HTMLDivElement>(null);
  const [newsIdx, setNewsIdx] = useState(0);
  const newsRef = useRef<HTMLDivElement>(null);
  const visitRecorded = useRef(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);

  // Modo prévia: o editor envia o rascunho por mensagem (mesma origem) e esta MESMA página pública o desenha.
  useEffect(() => {
    if (!previewMode) return;
    const onMsg = (e: MessageEvent) => {
      if (!previewOriginOk(e) || e.source !== window.parent) return;
      const m = e.data;
      if (!m || m.type !== PREVIEW_MSG || !m.product || typeof m.product !== 'object') return;
      setProduct(m.product);
      setLoading(false);
      void ensureFontReady(m.product.profileData?.__fontFamily);
      // Confirma ao editor que o rascunho chegou (ele para de reenviar e tira o carregando).
      try { window.parent.postMessage({ type: PREVIEW_READY, ack: true }, previewTargetOrigin()); } catch { /* sem pai */ }
    };
    window.addEventListener('message', onMsg);
    try { window.parent.postMessage({ type: PREVIEW_READY }, previewTargetOrigin()); } catch { /* sem pai */ }
    // Links e botões não navegam dentro da prévia.
    const stop = (e: MouseEvent) => {
      const a = (e.target as HTMLElement | null)?.closest?.('a[href]');
      if (a) e.preventDefault();
    };
    document.addEventListener('click', stop, true);
    return () => { window.removeEventListener('message', onMsg); document.removeEventListener('click', stop, true); };
  }, [previewMode]);

  useEffect(() => {
    if (previewMode) return;
    const load = async () => {
      if (!slug) { setNotFound(true); setLoading(false); return; }
      setLoading(true);
      const p = await getPublicProfile(slug);
      if (!p) { setIsPrivate(true); setLoading(false); return; }
      // Mostra o perfil na hora; a fonte personalizada carrega em segundo plano (font-display: swap).
      setProduct(p);
      setLoading(false);
      void ensureFontReady(p.profileData?.__fontFamily);
      if (!visitRecorded.current) {
        visitRecorded.current = true;
        const params = new URLSearchParams(window.location.search);
        const via = params.get('via');
        const type: 'nfc' | 'qr' | 'link' = via === 'qr' ? 'qr' : via === 'nfc' ? 'nfc' : 'link';
        void recordVisit(p.id, type, 'view');
      }
    };
    load();
  }, [slug, getPublicProfile, recordVisit, previewMode]);

  useEffect(() => {
    if (!carRef.current) return;
    const handler = () => {
      if (!carRef.current) return;
      const idx = Math.round(carRef.current.scrollLeft / ((carRef.current.children[0] as HTMLElement)?.clientWidth + 12 || 1));
      setCarIdx(Math.max(0, Math.min(idx, (product?.mediaCarousel?.length || 1) - 1)));
    };
    carRef.current.addEventListener('scroll', handler, { passive: true });
    return () => carRef.current?.removeEventListener('scroll', handler);
  }, [product]);

  useEffect(() => {
    if (!depRef.current) return;
    const handler = () => {
      if (!depRef.current) return;
      const idx = Math.round(depRef.current.scrollLeft / ((depRef.current.children[0] as HTMLElement)?.clientWidth + 12 || 1));
      setDepIdx(Math.max(0, Math.min(idx, (product?.profileData?.depoimentos?.length || 1) - 1)));
    };
    depRef.current.addEventListener('scroll', handler, { passive: true });
    return () => depRef.current?.removeEventListener('scroll', handler);
  }, [product]);

  useEffect(() => {
    if (!gal2Ref.current) return;
    const handler = () => {
      if (!gal2Ref.current) return;
      const idx = Math.round(gal2Ref.current.scrollLeft / ((gal2Ref.current.children[0] as HTMLElement)?.clientWidth + 14 || 1));
      setGal2Idx(Math.max(0, Math.min(idx, (product?.profileData?.mediaCarousel2?.length || 1) - 1)));
    };
    gal2Ref.current.addEventListener('scroll', handler, { passive: true });
    return () => gal2Ref.current?.removeEventListener('scroll', handler);
  }, [product]);

  useEffect(() => {
    if (!atrRef.current) return;
    const handler = () => {
      if (!atrRef.current) return;
      const idx = Math.round(atrRef.current.scrollLeft / ((atrRef.current.children[0] as HTMLElement)?.clientWidth + 14 || 1));
      setAtrIdx(Math.max(0, Math.min(idx, (product?.profileData?.atracoes?.length || 1) - 1)));
    };
    atrRef.current.addEventListener('scroll', handler, { passive: true });
    return () => atrRef.current?.removeEventListener('scroll', handler);
  }, [product]);

  useEffect(() => {
    if (!promoRef.current) return;
    const handler = () => {
      if (!promoRef.current) return;
      const idx = Math.round(promoRef.current.scrollLeft / ((promoRef.current.children[0] as HTMLElement)?.clientWidth + 14 || 1));
      setPromoIdx(Math.max(0, Math.min(idx, (product?.profileData?.promocoes?.length || 1) - 1)));
    };
    promoRef.current.addEventListener('scroll', handler, { passive: true });
    return () => promoRef.current?.removeEventListener('scroll', handler);
  }, [product]);

  useEffect(() => {
    if (!newsRef.current) return;
    const handler = () => {
      if (!newsRef.current) return;
      const idx = Math.round(newsRef.current.scrollLeft / ((newsRef.current.children[0] as HTMLElement)?.clientWidth + 14 || 1));
      setNewsIdx(Math.max(0, Math.min(idx, (product?.profileData?.noticias?.length || 1) - 1)));
    };
    newsRef.current.addEventListener('scroll', handler, { passive: true });
    return () => newsRef.current?.removeEventListener('scroll', handler);
  }, [product]);

  // Scroll reveal — SEMPRE chamado (Rules of Hooks). Só observa o DOM
  // quando o perfil público já está montado.
  useEffect(() => {
    if (loading || isPrivate || notFound || !product) return;
    if (previewMode) {
      // Na prévia tudo aparece de uma vez (sem esperar rolagem).
      const t = window.setTimeout(() => document.querySelectorAll('[data-pp-reveal]').forEach(n => n.classList.add('scroll-reveal-visible')), 50);
      return () => window.clearTimeout(t);
    }
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let io: IntersectionObserver | null = null;
    let cancelled = false;

    const run = () => {
      if (cancelled) return;
      const nodes = Array.from(document.querySelectorAll('[data-pp-reveal]'));
      if (!nodes.length) return;
      if (reduce) {
        nodes.forEach((n) => n.classList.add('scroll-reveal-visible'));
        return;
      }
      requestAnimationFrame(() => {
        if (nodes[0]) nodes[0].classList.add('scroll-reveal-visible');
      });
      io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('scroll-reveal-visible');
              io?.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.1, rootMargin: '0px 0px -6% 0px' }
      );
      nodes.forEach((n, i) => {
        n.classList.add('scroll-reveal-delay-' + ((i % 4) + 1));
        io?.observe(n);
      });
    };

    // Aguarda o paint dos blocos após o loading
    const t = window.setTimeout(run, 50);
    return () => {
      cancelled = true;
      window.clearTimeout(t);
      io?.disconnect();
    };
  }, [loading, isPrivate, notFound, product, product?.category, product?.profileData?.__sosMode, previewMode]);

  if (loading) return <LoadingScreen />;

  if (isPrivate) return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-6 relative overflow-hidden">
      <div className="absolute inset-0 opacity-30 pointer-events-none">
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-72 h-72 rounded-full bg-neon-600/15 blur-3xl" />
      </div>
      <div className="relative text-center max-w-sm scale-in">
        <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-white/10 to-white/[0.02] ring-1 ring-white/10 shadow-xl flex items-center justify-center mx-auto mb-6">
          <Lock className="h-9 w-9 text-zinc-500" />
        </div>
        <h1 className="text-xl font-bold text-white mb-2 tracking-tight">Perfil Privado</h1>
        <p className="text-zinc-500 text-sm leading-relaxed">Este perfil está configurado como privado e não pode ser acessado publicamente.</p>
        <Link to="/" className="group inline-flex items-center gap-2 mt-8 px-5 py-2.5 bg-white/5 rounded-full text-sm text-zinc-400 hover:text-white border border-white/8 hover:border-white/20 transition-all">
          <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" /> Voltar para o início
        </Link>
      </div>
    </div>
  );

  if (notFound || !product) return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-6 relative overflow-hidden">
      <div className="absolute inset-0 opacity-30 pointer-events-none">
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-72 h-72 rounded-full bg-neon-600/15 blur-3xl" />
      </div>
      <div className="relative text-center max-w-sm scale-in">
        <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-white/10 to-white/[0.02] ring-1 ring-white/10 shadow-xl flex items-center justify-center mx-auto mb-6">
          <Wifi className="h-9 w-9 text-zinc-500" />
        </div>
        <h1 className="text-xl font-bold text-white mb-2 tracking-tight">Perfil não encontrado</h1>
        <p className="text-zinc-500 text-sm">Verifique se o link está correto.</p>
        <Link to="/" className="group inline-flex items-center gap-2 mt-8 px-5 py-2.5 bg-white/5 rounded-full text-sm text-zinc-400 hover:text-white border border-white/8 hover:border-white/20 transition-all">
          <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" /> Voltar
        </Link>
      </div>
    </div>
  );

  // Link na bio grátis: página enxuta, sempre com a marca AirNext no rodapé.
  // Pro que já salvou no editor completo (__fullProfile) usa esta página completa; sem isso, mantém a página enxuta.
  const proFullProfile = isProBio(product) && (product.profileData as any)?.__fullProfile === true;
  if (isLinkBio(product) && !proFullProfile) {
    return (
      <>
        <Suspense fallback={<LoadingScreen />}><FreeBioPublic product={product} /></Suspense>
        {!previewMode && <Suspense fallback={null}><CookieConsent /></Suspense>}
      </>
    );
  }

  const d: any = product.profileData || {};
  const cat = product.category || 'PERSONAL';
  // Perfil pessoal no Pro libera todos os recursos do Business.
  const biz = cat === 'BUSINESS' || (cat === 'PERSONAL' && isProBio(product));
  // Fonte única de cores: marca + estilo (tema automático) derivam fundo/botões/apps; ajustes manuais têm prioridade.
  const resolvedColors = resolveProfileColors({ primary: d.__primaryColor, secondary: d.__secondaryColor, wallpaper: d.__wallpaper, buttonColor: d.__buttonColor, appsColor: d.__appsColor, palette: d.__palette });
  const wallpaperValue: string = resolvedColors.wallpaper;
  const isImageWallpaper = wallpaperValue.startsWith('http') || wallpaperValue.startsWith('data:');
  // Fundo personalizado (qualquer cor / degradê em hex) — só formatos estritos passam (sanitizeCssBackground).
  const customBg = isImageWallpaper ? null : sanitizeCssBackground(wallpaperValue);
  const bgClass = isImageWallpaper || customBg ? '' : (wallpaperValue || getDefaultBackground(cat));
  const isLightTheme = isLightBackground(wallpaperValue || getDefaultBackground(cat));
  const th = isLightTheme ? LIGHT_TH : DARK_TH;
  const bgStyle: { backgroundImage?: string; backgroundSize?: string; backgroundPosition?: string; backgroundRepeat?: string } = isImageWallpaper
    ? { backgroundImage: `url(${wallpaperValue})`, backgroundSize: 'cover', backgroundPosition: 'center', backgroundRepeat: 'no-repeat' }
    : {};
  const textColorOverride: string = d.__textColor || '';
  const nameColorValue: string = d.__nameColor || textColorOverride;
  const bioColorValue: string = d.__bioColor || textColorOverride;
  const mainTextColorValue: string = d.__mainTextColor || textColorOverride;
  const nameStyle = nameColorValue ? { color: nameColorValue } : undefined;
  const bioStyle = bioColorValue ? { color: bioColorValue } : undefined;
  // Cor dos títulos/labels de seção (ex.: "Telefone", "Redes & Contato"),
  // independente da cor dos valores preenchidos pelo usuário.
  const labelColor: string = d.__labelColor || '';
  const labelStyle = labelColor ? { color: labelColor } : undefined;
  const mainTextStyle = mainTextColorValue ? { color: mainTextColorValue } : undefined;
  const hidden: string[] = Array.isArray(d.__hiddenFields) ? d.__hiddenFields : [];
  // Nome do negócio, responsável e cargo são campos independentes: cada um tem sua
  // própria visibilidade e nenhum substitui o outro. No Business, a EMPRESA é o título.
  const isBizProfile = cat === 'BUSINESS';
  const showNome = !!d.nome && !hidden.includes('nome');
  const showEmpresa = !!d.nomeEmpresa && !hidden.includes('nomeEmpresa');
  const name: string = isBizProfile
    ? (showEmpresa ? d.nomeEmpresa : showNome ? d.nome : '')
    : (showNome ? d.nome : showEmpresa ? d.nomeEmpresa : '');
  const personLine: string = isBizProfile && showEmpresa && showNome ? d.nome : '';
  const cargo: string = d.cargo && !hidden.includes('cargo') ? d.cargo : '';
  const bio: string = (d.bio && !hidden.includes('bio') ? d.bio : '') || (d.descricao && !hidden.includes('descricao') ? d.descricao : '');
  const vis = (k: string): string => (d[k] && !hidden.includes(k) ? String(d[k]) : '');
  const borderRadius = d.__borderRadius ?? 20;
  const primaryColor = resolvedColors.primary;
  const secondaryColor = resolvedColors.secondary;
  const buttonStyle = d.__buttonStyle || 'rounded-2xl';
  const buttonColor: string = resolvedColors.buttonColor;
  // Texto/ícone dos botões: sempre legível sobre a cor escolhida (claro ou escuro conforme o botão).
  const buttonFg = readableText(normHexColor(buttonColor) || '#4DB5FF');
  // Cor da marca usada como TEXTO/ícone: ajustada para ter leitura sobre o fundo (nunca some em fundo da mesma cor).
  const accentText = ensureContrast(normHexColor(primaryColor) || '#4DB5FF', backgroundSamples(wallpaperValue || getDefaultBackground(cat)), 4.5);
  // Conteúdo (ícone/inicial/tag) sobre degradês da marca: branco quando as duas cores aguentam, senão escuro.
  const onBrand = (contrastRatio('#ffffff', normHexColor(primaryColor) || '#4DB5FF') >= 3 && contrastRatio('#ffffff', normHexColor(secondaryColor) || '#4DB5FF') >= 3) ? '#ffffff' : '#111827';
  const appsColor: string = resolvedColors.appsColor;
  const layout: ProfileLayout = d.__layout || 'center';
  const layoutClasses = getLayoutClasses(layout);
  const fontOption = getFontOption(d.__fontFamily);
  // Design avançado (Estúdio → Botões, Textos, Foto, Layout). Cada ajuste só vale se o cliente mexeu nele:
  // perfil sem `__design` renderiza exatamente como antes.
  const PD = readProDesign(d);
  const pdRaw: Record<string, any> = d[PRO_DESIGN_KEY] && typeof d[PRO_DESIGN_KEY] === 'object' ? d[PRO_DESIGN_KEY] : {};
  const typo = proTypography(PD);
  const pdFonts = proTouched(d, ['fontTitle', 'fontBody']);
  const pdScale = proTouched(d, ['textSize']);
  const pdWeight = proTouched(d, ['titleWeight']);
  const pdButtons = proTouched(d, ['btnFill', 'btnShadow', 'btnText', 'btnShadowColor', 'surfaceOpacity']);
  const pdUpperCargo = pdRaw.upperCargo === true;
  const pdShowPhoto = pdRaw.showPhoto !== false;
  const pdPhotoPx = proTouched(d, ['photoSize']) ? proPhotoPx(PD) : 0;
  const pdPhotoBorder = pdRaw.photoBorder !== false;
  const pdGap = proTouched(d, ['spacing']) ? proGap(PD) : 0;
  // Fundo das seções / alinhamento dos títulos / selo verificado (Estúdio → Seções). Sem ajuste do cliente, tudo igual ao de antes.
  const secBg = (autoLight: string, autoDark: string) => sectionBgCss(PD, isLightTheme, autoLight, autoDark);
  const headerBg = headerBgCss(PD);
  // Sem painel: o cartão do topo não pinta nada e o fundo do perfil aparece limpo (tema de cartão escolhido continua valendo).
  const panelOff = headerBg === 'transparent' && !d.__cardTheme;
  const headerBlur = headerBg === 'transparent' ? undefined : 'blur(24px)';
  const pdTitleAlign: TitleAlign | undefined = proTouched(d, ['titleAlign']) ? PD.titleAlign : undefined;
  const titleStyle: CSSProperties | undefined = pdTitleAlign ? { ...(labelStyle || {}), textAlign: pdTitleAlign } : labelStyle;
  // Título com ícone ao lado (linha flex): o alinhamento vai no justify-content da linha.
  const titleRowStyle: CSSProperties | undefined = pdTitleAlign ? { justifyContent: TITLE_JUSTIFY[pdTitleAlign] } : undefined;
  const verifiedIconOnly = PD.verifiedStyle === 'icon' && proTouched(d, ['verifiedStyle']);
  const verifiedAtName = verifiedIconOnly && PD.verifiedPos === 'name';
  const verifiedFooter = PD.verifiedFooter && proTouched(d, ['verifiedFooter']);
  if (pdFonts) { [PD.fontTitle, PD.fontBody].filter(Boolean).forEach(f => { void loadGoogleFont(f); }); }
  // Aba Shop: automática quando o perfil tem loja (catálogo, vitrine, promoções ou link de catálogo).
  // O cliente pode desligar em Estúdio → Shop; só `on: false` desliga.
  const shopEnabled = !(d.__abas && typeof d.__abas === 'object' && d.__abas.on === false);
  const designBtnTheme = { buttonBg: normHexColor(buttonColor) || '#4DB5FF', buttonText: buttonFg, text: isLightTheme ? '#18181b' : '#ffffff', border: isLightTheme ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.16)', light: isLightTheme, pageBg: normHexColor(wallpaperValue || '') || undefined };
  const linkStyle = d.__linkStyle || 'grid';
  // Selo: SÓ a coluna protegida products.verified (concedida por um admin). profile_data.__verified é ignorado.
  const verified = product.verified === true;
  const sosMode = d.__sosMode || false;
  const carouselItems = product.mediaCarousel || [];
  const cardOpacity = d.__opacity ?? 90;
  const blurAmount = d.__blurAmount ?? 0;

  const studio = parseStudio(d.__iconStudio);
  const allVisibleSocials = sortByStudioOrder(
    SOCIAL_KEYS.filter(s => d[s] && !hidden.includes(s) && s !== 'site' && s !== 'email' && s !== 'telefone'),
    studio?.ordem,
  );
  // Spotify / YouTube com link de álbum, playlist ou vídeo viram banner com player (em vez de só o ícone).
  // Vale para todas as categorias. Link de canal (@canal) continua como ícone.
  const embedSocials = allVisibleSocials.filter(s => (s === 'spotify' || s === 'youtube') && !!getEmbed(getSocialUrl(s, d[s])));
  const visibleSocials = allVisibleSocials.filter(s => !embedSocials.includes(s));
  const tileSize = studio?.tamanho || 'md';

  const customBr = `${borderRadius}px`;
  const cardAlpha = isLightTheme ? `rgba(255,255,255,${cardOpacity / 100 * 0.9})` : `rgba(255,255,255,${cardOpacity / 100 * 0.06})`;

  const trackClick = (action: string) => {
    // Fire-and-forget: não bloqueia a navegação do visitante.
    recordVisit(product.id, 'link', action).catch(() => {});
  };

  // Campos dedicados do "Salvar Contato", preenchidos no editor (Perfil.tsx).
  // Se o dono do perfil não configurar nada, cai de volta nos campos padrão
  // do perfil (nome, telefone, email etc.) para manter compatibilidade.
  const vcard = d.__vcard || {};

  // Confete comemorativo ao salvar o contato — leve, sem dependências novas
  // (evita instalar qualquer biblioteca externa). Usa a paleta oficial
  // AirNext + verde de sucesso, e se remove sozinho do DOM.
  const fireConfetti = () => {
    const colors = ['#4DB5FF', '#4DB5FF', '#7CC8FF', '#22C55E', '#FF8A1F', '#FFFFFF'];
    const container = document.createElement('div');
    container.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9999;overflow:hidden;';
    document.body.appendChild(container);
    const total = 70;
    for (let i = 0; i < total; i++) {
      const piece = document.createElement('span');
      const color = colors[Math.floor(Math.random() * colors.length)];
      const left = Math.random() * 100;
      const size = 6 + Math.random() * 6;
      const duration = 2.2 + Math.random() * 1.4;
      const delay = Math.random() * 0.35;
      const rotate = Math.random() * 360;
      const drift = Math.round((Math.random() - 0.5) * 220);
      const isCircle = Math.random() > 0.5;
      piece.style.cssText = `position:absolute;top:-10px;left:${left}%;width:${size}px;height:${size * (isCircle ? 1 : 0.4)}px;background:${color};opacity:0.95;border-radius:${isCircle ? '50%' : '2px'};transform:rotate(${rotate}deg);animation:ppConfettiFall ${duration}s ease-in ${delay}s forwards;--pp-drift:${drift}px;`;
      container.appendChild(piece);
    }
    window.setTimeout(() => container.remove(), 4200);
  };

  // Começa a preparar a foto do contato assim que o perfil carrega (idempotente, sem estado).
  if (d.foto) void prefetchVcardPhoto(d.foto);

  const saveContact = async () => {
    trackClick('save_contact');
    if (isInApp) { setInAppHelp(true); return; }
    const photoB64 = d.foto ? await prefetchVcardPhoto(d.foto) : null;
    const vName = vcard.nome || (showNome ? d.nome : '') || name;
    const vOrg = vcard.empresa || (showEmpresa ? d.nomeEmpresa : '');
    const vTitle = vcard.cargo || cargo;
    const vTel = vcard.telefone || vis('telefone') || vis('whatsapp');
    const vTel2 = vcard.telefone2 || '';
    const vEmail = vcard.email || vis('email');
    const vSite = vcard.site || vis('site');
    const vEndereco = vcard.endereco || vis('endereco');
    const vObs = vcard.observacoes || '';

    const lines = [
      'BEGIN:VCARD',
      'VERSION:3.0',
      `N:${vName}`,
      `FN:${vName}`,
      vTel && `TEL;TYPE=CELL:${vTel}`,
      vTel2 && `TEL;TYPE=WORK,VOICE:${vTel2}`,
      vEmail && `EMAIL:${vEmail}`,
      vSite && `URL:${vSite}`,
      vOrg && `ORG:${vOrg}`,
      vTitle && `TITLE:${vTitle}`,
      vEndereco && `ADR;TYPE=WORK:;;${vEndereco};;;;`,
      vObs && `NOTE:${vObs}`,
      // Foto de perfil dentro do contato (JPEG base64). Se não foi possível baixar, usa o link como alternativa.
      photoB64
        ? `PHOTO;ENCODING=b;TYPE=JPEG:${photoB64}`
        : d.foto && /^https?:\/\//i.test(d.foto) && `PHOTO;VALUE=uri:${d.foto}`,
      'END:VCARD',
    ].filter(Boolean) as string[];

    const v = lines.map(foldVcardLine).join('\r\n') + '\r\n';
    const blob = new Blob([v], { type: 'text/vcard;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${vName || name || 'contato'}.vcf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 10000);
    toast.show('Contato baixado!', 'success');
    fireConfetti();
  };

  // Banner configurável (Business). Sem __banner o resultado é o de sempre: foto 3:1.
  const banner = parseBanner(biz ? d.__banner : undefined);
  const hasCover = hasBanner(banner, d.capa);
  // Formato da foto + layout do topo (padrões = comportamento antigo). `hero` sem foto cai para `cover`.
  const avatarShape = normAvatarShape(d.__avatarShape);
  const headerStyleRaw = normHeaderStyle(d.__headerStyle);
  // No layout "Capa" a imagem grande é a capa enviada (ou a foto, se não houver capa).
  const heroImage: string | undefined = d.capa || d.foto;
  // Logo no lugar da foto (perfil completo): com o logo ligado, o layout "Capa" (imagem grande) cai para o Banner.
  const logoAvatar = readActiveLogo(d);
  const logoFree = !!logoAvatar && !logoAvatar.frame; // logo solto, sem moldura
  const headerStyle = headerStyleRaw === 'hero' && (!heroImage || logoAvatar) ? 'cover' : headerStyleRaw;
  const isHero = headerStyle === 'hero';
  const showCover = headerStyle === 'cover' && hasCover;
  const topMedia = isHero || showCover;
  // Selo verificado só com o ícone: no canto da foto/logo (padrão) ou ao lado do nome. Sem foto/logo, cai ao lado do nome;
  // sem nome, aparece sozinho. `verified` continua vindo SÓ de products.verified.
  const avatarVisible = !isHero && ((logoFree && !!logoAvatar) || pdShowPhoto);
  const badgeOnPhoto = verified && verifiedIconOnly && !verifiedAtName && avatarVisible;
  const badgeAtName = verified && verifiedIconOnly && !badgeOnPhoto && !!name;
  const badgeAlone = verified && verifiedIconOnly && !badgeOnPhoto && !badgeAtName;
  const verifiedPill = verified && !verifiedIconOnly;
  // Capa some em degradê para o fundo do cartão (sem linha de corte entre a capa e a seção de baixo).
  const coverFade: CSSProperties = coverFadeStyle;
  // Capa livre (altura, posição e mistura em degradê com o fundo): só vale se o dono mexeu; do contrário, como sempre foi.
  const pdCover = showCover && proTouched(d, ['coverH', 'coverTop', 'coverFocus', 'coverBlend', 'coverTopBlend']) && coverIsCustom(PD);
  const avatarBr = avatarRadius(avatarShape, customBr);

  const depoimentosList = Array.isArray(d.depoimentos) ? d.depoimentos : [];
  const defaultBlockOrder = ['midia', 'petStats', 'businessStats', 'atracoes', 'promocoes', 'social', 'linksLivres', 'contato', 'mapa', 'vitrine', 'maisInfo', 'segmentoInfo', 'sobreEmpresa', 'catalogo', 'catalogoPro', 'agendamento', 'avaliacaoGoogle', 'noticias', 'depoimentos', 'contatoForm', 'wifi', 'horarios', 'pagamento', 'apoioTEA', 'pix'];
  // Ramo do Business (perfis antigos não têm __segment e seguem o visual padrão).
  const segment = biz ? getSegment(d.__segment) : undefined;
  const segmentPreset = getSegmentPreset(segment);
  // "Ocultar categoria": o ramo continua salvo (e adapta a ordem dos blocos), mas o selo some da página.
  const segmentName = d.__hideSegment ? '' : (getSegmentDisplayName(segment, d.__segmentOutro) || (typeof d.__categoriaPerfil === 'string' ? d.__categoriaPerfil.slice(0, 40) : ''));
  const SegmentIcon = segment?.icon;
  // Ordem salva pelo dono vence sempre; sem ordem própria, usa a sugerida para o ramo.
  const blockOrder: string[] = Array.isArray(d.__blockOrder) && d.__blockOrder.length ? d.__blockOrder : suggestBlockOrder(segment, defaultBlockOrder);
  const hiddenBlockIds: string[] = Array.isArray(d.__hiddenBlocks) ? d.__hiddenBlocks : [];

  // Fotos: slide de ponta a ponta (sem margens), colado nas bordas do cartão. Só move quando o cliente arrasta.
  const mediaBlock = carouselItems.length > 0 ? (
    <div className="relative" style={{ backgroundColor: secBg('rgba(255,255,255,0.65)', 'rgba(0,0,0,0.2)') }}>
      {biz && (
        <p className={`text-[10px] font-bold uppercase tracking-widest ${th.muted} px-5 pt-5 pb-3`} style={titleStyle}>Fotos &amp; Produtos</p>
      )}
      <SnapCarousel items={carouselItems} onOpen={setLightboxIndex} />
    </div>
  ) : null;

  // Superfície "vidro" (estilo Apple): o fundo vem do CSS (.pp-glass); só sobrescreve se o dono escolheu cor de apps.
  const glassOverride = appsColor ? { backgroundColor: `${appsColor}26` } : undefined;
  const tileGradient = `linear-gradient(145deg, ${primaryColor}, ${secondaryColor})`;

  const socialBlock = visibleSocials.length > 0 ? (
    <div className="px-5 py-5" style={{ backgroundColor: secBg('rgba(255,255,255,0.6)', 'rgba(0,0,0,0.12)') }}>
      <p className={`text-[10px] font-bold uppercase tracking-widest ${th.muted} mb-4`} style={titleStyle}>Redes &amp; Contato</p>
      {(() => {
        // Telas antigas (sem Estúdio de Ícones) mantêm o visual de antes; as novas redes usam o mesmo tile.
        const tileFor = (s: string) => {
          const own = studio?.redes?.[s];
          if (!studio && !own) {
            return EXTRA_NETWORKS.some(n => n.id === s)
              ? <StudioTile netKey={s} look={resolveLook(null)} primary={primaryColor} secondary={secondaryColor} light={isLightTheme} size="md" boxPx={40} iconPx={20} />
              : <span className="pp-tile pp-tile-soft" data-light={isLightTheme}><BrandIcon name={s === 'whatsappTutor' ? 'whatsapp' : s} className="w-5 h-5" /></span>;
          }
          return <StudioTile netKey={s} look={resolveLook(studio, own)} primary={primaryColor} secondary={secondaryColor} light={isLightTheme} size={tileSize} />;
        };
        const nameOf = (s: string) => studio?.redes?.[s]?.rotulo?.trim() || SOCIAL_LABELS[s] || s;
        const linkProps = (s: string) => ({
          href: getSocialUrl(s, d[s]),
          target: /^(tel:|mailto:|sms:)/.test(getSocialUrl(s, d[s])) ? undefined : '_blank',
          rel: 'noopener noreferrer',
          onClick: () => trackClick(s),
          'aria-label': nameOf(s),
          'data-light': isLightTheme,
        });

        const extraModel = biz ? activeSocialModel(studio, linkStyle) : null;
        if (studio && extraModel) {
          return (
            <SocialModels
              model={extraModel}
              items={visibleSocials.map(s => ({ key: s, name: nameOf(s), link: linkProps(s) }))}
              studio={studio} primary={primaryColor} secondary={secondaryColor} light={isLightTheme}
              radius={customBr} surface={glassOverride}
            />
          );
        }
        const gap = studio?.espaco ? SPACING_PX[studio.espaco] : undefined;

        // Só ícones: sem moldura e sem texto.
        if (studio && !studio.mostrarNomes && linkStyle === 'grid') {
          return (
            <div className="flex flex-wrap justify-center gap-3.5" style={gap ? { gap: gap + 4 } : undefined}>
              {visibleSocials.map(s => (
                <a key={s} {...linkProps(s)} className="pp-press inline-flex">{tileFor(s)}</a>
              ))}
            </div>
          );
        }
        if (linkStyle === 'grid') {
          return (
            <div className="grid gap-2.5" style={{ gridTemplateColumns: `repeat(${studio?.colunas || 4}, minmax(0, 1fr))`, gap }}>
              {visibleSocials.map(s => (
                <a
                  key={s}
                  {...linkProps(s)}
                  className="pp-glass pp-social-chip pp-press flex flex-col items-center justify-center gap-2 px-1 py-3.5"
                  style={{ ...glassOverride, borderRadius: customBr }}
                >
                  {tileFor(s)}
                  <span className={`text-[10px] font-semibold ${th.muted} truncate max-w-full px-1`}>{nameOf(s)}</span>
                </a>
              ))}
            </div>
          );
        }
        return (
          <div className="flex flex-col gap-2.5" style={{ gap }}>
            {visibleSocials.map(s => (
              <a
                key={s}
                {...linkProps(s)}
                className="pp-glass pp-social-chip pp-press flex items-center gap-3.5 px-3.5 min-h-[56px] py-2.5"
                style={{ ...glassOverride, borderRadius: customBr }}
              >
                {tileFor(s)}
                <span className={`text-[15px] font-semibold ${th.text} flex-1 min-w-0 truncate`}>{nameOf(s)}</span>
                <ChevronRight className={`h-4 w-4 shrink-0 opacity-50 ${th.muted}`} aria-hidden />
              </a>
            ))}
          </div>
        );
      })()}
    </div>
  ) : null;

  const freeLinks = FREE_LINK_CATEGORIES.includes(cat) ? visibleFreeLinksPro(d.linksLivres) : [];
  const blocoLinks = (lista: typeof freeLinks, titulo: boolean) => lista.length > 0 ? (
    <div className={titulo ? 'px-5 py-5' : 'px-5 py-1.5'} style={{ backgroundColor: secBg('rgba(255,255,255,0.55)', 'rgba(0,0,0,0.11)') }}>
      {titulo && <p className={`text-[10px] font-bold uppercase tracking-widest ${th.muted} mb-4`} style={titleStyle}>Links</p>}
      <div className={pdGap ? 'flex flex-col' : 'space-y-2.5'} style={pdGap ? { gap: pdGap } : undefined}>
        {lista.map(l => {
          // Link de música/vídeo reconhecido vira banner com player (YouTube, Spotify, Apple Music, SoundCloud, Deezer, Vimeo).
          const em = getEmbed(l.href);
          if (em) {
            return <div key={l.id} className={fxClass(l.efeito)}><MediaBanner embed={em} title={l.titulo} href={l.href} radius="24px" fontSize={n => `${n}px`} onInteract={() => trackClick(`link_livre:${l.titulo.slice(0, 40)}`)} /></div>;
          }
          const fb = featuredButtonStyle(l.look, buttonColor);
          const hasLook = !!studio || !!l.look;
          // Personalização individual do link (aba “Links e Apps”): alinhamento, cores e imagem no lugar do ícone.
          const lAlign = l.align === 'center' || l.align === 'right' ? l.align : 'left';
          const lText = safeHex(l.corTitulo);
          const lBg = safeHex(l.corFundo);
          const lImg = safeLinkImg(l.imagem);
          return (
            <div key={l.id} className={fxClass(l.efeito)}>
            <a
              href={l.href}
              target={l.href.startsWith('http') ? '_blank' : undefined}
              rel="noopener noreferrer"
              onClick={() => trackClick(`link_livre:${l.titulo.slice(0, 40)}`)}
              data-light={isLightTheme}
              className={`${l.destaque ? 'pp-cta pp-btn-shine' : 'pp-glass pp-social-chip pp-press'} w-full flex items-center gap-3.5 px-3.5 min-h-[56px] py-2.5`}
              style={{
                ...(pdButtons
                  ? { ...proButtonStyle(PD, designBtnTheme, customBr, { solidOnly: false }), fontFamily: typo.bodyFont }
                  : l.destaque
                  ? { background: fb.background, color: fb.color, borderRadius: customBr, ['--pp-cta-glow' as any]: fb.glow }
                  : { ...glassOverride, borderRadius: customBr }),
                ...(lBg ? { background: lBg, backgroundImage: 'none' } : null),
                ...(lText ? { color: lText } : null),
              }}
            >
              {lImg ? (
                <img src={lImg} alt="" aria-hidden className="h-10 w-10 shrink-0 rounded-xl object-cover" loading="lazy" decoding="async" />
              ) : hasLook ? (
                <StudioTile
                  look={resolveLook(studio, l.look)}
                  primary={primaryColor}
                  secondary={secondaryColor}
                  light={isLightTheme}
                  size={studio?.tamanho || 'md'}
                  boxPx={40}
                  iconPx={20}
                  legacyEmoji={l.icone}
                />
              ) : (
                <span className={`pp-tile ${l.destaque ? 'pp-tile-onbrand' : 'pp-tile-soft'}`} data-light={isLightTheme} aria-hidden>
                  {l.icone?.trim()
                    ? <span className="text-lg leading-none">{l.icone.trim().slice(0, 4)}</span>
                    : <Link2 className={`h-[18px] w-[18px] ${l.destaque ? 'text-white' : th.muted}`} />}
                </span>
              )}
              <span
                className={`text-[15px] font-semibold flex-1 min-w-0 truncate ${l.destaque ? '' : th.text}`}
                style={{
                  ...(pdButtons ? { color: 'inherit', fontSize: pdScale ? `${15 * typo.scale}px` : undefined } : l.destaque ? { color: fb.color } : null),
                  ...(lText ? { color: lText } : null),
                  textAlign: lAlign,
                }}
              >{l.titulo}</span>
              <ChevronRight className={`h-4 w-4 shrink-0 ${l.destaque ? '' : `opacity-50 ${th.muted}`}`} style={l.destaque ? { color: fb.color, opacity: 0.8 } : undefined} aria-hidden />
            </a>
            </div>
          );
        })}
      </div>
    </div>
  ) : null;

  // Linha de informação (telefone, e-mail, site, endereço) — vidro + ícone em "tile" degradê.
  const renderInfoRow = (o: { href: string; icon: any; label: string; value: string; external?: boolean; onClick?: () => void }) => {
    const Icon = o.icon;
    return (
      <a
        href={o.href}
        {...(o.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
        onClick={o.onClick}
        data-light={isLightTheme}
        className="pp-glass pp-row-hover pp-press flex items-center gap-3.5 px-3.5 min-h-[60px] py-2.5"
        style={{ ...glassOverride, borderRadius: customBr }}
      >
        <span className="pp-tile" style={{ background: tileGradient }}>
          <Icon className="h-[18px] w-[18px] text-white" />
        </span>
        <span className="flex-1 min-w-0">
          <span className={`block text-[10px] font-semibold uppercase tracking-wider ${th.muted}`} style={labelStyle}>{o.label}</span>
          <span className={`block text-[15px] font-semibold ${th.text} truncate`} style={mainTextStyle}>{o.value}</span>
        </span>
        <ChevronRight className={`h-4 w-4 shrink-0 opacity-50 ${th.muted}`} aria-hidden />
      </a>
    );
  };

  const contatoIcons = [
    vis('telefone') && { k: 'telefone', net: 'ligar', icon: '', label: 'Ligar', href: `tel:${d.telefone}`, ext: false, track: 'phone' },
    vis('email') && { k: 'email', net: 'emailRede', icon: '', label: 'E-mail', href: `mailto:${d.email}`, ext: false, track: 'email' },
    vis('site') && { k: 'site', net: undefined, icon: 'lucide:Globe', label: 'Site', href: getSocialUrl('site', d.site), ext: true, track: 'site' },
  ].filter(Boolean) as { k: string; net?: string; icon: string; label: string; href: string; ext: boolean; track: string }[];

  const contatoBlock = studio?.contatoIcones && contatoIcons.length > 0 ? (
    <div className="px-5 py-5" style={{ backgroundColor: secBg('rgba(255,255,255,0.5)', 'rgba(0,0,0,0.1)') }}>
      <p className={`text-[10px] font-bold uppercase tracking-widest ${th.muted} mb-4`} style={titleStyle}>Informações</p>
      <div className="flex flex-wrap justify-center gap-4">
        {contatoIcons.map(c => (
          <a
            key={c.k}
            href={c.href}
            {...(c.ext ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            onClick={() => c.track && trackClick(c.track)}
            aria-label={c.label}
            className="pp-press flex flex-col items-center gap-1.5"
          >
            <StudioTile
              netKey={c.net}
              look={resolveLook(studio, studio.redes[c.net || c.k] ? { ...studio.redes[c.net || c.k] } : c.icon ? { icone: c.icon } : undefined)}
              primary={primaryColor}
              secondary={secondaryColor}
              light={isLightTheme}
              size={studio.tamanho}
            />
            {studio.mostrarNomes && <span className={`text-[10px] font-semibold ${th.muted}`}>{c.label}</span>}
          </a>
        ))}
      </div>
    </div>
  ) : (vis('telefone') || vis('email') || vis('site')) ? (
    <div className="px-5 py-5 space-y-2.5" style={{ backgroundColor: secBg('rgba(255,255,255,0.5)', 'rgba(0,0,0,0.1)') }}>
      <p className={`text-[10px] font-bold uppercase tracking-widest ${th.muted} mb-4`} style={titleStyle}>Informações</p>
      {vis('telefone') && renderInfoRow({ href: `tel:${d.telefone}`, icon: Phone, label: 'Telefone', value: d.telefone, onClick: () => trackClick('phone') })}
      {vis('email') && renderInfoRow({ href: `mailto:${d.email}`, icon: Mail, label: 'E-mail', value: d.email, onClick: () => trackClick('email') })}
      {vis('site') && renderInfoRow({ href: getSocialUrl('site', d.site), icon: Globe, label: 'Website', value: d.site, external: true, onClick: () => trackClick('site') })}
    </div>
  ) : null;

  // Chaves promovidas para o grid de "Resumo Rápido" do perfil PET — ficam
  // de fora da lista detalhada de "Mais Informações" para não duplicar.
  const petStatKeys = ['idade', 'peso', 'raca', 'sexo', 'cor', 'microchip'];
  const petStatLabels: Record<string, string> = {
    idade: 'Idade', peso: 'Peso', raca: 'Raça', sexo: 'Sexo', cor: 'Pelagem', microchip: 'Microchip',
  };
  const petStatIcons: Record<string, any> = {
    idade: Cake, peso: Weight, raca: PawPrint, sexo: Info, cor: Palette, microchip: Fingerprint,
  };

  const maisInfoBlock = (() => {
    const infoFieldsByCategory: Record<string, { key: string; label: string }[]> = {
      PET: [
        { key: 'raca', label: 'Raça' },
        { key: 'idade', label: 'Idade' },
        { key: 'peso', label: 'Peso' },
        { key: 'sexo', label: 'Sexo' },
        { key: 'cor', label: 'Cor / Pelagem' },
        { key: 'microchip', label: 'Microchip' },
        { key: 'enderecoTutor', label: 'Bairro de Referência' },
        { key: 'tipoSanguineo', label: 'Tipo Sanguíneo' },
        { key: 'alergias', label: 'Alergias' },
        { key: 'medicamentos', label: 'Medicamentos' },
        { key: 'vacinas', label: 'Vacinas' },
        { key: 'veterinario', label: 'Veterinário' },
        { key: 'clinica', label: 'Clínica Veterinária' },
        { key: 'planoSaude', label: 'Plano de Saúde' },
        { key: 'observacoes', label: 'Observações' },
      ],
      KIDS: [
        { key: 'escola', label: 'Escola' },
        { key: 'tipoSanguineo', label: 'Tipo Sanguíneo' },
        { key: 'alergias', label: 'Alergias' },
        { key: 'medicamentos', label: 'Medicamentos' },
        { key: 'medicoResponsavel', label: 'Médico Responsável' },
        { key: 'planoSaude', label: 'Plano de Saúde' },
        { key: 'observacoes', label: 'Observações' },
      ],
      SENIOR: [
        { key: 'tipoSanguineo', label: 'Tipo Sanguíneo' },
        { key: 'alergias', label: 'Alergias' },
        { key: 'medicacoes', label: 'Medicações' },
        { key: 'medicoResponsavel', label: 'Médico Responsável' },
        { key: 'planoSaude', label: 'Plano de Saúde' },
        { key: 'contatoEmergencia1', label: 'Contato Emergência 1' },
        { key: 'telefoneEmerg1', label: 'Tel. Emergência 1' },
        { key: 'contatoEmergencia2', label: 'Contato Emergência 2' },
        { key: 'telefoneEmerg2', label: 'Tel. Emergência 2' },
        { key: 'observacoes', label: 'Observações' },
      ],
      TEA: [
        { key: 'cid', label: 'CID / Laudo' },
        { key: 'tipoSanguineo', label: 'Tipo Sanguíneo' },
        { key: 'alergias', label: 'Alergias' },
        { key: 'medicamentos', label: 'Medicamentos' },
        { key: 'comorbidades', label: 'Condições Associadas' },
        { key: 'terapias', label: 'Terapias em Acompanhamento' },
        { key: 'preferenciaComunicacao', label: 'Comunicação Preferida' },
        { key: 'medicoResponsavel', label: 'Médico / Terapeuta' },
        { key: 'planoSaude', label: 'Plano de Saúde' },
        { key: 'contatoEmergencia', label: 'Contato de Emergência' },
        { key: 'telefoneEmergencia', label: 'Tel. Emergência' },
        { key: 'observacoes', label: 'Observações' },
      ],
      BUSINESS: [],
    };
    const fields = (infoFieldsByCategory[cat] || []).filter(
      f => d[f.key] && !hidden.includes(f.key) && !(cat === 'PET' && petStatKeys.includes(f.key))
    );
    if (fields.length === 0) return null;

    const isBento = cat === 'KIDS' || cat === 'TEA' || cat === 'SENIOR';
    // Campos longos ocupam largura total no grid
    const wideKeys = new Set(['observacoes', 'alergias', 'medicamentos', 'medicacoes', 'comorbidades', 'terapias', 'preferenciaComunicacao']);

    return (
      <div className="px-5 py-6" style={{ backgroundColor: secBg('rgba(255,255,255,0.5)', 'rgba(0,0,0,0.1)') }}>
        <p className={`text-[10px] font-bold uppercase tracking-widest ${th.muted} mb-4`} style={titleStyle}>
          {cat === 'KIDS' ? 'Sobre a criança' : cat === 'TEA' ? 'Informações essenciais' : cat === 'SENIOR' ? 'Cuidados e saúde' : 'Mais Informações'}
        </p>
        {isBento ? (
          <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
            {fields.map((f, idx) => {
              const FIcon = getFieldIcon(f.key);
              const wide = wideKeys.has(f.key) || (fields.length % 2 === 1 && idx === fields.length - 1);
              return (
                <div
                  key={f.key}
                  className={`group relative overflow-hidden transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg ${wide ? 'col-span-2' : ''}`}
                  style={{
                    backgroundColor: isLightTheme ? 'rgba(255,255,255,0.72)' : 'rgba(255,255,255,0.06)',
                    borderRadius: typeof customBr === 'number' ? customBr + 4 : customBr,
                    border: isLightTheme ? '1px solid rgba(0,0,0,0.05)' : '1px solid rgba(255,255,255,0.08)',
                    padding: wide ? '1.1rem 1.15rem' : '1rem 0.9rem',
                  }}
                >
                  <div className="absolute -right-4 -top-4 h-16 w-16 rounded-full opacity-30 blur-2xl pointer-events-none"
                    style={{ background: primaryColor }} />
                  <div className={`flex ${wide ? 'items-start gap-3.5' : 'flex-col gap-3'}`}>
                    <div
                      className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-105"
                      style={{ backgroundColor: `${primaryColor}22` }}
                    >
                      <FIcon className="h-4.5 w-4.5" style={{ color: accentText }} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className={`text-[10px] font-bold uppercase tracking-wider ${th.muted} mb-1`} style={labelStyle}>{f.label}</p>
                      <p className={`text-sm font-semibold ${th.text} leading-snug`} style={mainTextStyle}>{d[f.key]}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="space-y-2">
            {fields.map(f => {
              const FIcon = getFieldIcon(f.key);
              return (
                <div
                  key={f.key}
                  className="group flex items-center gap-4 px-4 py-3.5 transition-all duration-300 hover:shadow-md"
                  style={{ backgroundColor: isLightTheme ? 'rgba(0,0,0,0.04)' : 'rgba(255,255,255,0.06)', borderRadius: customBr }}
                >
                  <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-110" style={{ backgroundColor: `${primaryColor}20` }}>
                    <FIcon className="h-4 w-4" style={{ color: accentText }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`text-[10px] font-bold uppercase tracking-wider ${th.muted}`} style={labelStyle}>{f.label}</p>
                    <p className={`text-sm font-semibold ${th.text}`} style={mainTextStyle}>{d[f.key]}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  })();

  // Grid de "Resumo Rápido" — cards tipo cubo com ícone, label e valor,
  // seguidos de um CTA direto para contatar o tutor. Só aparece no PET e
  // só quando houver ao menos um dos campos promovidos preenchido.
  const petStatsBlock = (() => {
    if (cat !== 'PET') return null;
    const stats = petStatKeys.filter(k => d[k] && !hidden.includes(k));
    const tutorWa = (d.whatsappTutor || d.whatsapp || d.telefone || '').replace(/\D/g, '');
    const healthBits = [
      d.alergias && { label: 'Alergias', value: d.alergias, icon: AlertTriangle },
      d.medicamentos && { label: 'Medicamentos', value: d.medicamentos, icon: Pill },
      d.vacinas && { label: 'Vacinas', value: d.vacinas, icon: Syringe },
      d.veterinario && { label: 'Veterinário', value: d.veterinario, icon: Stethoscope },
    ].filter(Boolean) as { label: string; value: string; icon: any }[];
    if (stats.length === 0 && !tutorWa && healthBits.length === 0) return null;
    return (
      <div className="px-5 py-6 space-y-4" style={{ backgroundColor: secBg('rgba(255,255,255,0.5)', 'rgba(0,0,0,0.1)') }}>
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className={`text-[10px] font-bold uppercase tracking-widest ${th.muted}`} style={labelStyle}>Resumo do pet</p>
            <p className={`text-sm font-semibold ${th.text} mt-0.5`}>Identificação rápida</p>
          </div>
          {d.tutor && (
            <span className={`text-[11px] font-medium ${th.muted} truncate max-w-[40%]`}>Tutor: {d.tutor}</span>
          )}
        </div>

        {stats.length > 0 && (
          <div className={`grid gap-2.5 ${stats.length <= 2 ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-3'}`}>
            {stats.map(k => {
              const Icon = petStatIcons[k];
              return (
                <div
                  key={k}
                  className="group relative overflow-hidden flex flex-col gap-2.5 p-4 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg"
                  style={{
                    borderRadius: typeof customBr === 'number' ? customBr + 4 : customBr,
                    background: isLightTheme
                      ? `linear-gradient(160deg, ${primaryColor}12, rgba(255,255,255,0.8))`
                      : `linear-gradient(160deg, ${primaryColor}20, rgba(0,0,0,0.25))`,
                    border: isLightTheme ? '1px solid rgba(0,0,0,0.05)' : '1px solid rgba(255,255,255,0.08)',
                  }}
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-sm"
                      style={{ background: `linear-gradient(135deg, ${primaryColor}, ${secondaryColor})` }}
                    >
                      <Icon className="h-4 w-4" style={{ color: onBrand }} />
                    </div>
                    <p className={`text-[10px] font-bold uppercase tracking-wide ${th.muted}`} style={labelStyle}>{petStatLabels[k]}</p>
                  </div>
                  <p className={`text-[15px] font-black ${th.text} leading-snug`} style={mainTextStyle}>{d[k]}</p>
                </div>
              );
            })}
          </div>
        )}

        {healthBits.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {healthBits.map((h) => {
              const Icon = h.icon;
              return (
                <div
                  key={h.label}
                  className="flex items-start gap-3 p-3.5"
                  style={{
                    borderRadius: typeof customBr === 'number' ? customBr + 2 : 16,
                    backgroundColor: isLightTheme ? 'rgba(255,255,255,0.7)' : 'rgba(255,255,255,0.05)',
                    border: isLightTheme ? '1px solid rgba(0,0,0,0.05)' : '1px solid rgba(255,255,255,0.07)',
                  }}
                >
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ backgroundColor: `${primaryColor}20` }}>
                    <Icon className="h-4 w-4" style={{ color: accentText }} />
                  </div>
                  <div className="min-w-0">
                    <p className={`text-[10px] font-bold uppercase tracking-wide ${th.muted}`}>{h.label}</p>
                    <p className={`text-sm font-semibold ${th.text} mt-0.5 leading-snug`}>{h.value}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {tutorWa && (
          <a
            href={`https://wa.me/${tutorWa}`}
            onClick={() => trackClick('pet_contact_tutor')}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full flex items-center justify-center gap-2 py-3.5 font-bold text-sm shadow-lg transition-all duration-200 hover:brightness-110 active:scale-[0.98]"
            style={pdButtons ? { ...proButtonStyle(PD, designBtnTheme, customBr), fontFamily: typo.bodyFont } : { borderRadius: customBr, background: buttonColor, color: buttonFg }}
          >
            <MessageCircle className="h-4 w-4" /> Encontrei este pet — falar com o tutor
          </a>
        )}
      </div>
    );
  })();

  // "Destaques" do negócio — anos de mercado (calculado a partir da Data de
  // Fundação), clientes atendidos e especialidade, se o dono preencheu.
  const businessStatsBlock = (() => {
    if (!biz) return null;
    const yearMatch = String(d.dataFundacao || '').match(/(19|20)\d{2}/);
    const anos = yearMatch ? new Date().getFullYear() - parseInt(yearMatch[0], 10) : null;
    const stats: { label: string; value: string; icon: any }[] = [];
    if (anos !== null && anos >= 0 && anos < 150) {
      stats.push({
        label: anos === 0 ? 'No mercado' : anos === 1 ? 'Ano de mercado' : 'Anos de mercado',
        value: anos === 0 ? 'Novo' : `${anos}+`,
        icon: CalendarClock,
      });
    }
    if (vis('numeroClientes')) stats.push({ label: 'Clientes atendidos', value: d.numeroClientes, icon: UserPlus });
    if (vis('especialidade')) stats.push({ label: 'Especialidade', value: d.especialidade, icon: Star });
    if (stats.length === 0) return null;
    return (
      <div className="px-5 py-5" style={{ backgroundColor: secBg('rgba(255,255,255,0.5)', 'rgba(0,0,0,0.1)') }}>
        <p className={`text-[10px] font-bold uppercase tracking-widest ${th.muted} mb-3`} style={titleStyle}>Destaques</p>
        <div className={`grid gap-3 ${stats.length === 1 ? 'grid-cols-1' : stats.length === 2 ? 'grid-cols-2' : 'grid-cols-3'}`}>
          {stats.map((s, i) => (
            <div
              key={i}
              className="group flex flex-col items-center text-center gap-2 py-5 px-3 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
              style={{
                borderRadius: customBr,
                background: isLightTheme
                  ? `linear-gradient(155deg, ${primaryColor}14, ${secondaryColor}0c)`
                  : `linear-gradient(155deg, ${primaryColor}22, ${secondaryColor}14)`,
                border: `1px solid ${primaryColor}28`,
              }}
            >
              <div
                className="w-10 h-10 rounded-2xl flex items-center justify-center transition-transform duration-300 group-hover:scale-110 shadow-md"
                style={{ background: `linear-gradient(135deg, ${primaryColor}, ${secondaryColor})` }}
              >
                <s.icon className="h-5 w-5" style={{ color: onBrand }} />
              </div>
              <p className={`text-[10px] font-bold uppercase tracking-wide ${th.muted}`} style={labelStyle}>{s.label}</p>
              <p className={`text-base font-black ${th.text} leading-tight`} style={mainTextStyle}>{s.value}</p>
            </div>
          ))}
        </div>
      </div>
    );
  })();

  // "Fale com a Empresa" — formulário de contato/feedback do cliente. Sem
  // depender de nenhum backend novo: monta um `mailto:` com os dados
  // preenchidos e abre o app de e-mail do próprio visitante, endereçado ao
  // e-mail que o dono do perfil configurou em "E-mail para Receber Contatos
  // de Clientes" (ou o E-mail Comercial, se aquele não estiver preenchido).
  const contatoFormBlock = (() => {
    if (!biz) return null;
    const receiverEmail = d.emailContato || d.email;
    if (!receiverEmail) return null;
    const fieldCls = `w-full px-4 py-3 text-sm ${th.text} placeholder:opacity-40 outline-none transition-all duration-200 focus:ring-2 focus:ring-offset-0`;
    const fieldStyle = {
      borderRadius: customBr,
      backgroundColor: isLightTheme ? 'rgba(0,0,0,0.04)' : 'rgba(255,255,255,0.06)',
      ['--tw-ring-color' as any]: `${primaryColor}66`,
    };
    const handleSubmit = (e: any) => {
      e.preventDefault();
      trackClick('contact_form_submit');
      const subject = encodeURIComponent(`Contato via perfil — ${name}`);
      const body = encodeURIComponent(`Nome: ${contactName}\nE-mail para retorno: ${contactEmail}\n\nMensagem:\n${contactMessage}`);
      window.location.href = `mailto:${receiverEmail}?subject=${subject}&body=${body}`;
      setContactSent(true);
    };
    return (
      <div className="px-5 py-6" style={{ backgroundColor: secBg('rgba(255,255,255,0.5)', 'rgba(0,0,0,0.1)') }}>
        <p className={`text-[10px] font-bold uppercase tracking-widest ${th.muted} mb-1`} style={titleStyle}>Fale com a Empresa</p>
        <p className={`text-xs ${th.muted} mb-4`}>Mande uma mensagem ou feedback direto por e-mail.</p>
        <form onSubmit={handleSubmit} className="space-y-3">
          <input type="text" required placeholder="Seu nome" value={contactName} onChange={e => setContactName(e.target.value)} className={fieldCls} style={fieldStyle} />
          <input type="email" required placeholder="Seu e-mail para retorno" value={contactEmail} onChange={e => setContactEmail(e.target.value)} className={fieldCls} style={fieldStyle} />
          <textarea required placeholder="Sua mensagem ou feedback..." rows={4} value={contactMessage} onChange={e => setContactMessage(e.target.value)} className={`${fieldCls} resize-none`} style={fieldStyle} />
          <button
            type="submit"
            className="w-full flex items-center justify-center gap-2 py-3.5 font-bold text-sm shadow-lg transition-all duration-200 hover:brightness-110 active:scale-[0.98]"
            style={pdButtons ? { ...proButtonStyle(PD, designBtnTheme, customBr), fontFamily: typo.bodyFont } : { borderRadius: customBr, background: buttonColor, color: buttonFg }}
          >
            <Mail className="h-4 w-4" /> Enviar mensagem
          </button>
          {contactSent && (
            <p className="text-xs text-emerald-500 font-semibold text-center pt-1">✓ Seu app de e-mail abriu com a mensagem pronta — é só confirmar o envio.</p>
          )}
        </form>
      </div>
    );
  })();

  const galeria2 = Array.isArray(d.mediaCarousel2) ? d.mediaCarousel2.filter((m: any) => m?.url) : [];
  const vitrineItems = Array.isArray(d.mediaVitrine) ? d.mediaVitrine.filter((m: any) => m?.url) : [];
  const sobreEmpresaBlock = (biz && (vis('descricao') || vis('dataFundacao') || (!hidden.includes('servicos') && parseServicos(d.servicos).length > 0) || galeria2.length > 0)) ? (
    <div className="px-5 py-6" style={{ backgroundColor: secBg('rgba(255,255,255,0.5)', 'rgba(0,0,0,0.1)') }}>
      <div
        className="relative overflow-hidden px-6 py-7 group/car2"
        style={{
          borderRadius: customBr,
          background: isLightTheme
            ? `linear-gradient(155deg, ${primaryColor}12, ${secondaryColor}0f)`
            : `linear-gradient(155deg, ${primaryColor}20, ${secondaryColor}16)`,
          border: `1px solid ${primaryColor}26`,
        }}
      >
        {/* Blobs de gradiente com as cores da marca (primária/secundária) */}
        <div
          className="absolute -top-10 -right-10 w-36 h-36 rounded-full blur-3xl opacity-30"
          style={{ background: `linear-gradient(135deg, ${primaryColor}, ${secondaryColor})` }}
        />
        <div
          className="absolute -bottom-14 -left-10 w-40 h-40 rounded-full blur-3xl opacity-25"
          style={{ background: `linear-gradient(135deg, ${secondaryColor}, ${primaryColor})` }}
        />
        <div className="relative">
          <div className="flex items-center gap-2 mb-5">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{ background: `linear-gradient(135deg, ${primaryColor}33, ${secondaryColor}22)` }}
            >
              <ShoppingBag className="h-4.5 w-4.5" style={{ color: accentText }} />
            </div>
            <div>
              <p className={`text-[10px] font-bold uppercase tracking-widest ${th.muted}`} style={labelStyle}>Sobre a Empresa</p>
              {vis('dataFundacao') && <p className="text-[11px] font-semibold" style={{ color: accentText }}>Desde {d.dataFundacao}</p>}
            </div>
          </div>
          {vis('descricao') && (
            <div className="relative pl-4" style={{ borderLeft: `2px solid ${primaryColor}40` }}>
              <Quote className="absolute -left-[9px] -top-1 h-4 w-4 rotate-180" style={{ color: accentText }} />
              <p className={`text-[15px] ${th.text} leading-[1.75] tracking-[0.005em] whitespace-pre-line`} style={mainTextStyle}>
                {d.descricao}
              </p>
            </div>
          )}

          {!hidden.includes('servicos') && parseServicos(d.servicos).length > 0 && (
            <div className="mt-6">
              <p className={`text-[10px] font-bold uppercase tracking-widest ${th.muted} mb-2.5`} style={titleStyle}>O que fazemos</p>
              <div className="flex flex-wrap gap-2">
                {parseServicos(d.servicos).map((sv) => (
                  <span
                    key={sv}
                    className="px-3.5 py-1.5 rounded-full text-[13px] font-semibold"
                    style={{ background: `${primaryColor}1f`, color: accentText, border: `1px solid ${primaryColor}33` }}
                  >
                    {sv}
                  </span>
                ))}
              </div>
            </div>
          )}

          {galeria2.length > 0 && (
            <div className="relative -mx-6 mt-7">
              <SnapCarousel items={galeria2} onOpen={setLightbox2Index} />
            </div>
          )}
        </div>
      </div>
    </div>
  ) : null;

  // Galeria em destaque: cartões grandes, em bloco próprio (pode ser movido/oculto em Organizar).
  const vitrineBlock = vitrineItems.length > 0 ? (
    <div className={`py-6 ${th.text}`} style={{ backgroundColor: secBg('rgba(255,255,255,0.5)', 'rgba(0,0,0,0.1)') }}>
      <h2 className="px-5 pb-4 text-[22px] font-bold leading-tight tracking-tight" style={mainTextStyle}>{(d.__vitrineTitulo || '').trim() || 'Galeria'}</h2>
      <SnapCarousel variant="large" items={vitrineItems} radius={customBr} onOpen={setLightbox3Index} />
    </div>
  ) : null;

  const catBtn = pdButtons ? proButtonStyle(PD, designBtnTheme, customBr) : null;
  const catFg = (catBtn?.color as string | undefined) || buttonFg;
  const catalogoBlock = (biz && d.catalogo && !hidden.includes('catalogo')) ? (
    <div className="px-5 py-5" style={{ backgroundColor: secBg('rgba(255,255,255,0.5)', 'rgba(0,0,0,0.1)') }}>
      <a
        href={d.catalogo.startsWith('http') ? d.catalogo : `https://${d.catalogo}`}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => trackClick('catalogo')}
        className={`w-full flex items-center gap-4 px-4 py-4 transition-all active:scale-[0.98] hover:opacity-90 ${buttonStyle}`}
        style={catBtn ? { ...catBtn, fontFamily: typo.bodyFont } : { backgroundColor: buttonColor, borderRadius: customBr }}
      >
        <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ backgroundColor: `${catFg}22` }}>
          <ShoppingBag className="h-4 w-4" style={{ color: catFg }} />
        </div>
        <div className="flex-1 text-left">
          <p className="text-sm font-bold" style={{ color: catFg }}>{String(d.__catalogoBotao || '').trim().slice(0, 40) || segmentPreset.catalogTitle}</p>
          <p className="text-[11px]" style={{ color: catFg, opacity: 0.7 }}>{segmentPreset.catalogSubtitle}</p>
        </div>
        <ExternalLink className="h-4 w-4 shrink-0" style={{ color: catFg, opacity: 0.8 }} />
      </a>
    </div>
  ) : null;

  const avaliacaoGoogleBlock = (biz && d.googleReview && !hidden.includes('googleReview')) ? (
    <div className="px-5 py-5" style={{ backgroundColor: secBg('rgba(255,255,255,0.5)', 'rgba(0,0,0,0.1)') }}>
      <a
        href={d.googleReview.startsWith('http') ? d.googleReview : `https://${d.googleReview}`}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => trackClick('googleReview')}
        className="w-full flex items-center gap-4 px-4 py-4 transition-all active:scale-[0.98] hover:shadow-md bg-white border border-zinc-200 shadow-sm"
        style={{ borderRadius: customBr }}
      >
        <div className="w-9 h-9 rounded-full bg-white shadow flex items-center justify-center shrink-0 ring-1 ring-black/5">
          <BrandIcon name="google" className="w-5 h-5" />
        </div>
        <div className="flex-1 text-left">
          <p className="text-sm font-bold text-zinc-800">Avalie-nos no Google</p>
          <div className="flex items-center gap-1 mt-0.5">
            <div className="flex gap-0.5">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} className="h-3 w-3 fill-[#FBBC05] text-[#FBBC05]" />
              ))}
            </div>
            <span className="text-[11px] text-zinc-500">Sua opinião é muito importante</span>
          </div>
        </div>
        <ExternalLink className="h-4 w-4 text-zinc-400 shrink-0" />
      </a>
    </div>
  ) : null;

  const depoimentosBlock = (biz && depoimentosList.length > 0 && !hidden.includes('depoimentos')) ? (
    <div className="py-5 relative group/dep" style={{ backgroundColor: secBg('rgba(255,255,255,0.5)', 'rgba(0,0,0,0.1)') }}>
      <p className={`text-[10px] font-bold uppercase tracking-widest ${th.muted} mb-4 px-5 md:px-8 lg:px-10`} style={titleStyle}>O que dizem de nós</p>
      <div ref={depRef} className="flex gap-3.5 overflow-x-auto snap-x snap-mandatory hide-scrollbar px-5 md:px-8 lg:px-10 pb-1">
        {depoimentosList.map((t: any) => (
          <div
            key={t.id}
            className="shrink-0 snap-center w-[84%] sm:w-80 px-5 py-5 relative flex flex-col"
            style={{ backgroundColor: isLightTheme ? 'rgba(0,0,0,0.04)' : 'rgba(255,255,255,0.06)', borderRadius: customBr }}
          >
            <Quote className="h-6 w-6 mb-2 opacity-20 shrink-0" style={{ color: accentText }} />
            {!!t.estrelas && (
              <div className="flex gap-0.5 mb-2">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className={`h-3.5 w-3.5 ${i < t.estrelas ? 'fill-orange-400 text-orange-400' : 'text-zinc-600'}`} />
                ))}
              </div>
            )}
            <p className={`text-sm ${th.text} leading-relaxed italic flex-1 line-clamp-6`} style={mainTextStyle}>&ldquo;{t.texto}&rdquo;</p>
            <div className="flex items-center gap-2.5 mt-4 pt-3 border-t" style={{ borderColor: isLightTheme ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.08)' }}>
              <div
                className="w-9 h-9 rounded-full overflow-hidden flex items-center justify-center text-xs font-bold shrink-0"
                style={{ background: `linear-gradient(135deg, ${primaryColor}, ${secondaryColor})`, color: onBrand }}
              >
                {t.foto
                  ? <img src={t.foto} alt={t.nome || ''} className="w-full h-full object-cover" loading="lazy" />
                  : (t.nome?.[0]?.toUpperCase() || '?')}
              </div>
              <p className={`text-xs font-bold ${th.muted} truncate`}>
                {t.nome}{t.cargo ? <span className="font-normal"> · {t.cargo}</span> : null}
              </p>
            </div>
          </div>
        ))}
      </div>

      {depoimentosList.length > 1 && (
        <>
          <button
            onClick={() => { const el = depRef.current; if (!el) return; el.scrollBy({ left: -(el.children[0] as HTMLElement)?.clientWidth - 14, behavior: 'smooth' }); }}
            className="hidden sm:flex absolute left-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/40 hover:bg-black/60 backdrop-blur items-center justify-center text-white opacity-0 group-hover/dep:opacity-100 transition-opacity z-10"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            onClick={() => { const el = depRef.current; if (!el) return; el.scrollBy({ left: (el.children[0] as HTMLElement)?.clientWidth + 14, behavior: 'smooth' }); }}
            className="hidden sm:flex absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/40 hover:bg-black/60 backdrop-blur items-center justify-center text-white opacity-0 group-hover/dep:opacity-100 transition-opacity z-10"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <div className="flex justify-center gap-1.5 mt-3">
            {depoimentosList.map((_: any, i: number) => (
              <div
                key={i}
                className="h-1.5 rounded-full transition-all duration-300"
                style={{ width: i === depIdx ? 20 : 6, backgroundColor: i === depIdx ? primaryColor : (isLightTheme ? 'rgba(0,0,0,0.15)' : 'rgba(255,255,255,0.2)') }}
              />
            ))}
          </div>
        </>
      )}
    </div>
  ) : null;

  const pixKeyType = (key: string) => {
    if (!key) return '';
    const info = detectPixKey(key);
    return info.valid ? info.label : 'Chave Pix';
  };
  // QR no padrão "Pix copia e cola" (o app do banco lê direto). Se a chave não for
  // reconhecida, cai no comportamento antigo (QR com a chave pura).
  const sectionBg = secBg('rgba(255,255,255,0.5)', 'rgba(0,0,0,0.1)');

  // Até dois cartões Pix (o 2º é opcional). O 1º aceita QR enviado do banco; o 2º usa o QR automático da chave.
  const pixEntries = [
    { id: 'a', key: String(d.chavePix || ''), city: String(d.__pixCity || ''), qrImg: String(d.__pixQrImage || ''), title: String(d.__pixLabel || '').trim().slice(0, 28) },
    { id: 'b', key: String(d.chavePix2 || ''), city: String(d.__pixCity2 || ''), qrImg: '', title: String(d.__pixLabel2 || '').trim().slice(0, 28) },
  ].filter(e => e.key || e.qrImg);
  const pixCards = pixEntries.map(e => {
    // QR no padrão "Pix copia e cola" (o app do banco lê direto). Se a chave não for reconhecida, cai no QR com a chave pura.
    const payload = e.key ? buildPixPayload(e.key, d.nomeEmpresa || d.nome || '', e.city) : null;
    const info = e.key ? detectPixKey(e.key) : null;
    const qr = e.qrImg
      ? <img src={e.qrImg} alt="QR Code Pix" className="h-52 w-52 max-w-full rounded-lg object-contain" />
      : <Suspense fallback={<div className="h-52 w-52 max-w-full" />}><QRCodeSVG value={payload || e.key} size={208} fgColor="#0a0a0a" aria-label="QR Code da chave Pix" /></Suspense>;
    return (
      <PixLinkCard
        key={e.id}
        title={e.title}
        light={isLightTheme}
        radius={customBr}
        keyType={e.key ? pixKeyType(e.key) : ''}
        keyText={e.key ? (info?.valid ? info.formatted : e.key) : ''}
        hasKey={!!e.key}
        qr={qr}
        hasCopyPaste={!!payload}
        onCopyKey={() => { navigator.clipboard.writeText(info?.valid ? info.normalized : e.key); toast.show('Chave copiada!', 'success'); }}
        onCopyPaste={() => { navigator.clipboard.writeText(payload as string); toast.show('Pix copia e cola copiado!', 'success'); }}
      />
    );
  });
  const pixBlock = (pixCards.length > 0 && !hidden.includes('chavePix')) ? (
    <div className="px-4 py-6 sm:px-6" style={{ backgroundColor: sectionBg }}>
      <p className={`text-[10px] font-bold uppercase tracking-widest ${th.muted} mb-3 px-1`} style={titleStyle}>Pagamento</p>
      <div className="space-y-4">{pixCards}</div>
    </div>
  ) : null;

  const wifiSecurityMode = d.__wifiSecurity === 'WEP' || d.__wifiSecurity === 'nopass' ? d.__wifiSecurity : 'WPA';
  // Bloco Wi-Fi: cartão plano em cor sólida (escolhida no estúdio), lista agrupada e botões no padrão iOS.
  const wifiColor = normalizeWifiColor(d.__wifiColor);
  const wifiFg = readableOn(wifiColor);
  const wifiHasPass = !!d.__wifiPassword && wifiSecurityMode !== 'nopass';
  const wifiSecLabel = wifiSecurityMode === 'nopass' ? 'Aberta' : wifiSecurityMode === 'WEP' ? 'WEP' : 'WPA/WPA2';
  const wifiBlock = (biz && !hidden.includes('wifi') && (d.__wifiSsid || d.__wifiQrImage)) ? (
    <div className="px-4 py-6 sm:px-6" style={{ backgroundColor: sectionBg }}>
      <p className={`text-[10px] font-bold uppercase tracking-widest ${th.muted} mb-3 px-1`} style={titleStyle}>Wi-Fi</p>
      <WifiLinkCard
        light={isLightTheme}
        radius={customBr}
        accent={wifiColor}
        accentText={wifiFg}
        ssid={d.__wifiSsid || 'Internet do local'}
        password={wifiHasPass ? d.__wifiPassword : undefined}
        securityLabel={wifiSecLabel}
        qr={d.__wifiQrImage
          ? <img src={d.__wifiQrImage} alt="QR Code Wi-Fi" className="h-52 w-52 max-w-full rounded-lg object-contain" />
          : <Suspense fallback={<div className="h-52 w-52 max-w-full" />}><QRCodeSVG value={buildWifiPayload(d.__wifiSsid || '', d.__wifiPassword || '', wifiSecurityMode, !!d.__wifiHidden)} size={208} fgColor="#000000" aria-label="QR Code para conectar ao Wi-Fi" /></Suspense>}
        onCopyPassword={() => { navigator.clipboard.writeText(d.__wifiPassword); toast.show('Senha copiada!', 'success'); }}
      />
    </div>
  ) : null;

  const PAYMENT_METHOD_ICONS: Record<string, string> = {
    pix: '⚡',
    dinheiro: '💵',
    debito: '💳',
    credito: '💳',
    vr_va: '🍽️',
    boleto: '🧾',
    transferencia: '🏦',
  };

  const horariosArr = Array.isArray(d.__horarios) && d.__horarios.length === 7 ? d.__horarios : null;
  const horariosAlwaysOpen = !!d.__horariosAlwaysOpen;
  const horariosDisplayMode: 'tabela' | 'descricao' = d.__horariosDisplayMode === 'descricao' ? 'descricao' : 'tabela';
  const horariosDescricao: string = d.__horariosDescricao || '';
  const openStatus = computeOpenStatus(horariosArr || undefined, horariosAlwaysOpen);
  const todayIdx = new Date().getDay();

  const horariosBlock = (biz && !hidden.includes('horarios') && (horariosArr || horariosAlwaysOpen || horariosDescricao)) ? (
    <div className="px-5 py-5" style={{ backgroundColor: secBg('rgba(255,255,255,0.5)', 'rgba(0,0,0,0.1)') }}>
      <p className={`text-[10px] font-bold uppercase tracking-widest ${th.muted} mb-3`} style={titleStyle}>Horário de Funcionamento</p>
      <button
        onClick={() => setShowHorarios(v => !v)}
        className="w-full flex items-center gap-4 px-4 py-4 transition-all active:scale-[0.98] hover:opacity-90"
        style={{ backgroundColor: isLightTheme ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.07)', borderRadius: customBr }}
      >
        <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ backgroundColor: `${primaryColor}20` }}>
          <Clock className="h-4.5 w-4.5" style={{ color: accentText }} />
        </div>
        <div className="flex-1 text-left min-w-0">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2 shrink-0">
              <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${openStatus?.open ? 'bg-emerald-400' : 'bg-red-400'}`} />
              <span className={`relative inline-flex rounded-full h-2 w-2 ${openStatus?.open ? 'bg-emerald-500' : 'bg-red-500'}`} />
            </span>
            <p className={`text-sm font-bold ${openStatus?.open ? 'text-emerald-400' : 'text-red-400'}`}>
              {horariosAlwaysOpen ? 'Sempre aberto' : (openStatus?.open ? 'Aberto agora' : 'Fechado agora')}
            </p>
          </div>
          <p className={`text-[11px] ${th.muted} mt-0.5`}>
            {showHorarios ? 'Fechar' : (horariosAlwaysOpen ? 'Atendemos 24h, todos os dias' : (horariosDisplayMode === 'descricao' ? 'Ver detalhes' : 'Ver horários da semana'))}
          </p>
        </div>
        <ChevronRight className={`h-4 w-4 ${th.muted} transition-transform shrink-0 ${showHorarios ? 'rotate-90' : ''}`} />
      </button>

      {showHorarios && (
        <div
          className="mt-3 p-3 rounded-2xl space-y-1 animate-in fade-in slide-in-from-top-1 duration-300"
          style={{ backgroundColor: isLightTheme ? 'rgba(0,0,0,0.04)' : 'rgba(255,255,255,0.06)', borderRadius: customBr }}
        >
          {horariosAlwaysOpen ? (
            <p className={`text-xs font-semibold px-3.5 py-2.5 ${th.text}`}>
              {horariosDescricao || 'Atendimento 24 horas, todos os dias da semana.'}
            </p>
          ) : horariosDisplayMode === 'descricao' ? (
            <p className={`text-xs font-semibold px-3.5 py-2.5 ${th.text} whitespace-pre-line`}>
              {horariosDescricao || 'Horários não informados.'}
            </p>
          ) : horariosArr ? (
            horariosArr.map((h: any) => {
              const isToday = h.day === todayIdx;
              return (
                <div
                  key={h.day}
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-colors"
                  style={isToday ? { backgroundColor: `${primaryColor}18` } : undefined}
                >
                  <span className={`text-xs font-bold ${isToday ? th.text : th.muted}`}>
                    {DAY_LABELS_FULL[h.day]}{isToday && <span style={{ color: accentText }}> · hoje</span>}
                  </span>
                  <span className={`text-xs font-semibold ${h.closed ? 'text-red-400' : th.text}`}>
                    {h.closed ? 'Fechado' : `${h.open} – ${h.close}`}
                  </span>
                </div>
              );
            })
          ) : null}
        </div>
      )}
    </div>
  ) : null;

  const paymentMethodsArr: string[] = Array.isArray(d.__formasPagamento) ? d.__formasPagamento : [];
  const pagamentoBlock = (biz && !hidden.includes('pagamento') && paymentMethodsArr.length > 0) ? (
    <div className="px-5 py-5" style={{ backgroundColor: secBg('rgba(255,255,255,0.5)', 'rgba(0,0,0,0.1)') }}>
      <p className={`text-[10px] font-bold uppercase tracking-widest ${th.muted} mb-3`} style={titleStyle}>Formas de Pagamento</p>
      <div className="flex flex-wrap gap-2">
        {paymentMethodsArr.map((m: string) => (
          <div
            key={m}
            className="flex items-center gap-2 px-3.5 py-2 rounded-full transition-transform hover:scale-[1.04] active:scale-95"
            style={{ backgroundColor: isLightTheme ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.07)' }}
          >
            <span className="text-sm leading-none">{PAYMENT_METHOD_ICONS[m] || '💳'}</span>
            <span className={`text-xs font-bold ${th.text}`}>{PAYMENT_METHOD_LABELS[m] || m}</span>
          </div>
        ))}
      </div>
    </div>
  ) : null;

  // "Destaques do Negócio" — cartões grandes, clicáveis, estilo app premium,
  // para atrações/diferenciais que o dono quiser dar mais peso visual.
  const atracoesList: any[] = Array.isArray(d.atracoes) ? d.atracoes.filter((a: any) => a?.titulo) : [];
  const atracoesBlock = (biz && atracoesList.length > 0 && !hidden.includes('atracoes')) ? (
    <div className="py-5 relative group/atr" style={{ backgroundColor: secBg('rgba(255,255,255,0.5)', 'rgba(0,0,0,0.1)') }}>
      <div className="flex items-center gap-2 mb-4 px-5 md:px-8 lg:px-10" style={titleRowStyle}>
        <Flame className="h-4 w-4" style={{ color: accentText }} />
        <p className={`text-[10px] font-bold uppercase tracking-widest ${th.muted}`} style={titleStyle}>{segmentPreset.highlightsTitle}</p>
      </div>
      <div ref={atrRef} className="flex gap-4 overflow-x-auto snap-x snap-mandatory hide-scrollbar px-5 md:px-8 lg:px-10 pb-1">
        {atracoesList.map((a: any) => {
          const Wrapper: any = a.link ? 'a' : 'div';
          const wrapperProps: any = a.link
            ? { href: a.link.startsWith('http') ? a.link : `https://${a.link}`, target: '_blank', rel: 'noopener noreferrer', onClick: () => trackClick('atracao_click') }
            : {};
          return (
            <Wrapper
              key={a.id}
              {...wrapperProps}
              className="group/card shrink-0 snap-center w-[78%] sm:w-64 md:w-72 lg:w-80 relative overflow-hidden aspect-[4/5] block shadow-xl active:scale-[0.98] transition-transform"
              style={{ borderRadius: customBr }}
            >
              {a.imagem ? (
                <img src={a.imagem} alt={a.titulo} className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 ease-out group-hover/card:scale-110" />
              ) : (
                <div className="absolute inset-0" style={{ background: `linear-gradient(155deg, ${primaryColor}, ${secondaryColor})` }} />
              )}
              <div className="absolute inset-0" style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.88) 0%, rgba(0,0,0,0.25) 55%, transparent 100%)' }} />
              {a.tag && (
                <span
                  className="absolute top-4 left-4 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wide shadow-lg"
                  style={{ background: `linear-gradient(135deg, ${primaryColor}, ${secondaryColor})`, color: onBrand }}
                >
                  {a.tag}
                </span>
              )}
              {a.link && (
                <div className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/15 backdrop-blur flex items-center justify-center">
                  <ArrowUpRight className="h-4 w-4 text-white" />
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 p-5">
                <p className="text-white text-lg font-black leading-tight drop-shadow-sm">{a.titulo}</p>
                {a.subtitulo && <p className="text-white/80 text-xs font-medium mt-1.5 leading-snug line-clamp-2">{a.subtitulo}</p>}
              </div>
            </Wrapper>
          );
        })}
      </div>
      {atracoesList.length > 1 && (
        <>
          <button
            onClick={() => { const el = atrRef.current; if (!el) return; el.scrollBy({ left: -(el.children[0] as HTMLElement)?.clientWidth - 16, behavior: 'smooth' }); }}
            className="hidden sm:flex absolute left-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/40 hover:bg-black/60 backdrop-blur items-center justify-center text-white opacity-0 group-hover/atr:opacity-100 transition-opacity z-10"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            onClick={() => { const el = atrRef.current; if (!el) return; el.scrollBy({ left: (el.children[0] as HTMLElement)?.clientWidth + 16, behavior: 'smooth' }); }}
            className="hidden sm:flex absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/40 hover:bg-black/60 backdrop-blur items-center justify-center text-white opacity-0 group-hover/atr:opacity-100 transition-opacity z-10"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <div className="flex justify-center gap-1.5 mt-3">
            {atracoesList.map((_: any, i: number) => (
              <div key={i} className="h-1.5 rounded-full transition-all duration-300" style={{ width: i === atrIdx ? 20 : 6, backgroundColor: i === atrIdx ? primaryColor : (isLightTheme ? 'rgba(0,0,0,0.15)' : 'rgba(255,255,255,0.2)') }} />
            ))}
          </div>
        </>
      )}
    </div>
  ) : null;

  // "Promoções" — ofertas com preço De/Por e validade, cartões grandes e
  // clicáveis, para dar senso de urgência/conversão.
  const promocoesList: any[] = Array.isArray(d.promocoes) ? d.promocoes.filter((p: any) => p?.titulo) : [];
  const promocoesBlock = (biz && promocoesList.length > 0 && !hidden.includes('promocoes')) ? (
    <div className="py-5 relative group/promo" style={{ backgroundColor: secBg('rgba(255,255,255,0.5)', 'rgba(0,0,0,0.1)') }}>
      <div className="flex items-center gap-2 mb-4 px-5 md:px-8 lg:px-10" style={titleRowStyle}>
        <Megaphone className="h-4 w-4" style={{ color: accentText }} />
        <p className={`text-[10px] font-bold uppercase tracking-widest ${th.muted}`} style={titleStyle}>{segmentPreset.promotionsTitle}</p>
      </div>
      <div ref={promoRef} className="flex gap-4 overflow-x-auto snap-x snap-mandatory hide-scrollbar px-5 md:px-8 lg:px-10 pb-1">
        {promocoesList.map((p: any) => (
          <a
            key={p.id}
            href={p.link ? (p.link.startsWith('http') ? p.link : `https://${p.link}`) : undefined}
            target={p.link ? '_blank' : undefined}
            rel={p.link ? 'noopener noreferrer' : undefined}
            onClick={() => p.link && trackClick('promocao_click')}
            className={`group/card shrink-0 snap-center w-[85%] sm:w-80 md:w-96 lg:w-[420px] relative overflow-hidden flex flex-col shadow-xl active:scale-[0.98] transition-transform ${p.link ? 'cursor-pointer' : 'cursor-default'}`}
            style={{ borderRadius: customBr, background: isLightTheme ? 'rgba(0,0,0,0.04)' : 'rgba(255,255,255,0.06)', border: `1px solid ${primaryColor}28` }}
          >
            {p.imagem && (
              <div className="relative w-full aspect-[16/9] overflow-hidden">
                <img src={p.imagem} alt={p.titulo} className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 ease-out group-hover/card:scale-110" />
                <div className="absolute inset-0" style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.55) 0%, transparent 45%)' }} />
                {p.tag && (
                  <span className="absolute top-3 left-3 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wide text-white shadow-lg" style={{ background: `linear-gradient(135deg, ${primaryColor}, ${secondaryColor})` }}>
                    {p.tag}
                  </span>
                )}
              </div>
            )}
            <div className="p-5 flex-1 flex flex-col">
              <p className={`text-base font-black ${th.text} leading-tight`} style={mainTextStyle}>{p.titulo}</p>
              {p.descricao && <p className={`text-xs ${th.muted} mt-1.5 leading-snug line-clamp-2 flex-1`}>{p.descricao}</p>}
              {(p.precoDe || p.precoPor) && (
                <div className="flex items-baseline gap-2 mt-3">
                  {p.precoDe && <span className={`text-xs ${th.muted} line-through`}>{p.precoDe}</span>}
                  {p.precoPor && <span className="text-xl font-black" style={{ color: accentText }}>{p.precoPor}</span>}
                </div>
              )}
              <div className="flex items-center justify-between mt-4 pt-3 border-t" style={{ borderColor: isLightTheme ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.08)' }}>
                {p.validade ? (
                  <span className={`text-[11px] font-semibold ${th.muted}`}>Válido até {p.validade}</span>
                ) : <span />}
                {p.link && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold" style={{ color: accentText }}>
                    Aproveitar <ArrowUpRight className="h-3.5 w-3.5" />
                  </span>
                )}
              </div>
            </div>
          </a>
        ))}
      </div>
      {promocoesList.length > 1 && (
        <>
          <button
            onClick={() => { const el = promoRef.current; if (!el) return; el.scrollBy({ left: -(el.children[0] as HTMLElement)?.clientWidth - 16, behavior: 'smooth' }); }}
            className="hidden sm:flex absolute left-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/40 hover:bg-black/60 backdrop-blur items-center justify-center text-white opacity-0 group-hover/promo:opacity-100 transition-opacity z-10"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            onClick={() => { const el = promoRef.current; if (!el) return; el.scrollBy({ left: (el.children[0] as HTMLElement)?.clientWidth + 16, behavior: 'smooth' }); }}
            className="hidden sm:flex absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/40 hover:bg-black/60 backdrop-blur items-center justify-center text-white opacity-0 group-hover/promo:opacity-100 transition-opacity z-10"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <div className="flex justify-center gap-1.5 mt-3">
            {promocoesList.map((_: any, i: number) => (
              <div key={i} className="h-1.5 rounded-full transition-all duration-300" style={{ width: i === promoIdx ? 20 : 6, backgroundColor: i === promoIdx ? primaryColor : (isLightTheme ? 'rgba(0,0,0,0.15)' : 'rgba(255,255,255,0.2)') }} />
            ))}
          </div>
        </>
      )}
    </div>
  ) : null;

  // "Notícias da Empresa" — novidades/atualizações em formato de cartões
  // clicáveis, com data e resumo.
  const noticiasList: any[] = Array.isArray(d.noticias) ? d.noticias.filter((n: any) => n?.titulo) : [];
  const noticiasBlock = (biz && noticiasList.length > 0 && !hidden.includes('noticias')) ? (
    <div className="py-5 relative group/news" style={{ backgroundColor: secBg('rgba(255,255,255,0.5)', 'rgba(0,0,0,0.1)') }}>
      <div className="flex items-center gap-2 mb-4 px-5 md:px-8 lg:px-10" style={titleRowStyle}>
        <Newspaper className="h-4 w-4" style={{ color: accentText }} />
        <p className={`text-[10px] font-bold uppercase tracking-widest ${th.muted}`} style={titleStyle}>Novidades</p>
      </div>
      <div ref={newsRef} className="flex gap-4 overflow-x-auto snap-x snap-mandatory hide-scrollbar px-5 md:px-8 lg:px-10 pb-1">
        {noticiasList.map((n: any) => {
          const Wrapper: any = n.link ? 'a' : 'div';
          const wrapperProps: any = n.link
            ? { href: n.link.startsWith('http') ? n.link : `https://${n.link}`, target: '_blank', rel: 'noopener noreferrer', onClick: () => trackClick('noticia_click') }
            : {};
          return (
            <Wrapper
              key={n.id}
              {...wrapperProps}
              className="group/card shrink-0 snap-center w-[76%] sm:w-60 md:w-64 lg:w-72 flex flex-col overflow-hidden shadow-lg active:scale-[0.98] transition-transform block"
              style={{ borderRadius: customBr, background: isLightTheme ? 'rgba(0,0,0,0.04)' : 'rgba(255,255,255,0.06)', border: `1px solid ${primaryColor}20` }}
            >
              <div className="relative w-full aspect-[4/3] overflow-hidden shrink-0">
                {n.imagem ? (
                  <img src={n.imagem} alt={n.titulo} className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 ease-out group-hover/card:scale-110" />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center" style={{ background: `linear-gradient(155deg, ${primaryColor}22, ${secondaryColor}18)` }}>
                    <Newspaper className="h-8 w-8 opacity-40" style={{ color: accentText }} />
                  </div>
                )}
                {n.data && (
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[10px] font-bold text-white bg-black/50 backdrop-blur">
                    {n.data}
                  </span>
                )}
              </div>
              <div className="p-4 flex-1 flex flex-col">
                <p className={`text-sm font-black ${th.text} leading-snug line-clamp-2`} style={mainTextStyle}>{n.titulo}</p>
                {n.resumo && <p className={`text-xs ${th.muted} mt-1.5 leading-snug line-clamp-3 flex-1`}>{n.resumo}</p>}
                {n.link && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold mt-3" style={{ color: accentText }}>
                    Ler mais <ArrowUpRight className="h-3.5 w-3.5" />
                  </span>
                )}
              </div>
            </Wrapper>
          );
        })}
      </div>
      {noticiasList.length > 1 && (
        <>
          <button
            onClick={() => { const el = newsRef.current; if (!el) return; el.scrollBy({ left: -(el.children[0] as HTMLElement)?.clientWidth - 16, behavior: 'smooth' }); }}
            className="hidden sm:flex absolute left-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/40 hover:bg-black/60 backdrop-blur items-center justify-center text-white opacity-0 group-hover/news:opacity-100 transition-opacity z-10"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            onClick={() => { const el = newsRef.current; if (!el) return; el.scrollBy({ left: (el.children[0] as HTMLElement)?.clientWidth + 16, behavior: 'smooth' }); }}
            className="hidden sm:flex absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/40 hover:bg-black/60 backdrop-blur items-center justify-center text-white opacity-0 group-hover/news:opacity-100 transition-opacity z-10"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <div className="flex justify-center gap-1.5 mt-3">
            {noticiasList.map((_: any, i: number) => (
              <div key={i} className="h-1.5 rounded-full transition-all duration-300" style={{ width: i === newsIdx ? 20 : 6, backgroundColor: i === newsIdx ? primaryColor : (isLightTheme ? 'rgba(0,0,0,0.15)' : 'rgba(255,255,255,0.2)') }} />
            ))}
          </div>
        </>
      )}
    </div>
  ) : null;

  const TEA_ITEMS: { key: string; label: string; icon: any }[] = [
    { key: 'grauSuporte', label: 'Grau de Suporte', icon: Puzzle },
    { key: 'tipoTEA', label: 'Tipo / Perfil do TEA', icon: Brain },
    { key: 'nivelComunicacao', label: 'Nível de Comunicação', icon: MessageSquareWarning },
    { key: 'comoAjudar', label: 'Como me Ajudar', icon: HeartHandshake },
    { key: 'gatilhos', label: 'Gatilhos de Crise', icon: BadgeAlert },
    { key: 'estrategiasAcalmar', label: 'O que Ajuda a Acalmar', icon: HeartHandshake },
    { key: 'itemConforto', label: 'Item de Conforto', icon: Sparkles },
    { key: 'sensibilidades', label: 'Sensibilidades', icon: AlertTriangle },
    { key: 'riscoFuga', label: 'Risco de Fuga / Perambulação', icon: Footprints },
    { key: 'localHabitual', label: 'Local Habitual / Rotas', icon: Compass },
  ];
  const teaItemsFilled = TEA_ITEMS.filter(it => d[it.key]);

  const apoioTEABlock = (cat === 'TEA' && !hidden.includes('apoioTEA') && teaItemsFilled.length > 0) ? (
    <div className="px-5 py-6" style={{ backgroundColor: secBg('rgba(255,255,255,0.5)', 'rgba(0,0,0,0.1)') }}>
      <div className="flex items-center justify-between gap-3 mb-4">
        <div>
          <p className={`text-[10px] font-bold uppercase tracking-widest ${th.muted}`} style={labelStyle}>Cartão de Apoio · TEA</p>
          <p className={`text-sm font-semibold ${th.text} mt-1`}>Orientações para quem está por perto</p>
        </div>
        <button
          type="button"
          onClick={() => setShowApoioTEA(v => !v)}
          className="shrink-0 px-3.5 py-2 rounded-full text-xs font-bold transition-all active:scale-95"
          style={{
            backgroundColor: `${primaryColor}20`,
            color: accentText,
          }}
        >
          {showApoioTEA ? 'Recolher' : 'Expandir'}
        </button>
      </div>

      {/* Destaque principal — sempre visível */}
      <div
        className="relative overflow-hidden mb-3 p-5"
        style={{
          borderRadius: typeof customBr === 'number' ? customBr + 6 : 22,
          background: isLightTheme
            ? `linear-gradient(145deg, ${primaryColor}18, rgba(255,255,255,0.85))`
            : `linear-gradient(145deg, ${primaryColor}28, rgba(0,0,0,0.35))`,
          border: isLightTheme ? '1px solid rgba(0,0,0,0.05)' : '1px solid rgba(255,255,255,0.08)',
        }}
      >
        <div className="absolute -right-6 -bottom-8 h-28 w-28 rounded-full opacity-25 blur-3xl pointer-events-none" style={{ background: primaryColor }} />
        <div className="relative flex items-start gap-3.5">
          <div className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0" style={{ backgroundColor: `${primaryColor}30` }}>
            <Puzzle className="h-6 w-6" style={{ color: accentText }} />
          </div>
          <div className="min-w-0">
            <p className={`text-[11px] font-bold uppercase tracking-wide ${th.muted}`}>Grau de suporte</p>
            <p className={`text-lg font-black ${th.text} mt-0.5 leading-tight`}>
              {d.grauSuporte || d.comoAjudar || 'Toque em expandir para ver como ajudar'}
            </p>
            {d.comoAjudar && d.grauSuporte && (
              <p className={`text-sm ${th.muted} mt-2 leading-relaxed`}>{d.comoAjudar}</p>
            )}
          </div>
        </div>
      </div>

      {showApoioTEA && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {teaItemsFilled
            .filter(it => it.key !== 'grauSuporte' && !(it.key === 'comoAjudar' && d.grauSuporte))
            .map(it => {
              const Icon = it.icon;
              const isPriority = ['gatilhos', 'estrategiasAcalmar', 'riscoFuga', 'sensibilidades'].includes(it.key);
              return (
                <button
                  type="button"
                  key={it.key}
                  className={`text-left group relative overflow-hidden p-4 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg active:scale-[0.98] ${isPriority ? 'sm:col-span-2' : ''}`}
                  style={{
                    backgroundColor: isLightTheme ? 'rgba(255,255,255,0.75)' : 'rgba(255,255,255,0.06)',
                    borderRadius: typeof customBr === 'number' ? customBr + 4 : 18,
                    border: isLightTheme ? '1px solid rgba(0,0,0,0.05)' : '1px solid rgba(255,255,255,0.08)',
                  }}
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0" style={{ backgroundColor: `${primaryColor}20` }}>
                      <Icon className="h-4.5 w-4.5" style={{ color: accentText }} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className={`text-[10px] font-bold uppercase tracking-wider ${th.muted}`} style={labelStyle}>{it.label}</p>
                      <p className={`text-sm font-semibold ${th.text} leading-relaxed mt-1`}>{d[it.key]}</p>
                    </div>
                  </div>
                </button>
              );
            })}
        </div>
      )}
    </div>
  ) : null;

  // Detalhes do ramo: só campos de texto que o dono preencheu. Não existe nada aqui sem dado.
  const segmentRows = segment ? segmentPreset.fields.filter(f => d[f.key] && !hidden.includes(f.key)) : [];
  const segmentoInfoBlock = (segment && segmentRows.length > 0) ? (
    <div className="px-5 py-5 md:px-8 lg:px-10" style={{ backgroundColor: secBg('rgba(255,255,255,0.5)', 'rgba(0,0,0,0.1)') }}>
      <div className="flex items-center gap-2 mb-3" style={titleRowStyle}>
        {SegmentIcon && <SegmentIcon className="h-4 w-4" style={{ color: accentText }} aria-hidden />}
        <h2 className={`text-[10px] font-bold uppercase tracking-widest ${th.muted}`} style={titleStyle}>{segmentPreset.detailsTitle}</h2>
      </div>
      <dl className="grid gap-3 sm:grid-cols-2">
        {segmentRows.map(f => (
          <div
            key={f.key}
            className="p-4"
            style={{
              backgroundColor: isLightTheme ? 'rgba(255,255,255,0.75)' : 'rgba(255,255,255,0.06)',
              borderRadius: customBr,
              border: isLightTheme ? '1px solid rgba(0,0,0,0.05)' : '1px solid rgba(255,255,255,0.08)',
            }}
          >
            <dt className={`text-[10px] font-bold uppercase tracking-wider ${th.muted}`} style={labelStyle}>{f.label}</dt>
            <dd className={`text-sm font-semibold ${th.text} leading-relaxed mt-1 whitespace-pre-line`} style={mainTextStyle}>{String(d[f.key])}</dd>
          </div>
        ))}
      </dl>
    </div>
  ) : null;

  const catalogoProItems = biz ? parseCatalogo(d.__catalogoPro) : [];
  const catalogoProBlock = catalogoProItems.length > 0 ? (
    <div className="px-5 py-5" style={{ backgroundColor: secBg('rgba(255,255,255,0.5)', 'rgba(0,0,0,0.1)') }}>
      <CatalogoProPublic
        items={catalogoProItems}
        phone={pickWhatsapp(d.whatsapp, d.telefone, d.__vcard?.telefone, d.__vcard?.telefone2)}
        storeName={d.nomeEmpresa}
        accent={buttonColor}
        light={isLightTheme}
        radius={Number(borderRadius) || 16}
        titulo={String(d.__catalogoTitulo || '').trim().slice(0, 30) || undefined}
        titleAlign={pdTitleAlign}
        config={d.__catalogoConfig}
        layout={shopEnabled ? 'grid' : 'list'}
      />
    </div>
  ) : null;

  const agendaCfg = (biz || cat === 'PERSONAL') ? parseAgenda(d.__agendamento) : null;
  const agendamentoBlock = agendaCfg && agendaCfg.servicos.some(s => s.nome.trim()) ? (
    <div className="px-5 py-5" style={{ backgroundColor: secBg('rgba(255,255,255,0.5)', 'rgba(0,0,0,0.1)') }}>
      <AgendamentoProPublic
        config={d.__agendamento}
        productId={previewMode ? undefined : product.id}
        openRequest={agendaSignal}
        phone={pickWhatsapp(d.whatsapp, d.telefone, d.__vcard?.telefone, d.__vcard?.telefone2)}
        storeName={d.nomeEmpresa}
        accent={buttonColor}
        light={isLightTheme}
        radius={Number(borderRadius) || 16}
      />
    </div>
  ) : null;

  // Mapa de localização: só aparece quando o cliente ativa no editor e o endereço não está oculto.
  const mapaCfg = (d.__mapa && typeof d.__mapa === 'object' ? d.__mapa : {}) as { on?: boolean; zoom?: number; sat?: boolean; nota?: string; endereco?: string };
  const mapaAddr = (typeof mapaCfg.endereco === 'string' && mapaCfg.endereco.trim()) || vis('endereco');
  const mapaBlock = mapaCfg.on && mapaAddr ? (
    <LocationBanner
      address={mapaAddr}
      name={(biz ? d.nomeEmpresa : '') || d.nome || undefined}
      cfg={mapaCfg}
      light={isLightTheme}
      accent={primaryColor}
      radius={borderRadius + 4}
      open={biz && !hidden.includes('horarios') && (horariosArr || horariosAlwaysOpen) ? !!openStatus?.open : undefined}
      onTrack={trackClick}
    />
  ) : null;

  const saveCfg: SaveBtnConfig = d.__saveBtn && typeof d.__saveBtn === 'object' ? d.__saveBtn : {};
  const blockFx: Record<string, string> = d.__blockFx && typeof d.__blockFx === 'object' ? d.__blockFx : {};
  const withFx = (id: string) => <div className={fxClass(blockFx[id])}>{BLOCK_MAP[id]}</div>;

  const BLOCK_MAP: Record<string, any> = {
    mapa: mapaBlock,
    segmentoInfo: segmentoInfoBlock,
    midia: mediaBlock,
    vitrine: vitrineBlock,
    petStats: petStatsBlock,
    businessStats: businessStatsBlock,
    atracoes: atracoesBlock,
    promocoes: promocoesBlock,
    social: (socialBlock || embedSocials.length > 0) ? (
      <>
        {embedSocials.length > 0 && (
          <div className="px-5 py-5 space-y-3" style={{ backgroundColor: secBg('rgba(255,255,255,0.6)', 'rgba(0,0,0,0.12)') }}>
            {embedSocials.map(s => {
              const href = getSocialUrl(s, d[s]);
              const em = getEmbed(href);
              return em ? <MediaBanner key={s} embed={em} title={s === 'spotify' ? 'Spotify' : 'YouTube'} href={href} radius="24px" fontSize={n => `${n}px`} onInteract={() => trackClick(s)} /> : null;
            })}
          </div>
        )}
        {socialBlock}
      </>
    ) : null,
    linksLivres: null,
    contato: contatoBlock,
    maisInfo: maisInfoBlock,
    sobreEmpresa: sobreEmpresaBlock,
    catalogo: catalogoBlock,
    catalogoPro: catalogoProBlock,
    agendamento: agendamentoBlock,
    avaliacaoGoogle: avaliacaoGoogleBlock,
    noticias: noticiasBlock,
    depoimentos: depoimentosBlock,
    contatoForm: contatoFormBlock,
    wifi: wifiBlock,
    horarios: horariosBlock,
    pagamento: pagamentoBlock,
    apoioTEA: apoioTEABlock,
    pix: pixBlock,
  };
  // Blocos personalizados do cliente: entram na MESMA ordem (__blockOrder) e ocultação (__hiddenBlocks) dos demais.
  // Bloco sem nenhum item ativo não aparece (nada vazio na página).
  const customBlocks = FREE_LINK_CATEGORIES.includes(cat) ? normalizeBlocks(d.__customBlocks) : [];
  customBlocks.forEach(b => {
    if (visibleItems(b).length === 0) return;
    BLOCK_MAP[toBlockId(b.id)] = <CustomBlockView block={b} isLight={isLightTheme} accent={primaryColor} track={trackClick} sectionBg={PD.secBg !== 'auto' ? secBg('', '') : undefined} titleAlign={pdTitleAlign} />;
  });
  // Links posicionados um a um em "Organizar"; os demais continuam juntos no bloco "Links".
  freeLinks.forEach(l => { BLOCK_MAP[`link:${l.id}`] = blocoLinks([l], false); });
  BLOCK_MAP.linksLivres = blocoLinks(freeLinks.filter(l => !blockOrder.includes(`link:${l.id}`)), true);
  const orderedBlockIds = [...new Set([...blockOrder, ...defaultBlockOrder, ...customBlocks.map(b => toBlockId(b.id))])]
    .filter(id => !hiddenBlockIds.includes(id) && !(id.startsWith('link:') && hiddenBlockIds.includes('linksLivres')) && (!isCustomBlockId(id) || !!BLOCK_MAP[id]));
  // Aba "Shop" (estilo Linktree): catálogo, vitrine, promoções e pagamento saem da página inicial e ficam
  // numa aba própria, logo depois da bio. Só aparece se houver loja de verdade (catálogo, galeria em destaque,
  // promoções ou link de catálogo) e se o cliente não desligou.
  const abasCfg: { on?: boolean; homeLabel?: string; shopLabel?: string; first?: 'home' | 'shop'; pixTab?: 'home' | 'shop' } = d.__abas && typeof d.__abas === 'object' ? d.__abas : {};
  // O Pix fica na aba de links por padrão; o dono pode levá-lo para a aba Shop (e, só com ele, a aba já aparece).
  const pixInShop = abasCfg.pixTab === 'shop';
  const SHOP_BLOCK_IDS = ['catalogoPro', 'vitrine', 'promocoes', 'catalogo', 'pagamento', ...(pixInShop ? ['pix'] : [])];
  const SHOP_CORE_IDS = ['catalogoPro', 'vitrine', 'promocoes', 'catalogo', ...(pixInShop ? ['pix'] : [])];
  const hasShopContent = SHOP_CORE_IDS.some(id => orderedBlockIds.includes(id) && !!BLOCK_MAP[id]);
  const shopIds = shopEnabled && hasShopContent ? orderedBlockIds.filter(id => SHOP_BLOCK_IDS.includes(id) && !!BLOCK_MAP[id]) : [];
  const homeIds = orderedBlockIds.filter(id => !shopIds.includes(id));

  // Prévia própria de cada perfil (diferente da do site): título e descrição por categoria.
  const profilePrev = profilePreview({ cat, name, cargo, bio, segment: segmentName || undefined });
  const profileSeoTitle = profilePrev.title;
  const profileSeoDesc = profilePrev.description;
  // Prévia com a foto/capa do próprio perfil. Crianças, idosos e TEA não expõem foto em links públicos (privacidade).
  // Se o logo está no lugar da foto, o logo vira a imagem do compartilhamento; com o logo desligado, volta a foto (e vice-versa).
  const shareAvatar: string | undefined = logoAvatar?.url || d.foto || undefined;
  const profileSeoImage = ['PERSONAL', 'BUSINESS', 'PET'].includes(cat) ? (shareAvatar || d.capa || undefined) : undefined;

  return (
    <div
      className={`min-h-screen ${bgClass} flex flex-col items-center pb-24 sm:pt-10 relative overflow-x-hidden isolate`}
      style={{ fontFamily: pdFonts && typo.bodyFont ? typo.bodyFont : fontOption.family }}
    >
      <Seo
        title={profileSeoTitle}
        description={profileSeoDesc}
        image={profileSeoImage}
        type="profile"
        brandless
        noIndex={previewMode || ['KIDS', 'SENIOR', 'TEA', 'PET'].includes(cat)}
        siteName={name || undefined}
        path={typeof window !== 'undefined' ? window.location.pathname : undefined}
      />
      {/* Camada de fundo fixa ao viewport — evita que a imagem de fundo
          seja redimensionada/"esticada" com base na altura total (rolável)
          do perfil, o que fazia a imagem aparecer sempre ampliada/desalinhada. */}
      {isImageWallpaper && (
        <>
          {/* Telas largas: cópia desfocada preenche as laterais (o fundo é uma foto vertical de celular). */}
          <div className="fixed inset-0 -z-10 hidden overflow-hidden sm:block" aria-hidden="true">
            <div
              className="absolute"
              style={{ inset: '-10%', backgroundImage: `url(${wallpaperValue})`, backgroundSize: 'cover', backgroundPosition: 'center', filter: 'blur(32px) saturate(1.1)' }}
            />
          </div>
          {/* Foto nítida na largura do perfil (no celular ocupa a tela inteira, sem esticar). */}
          <div
            className="fixed inset-y-0 -z-10 w-full max-w-[480px]"
            style={{ ...bgStyle, left: '50%', transform: 'translateX(-50%)' }}
            aria-hidden="true"
          />
        </>
      )}
      {customBg && (
        <div className="fixed inset-0 -z-10" style={{ background: customBg }} />
      )}

      {/* Overlay escuro para legibilidade quando o fundo é uma imagem */}
      {isImageWallpaper && (
        <div className="fixed inset-0 -z-10 bg-black/45 pointer-events-none" />
      )}

      {/* Estampa de quebra-cabeça — tema TEA */}
      {product.theme === 'tea-puzzle' && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{ backgroundImage: `url("${PUZZLE_PATTERN_BG}")`, backgroundSize: '128px 128px', backgroundRepeat: 'repeat' }}
        />
      )}

      {/* Backdrop blur layer */}
      {blurAmount > 0 && (
        <div className="absolute inset-0 pointer-events-none" style={{ backdropFilter: `blur(${blurAmount / 8}px)` }} />
      )}

      {/* SOS Banner — alerta prioritário com pulso, sheen e CTAs */}
      {sosMode && (() => {
        const sosPhone = d.telefoneResponsavel || d.telefoneEmerg1 || d.contatoEmergencia1 || d.telefoneResp1 || d.telefoneResp2 || d.whatsapp || d.telefone;
        const sosWa = (d.whatsappTutor || d.whatsapp || '').replace(/\D/g, '');
        const sosLabel = cat === 'PET' ? 'Pet desaparecido'
          : cat === 'KIDS' ? 'Criança precisa de ajuda'
          : cat === 'TEA' ? 'Assistência necessária'
          : cat === 'SENIOR' ? 'Emergência — idoso'
          : 'Emergência';
        const sosSub = cat === 'PET' ? 'Ajude a reunir este pet com o tutor'
          : cat === 'KIDS' ? 'Contate os responsáveis imediatamente'
          : cat === 'TEA' ? 'Leia as orientações e contate o responsável'
          : 'Contate os responsáveis imediatamente';
        return (
          <div className="sticky top-0 z-50 w-full">
            <div
              className="relative overflow-hidden px-4 py-3.5 sm:py-4 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-5"
              style={{
                background: 'linear-gradient(105deg, #7f1d1d 0%, #dc2626 35%, #ef4444 55%, #b91c1c 100%)',
                boxShadow: '0 8px 32px rgba(185,28,28,0.45)',
              }}
            >
              <div className="absolute inset-0 sos-banner-sheen pointer-events-none" />
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.18),transparent_55%)] pointer-events-none" />
              <div className="relative flex items-center gap-3 min-w-0">
                <span className="sos-ring relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/15 ring-1 ring-white/35 shadow-inner">
                  <AlertTriangle className="relative h-5 w-5 text-white" />
                </span>
                <div className="text-left leading-tight min-w-0">
                  <p className="text-white font-black text-sm sm:text-[15px] uppercase tracking-[0.06em]">{sosLabel}</p>
                  <p className="text-white/90 text-xs sm:text-[13px] font-medium mt-0.5">{sosSub}</p>
                </div>
              </div>
              <div className="relative flex flex-wrap items-center justify-center gap-2">
                {sosPhone && (
                  <a
                    href={`tel:${sosPhone}`}
                    onClick={() => trackClick('sos_call')}
                    className="flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white text-red-700 text-xs sm:text-sm font-black shadow-lg shadow-black/20 hover:bg-red-50 active:scale-95 transition-all"
                  >
                    <Phone className="h-3.5 w-3.5" /> Ligar agora
                  </a>
                )}
                {sosWa && (
                  <a
                    href={`https://wa.me/${sosWa}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackClick('sos_whatsapp')}
                    className="flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-black/25 text-white text-xs sm:text-sm font-bold border border-white/25 backdrop-blur-md hover:bg-black/35 active:scale-95 transition-all"
                  >
                    <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                  </a>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {(vis('telefone') || vis('whatsapp') || vis('email') || vcard.telefone || vcard.email || !!agendamentoBlock) && !hidden.includes('salvarContato') && (
        <FloatingSaveButton cfg={saveCfg} photo={d.foto} color={buttonColor} textColor={buttonFg} onClick={() => { trackClick('open_chat'); setChatOpen(true); }} />
      )}
      {chatOpen && (
        <ChatContato
          onClose={() => setChatOpen(false)}
          nome={d.nomeEmpresa || name || ''}
          foto={d.foto}
          accent={buttonColor}
          accentText={buttonFg}
          light={isLightTheme}
          radius={Number(borderRadius) || 16}
          productId={previewMode ? undefined : product.id}
          hasAgenda={!!agendamentoBlock}
          onSaveContact={saveContact}
          onSchedule={() => { setChatOpen(false); setAgendaSignal(n => n + 1); }}
        />
      )}

      {/* Botões do topo (AirNext e compartilhar): ficam no alto da página e rolam junto com ela, sem ficar fixos */}
      <div className={`pointer-events-none absolute inset-x-0 top-0 z-40 mx-auto flex w-full items-start justify-between px-4 pt-[calc(env(safe-area-inset-top,0px)+16px)] sm:px-6 sm:pt-14 ${layoutClasses.wrapper.includes('sm:max-w-3xl') ? 'sm:max-w-3xl' : 'sm:max-w-[532px]'} [&>*]:pointer-events-auto`}>
      <AirNextTopButton to="/" />
      <div className="ml-auto flex gap-2">
        <ShareSheet
          tone="light"
          url={typeof window !== 'undefined' ? window.location.href.split('#')[0] : ''}
          title={profileSeoTitle}
          subtitle={cargo || undefined}
          text={profileInvite({ cat, name })}
          photo={['PERSONAL', 'BUSINESS', 'PET'].includes(cat) ? shareAvatar : undefined}
          photoContain={!!logoAvatar}
          accent={normHexColor(primaryColor) || '#0071e3'}
          verified={verified}
          onAction={trackClick}
        />
      </div>
      </div>

      {/* Main card wrapper — perfis BUSINESS ganham uma largura maior em
          telas médias/grandes, deixando as seções mais amplas e "SaaS-like". */}
      <div className={`${
        // Tamanho de desktop igual ao do Linktree: uma coluna centralizada de ~530px em vez de esticar a página.
        // O layout lado a lado (foto à esquerda) mantém a largura própria dele.
        layoutClasses.wrapper.includes('sm:max-w-3xl')
          ? layoutClasses.wrapper
          : layoutClasses.wrapper.replace('max-w-[420px]', 'max-w-full sm:max-w-[532px]')
      } sm:pt-0 ${topMedia ? 'pt-0' : 'pt-4'} fade-up`}>

        {/* ── PROFILE HEADER ── */}
        <div
          // O cartão (e a capa) vai de lateral a lateral da coluna, sem margem, borda nem cantos arredondados, em qualquer tela.
          className={`overflow-hidden -mx-4 rounded-b-[28px] sm:rounded-[36px] border-x-0 ${panelOff ? '' : 'shadow-2xl'} ${cardThemeClass(d.__cardTheme)}`}
          style={{
            ['--card-r' as any]: `${borderRadius + 6}px`,
            ...getCardThemeStyle(d.__cardTheme, { primary: primaryColor, secondary: secondaryColor, light: isLightTheme, surface: cardSurface(wallpaperValue || getDefaultBackground(cat), isLightTheme) }),
            // Os temas põem borda em volta do cartão: tiramos topo e laterais para a capa encostar nas bordas da tela.
            borderTopWidth: 0, borderLeftWidth: 0, borderRightWidth: 0,
            ...(panelOff ? { background: 'transparent', backgroundColor: 'transparent', backdropFilter: 'none', WebkitBackdropFilter: 'none', boxShadow: 'none', borderBottomWidth: 0 } : null),
          }}
        >

          {/* Cover Image — o editor (Perfil.tsx) já corta a foto em 3:1 no
              upload (aspect: 3, "Formato largo · 1200×400px"). O container
              aqui usa EXATAMENTE essa mesma proporção (aspect-[3/1]), então a
              imagem já cortada certinho preenche 100% do espaço, nítida, sem
              sobrar borda desfocada e sem cortar de novo. */}
          <div style={{ backgroundColor: headerBg ?? cardAlpha, backdropFilter: headerBlur, WebkitBackdropFilter: headerBlur }}>
          <div className={`relative overflow-hidden w-full ${isHero ? 'aspect-[4/5] sm:aspect-[16/11] max-h-[78vh]' : showCover ? '' : 'h-0'}`} style={showCover ? (pdCover && PD.coverH > 0 ? { height: PD.coverH + PD.coverTop } : pdCover && PD.coverTop > 0 ? { aspectRatio: bannerRatio(banner), boxSizing: 'content-box', paddingBottom: PD.coverTop } : { aspectRatio: bannerRatio(banner) }) : undefined}>
            {showCover && (
              <div className="absolute inset-0" style={pdCover ? coverMaskStyle({ ...PD, coverTopBlend: 0 }) : coverFade}>
                <ProfileBanner config={banner} capa={d.capa} primary={primaryColor} secondary={secondaryColor} focusY={pdCover ? PD.coverFocus : undefined} />
              </div>
            )}
            {isHero && (
              <>
                {/* Imagem + sombra do nome somem em degradê no fundo do cartão (sem linha de corte) */}
                <div className="absolute inset-0" style={coverFade}>
                  <img src={heroImage} alt={name} className="absolute inset-0 w-full h-full object-cover object-top" loading="eager" decoding="async" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                </div>
                {isHero && name && (
                  <div className={`absolute inset-x-0 bottom-0 z-[5] px-6 pb-5 ${layout === 'left' ? 'text-left' : layout === 'right' ? 'text-right' : 'text-center'}`}>
                    <h1 className="text-[1.9rem] sm:text-4xl font-black leading-[1.1] tracking-tight text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.5)]" style={{ ...nameStyle, color: '#fff' }}>
                      {name}
                      {verified && verifiedIconOnly && <VerifiedBadge size={26} className="ml-2 inline align-[-0.1em] drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)]" />}
                    </h1>
                    {verifiedPill && (
                      <div className={`mt-2.5 flex ${layout === 'left' ? 'justify-start' : layout === 'right' ? 'justify-end' : 'justify-center'}`}>
                        <VerifiedPill onDark />
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
            {/* Status aberto/fechado — bolinha pulsante no canto superior esquerdo do banner */}
            {biz && horariosArr && !hidden.includes('horarios') && (
              <div
                className="absolute top-4 left-[4.25rem] z-10 flex items-center gap-1.5 pl-2 pr-3 py-1.5 rounded-full backdrop-blur-xl border shadow-lg"
                style={{
                  backgroundColor: 'rgba(0,0,0,0.45)',
                  borderColor: openStatus?.open ? 'rgba(52,211,153,0.4)' : 'rgba(248,113,113,0.4)',
                }}
              >
                <span className="relative flex h-2.5 w-2.5 shrink-0">
                  <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${openStatus?.open ? 'bg-emerald-400' : 'bg-red-400'}`} />
                  <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${openStatus?.open ? 'bg-emerald-500' : 'bg-red-500'}`} />
                </span>
                <span className="text-[11px] font-bold text-white tracking-wide">
                  {openStatus?.open ? 'Aberto' : 'Fechado'}
                </span>
              </div>
            )}
          </div>

          {/* Profile Info Section */}
          <div
            className={`px-6 pb-6 relative flex flex-col ${layoutClasses.header}`}
            style={{
              paddingTop: topMedia ? (isHero ? '1.25rem' : 0) : '2rem',
            }}
          >
            {/* Avatar (no layout "Foto em destaque" a foto já ocupa o topo) */}
            {!isHero && (
            <div className={`relative inline-block ${showCover && !logoFree ? (avatarShape === 'portrait' ? '-mt-16 sm:-mt-20 md:-mt-24 mb-4' : '-mt-14 sm:-mt-16 md:-mt-[4.5rem] mb-4') : 'mt-2 mb-4'} ${layout === 'left' ? 'self-start' : layout === 'right' ? 'self-end' : 'self-center'}`}>
              {logoFree && logoAvatar ? (
                <div className={headerStyle === 'clean' ? '[--aw:8rem] sm:[--aw:10rem] md:[--aw:11rem]' : '[--aw:7rem] sm:[--aw:9rem] md:[--aw:10rem]'}>
                  <img src={logoAvatar.url} alt={name} draggable={false} className="mx-auto select-none drop-shadow-[0_8px_24px_rgba(0,0,0,0.35)]" style={frameless(logoAvatar)} loading="eager" decoding="async" />
                </div>
              ) : !pdShowPhoto ? null : (
              <div
                className={`${pdPhotoPx ? '' : avatarSizeClass(avatarShape, headerStyle)} p-[3px] transition-transform duration-300`}
                style={{
                  ...(pdPhotoPx ? { width: pdPhotoPx, height: avatarShape === 'portrait' ? Math.round(pdPhotoPx * 1.25) : pdPhotoPx } : {}),
                  borderRadius: avatarBr,
                  background: pdPhotoBorder ? `linear-gradient(135deg, ${primaryColor}, ${secondaryColor})` : 'transparent',
                  boxShadow: '0 1px 2px rgba(0,0,0,0.12), 0 12px 32px -8px rgba(0,0,0,0.45), 0 0 0 1px rgba(0,0,0,0.04)',
                }}
              >
                <div
                  className="w-full h-full p-[3px] overflow-hidden"
                  style={{ borderRadius: `calc(${avatarBr} - 3px)`, backgroundColor: isLightTheme ? '#ffffff' : '#0a0a0c' }}
                >
                  <div className="w-full h-full overflow-hidden" style={{ borderRadius: `calc(${avatarBr} - 6px)`, background: `linear-gradient(135deg, ${primaryColor}, ${secondaryColor})` }}>
                    {logoAvatar
                      ? <img src={logoAvatar.url} alt={name} draggable={false} className="select-none" style={framed(logoAvatar)} loading="eager" decoding="async" />
                      : d.foto
                      ? <img src={d.foto} alt={name} className="w-full h-full object-cover" loading="eager" />
                      : <div className="w-full h-full flex items-center justify-center text-4xl sm:text-5xl font-black text-white">
                          {name[0]?.toUpperCase() || '?'}
                        </div>
                    }
                  </div>
                </div>
              </div>
              )}
              {badgeOnPhoto && (
                <span
                  className="absolute bottom-0 right-0 flex translate-x-[30%] translate-y-[12%] items-center justify-center rounded-full"
                  style={{ padding: 2.5, backgroundColor: isLightTheme ? '#ffffff' : '#0a0a0c', boxShadow: '0 2px 8px rgba(0,0,0,0.35)' }}
                >
                  <VerifiedBadge size={logoFree && logoAvatar ? 24 : 28} />
                </span>
              )}
            </div>
            )}

            {name && !isHero && <h1 className={`text-[1.65rem] sm:text-3xl font-black ${th.text} leading-[1.15] tracking-tight`} style={{ ...nameStyle, ...(pdFonts && typo.titleFont ? { fontFamily: typo.titleFont } : {}), ...(pdWeight ? { fontWeight: typo.titleWeight } : {}), ...(pdScale ? { fontSize: `calc(1.65rem * ${typo.scale})` } : {}) }}>{name}{badgeAtName && <VerifiedBadge size={24} className="ml-2 inline align-[-0.12em]" />}</h1>}
            {badgeAlone && <div className={`mt-2.5 flex ${layout === 'left' ? 'justify-start' : layout === 'right' ? 'justify-end' : 'justify-center'}`}><VerifiedBadge size={26} /></div>}
            {verifiedPill && !isHero && (
              <div className={`mt-2.5 flex ${layout === 'left' ? 'justify-start' : layout === 'right' ? 'justify-end' : 'justify-center'}`}>
                <VerifiedPill light={isLightTheme} />
              </div>
            )}
            {(personLine || cargo) && (
              <p className="text-sm sm:text-[15px] font-semibold mt-1.5 tracking-wide">
                {personLine && <span className={th.muted} style={bioStyle}>{personLine}</span>}
                {personLine && cargo && <span className={`${th.muted} mx-1.5 opacity-60`} aria-hidden>·</span>}
                {cargo && <span style={{ color: accentText, ...(pdUpperCargo ? { textTransform: 'uppercase' as const, letterSpacing: '0.06em' } : {}), ...(pdFonts && typo.titleFont ? { fontFamily: typo.titleFont } : {}) }}>{cargo}</span>}
              </p>
            )}
            {segmentName && (
              <p
                className="inline-flex items-center gap-1.5 mt-2.5 px-3 py-1 rounded-full text-[11px] font-bold tracking-wide"
                style={{ color: accentText, backgroundColor: `${primaryColor}1f`, border: `1px solid ${primaryColor}33` }}
              >
                {SegmentIcon && <SegmentIcon className="h-3 w-3" aria-hidden />}
                {segmentName}
              </p>
            )}
            {showEmpresa && !isBizProfile && d.nomeEmpresa !== name && (
              <p className={`text-sm ${th.muted} mt-1`} style={bioStyle}>{d.nomeEmpresa}</p>
            )}
            {bio && (
              <p className={`text-sm sm:text-[15px] ${th.muted} mt-4 leading-relaxed max-w-sm ${layout === 'left' || layout === 'right' ? '' : 'mx-auto'}`} style={bioStyle}>{bio}</p>
            )}

          </div>

          </div>

          {/* ── AGENDAMENTO / RESERVA — usa o campo linkAgendamento do editor (antes salvo e nunca exibido) ── */}
          {biz && d.linkAgendamento && !hidden.includes('linkAgendamento') && (
            <div className="px-6 pb-6" style={{ backgroundColor: headerBg ?? cardAlpha, backdropFilter: headerBlur, WebkitBackdropFilter: headerBlur }}>
              <a
                href={String(d.linkAgendamento).startsWith('http') ? d.linkAgendamento : `https://${d.linkAgendamento}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackClick('agendamento')}
                className={`pp-btn-shine w-full flex items-center justify-center gap-2 min-h-[48px] px-4 py-3 text-sm font-bold transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${buttonStyle}`}
                style={pdButtons ? { ...proButtonStyle(PD, designBtnTheme, customBr), fontFamily: typo.bodyFont } : { backgroundColor: buttonColor, color: buttonFg, borderRadius: customBr }}
              >
                <CalendarClock className="h-4 w-4" aria-hidden /> {segmentPreset.bookingCta}
                <ExternalLink className="h-3.5 w-3.5 opacity-80" aria-hidden />
              </a>
            </div>
          )}

          {/* ── BLOCOS REORDENÁVEIS (definidos pelo usuário no Estúdio de Perfil) ── */}
          {shopIds.length > 0 ? (
            <ProfileTabs
              light={isLightTheme}
              accent={normHexColor(buttonColor) || '#4DB5FF'}
              homeLabel={String(abasCfg.homeLabel || '').trim().slice(0, 14) || 'Links'}
              shopLabel={String(abasCfg.shopLabel || '').trim().slice(0, 14) || 'Shop'}
              shopCount={shopIds.length}
              initial={abasCfg.first === 'shop' ? 'shop' : 'home'}
              home={<div className="space-y-0">{homeIds.map(id => (
                <div key={id} data-pp-reveal className="scroll-reveal">{withFx(id)}</div>
              ))}</div>}
              shop={<div className="space-y-0">{shopIds.map(id => (
                <div key={id}>{withFx(id)}</div>
              ))}</div>}
            />
          ) : orderedBlockIds.map(id => (
            <div key={id} data-pp-reveal className="scroll-reveal">
              {withFx(id)}
            </div>
          ))}


          {/* ── SOS EMERGENCY — painel prioritário ── */}
          {sosMode && (() => {
            const contacts: { label: string; sub?: string; tel?: string; wa?: string; kind: 'call' | 'wa' }[] = [];
            if (cat === 'PET' && d.whatsappTutor) {
              contacts.push({ label: d.tutor || 'Tutor', sub: d.whatsappTutor, wa: d.whatsappTutor.replace(/\D/g, ''), kind: 'wa' });
            }
            if (cat === 'PET' && d.telefone && !d.whatsappTutor) {
              contacts.push({ label: d.tutor || 'Tutor', sub: d.telefone, tel: d.telefone, kind: 'call' });
            }
            const pushTel = (label: string, tel?: string) => {
              if (tel) contacts.push({ label, sub: tel, tel, kind: 'call' });
            };
            if (cat === 'KIDS' || cat === 'SENIOR' || cat === 'TEA') {
              pushTel(d.responsavel1 || 'Responsável 1', d.telefoneResp1);
              pushTel(d.responsavel2 || 'Responsável 2', d.telefoneResp2);
              pushTel(d.responsavel || 'Responsável', d.telefoneResponsavel);
              pushTel('Emergência 1', d.telefoneEmerg1 || d.contatoEmergencia1);
              pushTel('Emergência 2', d.telefoneEmerg2 || d.contatoEmergencia2);
            }
            const tips: { title: string; body: string; tone: 'amber' | 'blue' | 'rose' }[] = [];
            if (cat === 'PET' && d.recompensa) tips.push({ title: 'Recompensa', body: d.recompensa, tone: 'amber' });
            if (d.comoAjudar) tips.push({ title: 'Como ajudar', body: d.comoAjudar, tone: 'blue' });
            if (cat === 'TEA' && d.localHabitual) tips.push({ title: 'Local habitual / rotas', body: d.localHabitual, tone: 'blue' });
            if (cat === 'TEA' && d.estrategiasAcalmar) tips.push({ title: 'Como acalmar', body: d.estrategiasAcalmar, tone: 'rose' });
            if (cat === 'SENIOR' && d.medicacoes) tips.push({ title: 'Medicações', body: d.medicacoes, tone: 'rose' });
            if ((cat === 'KIDS' || cat === 'SENIOR') && d.alergias) tips.push({ title: 'Alergias', body: d.alergias, tone: 'rose' });
            if ((cat === 'KIDS' || cat === 'SENIOR') && d.tipoSanguineo) tips.push({ title: 'Tipo sanguíneo', body: d.tipoSanguineo, tone: 'rose' });

            return (
              <div className="relative border-t border-red-500/25 overflow-hidden"
                style={{ background: 'linear-gradient(180deg, rgba(127,29,29,0.35) 0%, rgba(0,0,0,0.25) 100%)' }}>
                <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-red-400/60 to-transparent" />
                <div className="px-5 py-6 space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-red-500/25 ring-1 ring-red-400/40">
                      <span className="absolute inset-0 rounded-2xl animate-ping bg-red-500/20" />
                      <AlertTriangle className="relative h-5 w-5 text-red-300" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-red-200 font-black text-sm tracking-wide uppercase">Central de emergência</p>
                      <p className="text-white/65 text-xs mt-1 leading-relaxed">
                        Priorize o contato com os responsáveis. Informações abaixo ajudam a agir com segurança.
                      </p>
                    </div>
                  </div>

                  {contacts.length > 0 && (
                    <div className="grid gap-2.5">
                      {contacts.map((c, i) => (
                        <a
                          key={`${c.label}-${i}`}
                          href={c.kind === 'wa' ? `https://wa.me/${c.wa}` : `tel:${c.tel}`}
                          target={c.kind === 'wa' ? '_blank' : undefined}
                          rel={c.kind === 'wa' ? 'noopener noreferrer' : undefined}
                          onClick={() => trackClick(c.kind === 'wa' ? 'sos_whatsapp' : 'sos_call')}
                          className="group flex items-center gap-3.5 p-4 rounded-2xl border border-red-400/25 bg-red-500/10 hover:bg-red-500/18 active:scale-[0.98] transition-all"
                        >
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white">
                            {c.kind === 'wa'
                              ? <BrandIcon name="whatsapp" className="h-5 w-5 text-green-400" />
                              : <Phone className="h-5 w-5 text-red-200" />}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-white font-bold text-sm truncate">{c.label}</p>
                            {c.sub && <p className="text-white/55 text-xs mt-0.5 truncate">{c.sub}</p>}
                          </div>
                          <span className="text-[10px] font-black uppercase tracking-wider text-red-200/90 bg-red-500/20 px-2.5 py-1 rounded-full">
                            {c.kind === 'wa' ? 'WhatsApp' : 'Ligar'}
                          </span>
                        </a>
                      ))}
                    </div>
                  )}

                  {tips.length > 0 && (
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      {tips.map((t) => (
                        <div
                          key={t.title}
                          className="p-4 rounded-2xl border"
                          style={{
                            borderColor: t.tone === 'amber' ? 'rgba(255, 138, 31,0.35)' : t.tone === 'rose' ? 'rgba(255, 90, 77,0.3)' : 'rgba(77,181,255,0.28)',
                            background: t.tone === 'amber'
                              ? 'linear-gradient(135deg, rgba(255, 138, 31,0.16), rgba(255, 138, 31,0.08))'
                              : t.tone === 'rose'
                                ? 'rgba(255, 90, 77,0.1)'
                                : 'rgba(77,181,255,0.1)',
                          }}
                        >
                          <p className={`font-black text-[11px] uppercase tracking-wide mb-1 ${
                            t.tone === 'amber' ? 'text-orange-300' : t.tone === 'rose' ? 'text-red-300' : 'text-neon-300'
                          }`}>{t.title}</p>
                          <p className="text-white/80 text-sm leading-relaxed">{t.body}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {/* ── RODAPÉ INSTITUCIONAL (CNPJ / Razão Social) — só BUSINESS ── */}
          {biz && (vis('cnpj') || vis('razaoSocial')) && (
            <div
              className="px-5 py-4 text-center"
              style={{ backgroundColor: secBg('rgba(0,0,0,0.03)', 'rgba(0,0,0,0.2)') }}
            >
              {vis('razaoSocial') && <p className={`text-[11px] font-semibold ${th.muted}`}>{d.razaoSocial}</p>}
              {vis('cnpj') && <p className={`text-[10px] ${th.muted} mt-0.5`}>CNPJ: {d.cnpj}</p>}
              {d.endereco && <p className={`text-[10px] ${th.muted} mt-0.5`}>{d.endereco}</p>}
            </div>
          )}
        </div>

        {/* ── Selo verificado no rodapé (opcional — Estúdio → Seções). Só em conta verificada. ── */}
        {verified && verifiedFooter && (
          <div className="mt-6 flex justify-center">
            <button
              type="button"
              onClick={() => setAboutOpen(true)}
              className={`inline-flex items-center gap-1.5 text-[12px] font-semibold ${th.muted} underline-offset-2 hover:underline`}
              title="Conta verificada pela equipe AirNext"
            >
              <VerifiedBadge size={16} />
              Perfil verificado
            </button>
          </div>
        )}

        {/* ── RODAPÉ AIRNEXT (estilo Linktree) ── */}
        {!proFullProfile && <footer className="mt-8 pb-10 flex flex-col items-center gap-6 text-center">
          <Link
            to="/register"
            onClick={() => trackClick('crie-seu-airnext')}
            className="inline-flex min-h-[48px] items-center justify-center rounded-full px-7 text-[15px] font-semibold shadow-lg transition active:scale-95 hover:scale-[1.03]"
            style={{ backgroundColor: isLightTheme ? '#ffffff' : 'rgba(255,255,255,0.92)', color: '#111' }}
          >
            Crie seu AirNext
          </Link>
          <nav aria-label="Informações da AirNext" className={`flex max-w-sm flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[12px] ${th.muted}`}>
            <button type="button" onClick={() => window.dispatchEvent(new Event(OPEN_COOKIE_SETTINGS_EVENT))} className="underline-offset-2 hover:underline">Preferências de cookies</button><span aria-hidden>·</span>
            <button type="button" onClick={() => setReportOpen(true)} className="underline-offset-2 hover:underline">Denunciar perfil</button><span aria-hidden>·</span>
            <Link to="/politica-de-privacidade" className="underline-offset-2 hover:underline">Privacidade</Link><span aria-hidden>·</span>
            <Link to="/loja" className="underline-offset-2 hover:underline">Explorar</Link><span aria-hidden>·</span>
            <button type="button" onClick={() => setAboutOpen(true)} className="underline-offset-2 hover:underline">Sobre esta conta</button><span aria-hidden>·</span>
            <Link to="/" className="underline-offset-2 hover:underline">Mais da AirNext</Link>
          </nav>
        </footer>}
        {proFullProfile && (
          <nav aria-label="Informações do perfil" className={`mt-6 pb-8 flex items-center justify-center gap-x-2 text-[12px] ${th.muted}`}>
            <button type="button" onClick={() => setAboutOpen(true)} className="underline-offset-2 hover:underline">Sobre esta conta</button><span aria-hidden>·</span>
            <button type="button" onClick={() => setReportOpen(true)} className="underline-offset-2 hover:underline">Denunciar perfil</button><span aria-hidden>·</span>
            <button type="button" onClick={() => window.dispatchEvent(new Event(OPEN_COOKIE_SETTINGS_EVENT))} className="underline-offset-2 hover:underline">Cookies</button>
          </nav>
        )}
      </div>

      {/* ── QR "Ver no celular" (telas grandes) ── */}
      <div className="fixed bottom-5 right-5 z-30 hidden flex-col items-center gap-1.5 lg:flex">
        <span className={`text-[11px] font-semibold ${th.muted}`}>Ver no celular</span>
        <div className="rounded-xl bg-white p-2 shadow-xl">
          <Suspense fallback={<div className="h-[88px] w-[88px]" />}>
            <QRCodeSVG value={`${typeof window !== 'undefined' ? window.location.href.split('#')[0] : ''}${typeof window !== 'undefined' && window.location.search ? '&' : '?'}via=qr`} size={88} aria-label="QR Code para abrir este perfil no celular" />
          </Suspense>
        </div>
      </div>

      <Suspense fallback={null}>
      {/* ── AVISO: navegador interno (Instagram etc.) bloqueia o download do contato ── */}
      {inAppHelp && (
        <Modal isOpen={inAppHelp} onClose={() => setInAppHelp(false)}>
          <div className="text-center p-6">
            <p className="text-white font-bold text-lg mb-2">Abra no navegador para salvar</p>
            <p className="text-zinc-400 text-sm mb-5">
              O navegador do Instagram bloqueia o download de contatos.{' '}
              {isAndroid
                ? 'Toque no botão abaixo para abrir no Chrome.'
                : 'Toque nos três pontinhos (⋯) e escolha "Abrir no Safari".'}
            </p>
            <div className="flex flex-col gap-2">
              {isAndroid && (
                <button
                  onClick={openInChrome}
                  className="w-full py-3 rounded-full bg-white text-black text-sm font-bold active:scale-95 transition-all"
                >
                  Abrir no Chrome
                </button>
              )}
              <button
                onClick={() => { navigator.clipboard?.writeText(window.location.href); toast.show('Link copiado!', 'success'); }}
                className="flex items-center justify-center gap-2 w-full py-3 bg-white/5 rounded-full text-sm text-zinc-300 hover:text-white border border-white/10 transition-all"
              >
                <Copy className="h-3.5 w-3.5" /> Copiar link
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ── QR MODAL ── */}
      {showQR && (
        <Modal isOpen={showQR} onClose={() => setShowQR(false)}>
          <div className="text-center p-6">
            <p className="text-white font-bold text-lg mb-1">QR Code do Perfil</p>
            <p className="text-zinc-500 text-sm mb-6">Escaneie para abrir o perfil</p>
            <div className="bg-white p-5 rounded-3xl inline-block shadow-2xl">
              <Suspense fallback={<div className="h-56 w-56 max-w-full" />}><QRCodeSVG value={`${window.location.href}${window.location.search ? '&' : '?'}via=qr`} size={200} aria-label="QR Code deste perfil" /></Suspense>
            </div>
            <div className="mt-5 flex gap-2 justify-center">
              <button
                onClick={() => { navigator.clipboard.writeText(window.location.href); toast.show('Link copiado!', 'success'); }}
                className="flex items-center gap-2 px-4 py-2.5 bg-white/5 rounded-full text-sm text-zinc-400 hover:text-white border border-white/8 transition-all"
              >
                <Copy className="h-3.5 w-3.5" /> Copiar link
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ── Tela cheia: fotos e vídeos ── */}
      {lightboxIndex !== null && carouselItems[lightboxIndex] && (
        <MediaLightbox items={carouselItems} index={lightboxIndex} onChange={setLightboxIndex} onClose={() => setLightboxIndex(null)} />
      )}
      {lightbox2Index !== null && galeria2[lightbox2Index] && (
        <MediaLightbox items={galeria2} index={lightbox2Index} onChange={setLightbox2Index} onClose={() => setLightbox2Index(null)} />
      )}
      {lightbox3Index !== null && vitrineItems[lightbox3Index] && (
        <MediaLightbox items={vitrineItems} index={lightbox3Index} onChange={setLightbox3Index} onClose={() => setLightbox3Index(null)} />
      )}
      </Suspense>
      {!previewMode && <Suspense fallback={null}><CookieConsent /></Suspense>}
      {aboutOpen && (
        <Suspense fallback={null}>
          <AboutAccountSheet open onClose={() => setAboutOpen(false)} product={product} onReport={() => setReportOpen(true)} />
        </Suspense>
      )}
      {reportOpen && (
        <Suspense fallback={null}>
          <ReportProfileSheet open onClose={() => setReportOpen(false)} productId={product.id} slug={product.slug || slug} profileName={name || undefined} category={cat} />
        </Suspense>
      )}
    </div>
  );
}