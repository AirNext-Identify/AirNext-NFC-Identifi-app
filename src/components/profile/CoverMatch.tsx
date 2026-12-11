import { useEffect, useState } from 'react';
import { Loader2, Wand2 } from 'lucide-react';
import { coverBackgrounds, loadCoverPalette, type CoverBackground } from '../../lib/coverColors';

/**
 * "Combinar com a capa": monta fundos em degradê a partir das cores da imagem da capa.
 * O topo do fundo repete a cor onde a capa termina, então a capa e o fundo se encontram sem linha de divisão.
 */
export default function CoverMatch({ cover, current, onApply }: { cover?: string; current?: string; onApply: (css: string) => void }) {
  const [opts, setOpts] = useState<CoverBackground[] | null>(null);
  const [state, setState] = useState<'idle' | 'loading' | 'error'>('idle');

  useEffect(() => {
    let alive = true;
    setOpts(null);
    if (!cover) { setState('idle'); return; }
    setState('loading');
    loadCoverPalette(cover).then(p => {
      if (!alive) return;
      if (!p) { setState('error'); return; }
      setOpts(coverBackgrounds(p)); setState('idle');
    });
    return () => { alive = false; };
  }, [cover]);

  return (
    <div className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-fuchsia-500/15 text-fuchsia-400" aria-hidden="true"><Wand2 className="h-[18px] w-[18px]" /></span>
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-white">Combinar com a capa</h3>
          <p className="mt-0.5 text-xs leading-relaxed text-zinc-500">
            {cover ? 'Fundos em degradê criados com as cores da sua capa. A capa se funde com o fundo, sem linha de divisão.' : 'Envie uma foto de capa para criar um fundo que combine com ela.'}
          </p>
        </div>
      </div>

      {cover && state === 'loading' && <p className="flex items-center gap-2 text-xs text-zinc-500"><Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> Lendo as cores da capa…</p>}
      {cover && state === 'error' && <p className="text-xs text-rose-400">Não consegui ler as cores desta capa. Escolha um fundo abaixo ou envie a capa de novo.</p>}

      {opts && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {opts.map(o => {
            const on = current === o.css;
            return (
              <button
                key={o.id}
                type="button"
                onClick={() => onApply(o.css)}
                aria-pressed={on}
                className={`group overflow-hidden rounded-xl border-2 text-left transition active:scale-95 ${on ? 'border-white' : 'border-white/10 hover:border-white/30'}`}
              >
                <span className="block h-16 w-full" style={{ background: o.css }} />
                <span className="block bg-black/30 px-2 py-1.5 text-[11px] font-semibold text-zinc-200">{o.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
