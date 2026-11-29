import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Pipette, X, AlertTriangle, Sparkles } from 'lucide-react';
import {
  QUICK_SWATCHES, clamp, contrastLevel, ensureContrast, hexToHsv, hsvToHex, normHex, worstContrast,
} from '../../lib/palette';

/**
 * Seletor de cor do editor de perfil.
 *  - Toque no quadradinho abre um painel com área de saturação/brilho, barra de matiz, campo hex,
 *    conta-gotas (quando o navegador suporta), cores da marca (logo/paleta), cores rápidas e recentes.
 *  - "Automática" devolve '' (o perfil escolhe sozinho conforme o fundo).
 *  - Se `against` for informado, mostra um aviso de contraste ao vivo e um botão "Corrigir" que ajusta
 *    o tom para ficar legível — é isso que evita uma cor "quebrar" a outra.
 */

export interface ColorPickerProps {
  label: string;
  hint?: string;
  /** '' = automática. */
  value: string;
  onChange: (hex: string) => void;
  allowAuto?: boolean;
  autoLabel?: string;
  /** Cor que a opção automática resulta (para mostrar no quadradinho e checar contraste). */
  autoPreview?: string;
  /** Fundo(s) contra o qual esta cor precisa ter contraste (ex.: pontas do degradê do fundo). */
  against?: { hexes: string[]; label: string };
  /** 4.5 para texto, 3 para elementos de interface (padrão 4.5). */
  minContrast?: number;
  /** Cores da marca (logo / paleta aplicada). */
  suggestions?: string[];
}

const RECENT_KEY = 'airnext-recent-colors';

function readRecent(): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
    return Array.isArray(raw) ? raw.map((c: unknown) => normHex(String(c))).filter((c): c is string => !!c).slice(0, 8) : [];
  } catch {
    return [];
  }
}

function pushRecent(hex: string) {
  const c = normHex(hex);
  if (!c) return;
  try {
    const next = [c, ...readRecent().filter(x => x !== c)].slice(0, 8);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch { /* localStorage indisponível: ignora */ }
}

/** Área arrastável 0..1 (mouse/toque). */
function useDrag(onMove: (x: number, y: number) => void) {
  const ref = useRef<HTMLDivElement>(null);
  const handle = (e: React.PointerEvent) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    onMove(clamp((e.clientX - r.left) / r.width), clamp((e.clientY - r.top) / r.height));
  };
  return {
    ref,
    bind: {
      onPointerDown: (e: React.PointerEvent) => {
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        handle(e);
      },
      onPointerMove: (e: React.PointerEvent) => {
        if ((e.currentTarget as HTMLElement).hasPointerCapture(e.pointerId)) handle(e);
      },
      style: { touchAction: 'none' } as React.CSSProperties,
    },
  };
}

function Swatch({ color, active, onClick, title }: { color: string; active?: boolean; onClick: () => void; title?: string }) {
  return (
    <button
      type="button"
      title={title || color}
      aria-label={title || color}
      onClick={onClick}
      className={`h-8 w-8 shrink-0 rounded-full border transition-transform hover:scale-110 ${active ? 'border-white ring-2 ring-neon-500' : 'border-white/15'}`}
      style={{ backgroundColor: color }}
    />
  );
}

function PickerSheet({
  title, initial, allowAuto, autoLabel, suggestions, onLive, onAuto, onClose,
}: {
  title: string; initial: string; allowAuto: boolean; autoLabel: string; suggestions: string[];
  onLive: (hex: string) => void; onAuto: () => void; onClose: () => void;
}) {
  const start = hexToHsv(normHex(initial) || '#4DB5FF');
  const [h, setH] = useState(start.h);
  const [s, setS] = useState(start.s);
  const [v, setV] = useState(start.v);
  const [hexText, setHexText] = useState(normHex(initial) || '#4DB5FF');
  const [recent] = useState<string[]>(() => readRecent());
  const changed = useRef(false);

  const current = hsvToHex(h, s, v);
  // Sempre a cor atual: o listener de Esc é criado uma vez só e não pode enxergar `current` antigo.
  const currentRef = useRef(current);
  currentRef.current = current;

  const emit = useCallback((nh: number, ns: number, nv: number) => {
    setH(nh); setS(ns); setV(nv);
    const hex = hsvToHex(nh, ns, nv);
    setHexText(hex);
    changed.current = true;
    onLive(hex);
  }, [onLive]);

  const setFromHex = (hex: string) => {
    const c = normHex(hex);
    if (!c) return;
    const n = hexToHsv(c);
    // mantém o matiz anterior para cinzas/pretos (matiz indefinido)
    emit(n.s === 0 ? h : n.h, n.s, n.v);
    setHexText(c);
  };

  const sv = useDrag((x, y) => emit(h, x, 1 - y));
  const hue = useDrag(x => emit(x * 360, s, v));

  const closeRef = useRef<() => void>(() => {});
  const close = () => {
    if (changed.current) pushRecent(currentRef.current);
    onClose();
  };
  closeRef.current = close;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') closeRef.current(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const eyeDropper = typeof window !== 'undefined' && (window as any).EyeDropper
    ? async () => {
        try {
          const res = await new (window as any).EyeDropper().open();
          if (res?.sRGBHex) setFromHex(res.sRGBHex);
        } catch { /* usuário cancelou */ }
      }
    : null;

  return createPortal(
    <div className="fixed inset-0 z-[300] flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={close} />
      <div className="relative w-full max-w-sm rounded-t-3xl sm:rounded-3xl border border-white/10 bg-[#141416] p-5 shadow-2xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <p className="text-sm font-bold text-white truncate pr-3">{title}</p>
          <button type="button" onClick={close} aria-label="Fechar" className="h-9 w-9 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-zinc-300">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* saturação / brilho */}
        <div
          ref={sv.ref}
          {...sv.bind}
          className="relative h-44 w-full rounded-2xl cursor-crosshair select-none"
          style={{ ...sv.bind.style, background: `linear-gradient(to top, #000, rgba(0,0,0,0)), linear-gradient(to right, #fff, hsl(${h}, 100%, 50%))` }}
        >
          <span
            className="absolute h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1.5px_rgba(0,0,0,0.5)] pointer-events-none"
            style={{ left: `${s * 100}%`, top: `${(1 - v) * 100}%`, backgroundColor: current }}
          />
        </div>

        {/* matiz */}
        <div
          ref={hue.ref}
          {...hue.bind}
          className="relative mt-4 h-4 w-full rounded-full cursor-pointer select-none"
          style={{ ...hue.bind.style, background: 'linear-gradient(to right,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)' }}
          role="slider"
          aria-label="Matiz"
          aria-valuemin={0}
          aria-valuemax={360}
          aria-valuenow={Math.round(h)}
          tabIndex={0}
          onKeyDown={e => {
            if (e.key === 'ArrowRight') emit((h + 4) % 360, s, v);
            if (e.key === 'ArrowLeft') emit((h - 4 + 360) % 360, s, v);
          }}
        >
          <span
            className="absolute top-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1.5px_rgba(0,0,0,0.5)] pointer-events-none"
            style={{ left: `${(h / 360) * 100}%`, backgroundColor: `hsl(${h}, 100%, 50%)` }}
          />
        </div>

        {/* hex + conta-gotas */}
        <div className="mt-4 flex items-center gap-2">
          <span className="h-11 w-11 shrink-0 rounded-xl border border-white/15" style={{ backgroundColor: current }} />
          <input
            value={hexText}
            onChange={e => {
              const t = e.target.value;
              setHexText(t);
              if (normHex(t)) setFromHex(t);
            }}
            onBlur={() => setHexText(current)}
            maxLength={7}
            spellCheck={false}
            aria-label="Código da cor (hex)"
            className="h-11 flex-1 min-w-0 rounded-xl border border-white/10 bg-white/[0.04] px-3 font-mono text-sm uppercase text-white outline-none focus:border-neon-500/60"
          />
          {eyeDropper && (
            <button type="button" onClick={eyeDropper} title="Pegar cor da tela" aria-label="Pegar cor da tela" className="h-11 w-11 shrink-0 rounded-xl border border-white/10 bg-white/[0.04] hover:bg-white/10 flex items-center justify-center text-zinc-300">
              <Pipette className="h-4 w-4" />
            </button>
          )}
        </div>

        {suggestions.length > 0 && (
          <div className="mt-4">
            <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-zinc-500"><Sparkles className="h-3 w-3" /> Cores da sua marca</p>
            <div className="flex flex-wrap gap-2">
              {suggestions.map(c => <Swatch key={c} color={c} active={normHex(c) === current} onClick={() => setFromHex(c)} title={`Cor da marca ${c}`} />)}
            </div>
          </div>
        )}

        <div className="mt-4">
          <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-zinc-500">Cores rápidas</p>
          <div className="flex flex-wrap gap-2">
            {QUICK_SWATCHES.map(c => <Swatch key={c} color={c} active={c === current} onClick={() => setFromHex(c)} />)}
          </div>
        </div>

        {recent.length > 0 && (
          <div className="mt-4">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-zinc-500">Usadas recentemente</p>
            <div className="flex flex-wrap gap-2">
              {recent.map(c => <Swatch key={c} color={c} active={c === current} onClick={() => setFromHex(c)} />)}
            </div>
          </div>
        )}

        <div className="mt-5 flex gap-2">
          {allowAuto && (
            <button type="button" onClick={() => { onAuto(); onClose(); }} className="flex-1 rounded-xl border border-white/10 bg-white/[0.03] py-3 text-xs font-bold text-zinc-300 hover:bg-white/10">
              {autoLabel}
            </button>
          )}
          <button type="button" onClick={close} className="flex-1 rounded-xl bg-neon-600 py-3 text-xs font-bold text-white hover:bg-neon-500 flex items-center justify-center gap-1.5">
            <Check className="h-4 w-4" /> Concluir
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export function ColorPicker({
  label, hint, value, onChange, allowAuto = true, autoLabel = 'Automática', autoPreview, against, minContrast = 4.5, suggestions = [],
}: ColorPickerProps) {
  const [open, setOpen] = useState(false);
  const own = normHex(value);
  const shown = own || normHex(autoPreview);
  const ratio = against && own ? worstContrast(own, against.hexes) : null;
  const level = ratio === null ? null : contrastLevel(ratio, minContrast);

  return (
    <div>
      <p className="text-[11.5px] font-bold uppercase tracking-wider text-zinc-400">{label}</p>
      {hint && <p className="mt-1 text-[11px] leading-relaxed text-zinc-600">{hint}</p>}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-2.5 flex w-full min-w-0 items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-1.5 pr-3 text-left transition-colors hover:border-white/25"
        aria-label={`${label}: ${own ? own : autoLabel}. Abrir seletor de cor`}
      >
        <span
          className="h-9 w-9 shrink-0 rounded-xl border border-white/15"
          style={shown ? { backgroundColor: shown } : { backgroundImage: 'linear-gradient(135deg,#3f3f46 25%,#27272a 25%,#27272a 50%,#3f3f46 50%,#3f3f46 75%,#27272a 75%)', backgroundSize: '10px 10px' }}
        />
        <span className="min-w-0 flex-1 truncate text-xs font-mono text-zinc-300">{own ? own.toUpperCase() : autoLabel}</span>
        <span className="shrink-0 text-[11px] font-bold text-zinc-500">Alterar</span>
      </button>

      {level && ratio !== null && (
        <div className={`mt-2 flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-[11px] ${level === 'ok' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-orange-500/10 text-orange-400'}`}>
          <span className="flex items-center gap-1.5 min-w-0">
            {level === 'ok' ? <Check className="h-3.5 w-3.5 shrink-0" /> : <AlertTriangle className="h-3.5 w-3.5 shrink-0" />}
            <span className="truncate">
              {level === 'ok' ? `Boa leitura sobre o ${against!.label}` : `Difícil de ler sobre o ${against!.label} (${ratio.toFixed(1)}:1)`}
            </span>
          </span>
          {level !== 'ok' && (
            <button type="button" onClick={() => onChange(ensureContrast(own, against!.hexes, minContrast))} className="shrink-0 rounded-lg bg-orange-500/20 px-2.5 py-1 font-bold text-orange-300 hover:bg-orange-500/30">
              Corrigir
            </button>
          )}
        </div>
      )}

      {open && (
        <PickerSheet
          title={label}
          initial={own || normHex(autoPreview) || '#4DB5FF'}
          allowAuto={allowAuto}
          autoLabel={autoLabel}
          suggestions={suggestions}
          onLive={onChange}
          onAuto={() => onChange('')}
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  );
}

export default ColorPicker;
