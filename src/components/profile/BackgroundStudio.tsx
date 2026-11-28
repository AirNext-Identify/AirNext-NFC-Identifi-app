import { useMemo, useState } from 'react';
import { ColorPicker } from './ColorPicker';
import { makeGradient, sanitizeCssBackground } from '../../lib/background';
import { hexToHsl, hslToHex, normHex } from '../../lib/palette';

interface Props {
  /** Valor atual de __wallpaper. */
  value: string;
  /** Recebe um hex ou um degradê CSS estrito (já seguro para gravar). */
  onChange: (css: string) => void;
  /** Cores da marca (logo / paleta) para sugerir degradês. */
  suggestions: string[];
}

interface Parsed { kind: 'solid' | 'gradient'; a: string; b: string; angle: number; custom: boolean }

function parse(value: string): Parsed {
  const css = sanitizeCssBackground(value);
  if (!css) return { kind: 'solid', a: '#1f2937', b: '#0f172a', angle: 135, custom: false };
  if (css.startsWith('#')) return { kind: 'solid', a: css, b: css, angle: 135, custom: true };
  const stops = css.match(/#[0-9a-fA-F]{6}/g) || [];
  const angle = parseInt(css.match(/(\d{1,3})deg/)?.[1] || '135', 10);
  return { kind: 'gradient', a: (stops[0] || '#1f2937').toLowerCase(), b: (stops[stops.length - 1] || '#0f172a').toLowerCase(), angle, custom: true };
}

const ANGLES: { deg: number; label: string }[] = [
  { deg: 180, label: '↓' }, { deg: 135, label: '↘' }, { deg: 90, label: '→' },
  { deg: 45, label: '↗' }, { deg: 0, label: '↑' }, { deg: 225, label: '↙' },
];

export function BackgroundStudio({ value, onChange, suggestions }: Props) {
  const parsed = useMemo(() => parse(value), [value]);
  const [kind, setKind] = useState<'solid' | 'gradient'>(parsed.custom ? parsed.kind : 'gradient');

  const brand = suggestions.map(c => normHex(c)).filter(Boolean);

  const ideas = useMemo(() => {
    const out: [string, string][] = [];
    for (let i = 0; i < brand.length && out.length < 4; i++) {
      for (let j = i + 1; j < brand.length && out.length < 4; j++) out.push([brand[i], brand[j]]);
    }
    if (brand[0]) {
      const { h, s, l } = hexToHsl(brand[0]);
      out.push([hslToHex(h, s * 0.6, 0.12), hslToHex(h + 25, s * 0.5, 0.06)]);
      out.push([hslToHex(h, s, Math.min(0.55, Math.max(0.35, l))), hslToHex(h + 30, s, 0.28)]);
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [brand.join(',')]);

  return (
    <div className="space-y-4">
      <div className="flex gap-1 rounded-xl border border-white/5 bg-white/[0.03] p-1">
        {(['solid', 'gradient'] as const).map(k => (
          <button
            key={k}
            type="button"
            onClick={() => {
              setKind(k);
              if (k === 'solid') onChange(parsed.a);
              else onChange(makeGradient(parsed.a, parsed.kind === 'gradient' ? parsed.b : hslToHex(hexToHsl(parsed.a).h + 25, hexToHsl(parsed.a).s, Math.max(0.08, hexToHsl(parsed.a).l * 0.6)), parsed.angle));
            }}
            className={`flex-1 rounded-lg py-1.5 text-[11px] font-bold transition-all ${kind === k ? 'bg-white/10 text-white' : 'text-zinc-600 hover:text-zinc-400'}`}
          >
            {k === 'solid' ? 'Cor sólida' : 'Degradê'}
          </button>
        ))}
      </div>

      {kind === 'solid' ? (
        <ColorPicker
          label="Cor do fundo"
          hint="Qualquer cor. O texto muda para claro/escuro sozinho para continuar legível."
          value={parsed.custom && parsed.kind === 'solid' ? parsed.a : ''}
          autoPreview={parsed.a}
          allowAuto={false}
          suggestions={brand}
          onChange={c => { const h = normHex(c); if (h) onChange(h); }}
        />
      ) : (
        <div className="space-y-4">
          <ColorPicker
            label="Cor 1"
            value={parsed.a}
            allowAuto={false}
            suggestions={brand}
            onChange={c => { const h = normHex(c); if (h) onChange(makeGradient(h, parsed.b, parsed.angle)); }}
          />
          <ColorPicker
            label="Cor 2"
            value={parsed.b}
            allowAuto={false}
            suggestions={brand}
            onChange={c => { const h = normHex(c); if (h) onChange(makeGradient(parsed.a, h, parsed.angle)); }}
          />
          <div>
            <p className="mb-2 text-[11.5px] font-bold uppercase tracking-wider text-zinc-400">Direção</p>
            <div className="flex gap-1.5">
              {ANGLES.map(a => (
                <button
                  key={a.deg}
                  type="button"
                  onClick={() => onChange(makeGradient(parsed.a, parsed.b, a.deg))}
                  aria-label={`Direção ${a.deg} graus`}
                  className={`h-10 flex-1 rounded-xl border text-base font-bold transition-colors ${parsed.angle === a.deg && parsed.kind === 'gradient' ? 'border-neon-500 bg-white/[0.07] text-white' : 'border-white/10 bg-white/[0.03] text-zinc-400 hover:border-white/25'}`}
                >
                  {a.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {ideas.length > 0 && (
        <div>
          <p className="mb-2 text-[11.5px] font-bold uppercase tracking-wider text-zinc-400">Sugestões combinando com a sua marca</p>
          <div className="grid grid-cols-4 gap-1.5">
            {ideas.map(([a, b], i) => {
              const css = makeGradient(a, b, 135);
              return (
                <button
                  key={`${a}-${b}-${i}`}
                  type="button"
                  onClick={() => { setKind('gradient'); onChange(css); }}
                  aria-label="Aplicar sugestão de degradê"
                  className={`aspect-square rounded-xl border-2 transition-all ${value === css ? 'border-neon-500 scale-[1.05]' : 'border-white/5 hover:border-white/20'}`}
                  style={{ background: css }}
                />
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export default BackgroundStudio;
