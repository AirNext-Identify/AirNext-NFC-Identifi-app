import { RotateCcw } from 'lucide-react';
import type { BioDesign, ResolvedDesign } from '../../lib/bioDesign';

interface Props {
  value: ResolvedDesign;
  set: (patch: Partial<BioDesign>) => void;
  /** Mostra o enquadramento da imagem (só quando há uma foto de capa). */
  hasImage?: boolean;
}

/** Linha: título, valor e uma barra + campo numérico (a barra tem um alcance prático, o campo aceita bem mais). */
function Row({ label, hint, value, shown, min = 0, max, hardMax, unit = 'px', onChange }: {
  label: string; hint?: string; value: number; shown?: string; min?: number; max: number; hardMax: number; unit?: string; onChange: (v: number) => void;
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-3 text-xs">
        <span className="font-semibold text-zinc-300">{label}</span>
        <label className="flex items-center gap-1 font-mono text-zinc-400">
          <input
            type="number" inputMode="numeric" min={min} max={hardMax} value={value} aria-label={`${label} (${unit})`}
            onChange={e => { const n = Number(e.target.value); if (Number.isFinite(n)) onChange(Math.max(min, Math.min(hardMax, Math.round(n)))); }}
            className="w-16 rounded-lg border border-white/10 bg-black/30 px-2 py-1 text-right text-xs text-white outline-none focus:border-white/40"
          />
          <span>{unit}</span>
        </label>
      </div>
      <input type="range" min={min} max={max} value={Math.min(value, max)} aria-label={label} onChange={e => onChange(Number(e.target.value))} className="h-2 w-full cursor-pointer accent-white" />
      {(shown || hint) && <p className="mt-1 text-[11px] leading-snug text-zinc-500">{shown ? `${shown}. ` : ''}{hint}</p>}
    </div>
  );
}

/**
 * Capa sem limites: altura livre, quanto ela desce na página e mistura em degradê com o fundo (em vez de linha de corte).
 * Os valores ficam no `__design` (mesmo lugar do restante do visual), então valem no link na bio e no perfil completo.
 */
export default function CoverControls({ value: v, set, hasImage = true }: Props) {
  const touched = v.coverH > 0 || v.coverTop > 0 || v.coverFocus >= 0 || v.coverBlend !== 66;
  return (
    <div className="space-y-5">
      <Row label="Altura da capa" value={v.coverH} max={900} hardMax={3000}
        shown={v.coverH === 0 ? 'Altura padrão' : undefined} hint="Sem limite: aumente para a capa ocupar mais da página."
        onChange={n => set({ coverH: n || undefined })} />
      <Row label="Estender a capa para baixo" value={v.coverTop} max={600} hardMax={3000}
        hint="A capa continua colada no topo e cresce para baixo, mostrando mais da imagem até onde você quiser."
        onChange={n => set({ coverTop: n || undefined })} />
      {hasImage && (
        <Row label="Posição da imagem" value={v.coverFocus < 0 ? 0 : v.coverFocus} max={100} hardMax={100} unit="%"
          hint="0% mostra o topo da foto; 100% mostra a parte de baixo."
          onChange={n => set({ coverFocus: n })} />
      )}
      <Row label="Mistura com o fundo (embaixo)" value={v.coverBlend} max={100} hardMax={100} unit="%"
        hint="Degradê suave entre a capa e o fundo. 0% = borda reta, 100% = a capa inteira se dissolve."
        onChange={n => set({ coverBlend: n })} />
      {touched && (
        <button type="button" onClick={() => set({ coverH: undefined, coverTop: undefined, coverFocus: undefined, coverBlend: undefined, coverTopBlend: undefined })}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-white/[0.06] px-3 text-xs font-bold text-zinc-300 hover:bg-white/10">
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Voltar ao padrão
        </button>
      )}
    </div>
  );
}
