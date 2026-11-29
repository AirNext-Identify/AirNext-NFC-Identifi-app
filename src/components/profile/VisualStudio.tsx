/**
 * Estúdio Visual do perfil — substitui a antiga aba "Visual" (lista de seções colapsáveis).
 *
 * Visual no estilo Linktree: galeria de TEMAS em miniaturas de celular, prévia centralizada
 * (avatar, nome, bio, ícones e botões empilhados) e uma lista de atalhos para personalizar.
 *
 *  1. TEMAS: looks completos e já combinados; um toque aplica cores + fundo + fonte + botões + cartão.
 *  2. ATALHOS: Fundo · Cores · Textos · Botões · Cartão · Contato. Cada um abre um painel (bottom sheet)
 *     só com o que importa, com uma prévia ao vivo fixa no topo — o cliente vê o efeito enquanto edita.
 *  3. DIAGNÓSTICO: avisa quando uma cor manual ficaria ilegível e corrige com um toque.
 *
 * Não cria campos novos nem mexe na estrutura dos passos: todo estado continua no Perfil.tsx e é só
 * recebido/atualizado por aqui (`ctx`). O que o perfil público lê (`__wallpaper`, `__buttonStyle`…) não muda.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import {
  X, Check, Palette, Image as ImageIcon, Type, MousePointerClick, Layers, Contact, Camera,
  AlertTriangle, Sparkles, RotateCcw, ChevronRight, Phone, Mail, Globe, MapPin,
} from 'lucide-react';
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

  /** Campos do "Salvar contato" (.vcf) — vêm prontos do Perfil, com os mesmos inputs de sempre. */
  vcardSlot: ReactNode;
  vcardCustom: boolean;
}

const BUTTON_FORMATS = [
  { id: 'rounded-full', label: 'Pílula' },
  { id: 'rounded-2xl', label: 'Suave' },
  { id: 'rounded-lg', label: 'Padrão' },
  { id: 'rounded-none', label: 'Reto' },
];

const FORMAT_LABEL = (id: string) => BUTTON_FORMATS.find(b => b.id === id)?.label || 'Suave';

/* ─── prévia ao vivo (layout Linktree: tudo centralizado, botões empilhados) ─── */

function LookPreview({ c, compact = false }: { c: VisualStudioCtx; compact?: boolean }) {
  const wp = c.resolved.wallpaper || '';
  const isImg = wp.startsWith('http') || wp.startsWith('data:');
  const css = isImg ? null : sanitizeCssBackground(wp);
  const bgClass = isImg || css ? '' : (wp || getDefaultBackground(c.cat));
  const light = isLightBackground(wp || getDefaultBackground(c.cat));
  const text = light ? '#18181b' : '#ffffff';
  const sub = light ? '#52525b' : 'rgba(255,255,255,0.72)';
  const cardBg = light ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.12)';
  const cardBorder = light ? 'rgba(0,0,0,0.10)' : 'rgba(255,255,255,0.16)';
  const btn = normHex(c.resolved.buttonColor) || '#4DB5FF';
  const apps = normHex(c.resolved.appsColor);
  const font = getFontOption(c.fontFamily).family;
  const radius = `${c.borderRadius}px`;
  const bgStyle = isImg
    ? { backgroundImage: `url(${wp})`, backgroundSize: 'cover', backgroundPosition: 'center' }
    : css ? { background: css } : {};
  const AppIcons = [Phone, Mail, Globe, MapPin];
  const links = compact ? ['Salvar contato', 'WhatsApp'] : ['Salvar contato', 'WhatsApp', 'Instagram'];
  const avatar = compact ? 'h-12 w-12' : 'h-20 w-20';

  return (
    <div className={`relative overflow-hidden rounded-[28px] border border-white/10 ${bgClass}`} style={{ ...bgStyle, fontFamily: font }}>
      {isImg && <div className="absolute inset-0 bg-black/45" />}
      <div className={`relative mx-auto flex w-full max-w-[300px] flex-col items-center text-center ${compact ? 'gap-1.5 px-4 py-4' : 'gap-2.5 px-5 py-7'}`}>
        <div className={`${avatar} shrink-0 overflow-hidden rounded-full border-2`} style={{ borderColor: c.resolved.primary, backgroundColor: cardBg }}>
          {c.logoUrl
            ? <img src={c.logoUrl} alt="" className="h-full w-full object-cover" />
            : <div className="flex h-full w-full items-center justify-center text-xl font-bold" style={{ color: text }}>{(c.previewName || 'A').slice(0, 1).toUpperCase()}</div>}
        </div>
        <div className="w-full min-w-0">
          <p className={`truncate font-bold leading-tight ${compact ? 'text-[13px]' : 'text-base'}`} style={{ color: c.nameColor || text }}>{c.previewName || 'Seu nome'}</p>
          <p className={`${compact ? 'truncate' : 'line-clamp-2'} text-[11px] leading-snug`} style={{ color: c.bioColor || sub }}>{c.previewBio || 'Sua bio aparece aqui'}</p>
        </div>
        <div className="flex items-center justify-center gap-2">
          {AppIcons.map((Icon, i) => (
            <span key={i} className={`flex ${compact ? 'h-7 w-7' : 'h-8 w-8'} items-center justify-center`}
              style={{ backgroundColor: apps ? `${apps}33` : cardBg, borderRadius: radius, color: apps || text }}>
              <Icon className="h-3.5 w-3.5" />
            </span>
          ))}
        </div>
        <div className="mt-1 flex w-full flex-col gap-2">
          {links.map((label, i) => (
            <span key={label}
              className={`block w-full truncate px-4 py-2.5 text-center text-[12px] font-bold shadow-sm ${c.buttonStyle || 'rounded-2xl'}`}
              style={i === 0
                ? { backgroundColor: btn, color: readableText(btn) }
                : { backgroundColor: cardBg, color: text, border: `1px solid ${cardBorder}` }}>
              {label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ─── bottom sheet ─────────────────────────────────────────── */

function Sheet({ title, onClose, preview, children }: { title: string; onClose: () => void; preview?: ReactNode; children: ReactNode }) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') closeRef.current(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return createPortal(
    // A camada inteira não captura toque: no desktop a página (e a prévia do celular) continua usável ao lado do painel.
    <div className="pointer-events-none fixed inset-0 z-[250]" role="dialog" aria-modal="true" aria-label={title}>
      <style>{'@keyframes vsSheetUp{from{transform:translateY(28px);opacity:0}to{transform:none;opacity:1}}'}</style>
      {/* No celular escurece de leve e fecha ao tocar fora. No desktop não escurece. */}
      <div className="pointer-events-auto absolute inset-0 bg-black/40 lg:pointer-events-none lg:bg-transparent" onClick={onClose} />
      <div
        className="pointer-events-auto absolute inset-x-0 bottom-0 mx-auto flex max-h-[82dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-white/10 bg-[#141416] shadow-2xl shadow-black/60 lg:left-0 lg:right-auto lg:mx-0 lg:max-h-[calc(100dvh-4.5rem)] lg:w-[480px] lg:max-w-none lg:rounded-tl-none xl:w-[540px] 2xl:w-[600px]"
        style={{ animation: 'vsSheetUp .22s ease-out' }}
      >
        <div className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-white/15 lg:hidden" />
        <div className="flex shrink-0 items-center justify-between px-5 pb-2 pt-3">
          <p className="text-base font-extrabold tracking-tight text-white">{title}</p>
          <button type="button" onClick={onClose} aria-label="Fechar" className="flex h-10 w-10 items-center justify-center rounded-full bg-white/[0.06] text-zinc-300 hover:bg-white/10">
            <X className="h-4 w-4" />
          </button>
        </div>
        {preview && <div className="shrink-0 px-5 pb-3 lg:hidden">{preview}</div>}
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

/** Miniatura de tema (estilo Linktree): mini-celular com avatar e botões empilhados; nome embaixo. */
function ThemeCard({ p, active, onPick }: { p: VisualPreset; active: boolean; onPick: () => void }) {
  const css = sanitizeCssBackground(p.wallpaper) || '#111';
  const light = isLightBackground(p.wallpaper);
  const font = getFontOption(p.fontFamily).family;
  // Se a cor da marca some no fundo do tema (ex.: laranja sobre laranja), a miniatura usa uma cor legível.
  const ends = p.wallpaper.match(/#[0-9a-fA-F]{6}/g) || [];
  const brand = normHex(p.primary) || '#4DB5FF';
  const btn = ends.length && worstContrast(brand, ends) < 1.6 ? (light ? '#18181b' : '#ffffff') : brand;
  const soft = light ? 'rgba(0,0,0,0.09)' : 'rgba(255,255,255,0.16)';
  const ink = light ? '#18181b' : '#ffffff';
  return (
    <button type="button" onClick={onPick} aria-pressed={active} title={p.desc} className="group min-w-0 text-left outline-none">
      <span
        className={`relative flex aspect-[3/4.2] w-full flex-col items-center justify-center gap-1.5 overflow-hidden rounded-2xl border-2 px-3 transition-all group-active:scale-[0.97] ${active ? 'border-white shadow-lg shadow-black/40 ring-2 ring-neon-500' : 'border-white/10 group-hover:border-white/35 group-focus-visible:border-white/60'}`}
        style={{ background: css, fontFamily: font }}
      >
        <span className="h-8 w-8 rounded-full border-2" style={{ borderColor: btn, backgroundColor: soft }} />
        <span className="text-[11px] font-bold leading-none" style={{ color: ink }}>Aa</span>
        <span className={`h-3.5 w-full ${p.buttonStyle}`} style={{ backgroundColor: btn }} />
        <span className={`h-3.5 w-full ${p.buttonStyle}`} style={{ backgroundColor: soft }} />
        <span className={`h-3.5 w-full ${p.buttonStyle}`} style={{ backgroundColor: soft }} />
        {active && (
          <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-white text-black shadow"><Check className="h-3 w-3" strokeWidth={3} /></span>
        )}
      </span>
      <span className="mt-1.5 block truncate px-0.5 text-[12px] font-bold text-white">{p.nome}</span>
    </button>
  );
}

/* ─── componente principal ─────────────────────────────────── */

type SheetId = 'fundo' | 'cores' | 'textos' | 'botoes' | 'cartao' | 'contato';

export function VisualStudio({ c }: { c: VisualStudioCtx }) {
  const [open, setOpen] = useState<SheetId | null>(null);
  const [bgTone, setBgTone] = useState<'all' | 'dark' | 'light'>('all');
  const [showTextColors, setShowTextColors] = useState(false);
  const [showAllThemes, setShowAllThemes] = useState(false);
  const close = () => setOpen(null);

  /* modelo ativo = tudo igual ao de algum modelo */
  const lc = (v: string) => (v || '').trim().toLowerCase();
  const activePreset = VISUAL_PRESETS.find(p =>
    lc(p.wallpaper) === lc(c.wallpaper) && lc(p.primary) === lc(c.primaryColor) && lc(p.secondary) === lc(c.secondaryColor)
    && p.fontFamily === c.fontFamily && p.buttonStyle === c.buttonStyle && p.cardTheme === c.cardTheme,
  );

  // Se o tema ativo está além dos 6 primeiros, a lista já abre completa (senão a pessoa não veria qual está aplicado).
  const themesExpanded = showAllThemes || (!!activePreset && VISUAL_PRESETS.indexOf(activePreset) >= 6);

  const applyPreset = (p: VisualPreset) => {
    if (c.hasImageBg && !window.confirm('Este tema troca a imagem de fundo atual. Continuar?')) return;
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
      <div className="lg:hidden">
        <div className="mb-2 flex items-center gap-2">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
          <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">Prévia ao vivo</p>
        </div>
        {preview}
      </div>

      {/* diagnóstico */}
      {issues.length > 0 ? (
        <div className="rounded-2xl border border-orange-500/25 bg-orange-500/10 p-4">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-orange-400" />
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-bold text-orange-200">{issues.length === 1 ? '1 cor difícil de ler' : `${issues.length} cores difíceis de ler`} sobre o fundo</p>
              <p className="mt-0.5 text-[11.5px] leading-relaxed text-orange-300/80">{issues.map(i => i.label).join(' · ')}</p>
            </div>
          </div>
          <button type="button" onClick={fixAll} className="mt-3 w-full rounded-xl bg-orange-500/25 py-2.5 text-xs font-bold text-orange-100 hover:bg-orange-500/35">Corrigir tudo (voltar ao automático)</button>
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

      {/* temas */}
      <div>
        <div className="mb-3 flex items-end justify-between gap-3">
          <div>
            <p className="flex items-center gap-1.5 text-base font-extrabold tracking-tight text-white"><Sparkles className="h-4 w-4 text-neon-400" /> Temas</p>
            <p className="mt-0.5 text-[11.5px] text-zinc-500">Um toque aplica cores, fundo, fonte e botões já combinados.</p>
          </div>
          {!activePreset && <span className="shrink-0 rounded-full bg-white/[0.07] px-2.5 py-1 text-[10px] font-bold text-zinc-300">Personalizado</span>}
        </div>
        <div className="grid grid-cols-3 gap-x-3 gap-y-4 sm:grid-cols-4">
          {(themesExpanded ? VISUAL_PRESETS : VISUAL_PRESETS.slice(0, 6)).map(p => <ThemeCard key={p.id} p={p} active={activePreset?.id === p.id} onPick={() => applyPreset(p)} />)}
        </div>
        {VISUAL_PRESETS.length > 6 && (
          <button type="button" onClick={() => setShowAllThemes(v => !v)}
            className="mt-4 w-full rounded-full border border-white/12 bg-white/[0.04] py-3 text-[12px] font-bold text-white transition-colors hover:bg-white/[0.09] active:scale-[0.99]">
            {themesExpanded ? 'Mostrar menos' : `Ver todos os temas (${VISUAL_PRESETS.length})`}
          </button>
        )}
      </div>

      {/* atalhos */}
      <div>
        <p className="mb-3 text-base font-extrabold tracking-tight text-white">Personalizar</p>
        <div className="grid gap-2.5 sm:grid-cols-2">
          <Tile icon={ImageIcon} title="Fundo" summary={bgSummary} onClick={() => setOpen('fundo')}
            thumb={<span className="h-full w-full" style={c.hasImageBg ? { backgroundImage: `url(${c.resolved.wallpaper})`, backgroundSize: 'cover' } : (isCssBackground(c.resolved.wallpaper) ? { background: c.resolved.wallpaper } : { background: c.studioLight ? '#e5e7eb' : '#18181b' })} />} />
          <Tile icon={Palette} title="Cores da marca" summary={`${modeLabel}${c.resolved.auto ? ' · automático' : ''}`} onClick={() => setOpen('cores')}
            thumb={<span className="flex -space-x-1.5"><span className="h-5 w-5 rounded-full border-2 border-[#141416]" style={{ backgroundColor: c.primaryColor }} /><span className="h-5 w-5 rounded-full border-2 border-[#141416]" style={{ backgroundColor: c.secondaryColor }} /></span>} />
          <Tile icon={Type} title="Textos" summary={getFontOption(c.fontFamily).label} onClick={() => setOpen('textos')}
            thumb={<span className="text-base font-bold text-white" style={{ fontFamily: getFontOption(c.fontFamily).family }}>Aa</span>} />
          <Tile icon={MousePointerClick} title="Botões e apps" summary={`${FORMAT_LABEL(c.buttonStyle)} · ${c.linkStyle === 'grid' ? 'Grade' : 'Lista'}`} onClick={() => setOpen('botoes')}
            thumb={<span className={`h-4 w-8 ${c.buttonStyle}`} style={{ backgroundColor: btnHex }} />} />
          <Tile icon={Layers} title="Cartão" summary={`${CARD_THEMES.find(t => t.id === c.cardTheme)?.label || 'Vidro'} · ${c.borderRadius}px`} onClick={() => setOpen('cartao')}
            thumb={<span className="h-7 w-8 border border-white/25 bg-white/10" style={{ borderRadius: Math.min(c.borderRadius, 14) }} />} />
          <Tile icon={Contact} title="Salvar contato" summary={c.vcardCustom ? 'Personalizado' : 'Usa os dados do perfil'} onClick={() => setOpen('contato')}
            thumb={<Contact className="h-5 w-5 text-zinc-300" />} />
        </div>
      </div>

      {/* ─── painéis ─── */}

      {open === 'fundo' && (
        <Sheet title="Fundo" onClose={close} preview={preview}>
          <div className="flex gap-1 rounded-xl border border-white/5 bg-white/[0.03] p-1">
            {(['gradient', 'solid', 'custom', 'imagem'] as const).map(t => (
              <button key={t} type="button" onClick={() => c.setWallpaperTab(t)}
                className={`min-h-[40px] flex-1 rounded-lg text-[11px] font-bold transition-all ${c.wallpaperTab === t ? 'bg-white/10 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}>
                {t === 'gradient' ? 'Degradês' : t === 'solid' ? 'Cores' : t === 'custom' ? 'Criar' : 'Imagem'}
              </button>
            ))}
          </div>

          {c.wallpaperTab === 'custom' ? (
            <BackgroundStudio value={c.wallpaper || c.resolved.wallpaper} onChange={c.changeWallpaper} suggestions={c.brandColors} />
          ) : c.wallpaperTab === 'imagem' ? (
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
        <Sheet title="Cores da marca" onClose={close} preview={preview}>
          <PaletteStudio
            logoUrl={c.logoUrl}
            primary={c.primaryColor}
            secondary={c.secondaryColor}
            mode={c.resolved.mode}
            fallbackMode={c.studioLight ? 'light' : 'dark'}
            brand={c.logoColors}
            onChange={c.applyIdentity}
          />
          <div className={`flex items-center justify-between gap-3 rounded-xl px-3.5 py-3 text-[11.5px] ${manualCount ? 'bg-orange-500/10 text-orange-300' : 'bg-white/[0.03] text-zinc-400'}`}>
            <span>{manualCount ? `${manualCount} ajuste(s) manual(is) de cor ativo(s).` : 'Nenhum ajuste manual: tudo automático e combinando.'}</span>
            {manualCount > 0 && <button type="button" onClick={c.resetToAuto} className="shrink-0 rounded-lg bg-orange-500/20 px-2.5 py-1 font-bold text-orange-200 hover:bg-orange-500/30">Voltar ao automático</button>}
          </div>
        </Sheet>
      )}

      {open === 'textos' && (
        <Sheet title="Textos" onClose={close} preview={preview}>
          <div>
            <p className={labelCls}>Fonte do perfil</p>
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
        <Sheet title="Botões e apps" onClose={close} preview={preview}>
          <div>
            <p className={labelCls}>Formato dos botões</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {BUTTON_FORMATS.map(b => (
                <button key={b.id} type="button" onClick={() => c.setButtonStyle(b.id)} aria-pressed={c.buttonStyle === b.id} className={`p-2.5 ${optCls(c.buttonStyle === b.id)}`}>
                  <div className={`mb-1.5 flex h-8 w-full items-center justify-center text-[10px] font-bold ${b.id}`} style={{ backgroundColor: btnHex, color: readableText(btnHex) }}>Link</div>
                  <p className="text-center text-[10px] font-bold text-zinc-400">{b.label}</p>
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-5 rounded-2xl border border-white/5 bg-white/[0.02] p-4">
            <ColorPicker label="Cor dos botões" value={c.buttonColor} onChange={c.setButtonColor} autoLabel="Automática"
              against={c.bgAgainst} minContrast={3} autoPreview={c.resolved.theme?.buttonColor || c.primaryColor} suggestions={c.brandColors}
              hint="Botões de ação (salvar contato, catálogo, avaliações). Automática = combina com o tema." />
            <ColorPicker label="Cor dos apps" value={c.appsColor} onChange={c.setAppsColor} autoLabel="Automática"
              against={c.bgAgainst} minContrast={1.6} autoPreview={c.resolved.appsColor || undefined} suggestions={c.brandColors}
              hint="Ícones de redes sociais (grade de aplicativos)." />
            <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
              <span className="text-[11px] leading-snug text-zinc-400">O texto do botão é automático: sempre legível sobre a cor escolhida.</span>
              <span className={`shrink-0 px-3 py-1.5 text-[11px] font-bold ${c.buttonStyle}`} style={{ backgroundColor: btnHex, color: readableText(btnHex) }}>Salvar contato</span>
            </div>
          </div>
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
        </Sheet>
      )}

      {open === 'cartao' && (
        <Sheet title="Cartão" onClose={close} preview={preview}>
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
        <Sheet title="Salvar contato" onClose={close}>
          {c.vcardSlot}
        </Sheet>
      )}
    </div>
  );
}

export default VisualStudio;
