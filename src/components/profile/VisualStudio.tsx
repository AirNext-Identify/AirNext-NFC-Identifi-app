/**
 * Estúdio Visual do perfil — substitui a antiga aba "Visual" (lista de seções colapsáveis).
 *
 * Ideia (inspirada em Linktree / onne.link):
 *  1. MODELOS: looks completos e já combinados; um toque aplica cores + fundo + fonte + botões + cartão.
 *  2. ATALHOS: Fundo · Cores · Textos · Botões · Cartão · Contato. Cada um abre um painel (bottom sheet)
 *     só com o que importa, com uma prévia ao vivo fixa no topo — o cliente vê o efeito enquanto edita.
 *  3. DIAGNÓSTICO: avisa quando uma cor manual ficaria ilegível e corrige com um toque.
 *
 * Não cria campos novos nem mexe na estrutura dos passos: todo estado continua no Perfil.tsx e é só
 * recebido/atualizado por aqui (`ctx`). O que o perfil público lê (`__wallpaper`, `__buttonStyle`…) não muda.
 */
import CoverMatch from './CoverMatch';
import CoverControls from './CoverControls';
import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import {
  X, Check, Palette, Image as ImageIcon, Type, MousePointerClick, Layers, Contact, Camera,
  AlertTriangle, Sparkles, RotateCcw, ChevronRight, Phone, Mail, Globe, MapPin, LayoutGrid, PanelTop, AlignCenter,
} from 'lucide-react';
import { VerifiedBadge } from '../VerifiedBadge';
import { ColorPicker } from './ColorPicker';
import { PaletteStudio, type IdentityChange } from './PaletteStudio';
import { BackgroundStudio } from './BackgroundStudio';
import { VISUAL_PRESETS, type VisualPreset } from '../../lib/visualPresets';
import { FONT_OPTIONS, getFontOption } from '../../lib/fonts';
import { CARD_THEMES, getCardThemeStyle, type CardTheme } from '../../lib/cardThemes';
import {
  GRADIENT_OPTIONS as GRADIENTS, SOLID_COLOR_OPTIONS as SOLID_COLORS, EXTRA_SOLID_HEX,
  isCssBackground, sanitizeCssBackground, isLightBackground, getDefaultBackground,
} from '../../lib/background';
import { normHex, readableText, worstContrast } from '../../lib/palette';
import type { PaletteMeta, ResolvedColors } from '../../lib/profileTheme';
import { FILLS, SHADOWS, SPACINGS, TEXT_SIZES, TITLE_WEIGHTS, PHOTO_SIZES, TYPE_PAIRINGS, TITLE_ALIGNS, type BioDesign, type ResolvedDesign } from '../../lib/bioDesign';
import { Segmented, Slider, Toggle } from '../freebio/editor/ui';

/* ─── contrato com o Perfil.tsx ─────────────────────────────── */

export interface VisualStudioCtx {
  cat?: string;
  /** Foto/logo (extrai cores da marca) e dados só para a prévia. */
  logoUrl: string;
  previewName: string;
  previewBio: string;

  /* identidade */
  primaryColor: string;
  secondaryColor: string;
  palette: PaletteMeta;
  resolved: ResolvedColors;
  logoColors: string[];
  brandColors: string[];
  studioLight: boolean;
  bgAgainst: { hexes: string[]; label: string };
  autoTextHex: string;
  hasImageBg: boolean;
  manualOverrides: number;
  applyIdentity: (next: IdentityChange) => void;
  resetToAuto: () => void;

  /* fundo */
  wallpaper: string;
  /** Capa do perfil: usada por "Combinar com a capa". */
  coverUrl?: string;
  setWallpaper: (v: string) => void;
  changeWallpaper: (v: string) => void;
  wallpaperTab: 'gradient' | 'solid' | 'custom' | 'imagem';
  setWallpaperTab: (v: 'gradient' | 'solid' | 'custom' | 'imagem') => void;
  openWallpaperUpload: () => void;

  /* textos */
  fontFamily: string;
  setFontFamily: (v: string) => void;
  nameColor: string; setNameColor: (v: string) => void;
  bioColor: string; setBioColor: (v: string) => void;
  mainTextColor: string; setMainTextColor: (v: string) => void;
  labelColor: string; setLabelColor: (v: string) => void;

  /* botões */
  buttonStyle: string; setButtonStyle: (v: string) => void;
  buttonColor: string; setButtonColor: (v: string) => void;
  appsColor: string; setAppsColor: (v: string) => void;
  linkStyle: 'grid' | 'list'; setLinkStyle: (v: 'grid' | 'list') => void;

  /* cartão */
  cardTheme: CardTheme; setCardTheme: (v: CardTheme) => void;
  opacity: number; setOpacity: (v: number) => void;
  blurAmount: number; setBlurAmount: (v: number) => void;
  borderRadius: number; setBorderRadius: (v: number) => void;

  /** Conta com selo azul (products.verified). Só informa o editor; o selo nunca vem de dados editáveis. */
  verified?: boolean;

  /** Campos do "Salvar contato" (.vcf) — vêm prontos do Perfil, com os mesmos inputs de sempre. */
  vcardSlot?: ReactNode;
  vcardCustom?: boolean;
  /** Botão “Salvar Contato” oculto no perfil público. */
  vcardHidden?: boolean;

  /**
   * Design avançado (mesmas opções do editor do link na bio): preenchimento, sombra e texto dos botões,
   * combinação de fontes, tamanho e peso do texto, foto e espaço entre links. Guardado em `__design`.
   * Sem isto, o estúdio funciona como antes.
   */
  design?: {
    value: ResolvedDesign;
    /** Só o que o cliente mexeu (para saber se um toggle está explicitamente ligado). */
    raw: BioDesign;
    set: (patch: Partial<BioDesign>) => void;
  };

  /**
   * O que este tipo de página sabe desenhar. O Perfil completo usa tudo (padrão). O link na bio
   * (grátis e Pro) usa o MESMO estúdio, mas só mostra o que a página pública dele realmente aplica —
   * assim nenhum controle fica "morto".
   */
  scope?: VisualStudioScope;
}

export interface VisualStudioScope {
  fonts?: boolean;       // painel "Textos" (fonte + cores de texto)
  card?: boolean;        // painel "Cartão"
  contact?: boolean;     // painel "Salvar contato"
  imageBg?: boolean;     // aba "Imagem" no fundo
  appsColor?: boolean;   // cor dos apps
  linkLayout?: boolean;  // grade/lista dos links
  buttonFormats?: { id: string; label: string }[];
  /** true = a prévia aparece dentro dos painéis em qualquer tela (página sem telefone fixo ao lado). */
  livePreview?: boolean;
}

const BUTTON_FORMATS = [
  { id: 'rounded-full', label: 'Pílula' },
  { id: 'rounded-2xl', label: 'Suave' },
  { id: 'rounded-lg', label: 'Padrão' },
  { id: 'rounded-none', label: 'Reto' },
];

const FORMAT_LABEL = (id: string, list: { id: string; label: string }[] = BUTTON_FORMATS) => list.find(b => b.id === id)?.label || 'Suave';

/* ─── prévia ao vivo ───────────────────────────────────────── */

function LookPreview({ c, compact = false }: { c: VisualStudioCtx; compact?: boolean }) {
  const wp = c.resolved.wallpaper || '';
  const isImg = wp.startsWith('http') || wp.startsWith('data:');
  const css = isImg ? null : sanitizeCssBackground(wp);
  const bgClass = isImg || css ? '' : (wp || getDefaultBackground(c.cat));
  const light = isLightBackground(wp || getDefaultBackground(c.cat));
  const text = light ? '#18181b' : '#ffffff';
  const sub = light ? '#52525b' : 'rgba(255,255,255,0.7)';
  const cardBg = light ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.10)';
  const btn = normHex(c.resolved.buttonColor) || '#4DB5FF';
  const apps = normHex(c.resolved.appsColor);
  const font = getFontOption(c.fontFamily).family;
  const radius = `${c.borderRadius}px`;
  const bgStyle = isImg
    ? { backgroundImage: `url(${wp})`, backgroundSize: 'cover', backgroundPosition: 'center' }
    : css ? { background: css } : {};
  const AppIcons = [Phone, Mail, Globe, MapPin];

  return (
    <div className={`relative overflow-hidden rounded-2xl border border-white/10 ${bgClass}`} style={{ ...bgStyle, fontFamily: font }}>
      {isImg && <div className="absolute inset-0 bg-black/45" />}
      <div className={`relative flex items-center gap-3.5 ${compact ? 'p-3' : 'p-4'}`}>
        <div className="h-14 w-14 shrink-0 overflow-hidden rounded-full border-2" style={{ borderColor: c.resolved.primary, backgroundColor: cardBg }}>
          {c.logoUrl
            ? <img src={c.logoUrl} alt="" className="h-full w-full object-cover" />
            : <div className="flex h-full w-full items-center justify-center text-lg font-bold" style={{ color: text }}>{(c.previewName || 'A').slice(0, 1).toUpperCase()}</div>}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold leading-tight" style={{ color: c.nameColor || text }}>{c.previewName || 'Seu nome'}</p>
          <p className="truncate text-[11px] leading-snug" style={{ color: c.bioColor || sub }}>{c.previewBio || 'Sua bio aparece aqui'}</p>
        </div>
      </div>
      <div className={`relative flex items-center gap-2 ${compact ? 'px-3 pb-3' : 'px-4 pb-4'}`}>
        <span
          className={`flex-1 truncate px-3 py-2 text-center text-[11px] font-bold shadow ${c.buttonStyle || 'rounded-2xl'}`}
          style={{ backgroundColor: btn, color: readableText(btn) }}
        >
          Salvar contato
        </span>
        {AppIcons.map((Icon, i) => (
          <span
            key={i}
            className="flex h-9 w-9 shrink-0 items-center justify-center"
            style={{ backgroundColor: apps ? `${apps}33` : cardBg, borderRadius: radius, color: apps || text }}
          >
            <Icon className="h-4 w-4" />
          </span>
        ))}
      </div>
    </div>
  );
}

/* ─── bottom sheet ─────────────────────────────────────────── */

function Sheet({ title, onClose, preview, previewAlways, children }: { title: string; onClose: () => void; preview?: ReactNode; previewAlways?: boolean; children: ReactNode }) {
  // A barra do topo do editor (com o botão Salvar) fica fora do painel e continua clicável:
  // o painel só cobre a área abaixo dela. Sem isso, tocar em Salvar com um painel aberto só fechava o painel.
  const [barBottom, setBarBottom] = useState(0);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    const measure = () => {
      const bar = document.querySelector('[data-editor-bar]') as HTMLElement | null;
      const b = bar ? Math.round(bar.getBoundingClientRect().bottom) : 0;
      setBarBottom(Math.min(Math.max(0, b), Math.round(window.innerHeight * 0.4)));
    };
    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, { passive: true });
    return () => { window.removeEventListener('resize', measure); window.removeEventListener('scroll', measure); };
  }, []);

  return createPortal(
    <div className="pointer-events-none fixed inset-0 z-[250]" role="dialog" aria-modal="true" aria-label={title} style={{ ['--sheet-top' as any]: `${barBottom}px` }}>
      <style>{'@keyframes vsSheetUp{from{transform:translateY(28px);opacity:0}to{transform:none;opacity:1}}'}</style>
      {/* No desktop o telefone fica ao lado: sem escurecer a tela. No celular, escurece de leve (menos a barra com o Salvar). */}
      <div className="pointer-events-auto absolute inset-x-0 bottom-0 bg-black/40 lg:pointer-events-none lg:bg-transparent [body[data-studio]_&]:pointer-events-none [body[data-studio]_&]:bg-transparent" style={{ top: barBottom }} onClick={onClose} />
      <div
        className="pointer-events-auto absolute inset-x-0 bottom-0 mx-auto flex max-h-[min(82dvh,calc(100dvh_-_var(--sheet-top)_-_8px))] [body[data-studio]_&]:max-h-[54dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-white/10 bg-[#141416] shadow-2xl shadow-black/60 lg:left-60 lg:right-auto lg:mx-0 lg:max-h-[calc(100dvh-4.5rem)] lg:w-[440px] lg:max-w-none lg:rounded-tl-none xl:w-[500px] 2xl:w-[580px]"
        style={{ animation: 'vsSheetUp .22s ease-out' }}
      >
        <div className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-white/15 lg:hidden" />
        <div className="flex shrink-0 items-center justify-between px-5 pb-2 pt-3">
          <p className="text-base font-bold text-white">{title}</p>
          <button type="button" onClick={onClose} aria-label="Fechar" className="flex h-10 w-10 items-center justify-center rounded-full bg-white/[0.06] text-zinc-300 hover:bg-white/10">
            <X className="h-4 w-4" />
          </button>
        </div>
        {preview && <div className={`shrink-0 px-5 pb-3 ${previewAlways ? '' : 'lg:hidden'}`}>{preview}</div>}
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain border-t border-white/5 px-5 pb-8 pt-5">
          {children}
        </div>
      </div>
    </div>,
    document.body,
  );
}

/* ─── pecinhas ─────────────────────────────────────────────── */

const labelCls = 'mb-2.5 text-[11px] font-bold uppercase tracking-wider text-zinc-500';
const optCls = (on: boolean) =>
  `rounded-2xl border-2 text-left transition-all ${on ? 'border-neon-500 bg-white/[0.07]' : 'border-white/8 bg-white/[0.02] hover:border-white/20'}`;

function Tile({ icon: Icon, title, summary, thumb, onClick }: { icon: any; title: string; summary: string; thumb: ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex min-h-[84px] items-center gap-3 rounded-2xl border border-white/8 bg-white/[0.025] p-3.5 text-left transition-all hover:border-white/20 hover:bg-white/[0.05] active:scale-[0.98]"
    >
      <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-white/[0.04]">{thumb}</span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5 text-[13px] font-bold text-white"><Icon className="h-3.5 w-3.5 text-zinc-400" />{title}</span>
        <span className="mt-0.5 block truncate text-[11px] text-zinc-500">{summary}</span>
      </span>
      <ChevronRight className="h-4 w-4 shrink-0 text-zinc-600 transition-transform group-hover:translate-x-0.5" />
    </button>
  );
}

function Range({ label, value, unit, min, max, onChange }: { label: string; value: number; unit: string; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">{label}</p>
        <span className="font-mono text-[11px] text-zinc-400">{value}{unit}</span>
      </div>
      <input type="range" min={min} max={max} value={value} onChange={e => onChange(Number(e.target.value))} className="w-full accent-neon-500" />
    </div>
  );
}

/** Miniatura de um modelo pronto. */
function PresetCard({ p, active, onPick }: { p: VisualPreset; active: boolean; onPick: () => void }) {
  const css = sanitizeCssBackground(p.wallpaper) || '#111';
  const btn = normHex(p.primary) || '#4DB5FF';
  const light = isLightBackground(p.wallpaper);
  const font = getFontOption(p.fontFamily).family;
  return (
    <button
      type="button"
      onClick={onPick}
      aria-pressed={active}
      className={`relative w-[104px] shrink-0 snap-start overflow-hidden rounded-2xl border-2 text-left transition-all active:scale-[0.97] ${active ? 'border-neon-500 shadow-lg shadow-neon-500/20' : 'border-white/10 hover:border-white/30'}`}
    >
      <div className="flex h-[132px] flex-col items-center justify-center gap-1.5 px-2" style={{ background: css, fontFamily: font }}>
        <span className="h-7 w-7 rounded-full border-2" style={{ borderColor: btn, backgroundColor: light ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.14)' }} />
        <span className="text-[10px] font-bold" style={{ color: light ? '#18181b' : '#fff' }}>Aa Seu nome</span>
        <span className={`w-full py-1 text-center text-[8px] font-bold ${p.buttonStyle}`} style={{ backgroundColor: btn, color: readableText(btn) }}>Botão</span>
        <span className={`w-full py-1 text-center text-[8px] font-bold ${p.buttonStyle}`} style={{ backgroundColor: light ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,255,0.12)', color: light ? '#18181b' : '#fff' }}>Link</span>
      </div>
      <div className="bg-[#141416] px-2 py-1.5">
        <p className="truncate text-[11px] font-bold text-white">{p.nome}</p>
      </div>
      {active && (
        <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-neon-500 text-white"><Check className="h-3 w-3" /></span>
      )}
    </button>
  );
}

/* ─── componente principal ─────────────────────────────────── */

type SheetId = 'fundo' | 'capa' | 'cores' | 'textos' | 'botoes' | 'foto' | 'layout' | 'secoes' | 'cartao' | 'contato';

export function VisualStudio({ c }: { c: VisualStudioCtx }) {
  const sc = {
    fonts: true, card: true, contact: true, imageBg: true, appsColor: true, linkLayout: true,
    buttonFormats: BUTTON_FORMATS, livePreview: false, ...(c.scope || {}),
  };
  const [open, setOpen] = useState<SheetId | null>(null);
  const [bgTone, setBgTone] = useState<'all' | 'dark' | 'light'>('all');
  const [showTextColors, setShowTextColors] = useState(false);
  const close = () => setOpen(null);

  /* modelo ativo = tudo igual ao de algum modelo */
  const lc = (v: string) => (v || '').trim().toLowerCase();
  const activePreset = VISUAL_PRESETS.find(p =>
    lc(p.wallpaper) === lc(c.wallpaper) && lc(p.primary) === lc(c.primaryColor) && lc(p.secondary) === lc(c.secondaryColor)
    && (!sc.fonts || p.fontFamily === c.fontFamily) && p.buttonStyle === c.buttonStyle && (!sc.card || p.cardTheme === c.cardTheme),
  );

  const applyPreset = (p: VisualPreset) => {
    if (c.hasImageBg && !window.confirm('Este modelo troca a imagem de fundo atual. Continuar?')) return;
    // 1) identidade (limpa ajustes manuais de cor → tudo volta a combinar) 2) peças do modelo por cima
    c.applyIdentity({ primary: p.primary, secondary: p.secondary, mode: p.mode, colors: c.logoColors, source: 'preset' });
    c.setWallpaper(p.wallpaper);
    c.setFontFamily(p.fontFamily);
    c.setButtonStyle(p.buttonStyle);
    c.setCardTheme(p.cardTheme);
    c.setBorderRadius(p.borderRadius);
    c.setOpacity(p.opacity);
    c.setBlurAmount(p.blur);
  };

  /* diagnóstico de contraste das cores manuais */
  const samples = c.bgAgainst.hexes;
  const issues: { label: string; fix: () => void }[] = [];
  const check = (label: string, val: string, min: number, fix: () => void) => {
    const h = normHex(val);
    if (h && worstContrast(h, samples) < min) issues.push({ label, fix });
  };
  check('Cor do nome', c.nameColor, 3, () => c.setNameColor(''));
  check('Cor da bio', c.bioColor, 3, () => c.setBioColor(''));
  check('Cor do texto principal', c.mainTextColor, 3, () => c.setMainTextColor(''));
  check('Cor dos títulos', c.labelColor, 3, () => c.setLabelColor(''));
  check('Cor dos botões', c.buttonColor, 1.6, () => c.setButtonColor(''));
  check('Cor dos apps', c.appsColor, 1.6, () => c.setAppsColor(''));
  const fixAll = () => issues.forEach(i => i.fix());

  const manualCount = Math.max(0, c.manualOverrides - (activePreset && !c.hasImageBg ? 1 : 0));
  const preview = <LookPreview c={c} compact />;
  const btnHex = normHex(c.resolved.buttonColor) || '#4DB5FF';

  const bgSummary = c.hasImageBg ? 'Imagem' : c.wallpaper ? (isCssBackground(c.wallpaper) ? 'Degradê / cor' : 'Degradê pronto') : 'Automático';
  const modeLabel = c.resolved.mode === 'light' ? 'Claro' : c.resolved.mode === 'brand' ? 'Marca' : c.resolved.mode === 'dark' ? 'Escuro' : 'Manual';

  const gradientList = GRADIENTS.filter(g => bgTone === 'all' || (bgTone === 'light' ? g.light : !g.light));
  const solidList = [...SOLID_COLORS, ...EXTRA_SOLID_HEX].filter(s => bgTone === 'all' || (bgTone === 'light' ? s.light : !s.light));

  const textColors: { label: string; hint: string; value: string; set: (v: string) => void }[] = [
    { label: 'Nome', hint: 'Nome (ou empresa) no topo do perfil.', value: c.nameColor, set: c.setNameColor },
    { label: 'Bio', hint: 'Bio curta e descrição abaixo do nome.', value: c.bioColor, set: c.setBioColor },
    { label: 'Texto principal', hint: 'Contato, mais informações e depoimentos.', value: c.mainTextColor, set: c.setMainTextColor },
    { label: 'Títulos das seções', hint: 'Só os títulos (ex.: "Telefone"), separado dos valores.', value: c.labelColor, set: c.setLabelColor },
  ];

  return (
    <div className="space-y-5">
      {/* prévia ao vivo (celular). No desktop o telefone já fica ao lado. */}
      <div className={sc.livePreview ? 'hidden' : 'lg:hidden'}>
        <div className="mb-2 flex items-center gap-2">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
          <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">Prévia ao vivo</p>
        </div>
        {preview}
      </div>

      {/* diagnóstico */}
      {issues.length > 0 ? (
        <div className="rounded-2xl border border-rose-500/25 bg-rose-500/10 p-4">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-bold text-rose-200">{issues.length === 1 ? '1 cor difícil de ler' : `${issues.length} cores difíceis de ler`} sobre o fundo</p>
              <p className="mt-0.5 text-[11.5px] leading-relaxed text-rose-300/80">{issues.map(i => i.label).join(' · ')}</p>
            </div>
          </div>
          <button type="button" onClick={fixAll} className="mt-3 w-full rounded-xl bg-rose-500/25 py-2.5 text-xs font-bold text-rose-100 hover:bg-rose-500/35">Corrigir tudo (voltar ao automático)</button>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/8 bg-white/[0.025] px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <Check className="h-4 w-4 shrink-0 text-emerald-400" />
            <p className="truncate text-[12px] text-zinc-400">{manualCount ? `Tudo legível · ${manualCount} ajuste(s) manual(is)` : 'Tudo automático e combinando'}</p>
          </div>
          {manualCount > 0 && (
            <button type="button" onClick={c.resetToAuto} className="flex shrink-0 items-center gap-1 rounded-lg bg-white/[0.06] px-2.5 py-1.5 text-[11px] font-bold text-zinc-300 hover:bg-white/10">
              <RotateCcw className="h-3 w-3" /> Automático
            </button>
          )}
        </div>
      )}

      {/* modelos */}
      <div>
        <div className="mb-2.5 flex items-end justify-between">
          <div>
            <p className="flex items-center gap-1.5 text-sm font-bold text-white"><Sparkles className="h-3.5 w-3.5 text-neon-400" /> Modelos</p>
            <p className="mt-0.5 text-[11px] text-zinc-500">Um toque aplica cores, fundo, fonte e botões já combinados.</p>
          </div>
          {!activePreset && <span className="rounded-full bg-white/[0.06] px-2.5 py-1 text-[10px] font-bold text-zinc-400">Personalizado</span>}
        </div>
        <div className="-mx-4 flex snap-x gap-2.5 overflow-x-auto px-4 pb-2 hide-scrollbar" style={{ scrollbarWidth: 'none' }}>
          {VISUAL_PRESETS.map(p => <PresetCard key={p.id} p={p} active={activePreset?.id === p.id} onPick={() => applyPreset(p)} />)}
        </div>
      </div>

      {/* atalhos */}
      <div>
        <p className="mb-2.5 text-sm font-bold text-white">Personalizar</p>
        <div className="grid gap-2.5 sm:grid-cols-2">
          <Tile icon={ImageIcon} title="Fundo" summary={bgSummary} onClick={() => setOpen('fundo')}
            thumb={<span className="h-full w-full" style={c.hasImageBg ? { backgroundImage: `url(${c.resolved.wallpaper})`, backgroundSize: 'cover' } : (isCssBackground(c.resolved.wallpaper) ? { background: c.resolved.wallpaper } : { background: c.studioLight ? '#e5e7eb' : '#18181b' })} />} />
          {c.design && (
            <Tile icon={PanelTop} title="Capa" summary={c.design.value.coverH > 0 ? `${c.design.value.coverH}px${c.design.value.coverTop > 0 ? ` · +${c.design.value.coverTop}px para baixo` : ''}` : 'Altura livre e mistura com o fundo'} onClick={() => setOpen('capa')}
              thumb={<span className="block h-6 w-8 rounded-md" style={{ background: 'linear-gradient(to bottom, rgba(255,255,255,0.45), rgba(255,255,255,0))' }} />} />
          )}
          <Tile icon={Palette} title="Cores da marca" summary={`${modeLabel}${c.resolved.auto ? ' · automático' : ''}`} onClick={() => setOpen('cores')}
            thumb={<span className="flex -space-x-1.5"><span className="h-5 w-5 rounded-full border-2 border-[#141416]" style={{ backgroundColor: c.primaryColor }} /><span className="h-5 w-5 rounded-full border-2 border-[#141416]" style={{ backgroundColor: c.secondaryColor }} /></span>} />
          {sc.fonts && (
          <Tile icon={Type} title="Textos" summary={getFontOption(c.fontFamily).label} onClick={() => setOpen('textos')}
              thumb={<span className="text-base font-bold text-white" style={{ fontFamily: getFontOption(c.fontFamily).family }}>Aa</span>} />
          )}
          <Tile icon={MousePointerClick} title="Botões e apps" summary={sc.linkLayout ? `${FORMAT_LABEL(c.buttonStyle, sc.buttonFormats)} · ${c.linkStyle === 'grid' ? 'Grade' : 'Lista'}` : FORMAT_LABEL(c.buttonStyle, sc.buttonFormats)} onClick={() => setOpen('botoes')}
            thumb={<span className={`h-4 w-8 ${c.buttonStyle}`} style={{ backgroundColor: btnHex }} />} />
          {c.design && (
            <Tile icon={Camera} title="Foto do perfil" summary={c.design.value.showPhoto ? (PHOTO_SIZES.find(x => x.id === c.design!.value.photoSize)?.name || 'Média') : 'Oculta'} onClick={() => setOpen('foto')}
              thumb={<span className="h-6 w-6 rounded-full border border-white/25 bg-white/10" />} />
          )}
          {c.design && (
            <Tile icon={LayoutGrid} title="Espaço e layout" summary={SPACINGS.find(x => x.id === c.design!.value.spacing)?.name || 'Padrão'} onClick={() => setOpen('layout')}
              thumb={<span className="flex w-7 flex-col gap-1"><span className="h-1.5 rounded-full bg-white/30" /><span className="h-1.5 rounded-full bg-white/30" /></span>} />
          )}
          {c.design && (
            <Tile icon={AlignCenter} title="Seções e selo" summary={`${({ auto: 'Fundo automático', none: 'Sem fundo', custom: 'Fundo com cor' } as const)[c.design.value.secBg]} · títulos ${(TITLE_ALIGNS.find(x => x.id === c.design!.value.titleAlign)?.name || 'Esquerda').toLowerCase()}`} onClick={() => setOpen('secoes')}
              thumb={<span className="flex w-7 flex-col gap-1"><span className="h-1 w-full rounded-full bg-white/50" /><span className="h-2.5 rounded-md bg-white/15" /><span className="h-2.5 rounded-md bg-white/25" /></span>} />
          )}
          {sc.card && (
          <Tile icon={Layers} title="Cartão" summary={`${CARD_THEMES.find(t => t.id === c.cardTheme)?.label || 'Vidro'} · ${c.borderRadius}px`} onClick={() => setOpen('cartao')}
              thumb={<span className="h-7 w-8 border border-white/25 bg-white/10" style={{ borderRadius: Math.min(c.borderRadius, 14) }} />} />
          )}
          {sc.contact && (
          <Tile icon={Contact} title="Salvar contato" summary={c.vcardHidden ? 'Botão oculto' : c.vcardCustom ? 'Personalizado' : 'Usa os dados do perfil'} onClick={() => setOpen('contato')}
              thumb={<Contact className="h-5 w-5 text-zinc-300" />} />
          )}
        </div>
      </div>

      {/* ─── painéis ─── */}

      {open === 'fundo' && (
        <Sheet previewAlways={sc.livePreview} title="Fundo" onClose={close} preview={preview}>
          <CoverMatch cover={c.coverUrl} current={c.wallpaper} onApply={c.changeWallpaper} />
          <div className="flex gap-1 rounded-xl border border-white/5 bg-white/[0.03] p-1">
            {(['gradient', 'solid', 'custom', 'imagem'] as const).filter(t => t !== 'imagem' || sc.imageBg).map(t => (
              <button key={t} type="button" onClick={() => c.setWallpaperTab(t)}
                className={`min-h-[40px] flex-1 rounded-lg text-[11px] font-bold transition-all ${c.wallpaperTab === t ? 'bg-white/10 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}>
                {t === 'gradient' ? 'Degradês' : t === 'solid' ? 'Cores' : t === 'custom' ? 'Criar' : 'Imagem'}
              </button>
            ))}
          </div>

          {c.wallpaperTab === 'custom' ? (
            <BackgroundStudio value={c.wallpaper || c.resolved.wallpaper} onChange={c.changeWallpaper} suggestions={c.brandColors} />
          ) : c.wallpaperTab === 'imagem' && sc.imageBg ? (
            <div>
              <button type="button" onClick={c.openWallpaperUpload}
                className="group relative flex h-44 w-full flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-white/10 bg-white/[0.03] transition-all hover:border-neon-500/50">
                {c.hasImageBg
                  ? (<><img src={c.wallpaper} alt="" className="h-full w-full object-cover" /><div className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition-opacity group-hover:opacity-100"><Camera className="h-6 w-6 text-white" /></div></>)
                  : (<><ImageIcon className="mb-1.5 h-6 w-6 text-zinc-600" /><span className="text-[11px] text-zinc-500">Enviar imagem de fundo · retrato 9:16</span></>)}
              </button>
              {c.hasImageBg && <button type="button" onClick={() => c.changeWallpaper('')} className="mt-2 text-[11px] font-bold text-red-400 hover:text-red-300">Remover imagem de fundo</button>}
              <p className="mt-2 text-[11px] leading-relaxed text-zinc-600">Sobre imagens o perfil aplica um escurecimento automático para o texto continuar legível.</p>
            </div>
          ) : (
            <div>
              <div className="mb-3 flex gap-1.5">
                {([['all', 'Todos'], ['dark', 'Escuros'], ['light', 'Claros']] as const).map(([id, label]) => (
                  <button key={id} type="button" onClick={() => setBgTone(id)}
                    className={`rounded-full border px-3 py-1.5 text-[11px] font-bold transition-all ${bgTone === id ? 'border-neon-500 bg-white/[0.07] text-white' : 'border-white/10 text-zinc-500 hover:text-zinc-300'}`}>{label}</button>
                ))}
              </div>
              <div className="grid grid-cols-5 gap-2">
                <button type="button" onClick={() => c.changeWallpaper('')}
                  className={`flex aspect-square items-center justify-center rounded-xl border-2 bg-zinc-900 transition-all ${!c.wallpaper ? 'border-neon-500' : 'border-white/5 hover:border-white/15'}`}>
                  <span className="text-[9px] font-bold text-zinc-400">Auto</span>
                </button>
                {(c.wallpaperTab === 'gradient' ? gradientList : solidList).map(w => (
                  <button key={w.id} type="button" aria-label={w.label} title={w.label} onClick={() => c.changeWallpaper(w.value)}
                    className={`relative aspect-square overflow-hidden rounded-xl border-2 transition-all ${c.wallpaper === w.value ? 'scale-[1.05] border-neon-500' : 'border-white/5 hover:border-white/20'}`}>
                    <div className={`absolute inset-0 ${isCssBackground(w.value) ? '' : w.value}`} style={isCssBackground(w.value) ? { background: w.value } : undefined} />
                    {c.wallpaper === w.value && <div className="absolute inset-0 flex items-center justify-center"><Check className="h-4 w-4 text-white drop-shadow" /></div>}
                  </button>
                ))}
              </div>
            </div>
          )}
          <p className="rounded-xl bg-white/[0.03] px-3.5 py-3 text-[11.5px] leading-relaxed text-zinc-500">
            Ao trocar o fundo, textos e botões que ficariam ilegíveis voltam sozinhos para o automático. Texto automático: <b className="text-zinc-300">{c.studioLight ? 'escuro' : 'claro'}</b>.
          </p>
        </Sheet>
      )}

      {open === 'cores' && (
        <Sheet previewAlways={sc.livePreview} title="Cores da marca" onClose={close} preview={preview}>
          <PaletteStudio
            logoUrl={c.logoUrl}
            primary={c.primaryColor}
            secondary={c.secondaryColor}
            mode={c.resolved.mode}
            fallbackMode={c.studioLight ? 'light' : 'dark'}
            brand={c.logoColors}
            onChange={c.applyIdentity}
          />
          <div className={`flex items-center justify-between gap-3 rounded-xl px-3.5 py-3 text-[11.5px] ${manualCount ? 'bg-rose-500/10 text-rose-300' : 'bg-white/[0.03] text-zinc-400'}`}>
            <span>{manualCount ? `${manualCount} ajuste(s) manual(is) de cor ativo(s).` : 'Nenhum ajuste manual: tudo automático e combinando.'}</span>
            {manualCount > 0 && <button type="button" onClick={c.resetToAuto} className="shrink-0 rounded-lg bg-rose-500/20 px-2.5 py-1 font-bold text-rose-200 hover:bg-rose-500/30">Voltar ao automático</button>}
          </div>
        </Sheet>
      )}

      {open === 'textos' && (
        <Sheet previewAlways={sc.livePreview} title="Textos" onClose={close} preview={preview}>
          {c.design && (
            <div className="space-y-5 rounded-2xl border border-white/5 bg-white/[0.02] p-4">
              <div>
                <p className={labelCls}>Combinações de fontes</p>
                <div className="grid grid-cols-2 gap-2">
                  {TYPE_PAIRINGS.map(tp => {
                    const on = c.design!.value.fontTitle === tp.title && c.design!.value.fontBody === tp.body;
                    return (
                      <button key={tp.id} type="button" aria-pressed={on} onClick={() => c.design!.set({ fontTitle: tp.title, fontBody: tp.body })} className={`p-3 text-left ${optCls(on)}`}>
                        <p className="text-sm font-bold leading-tight text-white" style={{ fontFamily: getFontOption(tp.title).family }}>{tp.name}</p>
                        <p className="mt-1 truncate text-[10px] text-zinc-500">{tp.fit}</p>
                      </button>
                    );
                  })}
                </div>
                {(c.design.value.fontTitle || c.design.value.fontBody) && (
                  <button type="button" onClick={() => c.design!.set({ fontTitle: undefined, fontBody: undefined })} className="mt-2 text-[11px] font-bold text-neon-400 hover:underline">Voltar à fonte do perfil</button>
                )}
              </div>
              <Segmented label="Tamanho do texto" value={c.design.value.textSize} options={TEXT_SIZES} onChange={v => c.design!.set({ textSize: v })} />
              <Segmented label="Peso do nome" value={c.design.value.titleWeight} options={TITLE_WEIGHTS} onChange={v => c.design!.set({ titleWeight: v })} />
              <Toggle label="Cargo em letras maiúsculas" checked={c.design.raw.upperCargo === true} onChange={v => c.design!.set({ upperCargo: v ? true : undefined })} />
            </div>
          )}
          <div>
            <p className={labelCls}>{c.design ? 'Ou escolha uma fonte única para o perfil' : 'Fonte do perfil'}</p>
            <div className="grid grid-cols-2 gap-2">
              {FONT_OPTIONS.map(f => (
                <button key={f.id} type="button" onClick={() => c.setFontFamily(f.id)} className={`p-3 ${optCls(c.fontFamily === f.id)}`} style={{ fontFamily: f.family }}>
                  <p className="text-base font-bold leading-none text-white">Aa</p>
                  <p className="mt-1.5 truncate text-[10px] text-zinc-500">{f.label}</p>
                </button>
              ))}
            </div>
          </div>
          <div>
            <button type="button" onClick={() => setShowTextColors(v => !v)}
              className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-white/[0.02] px-3.5 py-3 text-left text-[12px] font-bold text-zinc-300 hover:border-white/25">
              <span>Cores dos textos <span className="font-normal text-zinc-500">· {textColors.some(t => t.value) ? 'personalizadas' : 'automáticas'}</span></span>
              <ChevronRight className={`h-4 w-4 text-zinc-500 transition-transform ${showTextColors ? 'rotate-90' : ''}`} />
            </button>
            {showTextColors && (
              <div className="mt-3 space-y-5 rounded-2xl border border-white/5 bg-white/[0.02] p-4">
                {textColors.map(t => (
                  <ColorPicker key={t.label} label={t.label} hint={t.hint} value={t.value} onChange={t.set}
                    against={c.bgAgainst} autoPreview={c.autoTextHex} suggestions={c.brandColors} />
                ))}
              </div>
            )}
          </div>
        </Sheet>
      )}

      {open === 'botoes' && (
        <Sheet previewAlways={sc.livePreview} title="Botões e apps" onClose={close} preview={preview}>
          <div>
            <p className={labelCls}>Formato dos botões</p>
            <div className={`grid gap-2 ${sc.buttonFormats.length === 3 ? 'grid-cols-3' : 'grid-cols-4'}`}>
              {sc.buttonFormats.map(b => (
                <button key={b.id} type="button" onClick={() => c.setButtonStyle(b.id)} className={`p-2.5 ${optCls(c.buttonStyle === b.id)}`}>
                  <div className={`mb-1.5 h-4 w-full ${b.id}`} style={{ backgroundColor: btnHex }} />
                  <p className="text-center text-[10px] font-bold text-zinc-400">{b.label}</p>
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-5 rounded-2xl border border-white/5 bg-white/[0.02] p-4">
            <ColorPicker label="Cor dos botões" value={c.buttonColor} onChange={c.setButtonColor} autoLabel="Automática"
              against={c.bgAgainst} minContrast={3} autoPreview={c.resolved.theme?.buttonColor || c.primaryColor} suggestions={c.brandColors}
              hint="Botões de ação (salvar contato, catálogo, avaliações). Automática = combina com o tema." />
            {sc.appsColor && (
            <ColorPicker label="Cor dos apps" value={c.appsColor} onChange={c.setAppsColor} autoLabel="Automática"
                against={c.bgAgainst} minContrast={1.6} autoPreview={c.resolved.appsColor || undefined} suggestions={c.brandColors}
                hint="Ícones de redes sociais (grade de aplicativos)." />
            )}
            <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
              <span className="text-[11px] leading-snug text-zinc-400">O texto do botão é automático: sempre legível sobre a cor escolhida.</span>
              <span className={`shrink-0 px-3 py-1.5 text-[11px] font-bold ${c.buttonStyle}`} style={{ backgroundColor: btnHex, color: readableText(btnHex) }}>Salvar contato</span>
            </div>
          </div>
          {c.design && (
            <div className="space-y-5 rounded-2xl border border-white/5 bg-white/[0.02] p-4">
              <Segmented label="Preenchimento" value={c.design.value.btnFill} options={FILLS} cols={2} onChange={v => c.design!.set({ btnFill: v })} />
              {c.design.value.btnFill !== 'solid' && (
                <Slider label="Opacidade do botão" value={c.design.value.surfaceOpacity} min={10} max={100} unit="%" onChange={v => c.design!.set({ surfaceOpacity: v })} />
              )}
              <ColorPicker label="Cor do texto do botão" value={c.design.value.btnText} onChange={v => c.design!.set({ btnText: v || undefined })} autoLabel="Automática" suggestions={c.brandColors}
                hint="Automática = sempre legível sobre o botão." />
              <Segmented label="Sombra" value={c.design.value.btnShadow} options={SHADOWS} onChange={v => c.design!.set({ btnShadow: v })} />
              {c.design.value.btnShadow !== 'none' && (
                <ColorPicker label={c.design.value.btnShadow === 'hard' ? 'Cor da sombra e da borda' : 'Cor da sombra'} autoLabel="Automática"
                  hint={c.design.value.btnShadow === 'hard' ? 'Sombra deslocada com borda, estilo adesivo.' : 'Brilho suave da cor escolhida atrás do botão.'} value={c.design.value.btnShadowColor} suggestions={c.brandColors} onChange={v => c.design!.set({ btnShadowColor: v || undefined })} />
              )}
              <p className="text-[11px] leading-relaxed text-zinc-600">Vale para os botões de ação e para os links livres da página.</p>
            </div>
          )}
          {sc.linkLayout && (
          <div className="flex items-center justify-between rounded-2xl border border-white/5 bg-white/[0.02] p-4">
              <div>
                <p className="text-sm font-bold text-white">Layout dos links</p>
                <p className="text-[11px] text-zinc-500">Grade ou lista vertical</p>
              </div>
              <div className="flex gap-0.5 rounded-lg border border-white/5 bg-white/5 p-0.5">
                {(['grid', 'list'] as const).map(l => (
                  <button key={l} type="button" onClick={() => c.setLinkStyle(l)}
                    className={`min-h-[36px] rounded-md px-3.5 text-[11px] font-bold transition-all ${c.linkStyle === l ? 'bg-neon-600 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}>{l === 'grid' ? 'Grade' : 'Lista'}</button>
                ))}
              </div>
            </div>
          )}
        </Sheet>
      )}

      {open === 'capa' && c.design && (
        <Sheet previewAlways={sc.livePreview} title="Capa" onClose={close} preview={preview}>
          <div className="space-y-4 rounded-2xl border border-white/5 bg-white/[0.02] p-4">
            <p className="text-[12px] leading-relaxed text-zinc-400">
              O fundo e a capa são uma coisa só: em vez de linha de divisão, a capa some em degradê no fundo.
              Ajuste o tamanho, onde ela fica na página e o quanto ela se mistura.
            </p>
            <CoverControls value={c.design.value} set={c.design.set} hasImage={!!c.coverUrl} />
          </div>
        </Sheet>
      )}

      {open === 'foto' && c.design && (
        <Sheet previewAlways={sc.livePreview} title="Foto do perfil" onClose={close} preview={preview}>
          <div className="space-y-5 rounded-2xl border border-white/5 bg-white/[0.02] p-4">
            <Toggle label="Mostrar foto na página" hint="Desligue se o seu logo já ocupa o lugar dela." checked={c.design.value.showPhoto} onChange={v => c.design!.set({ showPhoto: v ? undefined : false })} />
            {c.design.value.showPhoto && (
              <>
                <Segmented label="Tamanho" value={c.design.value.photoSize} options={PHOTO_SIZES} onChange={v => c.design!.set({ photoSize: v })} />
                <Toggle label="Borda colorida ao redor da foto" checked={c.design.value.photoBorder} onChange={v => c.design!.set({ photoBorder: v ? undefined : false })} />
              </>
            )}
            <p className="text-[11px] leading-relaxed text-zinc-600">A forma da foto (círculo, arredondada, retrato) continua em Fotos.</p>
          </div>
        </Sheet>
      )}

      {open === 'layout' && c.design && (
        <Sheet previewAlways={sc.livePreview} title="Espaço e layout" onClose={close} preview={preview}>
          <div className="space-y-5 rounded-2xl border border-white/5 bg-white/[0.02] p-4">
            <Segmented label="Espaço entre os links" value={c.design.value.spacing} options={SPACINGS} onChange={v => c.design!.set({ spacing: v })} />
            <p className="text-[11px] leading-relaxed text-zinc-600">Vale para a lista de Links livres. Grade ou lista dos ícones de redes fica em Botões e apps.</p>
          </div>
        </Sheet>
      )}

      {open === 'secoes' && c.design && (() => {
        const D = c.design.value;
        const raw = c.design.raw;
        const set = c.design.set;
        return (
          <Sheet previewAlways={sc.livePreview} title="Seções e selo" onClose={close} preview={preview}>
            <div className="space-y-5 rounded-2xl border border-white/5 bg-white/[0.02] p-4">
              <Segmented
                label="Fundo das seções"
                value={D.secBg}
                options={[{ id: 'none', name: 'Sem fundo' }, { id: 'auto', name: 'Automático' }, { id: 'custom', name: 'Cor própria' }]}
                onChange={v => {
                  if (v === 'none') set({ secBg: undefined, secBgColor: undefined, secBgOpacity: undefined, secBgHeader: undefined });
                  else if (v === 'auto') set({ secBg: 'auto', secBgColor: undefined, secBgOpacity: undefined, secBgHeader: undefined });
                  else set({ secBg: 'custom', secBgColor: D.secBgColor || (c.studioLight ? '#ffffff' : '#000000') });
                }}
              />
              <p className="text-[11px] leading-relaxed text-zinc-600">
                {D.secBg === 'auto' && 'As faixas atrás de Links, Contato, Informações etc. usam um tom automático do tema, o que cria uma divisão entre o topo e as seções.'}
                {D.secBg === 'none' && 'Sem faixas: o topo e as seções ficam direto sobre a imagem de fundo, sem linhas de divisão.'}
                {D.secBg === 'custom' && 'Escolha a cor das faixas de todas as seções e o quanto ela aparece.'}
              </p>
              {D.secBg !== 'custom' && (
                <Toggle label="Fundo atrás de foto, nome e bio" hint="Liga um painel translúcido com desfoque atrás do topo. Desligado, o texto fica direto sobre o fundo (aumente o escurecimento do fundo se precisar de mais leitura)." checked={D.headerPanel} onChange={v => set({ headerPanel: v ? true : undefined })} />
              )}
              {D.secBg === 'custom' && (
                <>
                  <ColorPicker label="Cor do fundo das seções" value={D.secBgColor} onChange={v => set({ secBgColor: v || undefined })} autoLabel="Automática" suggestions={c.brandColors}
                    hint="Vale para Links, Contato, Informações, Horários, Catálogo e demais blocos." />
                  <Slider label="Opacidade da cor" value={D.secBgOpacity} min={0} max={100} unit="%" onChange={v => set({ secBgOpacity: v })} />
                  <Toggle label="Aplicar também ao topo" hint="Foto, nome e bio ganham a mesma cor. Desligado, o topo mantém o fundo do cartão." checked={raw.secBgHeader === true} onChange={v => set({ secBgHeader: v ? true : undefined })} />
                </>
              )}
            </div>

            <div className="space-y-5 rounded-2xl border border-white/5 bg-white/[0.02] p-4">
              <Segmented
                label="Posição dos títulos das seções"
                value={D.titleAlign}
                options={TITLE_ALIGNS}
                onChange={v => set({ titleAlign: v })}
              />
              {raw.titleAlign !== undefined && (
                <button type="button" onClick={() => set({ titleAlign: undefined })} className="text-[11px] font-bold text-neon-400 hover:underline">Voltar ao padrão</button>
              )}
              <p className="text-[11px] leading-relaxed text-zinc-600">Vale para os títulos de todas as seções principais (Links, Redes &amp; Contato, Informações, Horários, Catálogo, blocos personalizados…).</p>
            </div>

            <div className="space-y-5 rounded-2xl border border-white/5 bg-white/[0.02] p-4">
              <div className="flex items-center gap-2">
                <VerifiedBadge size={18} />
                <p className="text-sm font-bold text-white">Selo de verificado</p>
              </div>
              {!c.verified && (
                <p className="rounded-xl bg-white/[0.03] px-3 py-2.5 text-[11.5px] leading-relaxed text-zinc-500">
                  Sua conta ainda não tem o selo. Estas escolhas ficam salvas e passam a valer assim que ele for concedido.
                </p>
              )}
              <Segmented
                label="Como mostrar"
                value={D.verifiedStyle}
                options={[{ id: 'pill', name: 'Selo e texto' }, { id: 'icon', name: 'Só o ícone' }]}
                onChange={v => set(v === 'pill' ? { verifiedStyle: undefined, verifiedPos: undefined } : { verifiedStyle: 'icon' })}
              />
              {D.verifiedStyle === 'icon' && (
                <Segmented
                  label="Onde fica o ícone"
                  value={D.verifiedPos}
                  options={[{ id: 'photo', name: 'Na foto ou logo' }, { id: 'name', name: 'Ao lado do nome' }]}
                  onChange={v => set({ verifiedPos: v === 'photo' ? undefined : v })}
                />
              )}
              <Toggle label="Mostrar também no rodapé" hint="Adiciona “Perfil verificado” com o selo no fim da página." checked={raw.verifiedFooter === true} onChange={v => set({ verifiedFooter: v ? true : undefined })} />
            </div>
          </Sheet>
        );
      })()}

      {open === 'cartao' && (
        <Sheet previewAlways={sc.livePreview} title="Cartão" onClose={close} preview={preview}>
          <div>
            <p className={labelCls}>Material do cartão</p>
            <div className="grid grid-cols-2 gap-2">
              {CARD_THEMES.map(t => (
                <button key={t.id} type="button" onClick={() => c.setCardTheme(t.id)} className={`p-2.5 ${optCls(c.cardTheme === t.id)}`}>
                  <div
                    className="mb-2 h-10 w-full rounded-xl"
                    style={{
                      ...getCardThemeStyle(t.id, { primary: c.primaryColor || '#4DB5FF', secondary: c.secondaryColor || '#4DB5FF', light: false }),
                      ...(t.id === 'glass' ? { background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)' } : {}),
                      ...(t.id === 'minimal' || t.id === 'outline' ? { background: 'transparent' } : {}),
                      ...(t.id === 'frosted' ? { background: 'rgba(255,255,255,0.14)' } : {}),
                    }}
                  />
                  <p className="text-xs font-bold text-white">{t.label}</p>
                  <p className="mt-0.5 text-[10px] leading-snug text-zinc-500">{t.desc}</p>
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-5 rounded-2xl border border-white/5 bg-white/[0.02] p-4">
            <Range label="Arredondamento dos cartões e ícones" value={c.borderRadius} unit="px" min={0} max={40} onChange={c.setBorderRadius} />
            <Range label="Opacidade do fundo dos cartões" value={c.opacity} unit="%" min={10} max={100} onChange={c.setOpacity} />
            <Range label="Desfoque do fundo" value={c.blurAmount} unit="px" min={0} max={40} onChange={c.setBlurAmount} />
          </div>
        </Sheet>
      )}

      {open === 'contato' && (
        <Sheet previewAlways={sc.livePreview} title="Salvar contato" onClose={close}>
          {c.vcardSlot}
        </Sheet>
      )}
    </div>
  );
}

export default VisualStudio;
