import { useState } from 'react';
import { ChevronUp, ChevronDown, SlidersHorizontal, RotateCcw, Sparkles, ArrowUpDown } from 'lucide-react';
import { StudioTile, ICON_MAP, ICON_CHOICES, lucideRef, glyphIdOf, Glyph } from './StudioTile';
import { Thumb } from '../freebio/LayoutPicker';
import { chipCls, labelCls } from './studioUi';
import { APPS } from '../../lib/appsCatalog';
import {
  DEFAULT_STUDIO, TILE_STYLE_OPTIONS, TILE_SHAPE_OPTIONS, resolveLook, sortByStudioOrder, normHex,
  TILE_RADIUS, socialPresetOf, applySocialPreset,
  type IconLook, type IconStudioConfig, type TileSize, type TileStyle, type TileShape, type SocialPreset, type TileSpacing,
} from '../../lib/iconStudio';

const SWATCHES = ['#ffffff', '#111827', '#4DB5FF', '#4DB5FF', '#FF5A4D', '#ef4444', '#f97316', '#FF8A1F', '#22c55e', '#14b8a6'];

/** Apps do catálogo com logo oficial disponível. */
const LOGO_APPS = APPS.filter(a => glyphIdOf(a.id));

const SOCIAL_PRESETS: { id: SocialPreset; label: string; thumb: 'grid' | 'list' | 'cards' | 'icons'; extra?: boolean }[] = [
  { id: 'tiles', label: 'Mosaico', thumb: 'grid' },
  { id: 'list', label: 'Lista', thumb: 'list' },
  { id: 'cards', label: 'Cartões', thumb: 'cards', extra: true },
  { id: 'big', label: 'Blocos', thumb: 'grid', extra: true },
  { id: 'icons', label: 'Só ícones', thumb: 'icons' },
];

/* ─── controles básicos ─────────────────────────────────────── */

function MiniColor({ label, value, onChange, autoLabel = 'Auto' }: { label: string; value: string; onChange: (v: string) => void; autoLabel?: string }) {
  return (
    <div>
      <p className={labelCls}>{label}</p>
      <div className="flex items-center gap-2 flex-wrap">
        <button type="button" onClick={() => onChange('')} className={chipCls(!value)}>{autoLabel}</button>
        {SWATCHES.map(c => (
          <button
            key={c}
            type="button"
            aria-label={`Cor ${c}`}
            onClick={() => onChange(c)}
            className={`h-8 w-8 rounded-full border-2 transition-transform hover:scale-110 ${value === c ? 'border-neon-500 scale-110 ring-2 ring-neon-500/25' : 'border-white/15'}`}
            style={{ backgroundColor: c }}
          />
        ))}
        <input
          type="color"
          aria-label="Cor personalizada"
          value={normHex(value) || '#4DB5FF'}
          onChange={e => onChange(e.target.value)}
          className="h-8 w-9 cursor-pointer rounded-lg border border-white/10 bg-transparent p-0.5"
        />
      </div>
    </div>
  );
}

function Switch({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={value} aria-label={label} onClick={() => onChange(!value)}
      className={`relative h-6 w-12 shrink-0 rounded-full transition-colors ${value ? 'bg-gradient-to-r from-neon-500 to-neon-500' : 'bg-zinc-700/70'}`}>
      <span className={`absolute left-0 top-1 h-4 w-4 rounded-full bg-white shadow transition-transform ${value ? 'translate-x-7' : 'translate-x-1'}`} />
    </button>
  );
}

/* ─── editor de UM ícone (rede ou link livre) ───────────────── */

export interface IconLookEditorProps {
  look: IconLook;
  onChange: (patch: Partial<IconLook>) => void;
  onReset: () => void;
  studio: IconStudioConfig;
  netKey?: string;
  primary: string;
  secondary: string;
  light: boolean;
  /** Campo "nome exibido" (redes). */
  showLabel?: boolean;
  /** Campos de botão (links livres em destaque). */
  showButton?: boolean;
  legacyEmoji?: string;
  labelPlaceholder?: string;
}

export function IconLookEditor(p: IconLookEditorProps) {
  const { look, onChange, studio } = p;
  const resolved = resolveLook(studio, look);
  const customIcon = look.icone || '';
  const isLucide = customIcon.startsWith('lucide:');
  const emojiValue = customIcon && !isLucide && !customIcon.startsWith('brand:') ? customIcon : '';

  return (
    <div className="space-y-4 rounded-2xl border border-white/8 bg-black/20 p-3.5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="rounded-2xl p-2.5" style={{ background: p.light ? '#f4f4f5' : '#0b0b0f' }}>
            <StudioTile netKey={p.netKey} look={resolved} primary={p.primary} secondary={p.secondary} light={p.light} size="md" legacyEmoji={p.legacyEmoji} />
          </div>
          <p className="text-[11px] text-zinc-500 leading-snug">Prévia do ícone.<br />Campos em “Auto” herdam o estilo geral.</p>
        </div>
        <button type="button" onClick={p.onReset} className="flex items-center gap-1.5 rounded-xl border border-white/10 px-2.5 py-2 text-[11px] font-bold text-zinc-400 hover:text-white hover:border-white/25">
          <RotateCcw className="h-3.5 w-3.5" /> Restaurar
        </button>
      </div>

      {p.showLabel && (
        <div>
          <p className={labelCls}>Nome exibido</p>
          <input
            type="text"
            maxLength={24}
            value={look.rotulo || ''}
            onChange={e => onChange({ rotulo: e.target.value })}
            placeholder={p.labelPlaceholder || 'Ex.: Fale comigo'}
            className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-neon-500/50 focus:outline-none"
          />
        </div>
      )}

      <div>
        <p className={labelCls}>Ícone</p>
        <div className="flex items-center gap-2 mb-2.5">
          <button type="button" onClick={() => onChange({ icone: '' })} className={chipCls(!customIcon)}>Padrão</button>
          <input
            type="text"
            maxLength={4}
            value={emojiValue}
            onChange={e => onChange({ icone: e.target.value })}
            placeholder="😀 emoji"
            aria-label="Emoji como ícone"
            className="w-24 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-center text-sm text-white placeholder:text-zinc-600 focus:border-neon-500/50 focus:outline-none"
          />
        </div>
        <div className="mb-2.5 grid max-h-32 grid-cols-7 gap-1.5 overflow-y-auto overscroll-contain rounded-xl border border-white/10 bg-white/[0.02] p-2">
          {LOGO_APPS.map(a => {
            const on = customIcon === `brand:${a.id}`;
            return (
              <button key={a.id} type="button" title={a.label} aria-label={`Logo ${a.label}`} aria-pressed={on}
                onClick={() => onChange({ icone: `brand:${a.id}` })}
                className={`flex aspect-square items-center justify-center rounded-lg border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neon-500 ${on ? 'border-white bg-white/15' : 'border-transparent hover:bg-white/10'}`}>
                <Glyph id={a.id} px={18} color="#ffffff" />
              </button>
            );
          })}
        </div>
        <div className="grid max-h-40 grid-cols-7 gap-1.5 overflow-y-auto rounded-xl border border-white/6 bg-white/[0.02] p-2">
          {ICON_CHOICES.map(name => {
            const Cmp = ICON_MAP[name];
            const on = customIcon === lucideRef(name);
            return (
              <button
                key={name}
                type="button"
                title={name}
                aria-label={`Ícone ${name}`}
                onClick={() => onChange({ icone: lucideRef(name) })}
                className={`flex aspect-square items-center justify-center rounded-lg border transition-all ${on ? 'border-neon-500 bg-white/[0.07] text-white' : 'border-transparent text-zinc-400 hover:bg-white/8 hover:text-white'}`}
              >
                <Cmp className="h-4 w-4" />
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <p className={labelCls}>Estilo</p>
        <div className="flex flex-wrap gap-1.5">
          <button type="button" onClick={() => onChange({ estilo: undefined })} className={chipCls(!look.estilo)}>Auto</button>
          {TILE_STYLE_OPTIONS.map(o => (
            <button key={o.id} type="button" onClick={() => onChange({ estilo: o.id })} className={chipCls(look.estilo === o.id)}>{o.label}</button>
          ))}
        </div>
      </div>

      <div>
        <p className={labelCls}>Formato</p>
        <div className="flex flex-wrap gap-1.5">
          <button type="button" onClick={() => onChange({ formato: undefined })} className={chipCls(!look.formato)}>Auto</button>
          {TILE_SHAPE_OPTIONS.map(o => (
            <button key={o.id} type="button" onClick={() => onChange({ formato: o.id })} className={chipCls(look.formato === o.id)}>{o.label}</button>
          ))}
        </div>
      </div>

      <MiniColor label="Cor do ícone" value={look.cor || ''} onChange={v => onChange({ cor: v })} />
      <MiniColor label="Cor de fundo do ícone" value={look.fundo || ''} onChange={v => onChange({ fundo: v })} />

      {p.showButton && (
        <div className="space-y-4 border-t border-white/6 pt-4">
          <p className="text-[11px] text-zinc-500">Link em destaque (botão cheio):</p>
          <MiniColor label="Cor de fundo do botão" value={look.botaoFundo || ''} onChange={v => onChange({ botaoFundo: v })} autoLabel="Cor dos botões" />
          <MiniColor label="Cor do texto do botão" value={look.botaoTexto || ''} onChange={v => onChange({ botaoTexto: v })} />
        </div>
      )}
    </div>
  );
}

/* ─── linha de uma rede social (campo + personalizar) ───────── */

export interface SocialRowProps {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  onValue: (v: string) => void;
  look: IconLook | undefined;
  onLook: (patch: Partial<IconLook> | null) => void;
  studio: IconStudioConfig;
  primary: string;
  secondary: string;
  light: boolean;
  inputCls: string;
}

export function SocialRow(p: SocialRowProps) {
  const [open, setOpen] = useState(false);
  const customized = !!p.look && Object.values(p.look).some(Boolean);
  const resolved = resolveLook(p.studio, p.look);

  return (
    <div className="space-y-2">
      <label className="flex items-center gap-1.5 text-[11.5px] font-bold text-zinc-500 uppercase tracking-wider">
        {resolved.rotulo || p.label}
        {customized && <span className="h-1.5 w-1.5 rounded-full bg-neon-400" title="Personalizado" />}
      </label>
      <div className="flex items-center gap-2">
        <div className="shrink-0 rounded-xl p-1.5" style={{ background: p.light ? '#f4f4f5' : '#0b0b0f' }}>
          <StudioTile netKey={p.id} look={resolved} primary={p.primary} secondary={p.secondary} light={p.light} size="sm" boxPx={34} iconPx={17} />
        </div>
        <input
          type="text"
          value={p.value}
          onChange={e => p.onValue(e.target.value)}
          placeholder={p.placeholder}
          className={p.inputCls}
        />
        <button
          type="button"
          onClick={() => setOpen(o => !o)}
          aria-expanded={open}
          aria-label={`Personalizar ícone ${p.label}`}
          className={`shrink-0 rounded-xl border p-3 transition-all ${open ? 'border-neon-500/60 bg-white/[0.07] text-white' : 'border-white/10 text-zinc-400 hover:border-white/25 hover:text-white'}`}
        >
          <SlidersHorizontal className="h-4 w-4" />
        </button>
      </div>
      {open && (
        <IconLookEditor
          look={p.look || {}}
          onChange={patch => p.onLook(patch)}
          onReset={() => p.onLook(null)}
          studio={p.studio}
          netKey={p.id}
          primary={p.primary}
          secondary={p.secondary}
          light={p.light}
          showLabel
          labelPlaceholder={p.label}
        />
      )}
    </div>
  );
}

/* ─── painel global ─────────────────────────────────────────── */

const SAMPLE_KEYS = ['whatsapp', 'ligar', 'emailRede', 'instagram', 'blog', 'youtube'];

export interface IconStudioPanelProps {
  studio: IconStudioConfig;
  onChange: (next: IconStudioConfig) => void;
  linkStyle: 'grid' | 'list';
  onLinkStyleChange: (v: 'grid' | 'list') => void;
  /** Redes que o dono já preencheu (para a ordem). */
  filledKeys: string[];
  labels: Record<string, string>;
  primary: string;
  secondary: string;
  light: boolean;
  /** Libera os modelos "Cartões" e "Blocos" e o espaçamento (perfil Business). */
  extraModels?: boolean;
}

export function IconStudioPanel(p: IconStudioPanelProps) {
  const { studio, onChange } = p;
  const set = (patch: Partial<IconStudioConfig>) => onChange({ ...studio, ...patch });
  const [orderOpen, setOrderOpen] = useState(false);
  const ordered = sortByStudioOrder(p.filledKeys, studio.ordem);

  const move = (key: string, dir: -1 | 1) => {
    const i = ordered.indexOf(key);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= ordered.length) return;
    const next = [...ordered];
    [next[i], next[j]] = [next[j], next[i]];
    set({ ordem: next });
  };

  const sizes: { id: TileSize; label: string }[] = [{ id: 'sm', label: 'Pequeno' }, { id: 'md', label: 'Médio' }, { id: 'lg', label: 'Grande' }, { id: 'xl', label: 'Extra' }];
  const spacings: { id: TileSpacing; label: string }[] = [{ id: 'sm', label: 'Justo' }, { id: 'md', label: 'Padrão' }, { id: 'lg', label: 'Amplo' }];
  const preset = socialPresetOf(studio, p.linkStyle);
  const pickPreset = (id: SocialPreset) => {
    const next = applySocialPreset(studio, id);
    onChange(next.studio);
    p.onLinkStyleChange(next.linkStyle);
  };

  return (
    <div className="space-y-4 rounded-2xl border border-white/15 bg-gradient-to-br from-white/[0.05] to-white/[0.02] p-4">
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.07] text-zinc-300"><Sparkles className="h-4 w-4" /></div>
        <div>
          <p className="text-xs font-bold text-white">Estúdio de Ícones</p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-zinc-500">Defina o estilo de todos os ícones de uma vez. Para ajustar um só, use o botão <SlidersHorizontal className="inline h-3 w-3" /> ao lado do campo.</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 rounded-2xl p-4" style={{ background: p.light ? '#f4f4f5' : '#0b0b0f' }}>
        {SAMPLE_KEYS.map(k => (
          <div key={k} className="flex flex-col items-center gap-1.5">
            <StudioTile netKey={k} look={resolveLook(studio, studio.redes[k])} primary={p.primary} secondary={p.secondary} light={p.light} size={studio.tamanho} />
            {studio.mostrarNomes && <span className={`text-[10px] font-semibold ${p.light ? 'text-zinc-500' : 'text-zinc-400'}`}>{p.labels[k] || k}</span>}
          </div>
        ))}
      </div>

      <div>
        <p className={labelCls}>Modelo</p>
        <div role="group" aria-label="Modelo de apresentação" className="grid grid-cols-3 gap-2">
          {SOCIAL_PRESETS.filter(o => p.extraModels || !o.extra).map(o => {
            const on = preset === o.id;
            return (
              <button key={o.id} type="button" aria-pressed={on} onClick={() => pickPreset(o.id)}
                className={`flex min-h-[92px] flex-col items-center justify-center gap-2 rounded-xl border p-2.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neon-500 motion-safe:active:scale-95 ${on ? 'border-white bg-white text-zinc-900' : 'border-white/10 text-zinc-300 hover:bg-white/5'}`}>
                <span aria-hidden="true" className="flex h-11 w-full items-center px-1"><Thumb id={o.thumb} /></span>
                <span className="text-xs font-bold">{o.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {p.extraModels && (
        <div>
          <p className={labelCls}>Espaçamento</p>
          <div role="group" aria-label="Espaçamento" className="flex gap-1.5">
            {spacings.map(o => <button key={o.id} type="button" aria-pressed={(studio.espaco || 'md') === o.id} onClick={() => set({ espaco: o.id })} className={chipCls((studio.espaco || 'md') === o.id)}>{o.label}</button>)}
          </div>
        </div>
      )}

      {preset === 'tiles' && (
        <div>
          <p className={labelCls}>Ícones por linha</p>
          <div className="flex gap-1.5">
            {([3, 4, 5] as const).map(n => (
              <button key={n} type="button" onClick={() => set({ colunas: n })} className={chipCls(studio.colunas === n)}>{n}</button>
            ))}
          </div>
        </div>
      )}

      <div>
        <p className={labelCls}>Tamanho</p>
        <div className="flex flex-wrap gap-1.5">
          {sizes.map(s => <button key={s.id} type="button" onClick={() => set({ tamanho: s.id })} className={chipCls(studio.tamanho === s.id)}>{s.label}</button>)}
        </div>
      </div>

      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold text-white">Informações como ícones</p>
          <p className="text-[11px] text-zinc-500">Telefone, e-mail, site e endereço aparecem como ícones, sem o link à mostra.</p>
        </div>
        <Switch value={studio.contatoIcones} onChange={v => set({ contatoIcones: v })} label="Mostrar informações de contato como ícones" />
      </div>

      <div>
        <p className={labelCls}>Estilo do ícone</p>
        <div role="group" aria-label="Estilo do ícone" className="grid grid-cols-4 gap-2">
          {TILE_STYLE_OPTIONS.map(o => (
            <button key={o.id} type="button" aria-pressed={studio.estilo === o.id} onClick={() => set({ estilo: o.id as TileStyle })}
              className={`flex min-w-0 flex-col items-center gap-1.5 rounded-xl border p-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neon-500 ${studio.estilo === o.id ? 'border-white bg-white/10' : 'border-white/10 hover:bg-white/5'}`}>
              <StudioTile netKey="instagram" look={resolveLook({ ...studio, estilo: o.id }, undefined)} primary={p.primary} secondary={p.secondary} light={false} size="sm" />
              <span className="w-full truncate text-center text-[10px] font-bold text-zinc-300">{o.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className={labelCls}>Formato</p>
        <div role="group" aria-label="Formato do ícone" className="grid grid-cols-5 gap-2">
          {TILE_SHAPE_OPTIONS.map(o => (
            <button key={o.id} type="button" aria-pressed={studio.formato === o.id} onClick={() => set({ formato: o.id as TileShape })}
              className={`flex min-w-0 flex-col items-center gap-1.5 rounded-xl border p-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neon-500 ${studio.formato === o.id ? 'border-white bg-white/10' : 'border-white/10 hover:bg-white/5'}`}>
              <span aria-hidden="true" className="h-8 w-8 bg-white/70" style={{ borderRadius: TILE_RADIUS[o.id] }} />
              <span className="w-full truncate text-center text-[10px] font-bold text-zinc-300">{o.label}</span>
            </button>
          ))}
        </div>
      </div>

      <MiniColor label="Cor dos ícones (todos)" value={studio.cor} onChange={v => set({ cor: v })} />
      <MiniColor label="Cor de fundo dos ícones (todos)" value={studio.fundo} onChange={v => set({ fundo: v })} />

      {ordered.length > 1 && (
        <div className="rounded-xl border border-white/8 bg-black/20">
          <button type="button" onClick={() => setOrderOpen(o => !o)} className="flex w-full items-center gap-2 p-3 text-left text-xs font-bold text-white">
            <ArrowUpDown className="h-4 w-4 text-zinc-500" /> Ordem dos ícones
            <ChevronDown className={`ml-auto h-4 w-4 text-zinc-500 transition-transform ${orderOpen ? 'rotate-180' : ''}`} />
          </button>
          {orderOpen && (
            <ul className="space-y-1 border-t border-white/6 p-2">
              {ordered.map((k, i) => (
                <li key={k} className="flex items-center gap-2 rounded-lg bg-white/[0.03] px-2.5 py-1.5">
                  <StudioTile netKey={k} look={resolveLook(studio, studio.redes[k])} primary={p.primary} secondary={p.secondary} light={p.light} size="sm" boxPx={26} iconPx={13} />
                  <span className="flex-1 truncate text-xs text-zinc-300">{studio.redes[k]?.rotulo || p.labels[k] || k}</span>
                  <button type="button" aria-label="Subir" disabled={i === 0} onClick={() => move(k, -1)} className="rounded-md p-1.5 text-zinc-400 hover:bg-white/5 hover:text-white disabled:opacity-30"><ChevronUp className="h-4 w-4" /></button>
                  <button type="button" aria-label="Descer" disabled={i === ordered.length - 1} onClick={() => move(k, 1)} className="rounded-md p-1.5 text-zinc-400 hover:bg-white/5 hover:text-white disabled:opacity-30"><ChevronDown className="h-4 w-4" /></button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <button type="button" onClick={() => onChange({ ...DEFAULT_STUDIO, redes: studio.redes, ordem: studio.ordem })}
        className="flex items-center gap-1.5 text-[11px] font-bold text-zinc-500 hover:text-white">
        <RotateCcw className="h-3.5 w-3.5" /> Restaurar estilo geral
      </button>
    </div>
  );
}
