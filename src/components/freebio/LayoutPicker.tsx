import { Check } from 'lucide-react';

import {
  LINKS_LAYOUTS,
  PHOTO_SHAPES,
  resolveLayout,
  type FreeBioData,
  type FreeBioLayout,
  type LinksLayout,
  type PhotoShape,
} from '../../lib/freeBio';

interface Props {
  data: FreeBioData;
  onChange: (layout: FreeBioLayout) => void;
}

/** Miniatura de cada organização (barras = links), para o cliente ver como vai ficar. */
export function Thumb({ id }: { id: LinksLayout }) {
  const bar = 'bg-current opacity-70';
  const dot = 'rounded-[30%] bg-current opacity-80';
  if (id === 'list') {
    return (
      <div className="flex w-full flex-col gap-1">
        {[0, 1, 2].map(i => <div key={i} className={`h-[9px] w-full rounded-full ${bar}`} />)}
      </div>
    );
  }
  if (id === 'wide') {
    return (
      <div className="flex w-full flex-col gap-1">
        {[0, 1].map(i => <div key={i} className={`h-[15px] w-full rounded-full ${bar}`} />)}
      </div>
    );
  }
  if (id === 'cards') {
    return (
      <div className="flex w-full flex-col gap-1">
        {[0, 1, 2].map(i => (
          <div key={i} className="flex items-center gap-1">
            <div className={`h-[9px] w-[9px] shrink-0 ${dot}`} />
            <div className={`h-[3px] flex-1 rounded-full ${bar}`} />
          </div>
        ))}
      </div>
    );
  }
  if (id === 'grid') {
    return (
      <div className="grid w-full grid-cols-2 gap-1">
        {[0, 1, 2, 3].map(i => (
          <div key={i} className="flex h-[17px] items-center justify-center rounded-[5px] bg-current/20">
            <div className={`h-[7px] w-[7px] ${dot}`} />
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="flex w-full flex-wrap justify-center gap-1">
      {[0, 1, 2, 3, 4, 5].map(i => <div key={i} className={`h-[11px] w-[11px] ${dot}`} />)}
    </div>
  );
}

const label = 'mb-2 block text-sm font-medium text-zinc-300';

/** "Como seus links vão ficar": lista, cartões, grade ou ícones + forma da foto. */
export default function LayoutPicker({ data, onChange }: Props) {
  const cur = resolveLayout(data);
  const pick = (patch: FreeBioLayout) => onChange({ ...cur, ...patch });

  return (
    <div className="space-y-5">
      <div>
        <p className={label}>Como seus apps e links ficam</p>
        <div role="radiogroup" aria-label="Organização dos links" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {LINKS_LAYOUTS.map(l => {
            const on = cur.links === l.id;
            return (
              <button
                key={l.id}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => pick({ links: l.id })}
                className={`relative flex min-h-[104px] flex-col items-center gap-2 rounded-xl border p-3 text-center transition ${on ? 'border-white bg-white text-zinc-900' : 'border-white/10 text-zinc-400 hover:bg-white/5'}`}
              >
                {on && <Check className="absolute right-1.5 top-1.5 h-3.5 w-3.5" aria-hidden="true" />}
                <span className={`flex h-12 w-full items-center px-1 ${on ? 'text-zinc-900' : 'text-zinc-300'}`}><Thumb id={l.id} /></span>
                <span className="text-xs font-bold sm:text-[13px]">{l.name}</span>
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-xs text-zinc-500">{LINKS_LAYOUTS.find(l => l.id === cur.links)?.hint}</p>
      </div>

      <div>
        <p className={label}>Forma da foto</p>
        <div role="radiogroup" aria-label="Forma da foto" className="grid grid-cols-3 gap-2">
          {PHOTO_SHAPES.map(s => {
            const on = cur.photo === s.id;
            const r = s.id === 'round' ? '9999px' : s.id === 'squircle' ? '32%' : '6px';
            return (
              <button
                key={s.id}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => pick({ photo: s.id as PhotoShape })}
                className={`flex min-h-[72px] flex-col items-center justify-center gap-1.5 rounded-xl border px-1 py-2.5 text-xs font-semibold sm:text-sm ${on ? 'border-white bg-white text-zinc-900' : 'border-white/10 text-zinc-400 hover:bg-white/5'}`}
              >
                <span aria-hidden="true" className="block h-8 w-8 bg-current opacity-70" style={{ borderRadius: r }} />
                {s.name}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
