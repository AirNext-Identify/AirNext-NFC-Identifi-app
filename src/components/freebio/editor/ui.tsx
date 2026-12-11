import { useRef, type ReactNode } from 'react';
import { ImagePlus, Loader2, Trash2 } from 'lucide-react';

/* Primitivos visuais do editor do link na bio: mesmos tokens em todas as seções
   (espaçamento, raio, foco), para o editor parecer uma coisa só. */

export const inputCls =
  'w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-white/30';

/** Cabeçalho + corpo de uma seção. */
export function Panel({ title, description, children, aside }: { title: string; description?: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-xl font-extrabold text-white sm:text-2xl">{title}</h2>
          {description && <p className="mt-1 max-w-xl text-sm text-zinc-500">{description}</p>}
        </div>
        {aside}
      </header>
      {children}
    </section>
  );
}

/** Bloco com borda dentro de uma seção. */
export function Block({ title, hint, children, className = '' }: { title?: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <div className={`space-y-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5 ${className}`}>
      {(title || hint) && (
        <div>
          {title && <h3 className="text-sm font-bold text-white">{title}</h3>}
          {hint && <p className="mt-0.5 text-xs leading-relaxed text-zinc-500">{hint}</p>}
        </div>
      )}
      {children}
    </div>
  );
}

export function Field({ label, hint, htmlFor, children }: { label: string; hint?: string; htmlFor?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1.5 block text-xs font-semibold text-zinc-400">
        {label} {hint && <span className="font-normal text-zinc-600">{hint}</span>}
      </label>
      {children}
    </div>
  );
}

/** Escolha única em barra (radiogroup). */
export function Segmented<T extends string>({ label, value, options, onChange, cols }: {
  label: string; value: T; options: { id: T; name: string; icon?: ReactNode }[]; onChange: (v: T) => void; cols?: number;
}) {
  return (
    <div>
      <p className="mb-2 text-xs font-semibold text-zinc-400">{label}</p>
      <div role="radiogroup" aria-label={label} className="grid gap-1.5 rounded-xl border border-white/10 bg-black/20 p-1" style={{ gridTemplateColumns: `repeat(${cols || options.length}, minmax(0, 1fr))` }}>
        {options.map(o => {
          const on = o.id === value;
          return (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => onChange(o.id)}
              className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg px-2 text-[13px] font-semibold transition ${on ? 'bg-white text-zinc-900 shadow' : 'text-zinc-400 hover:bg-white/5 hover:text-zinc-200'}`}
            >
              {o.icon}{o.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function Toggle({ label, hint, checked, onChange, disabled }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <label className={`flex items-center justify-between gap-4 ${disabled ? 'opacity-50' : 'cursor-pointer'}`}>
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-zinc-200">{label}</span>
        {hint && <span className="mt-0.5 block text-xs text-zinc-500">{hint}</span>}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative h-7 w-12 shrink-0 rounded-full transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${checked ? 'bg-emerald-500' : 'bg-zinc-700'}`}
      >
        <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${checked ? 'left-[22px]' : 'left-0.5'}`} />
      </button>
    </label>
  );
}

export function Slider({ label, value, min, max, unit = '', onChange }: { label: string; value: number; min: number; max: number; unit?: string; onChange: (v: number) => void }) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between text-xs">
        <span className="font-semibold text-zinc-400">{label}</span>
        <span className="font-mono text-zinc-500">{value}{unit}</span>
      </div>
      <input type="range" min={min} max={max} value={value} aria-label={label} onChange={e => onChange(Number(e.target.value))} className="h-2 w-full cursor-pointer accent-white" />
    </div>
  );
}

/** Quadriculado para mostrar transparência de logos PNG. */
const CHECKER = 'repeating-conic-gradient(#27272a 0% 25%, #3f3f46 0% 50%) 50% / 14px 14px';

/** Campo de imagem: pré-visualização, enviar/trocar e remover. */
export function ImageField({ label, hint, value, busy, onPick, onRemove, aspect = 'h-28', contain = false, rounded = 'rounded-xl' }: {
  label: string; hint?: string; value?: string; busy?: boolean; onPick: (f: File | undefined) => void; onRemove?: () => void;
  aspect?: string; contain?: boolean; rounded?: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div>
      <p className="mb-1.5 text-xs font-semibold text-zinc-400">{label}</p>
      <input ref={ref} type="file" accept="image/*" hidden onChange={e => { onPick(e.target.files?.[0]); e.target.value = ''; }} />
      <div className={`relative flex w-full items-center justify-center overflow-hidden border border-dashed border-white/20 ${aspect} ${rounded}`} style={{ background: value && contain ? CHECKER : 'rgba(255,255,255,0.04)' }}>
        {value && <img src={value} alt="" className={`absolute inset-0 h-full w-full ${contain ? 'object-contain p-2' : 'object-cover'}`} />}
        <button
          type="button"
          onClick={() => ref.current?.click()}
          className="relative z-10 flex min-h-[40px] items-center gap-1.5 rounded-full bg-black/65 px-3.5 text-sm font-semibold text-[#ffffff] backdrop-blur hover:bg-black/80"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
          {value ? 'Trocar' : 'Enviar imagem'}
        </button>
        {value && onRemove && (
          <button type="button" onClick={onRemove} aria-label={`Remover ${label}`} className="absolute right-2 top-2 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/65 text-[#fca5a5] backdrop-blur hover:bg-black/80">
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>
      {hint && <p className="mt-1.5 text-xs text-zinc-600">{hint}</p>}
    </div>
  );
}
