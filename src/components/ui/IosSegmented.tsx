import type { ReactNode } from 'react';

/**
 * Controle segmentado no estilo iOS: trilho cinza translúcido e uma pílula quase branca que desliza
 * até a opção escolhida. Colunas de largura igual com `min-w-0` e texto truncado, então nada passa da grade.
 */
export interface SegmentedOption {
  id: string;
  label: string;
  icon?: ReactNode;
  /** Número pequeno ao lado do nome (ex.: quantidade de blocos). */
  badge?: number;
}

interface Props {
  options: SegmentedOption[];
  value: string;
  onChange: (id: string) => void;
  label: string;
  /** "tablist" para abas; "radiogroup" (padrão) para escolhas. */
  kind?: 'radiogroup' | 'tablist';
  className?: string;
}

export function IosSegmented({ options, value, onChange, label, kind = 'radiogroup', className = '' }: Props) {
  const n = Math.max(1, options.length);
  const idx = Math.max(0, options.findIndex(o => o.id === value));
  const item = kind === 'tablist' ? 'tab' : 'radio';
  return (
    <div
      role={kind}
      aria-label={label}
      className={`relative grid w-full min-w-0 rounded-[14px] p-1 ${className}`}
      style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))`, backgroundColor: 'rgba(120,120,128,0.24)' }}
    >
      <span
        aria-hidden="true"
        className="absolute inset-y-1 left-1 rounded-[10px] transition-transform duration-300 ease-[cubic-bezier(.3,.9,.3,1)]"
        style={{ width: `calc((100% - 8px) / ${n})`, transform: `translateX(${idx * 100}%)`, backgroundColor: '#f5f5f7', boxShadow: '0 2px 8px rgba(0,0,0,0.32), 0 0 0 0.5px rgba(0,0,0,0.12)' }}
      />
      {options.map(o => {
        const on = o.id === value;
        return (
          <button
            key={o.id}
            type="button"
            role={item}
            {...(item === 'tab' ? { 'aria-selected': on } : { 'aria-checked': on })}
            onClick={() => onChange(o.id)}
            className="relative z-10 flex min-h-[40px] min-w-0 items-center justify-center gap-1.5 rounded-[10px] px-2 text-[13px] font-semibold tracking-tight transition-colors duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            style={{ color: on ? '#1c1c1e' : 'rgba(235,235,245,0.72)' }}
          >
            {o.icon}
            <span className="min-w-0 truncate">{o.label}</span>
            {o.badge !== undefined && (
              <span className="shrink-0 rounded-full px-1.5 text-[11px] tabular-nums" style={{ backgroundColor: on ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.12)' }}>{o.badge}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export default IosSegmented;
