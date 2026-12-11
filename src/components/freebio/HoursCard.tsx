import { useEffect, useId, useState } from 'react';
import { ChevronDown, Clock } from 'lucide-react';

import { computeOpenStatus, summarizeWeek, type ResolvedHours } from '../../lib/bioExtras';

interface Props {
  hours: ResolvedHours;
  theme: { text: string; muted: string; surface: string; border: string };
  radius: string;
  fontSize: (n: number) => string;
}

/** "Horário de atendimento": selo Aberto/Fechado (no fuso do negócio) que abre a tabela da semana. */
export default function HoursCard({ hours, theme, radius, fontSize }: Props) {
  const [now, setNow] = useState(() => new Date());
  const [open, setOpen] = useState(false);
  const panelId = useId();

  // Atualiza o status a cada minuto sem recarregar a página.
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  if (!hours.enabled) return null;
  const status = computeOpenStatus(hours, now);
  const r = radius === '9999px' ? '22px' : radius;

  /* Texto livre: só mostra a frase, sem selo */
  if (hours.mode === 'text') {
    if (!hours.text.trim()) return null;
    return (
      <div className="flex w-full items-center gap-3 px-4 py-3" style={{ background: theme.surface, border: `1px solid ${theme.border}`, borderRadius: r, color: theme.text }}>
        <Clock className="h-5 w-5 shrink-0" style={{ color: theme.muted }} aria-hidden="true" />
        <div className="min-w-0">
          <p className="font-bold leading-tight" style={{ fontSize: fontSize(13) }}>Horário de atendimento</p>
          <p className="mt-0.5 whitespace-pre-line leading-snug" style={{ color: theme.muted, fontSize: fontSize(13.5) }}>{hours.text}</p>
        </div>
      </div>
    );
  }

  const rows = summarizeWeek(hours);
  const dot = status?.open ? '#22c55e' : '#ef4444';

  return (
    <div className="w-full overflow-hidden" style={{ background: theme.surface, border: `1px solid ${theme.border}`, borderRadius: r, color: theme.text }}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(o => !o)}
        className="flex min-h-[56px] w-full items-center gap-3 px-4 py-3 text-left focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2"
      >
        <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full" style={{ background: `${dot}22` }}>
          <Clock className="h-[18px] w-[18px]" style={{ color: dot }} aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-bold leading-tight" style={{ fontSize: fontSize(13) }}>Horário de atendimento</span>
          <span className="mt-0.5 flex items-center gap-1.5 font-semibold leading-tight" style={{ fontSize: fontSize(13.5), color: status?.open ? '#22c55e' : theme.muted }}>
            <span aria-hidden="true" className="inline-block h-2 w-2 shrink-0 rounded-full" style={{ background: dot, boxShadow: status?.open ? `0 0 0 3px ${dot}33` : undefined }} />
            <span className="truncate">{status?.label}</span>
          </span>
        </span>
        <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} style={{ color: theme.muted }} aria-hidden="true" />
      </button>

      {open && (
        <div id={panelId} className="border-t px-4 py-3" style={{ borderColor: theme.border }}>
          {hours.mode === 'always' ? (
            <p className="font-semibold" style={{ fontSize: fontSize(14) }}>Todos os dias, 24 horas</p>
          ) : (
            <ul className="space-y-1.5">
              {rows.map(r => {
                const isToday = r.indexes.includes(status?.today ?? -1);
                return (
                  <li key={r.days} className="flex items-center justify-between gap-3" style={{ fontSize: fontSize(14), fontWeight: isToday ? 800 : 500, opacity: r.hours === 'Fechado' ? 0.6 : 1 }}>
                    <span>{r.days}</span>
                    <span className="tabular-nums">{r.hours}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
