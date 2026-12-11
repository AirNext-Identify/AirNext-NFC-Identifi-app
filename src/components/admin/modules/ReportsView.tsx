import { useMemo, useState } from 'react';
import { Ban, CheckCircle2, ChevronDown, Clock, ExternalLink, Flag, Search, ShieldAlert, ShieldCheck, Trash2, XCircle } from 'lucide-react';
import { cn } from '@/lib/adminUtils';
import {
  REASON_BY_ID, REPORT_STATUS_LABEL, type ProfileReport, type ReportStatus,
} from '@/lib/profileReports';
import type { ReportPatch } from '@/hooks/useProfileReports';
import type { Product } from '@/types/admin';

interface Props {
  items: ProfileReport[];
  products: Product[];
  loading: boolean;
  error: string | null;
  onUpdate: (id: string, fields: ReportPatch) => void;
  onSetStatus: (id: string, status: ReportStatus) => void;
  onMarkSeen: (ids: string[]) => void;
  onDelete: (id: string) => void;
  onOpenProduct: (productId: string) => void;
  onBlock: (productId: string, blocked: boolean) => void | Promise<void>;
}

const STATUS_BADGE: Record<ReportStatus, string> = {
  pendente: 'bg-orange-500/15 text-orange-300 ring-orange-500/30',
  analise: 'bg-sky-500/15 text-sky-300 ring-sky-500/30',
  procedente: 'bg-red-500/15 text-red-300 ring-red-500/30',
  improcedente: 'bg-zinc-500/15 text-zinc-400 ring-zinc-500/30',
};
const isOpen = (r: ProfileReport) => r.status === 'pendente' || r.status === 'analise';
const fmt = (iso?: string | null) => (iso ? new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '—');

interface Group {
  productId: string;
  slug: string | null;
  name: string;
  category: string | null;
  reports: ProfileReport[];
  open: number;
  unseen: number;
  critical: boolean;
  last: string;
}

/** “Conta suspeita” = tem denúncia em aberto. “Prioridade alta” = 3+ em aberto ou motivo grave (golpe, menores, violência). */
function level(g: Group): 'none' | 'suspect' | 'high' {
  if (g.open === 0) return 'none';
  return g.open >= 3 || g.critical ? 'high' : 'suspect';
}

type Tab = 'abertas' | 'resolvidas' | 'todas';

export function ReportsView({ items, products, loading, error, onUpdate, onSetStatus, onMarkSeen, onDelete, onOpenProduct, onBlock }: Props) {
  const [tab, setTab] = useState<Tab>('abertas');
  const [q, setQ] = useState('');
  const [expanded, setExpanded] = useState<string | null>(null);

  const groups = useMemo<Group[]>(() => {
    const map = new Map<string, ProfileReport[]>();
    items.forEach(r => map.set(r.product_id, [...(map.get(r.product_id) ?? []), r]));
    return [...map.entries()].map(([productId, reports]) => {
      const sorted = [...reports].sort((a, b) => b.created_at.localeCompare(a.created_at));
      const openR = sorted.filter(isOpen);
      return {
        productId,
        slug: sorted.find(r => r.slug)?.slug ?? null,
        name: sorted.find(r => r.profile_name)?.profile_name || 'Perfil sem nome',
        category: sorted[0].category,
        reports: sorted,
        open: openR.length,
        unseen: sorted.filter(r => !r.seen).length,
        critical: openR.some(r => REASON_BY_ID[r.reason]?.critical),
        last: sorted[0].created_at,
      };
    }).sort((a, b) => (Number(b.open > 0) - Number(a.open > 0)) || b.last.localeCompare(a.last));
  }, [items]);

  const suspects = groups.filter(g => g.open > 0).length;
  const openTotal = groups.reduce((s, g) => s + g.open, 0);
  const closedTotal = items.length - openTotal;

  const visible = groups.filter(g => {
    if (tab === 'abertas' && g.open === 0) return false;
    if (tab === 'resolvidas' && g.open > 0) return false;
    const s = q.trim().toLowerCase();
    return !s || g.name.toLowerCase().includes(s) || (g.slug || '').toLowerCase().includes(s);
  });

  const toggle = (g: Group) => {
    const next = expanded === g.productId ? null : g.productId;
    setExpanded(next);
    if (next) onMarkSeen(g.reports.filter(r => !r.seen).map(r => r.id));
  };

  const blocked = (id: string) => products.find(p => p.id === id)?.status === 'Bloqueado';

  const card = 'rounded-2xl border border-zinc-800 bg-zinc-900/60';

  return (
    <div className="mx-auto w-full max-w-5xl space-y-5 p-4 sm:p-6">
      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-200">
          Não foi possível carregar as denúncias: {error}. Se a tabela ainda não existe, rode o arquivo SQL de denúncias no Supabase.
        </div>
      )}

      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Contas suspeitas', value: suspects, tone: suspects ? 'text-red-300' : 'text-zinc-300', icon: ShieldAlert },
          { label: 'Denúncias abertas', value: openTotal, tone: openTotal ? 'text-orange-300' : 'text-zinc-300', icon: Clock },
          { label: 'Resolvidas', value: closedTotal, tone: 'text-zinc-300', icon: ShieldCheck },
        ].map(s => (
          <div key={s.label} className={cn(card, 'p-3.5 sm:p-4')}>
            <s.icon className={cn('mb-1.5 h-4 w-4', s.tone)} />
            <p className={cn('text-2xl font-bold tabular-nums', s.tone)}>{s.value}</p>
            <p className="text-[11px] text-zinc-500 sm:text-xs">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex gap-1 rounded-xl bg-zinc-900 p-1">
          {([['abertas', 'Abertas'], ['resolvidas', 'Resolvidas'], ['todas', 'Todas']] as [Tab, string][]).map(([id, label]) => (
            <button key={id} onClick={() => setTab(id)} className={cn('rounded-lg px-3.5 py-1.5 text-sm font-medium transition', tab === id ? 'bg-zinc-800 text-zinc-100' : 'text-zinc-500 hover:text-zinc-300')}>{label}</button>
          ))}
        </div>
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-600" />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Buscar perfil ou link" className="w-full rounded-xl border border-zinc-800 bg-zinc-900 py-2 pl-9 pr-3 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-neon-500 focus:outline-none" />
        </div>
      </div>

      {loading ? (
        <p className="py-10 text-center text-sm text-zinc-500">Carregando denúncias…</p>
      ) : visible.length === 0 ? (
        <div className={cn(card, 'flex flex-col items-center gap-2 px-6 py-12 text-center')}>
          <Flag className="h-8 w-8 text-zinc-700" />
          <p className="text-sm font-medium text-zinc-300">{tab === 'abertas' ? 'Nenhuma denúncia em aberto' : 'Nada por aqui'}</p>
          <p className="text-xs text-zinc-500">Quando alguém denunciar um perfil, ele aparece aqui na hora.</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {visible.map(g => {
            const lv = level(g);
            const isBlocked = blocked(g.productId);
            const open = expanded === g.productId;
            return (
              <li key={g.productId} className={cn(card, lv === 'high' && 'border-red-500/40', lv === 'suspect' && 'border-orange-500/30')}>
                <button onClick={() => toggle(g)} className="flex w-full items-center gap-3 p-4 text-left" aria-expanded={open}>
                  <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', lv === 'high' ? 'bg-red-500/20 text-red-300' : lv === 'suspect' ? 'bg-orange-500/15 text-orange-300' : 'bg-zinc-800 text-zinc-500')}>
                    {lv === 'none' ? <ShieldCheck className="h-5 w-5" /> : <ShieldAlert className="h-5 w-5" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="truncate text-sm font-semibold text-zinc-100">{g.name}</span>
                      {lv === 'high' && <span className="rounded-full bg-red-500/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-red-300 ring-1 ring-red-500/40">Conta suspeita · prioridade alta</span>}
                      {lv === 'suspect' && <span className="rounded-full bg-orange-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-orange-300 ring-1 ring-orange-500/30">Conta suspeita</span>}
                      {isBlocked && <span className="rounded-full bg-zinc-700/60 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-zinc-300">Bloqueado</span>}
                      {g.unseen > 0 && <span className="h-2 w-2 rounded-full bg-neon-500" aria-label="Não lida" />}
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-zinc-500">
                      {g.slug ? `/u/${g.slug} · ` : ''}{g.category || 'Perfil'} · {g.reports.length} denúncia{g.reports.length > 1 ? 's' : ''} ({g.open} em aberto) · última {fmt(g.last)}
                    </span>
                  </span>
                  <ChevronDown className={cn('h-4 w-4 shrink-0 text-zinc-500 transition', open && 'rotate-180')} />
                </button>

                {open && (
                  <div className="space-y-3 border-t border-zinc-800 p-4">
                    <div className="flex flex-wrap gap-2">
                      {g.slug && (
                        <a href={`/u/${encodeURIComponent(g.slug)}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-700">
                          <ExternalLink className="h-3.5 w-3.5" /> Abrir perfil
                        </a>
                      )}
                      <button onClick={() => onOpenProduct(g.productId)} className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-700">
                        Ver produto e cliente
                      </button>
                      <button
                        onClick={() => {
                          const msg = isBlocked ? 'Desbloquear este perfil?' : 'Bloquear este perfil? Ele deixa de abrir para os visitantes.';
                          if (window.confirm(msg)) void onBlock(g.productId, !isBlocked);
                        }}
                        className={cn('inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium', isBlocked ? 'bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25' : 'bg-red-500/15 text-red-300 hover:bg-red-500/25')}
                      >
                        <Ban className="h-3.5 w-3.5" /> {isBlocked ? 'Desbloquear perfil' : 'Bloquear perfil'}
                      </button>
                    </div>

                    <ul className="space-y-2.5">
                      {g.reports.map(r => (
                        <li key={r.id} className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-3.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-zinc-100">{REASON_BY_ID[r.reason]?.label ?? r.reason}</span>
                            <span className={cn('rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1', STATUS_BADGE[r.status])}>{REPORT_STATUS_LABEL[r.status]}</span>
                            <span className="ml-auto text-[11px] text-zinc-500">{fmt(r.created_at)}{r.device ? ` · ${r.device === 'mobile' ? 'celular' : 'computador'}` : ''}</span>
                          </div>
                          <p className={cn('mt-1.5 whitespace-pre-wrap text-sm', r.details ? 'text-zinc-300' : 'italic text-zinc-600')}>{r.details || 'Sem descrição.'}</p>

                          <textarea
                            defaultValue={r.admin_notes ?? ''} rows={2} placeholder="Anotação interna (só você vê)"
                            onBlur={e => { if (e.target.value !== (r.admin_notes ?? '')) onUpdate(r.id, { admin_notes: e.target.value.trim() || null }); }}
                            className="mt-2.5 w-full resize-none rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-200 placeholder:text-zinc-600 focus:border-neon-500 focus:outline-none"
                          />

                          <div className="mt-2.5 flex flex-wrap gap-1.5">
                            {r.status !== 'analise' && <button onClick={() => onSetStatus(r.id, 'analise')} className="inline-flex items-center gap-1 rounded-lg bg-sky-500/15 px-2.5 py-1 text-xs font-medium text-sky-300 hover:bg-sky-500/25"><Clock className="h-3.5 w-3.5" /> Em análise</button>}
                            {r.status !== 'procedente' && <button onClick={() => onSetStatus(r.id, 'procedente')} className="inline-flex items-center gap-1 rounded-lg bg-red-500/15 px-2.5 py-1 text-xs font-medium text-red-300 hover:bg-red-500/25"><CheckCircle2 className="h-3.5 w-3.5" /> Procedente</button>}
                            {r.status !== 'improcedente' && <button onClick={() => onSetStatus(r.id, 'improcedente')} className="inline-flex items-center gap-1 rounded-lg bg-zinc-700/50 px-2.5 py-1 text-xs font-medium text-zinc-300 hover:bg-zinc-700"><XCircle className="h-3.5 w-3.5" /> Improcedente</button>}
                            {r.status !== 'pendente' && <button onClick={() => onSetStatus(r.id, 'pendente')} className="rounded-lg px-2.5 py-1 text-xs font-medium text-zinc-500 hover:text-zinc-300">Reabrir</button>}
                            <button onClick={() => { if (window.confirm('Excluir esta denúncia?')) onDelete(r.id); }} className="ml-auto inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-zinc-500 hover:text-red-300"><Trash2 className="h-3.5 w-3.5" /> Excluir</button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
