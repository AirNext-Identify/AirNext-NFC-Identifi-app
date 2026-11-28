import { useMemo, useRef, useState } from 'react';
import { Check, ImagePlus, Loader2, Wand2 } from 'lucide-react';
import { ColorPicker } from './ColorPicker';
import { backgroundSamples } from '../../lib/background';
import {
  PRESET_PALETTES, THEME_MODES, buildTheme, contrastRatio, extractPalette, hexToHsl, hslToHex, normHex, readableText,
  worstContrast, type ThemeMode, type ThemeTokens,
} from '../../lib/palette';

export interface IdentityChange {
  primary: string;
  secondary: string;
  mode: ThemeMode;
  colors: string[];
  source: 'logo' | 'preset' | 'manual';
}

interface Props {
  /** Logo/foto atual do perfil (para extrair as cores). */
  logoUrl?: string;
  primary: string;
  secondary: string;
  /** Estilo ativo do tema automático (null = perfil ainda com cores manuais). */
  mode: ThemeMode | null;
  /** Estilo sugerido quando o cliente ainda não escolheu (ex.: pelo fundo atual). */
  fallbackMode: ThemeMode;
  /** Cores encontradas no logo (guardadas no perfil). */
  brand: string[];
  /** Chamado a cada escolha — o perfil é atualizado na hora. */
  onChange: (next: IdentityChange) => void;
}

const INK = '#111827';

/** Miniatura do perfil com o tema gerado. */
function MiniProfile({ t, compact = false }: { t: ThemeTokens; compact?: boolean }) {
  const txt = t.light ? INK : '#ffffff';
  const sub = t.light ? '#52525b' : 'rgba(255,255,255,0.65)';
  return (
    <div className={`w-full overflow-hidden rounded-2xl ${compact ? 'p-3' : 'p-4'}`} style={{ background: t.wallpaper }}>
      <div className="flex items-center gap-2.5">
        <span className={`${compact ? 'h-7 w-7' : 'h-10 w-10'} shrink-0 rounded-full`} style={{ background: `linear-gradient(135deg, ${t.primary}, ${t.secondary})` }} />
        <div className="min-w-0">
          <p className={`${compact ? 'text-[10px]' : 'text-sm'} font-bold leading-tight truncate`} style={{ color: txt }}>Sua Empresa</p>
          <p className={`${compact ? 'text-[8px]' : 'text-[11px]'} leading-tight truncate`} style={{ color: sub }}>Atendimento e contato</p>
        </div>
      </div>
      <div
        className={`mt-2.5 rounded-xl text-center font-bold ${compact ? 'py-1.5 text-[9px]' : 'py-2.5 text-xs'}`}
        style={{ backgroundColor: t.buttonColor, color: t.buttonText }}
      >
        Salvar contato
      </div>
      {!compact && (
        <div className="mt-2.5 flex gap-2">
          {['WhatsApp', 'Instagram', 'Site'].map(n => (
            <span
              key={n}
              className="flex-1 rounded-xl py-2 text-center text-[10px] font-semibold"
              style={{ backgroundColor: `${t.appsColor || (t.light ? '#000000' : '#ffffff')}22`, color: txt }}
            >
              {n}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function PaletteStudio({ logoUrl, primary, secondary, mode, fallbackMode, brand, onChange }: Props) {
  const [slot, setSlot] = useState<'primary' | 'secondary'>('primary');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const activeMode: ThemeMode = mode ?? fallbackMode;
  const theme = useMemo(() => buildTheme(primary, secondary, activeMode), [primary, secondary, activeMode]);
  const themes = useMemo(() => THEME_MODES.map(m => ({ ...m, t: buildTheme(primary, secondary, m.id) })), [primary, secondary]);

  const report = useMemo(() => {
    const samples = backgroundSamples(theme.wallpaper);
    const text = worstContrast(theme.light ? INK : '#ffffff', samples);
    const btnText = contrastRatio(readableText(theme.buttonColor), theme.buttonColor);
    const btnBg = worstContrast(theme.buttonColor, samples);
    return { text, btnText, btnBg, ok: text >= 4.5 && btnText >= 4.5 && btnBg >= 3 };
  }, [theme]);

  const emit = (patch: Partial<IdentityChange>) =>
    onChange({ primary, secondary, mode: activeMode, colors: brand, source: 'manual', ...patch });

  const runExtract = async (src: string) => {
    setBusy(true);
    setError('');
    try {
      const colors = await extractPalette(src, 6);
      if (colors.length === 0) {
        setError('Não encontrei cores nessa imagem. Escolha uma paleta pronta ou ajuste as cores manualmente.');
        return;
      }
      const first = colors[0];
      const second = colors[1] || (() => { const h = hexToHsl(first); return hslToHex(h.h + 32, h.s, h.l); })();
      setSlot('primary');
      emit({ primary: first, secondary: second, colors, source: 'logo' });
    } catch {
      setError('Não consegui ler essa imagem aqui. Envie o arquivo do logo pelo botão ao lado.');
    } finally {
      setBusy(false);
    }
  };

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) { setError('Envie um arquivo de imagem (PNG, JPG, SVG ou WebP).'); return; }
    if (file.size > 8 * 1024 * 1024) { setError('Imagem muito grande (máx. 8 MB).'); return; }
    const reader = new FileReader();
    reader.onload = () => runExtract(String(reader.result));
    reader.onerror = () => setError('Não consegui abrir esse arquivo.');
    reader.readAsDataURL(file);
  };

  const pickBrandChip = (c: string) => {
    if (slot === 'primary') { setSlot('secondary'); emit({ primary: c, source: 'logo' }); }
    else { setSlot('primary'); emit({ secondary: c, source: 'logo' }); }
  };

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl px-3.5 py-3 text-[11.5px] leading-relaxed ${mode ? 'bg-emerald-500/10 text-emerald-300' : 'bg-orange-500/10 text-orange-300'}`}>
        {mode
          ? 'Tema automático ativo: fundo, botões, textos e apps acompanham as cores da sua marca. Mudou uma cor, tudo se ajusta sozinho.'
          : 'Seu perfil usa cores manuais. Escolha as cores da marca e um estilo abaixo — o sistema harmoniza tudo sozinho, sem cores ilegíveis.'}
      </div>

      {/* 1. cores da marca */}
      <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 space-y-3">
        <p className="text-[11.5px] font-bold uppercase tracking-wider text-zinc-400">1 · Cores da sua marca</p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={!logoUrl || busy}
            onClick={() => logoUrl && runExtract(logoUrl)}
            className="inline-flex items-center gap-2 rounded-xl bg-neon-600 px-3.5 py-2.5 text-xs font-bold text-white hover:bg-neon-500 disabled:opacity-40"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />} Usar cores do meu logo
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-xs font-bold text-zinc-200 hover:bg-white/10 disabled:opacity-40"
          >
            <ImagePlus className="h-4 w-4" /> Enviar outro logo
          </button>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onFile} />
        </div>
        {!logoUrl && <p className="text-[11px] text-zinc-600">Dica: coloque o logo na foto do perfil para extrair as cores com um toque.</p>}
        {error && <p className="rounded-xl bg-orange-500/10 px-3 py-2 text-[11px] text-orange-400">{error}</p>}

        {brand.length > 0 && (
          <div>
            <p className="mb-2 text-[11px] text-zinc-500">
              Cores do logo — toque para usar como <b className="text-zinc-300">{slot === 'primary' ? 'principal' : 'secundária'}</b>:
            </p>
            <div className="flex flex-wrap gap-2">
              {brand.map(c => (
                <button
                  key={c}
                  type="button"
                  onClick={() => pickBrandChip(c)}
                  aria-label={`Usar ${c}`}
                  className={`h-9 w-9 rounded-full border transition-transform hover:scale-110 ${c === primary || c === secondary ? 'border-white ring-2 ring-neon-500' : 'border-white/15'}`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>
        )}

        <div className="grid gap-4 pt-1">
          <ColorPicker label="Cor principal" hint="Botões e destaques." value={primary} allowAuto={false} suggestions={brand}
            onChange={c => { const h = normHex(c); if (h) emit({ primary: h }); }} />
          <ColorPicker label="Cor secundária" hint="Complementa a principal (degradês e detalhes)." value={secondary} allowAuto={false} suggestions={brand}
            onChange={c => { const h = normHex(c); if (h) emit({ secondary: h }); }} />
        </div>

        <div>
          <p className="mb-2 mt-1 text-[11px] font-semibold text-zinc-500">Ou escolha uma paleta pronta</p>
          <div className="grid grid-cols-4 gap-2">
            {PRESET_PALETTES.map(p => {
              const active = p.colors[0] === primary && p.colors[1] === secondary;
              return (
                <button
                  key={p.id}
                  type="button"
                  title={p.nome}
                  onClick={() => emit({ primary: p.colors[0], secondary: p.colors[1], colors: [], source: 'preset' })}
                  className={`rounded-xl border p-1.5 transition-colors ${active ? 'border-neon-500/70 bg-white/[0.07]' : 'border-white/10 bg-white/[0.02] hover:border-white/25'}`}
                >
                  <span className="flex h-6 overflow-hidden rounded-lg">
                    <span className="flex-1" style={{ backgroundColor: p.colors[0] }} />
                    <span className="flex-1" style={{ backgroundColor: p.colors[1] }} />
                  </span>
                  <span className="mt-1 block truncate text-[9.5px] font-semibold text-zinc-400">{p.nome}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 2. estilo */}
      <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4">
        <p className="mb-3 text-[11.5px] font-bold uppercase tracking-wider text-zinc-400">2 · Estilo do perfil</p>
        <div className="grid grid-cols-3 gap-2">
          {themes.map(m => (
            <button
              key={m.id}
              type="button"
              onClick={() => emit({ mode: m.id })}
              className={`rounded-2xl border p-1.5 text-left transition-colors ${mode === m.id ? 'border-neon-500/80 ring-1 ring-neon-500/60' : 'border-white/10 hover:border-white/25'}`}
              aria-pressed={mode === m.id}
            >
              <MiniProfile t={m.t} compact />
              <span className="mt-1.5 block px-1 text-[11px] font-bold text-zinc-200">{m.label}</span>
            </button>
          ))}
        </div>
        <p className="mt-2 text-[11px] text-zinc-600">{THEME_MODES.find(m => m.id === activeMode)?.desc}</p>
      </div>

      {/* 3. prévia */}
      <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 space-y-3">
        <p className="text-[11.5px] font-bold uppercase tracking-wider text-zinc-400">Como fica</p>
        <MiniProfile t={theme} />
        <div className={`flex items-center gap-2 rounded-xl px-3 py-2 text-[11px] ${report.ok ? 'bg-emerald-500/10 text-emerald-400' : 'bg-orange-500/10 text-orange-400'}`}>
          <Check className="h-3.5 w-3.5 shrink-0" />
          <span>{report.ok ? 'Tudo legível' : 'Contraste ajustado automaticamente'} · texto {report.text.toFixed(1)}:1 · botão {report.btnText.toFixed(1)}:1</span>
        </div>
      </div>
    </div>
  );
}

export default PaletteStudio;
