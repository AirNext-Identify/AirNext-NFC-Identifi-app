import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';

/** Cores das variações, no padrão de corretoras/cripto: alta = azul, queda = vermelho. */
export const TREND_UP = '#3B9EFF';
export const TREND_DOWN = '#FF453A';
export const TREND_FLAT = '#8e8e93';

export function pctChange(cur: number, prev: number): number | null {
  if (prev === 0) return cur > 0 ? null : 0; // null = "novo" (sem base de comparação)
  return ((cur - prev) / prev) * 100;
}

export function trendColor(cur: number, prev: number): string {
  if (cur > prev) return TREND_UP;
  if (cur < prev) return TREND_DOWN;
  return TREND_FLAT;
}

/** Selo de variação: seta + porcentagem, azul quando sobe e vermelho quando cai. */
export function TrendBadge({ cur, prev, label, className = '' }: { cur: number; prev: number; label?: string; className?: string }) {
  const diff = pctChange(cur, prev);
  const up = cur > prev;
  const down = cur < prev;
  const color = trendColor(cur, prev);
  const Icon = up ? ArrowUpRight : down ? ArrowDownRight : Minus;
  const text = diff === null ? 'novo' : `${diff > 0 ? '+' : ''}${diff.toFixed(0)}%`;
  return (
    <span className={`inline-flex items-center gap-1 text-[11px] font-semibold tabular-nums ${className}`} style={{ color }}>
      <Icon className="h-3.5 w-3.5" strokeWidth={2.5} />
      {text}
      {label && <span className="font-normal text-zinc-500">{label}</span>}
    </span>
  );
}
