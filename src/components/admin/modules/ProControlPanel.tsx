import { useMemo, useState, type RefObject } from 'react';
import { AlertTriangle, CalendarClock, CheckCircle2, Copy, Crown, Download, ExternalLink, FileText, Loader2, MessageCircle, Search, Send, XCircle } from 'lucide-react';
import { cn } from '@/lib/adminUtils';
import { PRO_PRICE_CENTS } from '@/lib/freeBio';
import {
  adminActivateProManual, adminSetProExpiry, fmtDate, openProReceipt, proReceiptWhatsappUrl, proRenewalWhatsappUrl,
  type ProProduct, type ProRequest, type ProSubRow,
} from '@/lib/proSubscription';

type Situacao = 'ativo' | 'vencendo' | 'vencido';
export type Filtro = 'todos' | Situacao | 'vence30';
interface Row { sub: ProSubRow; days: number; sit: Situacao; label: string; slug: string | null; name: string; phone: string; req?: ProRequest }

const card = 'rounded-2xl border border-zinc-800 bg-zinc-900/60';
const SIT_LABEL: Record<Situacao, string> = { ativo: 'Ativo', vencendo: 'Vencendo', vencido: 'Vencido' };
const SIT_CLS: Record<Situacao, string> = {
  ativo: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  vencendo: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  vencido: 'bg-red-500/15 text-red-300 border-red-500/30',
};
const money = (cents: number) => `R$ ${(cents / 100).toFixed(2).replace('.', ',')}`;
const endOfDayISO = (d: string) => new Date(`${d}T23:59:59`).toISOString();

interface Props {
  reqs: ProRequest[]; subs: ProSubRow[]; prods: Record<string, ProProduct>; legacy: ProProduct[];
  onToast: (m: string, t: 'success' | 'error' | 'info' | 'warning') => void;
  onReload: () => void;
  onGoTab: (t: 'pendentes' | 'ativos' | 'historico' | 'manual') => void;
  filtro: Filtro; onFiltro: (f: Filtro) => void;
  searchRef?: RefObject<HTMLInputElement | null>;
}

export function ProControlPanel({ reqs, subs, prods, legacy, onToast, onReload, onGoTab, filtro, onFiltro: setFiltro, searchRef }: Props) {
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [date, setDate] = useState<Record<string, string>>({});
  const [showLegacy, setShowLegacy] = useState(false);

  const approvedByProduct = useMemo(() => {
    const m = new Map<string, ProRequest>();
    [...reqs].reverse().filter(r => r.status === 'approved').forEach(r => m.set(r.product_id, r));
    return m;
  }, [reqs]);

  const rows: Row[] = useMemo(() => subs.map(sub => {
    const days = Math.ceil((new Date(sub.expires_at).getTime() - Date.now()) / 86400000);
    const req = approvedByProduct.get(sub.product_id);
    const prod = prods[sub.product_id];
    return {
      sub, days, sit: days <= 0 ? 'vencido' : days <= 7 ? 'vencendo' : 'ativo',
      label: req?.profile_label || prod?.label || 'Perfil', slug: req?.product_slug || prod?.slug || null,
      name: req?.contact_name || prod?.label || '', phone: req?.contact_whatsapp || prod?.phone || '', req,
    } as Row;
  }), [subs, approvedByProduct, prods]);

  const pending = useMemo(() => reqs.filter(r => r.status === 'pending'), [reqs]);
  const oldPending = pending.filter(r => Date.now() - new Date(r.created_at).getTime() > 24 * 3600 * 1000).length;
  const ativos = rows.filter(r => r.days > 0).length;
  const vencendo = rows.filter(r => r.sit === 'vencendo').length;
  const vencendo30 = rows.filter(r => r.days > 0 && r.days <= 30).length;
  const vencidosRecentes = rows.filter(r => r.days <= 0 && r.days > -30).length;
  const vencidosTodos = rows.filter(r => r.days <= 0).length;
  const mesAprovado = useMemo(() => {
    const now = new Date();
    return reqs.filter(r => r.status === 'approved' && r.decided_at && new Date(r.decided_at).getMonth() === now.getMonth() && new Date(r.decided_at).getFullYear() === now.getFullYear())
      .reduce((a, r) => a + (r.granted_months || r.months) * PRO_PRICE_CENTS, 0);
  }, [reqs]);

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return rows.filter(r => (filtro === 'todos' || (filtro === 'vence30' ? r.days > 0 && r.days <= 30 : r.sit === filtro)) &&
      (!t || `${r.label} ${r.slug ?? ''} ${r.name} ${r.phone}`.toLowerCase().includes(t)))
      .sort((a, b) => a.days - b.days);
  }, [rows, filtro, q]);

  const act = async (productId: string, label: string, iso: string, msg: string) => {
    if (new Date(iso).getTime() <= Date.now()) { onToast('A validade precisa ser uma data futura.', 'error'); return; }
    setBusy(productId);
    const res = await adminActivateProManual(productId, iso, label);
    setBusy(null);
    if (!res.ok) { onToast(res.error, 'error'); return; }
    onToast(`${label}: ${msg} até ${fmtDate(iso)}. Cliente avisado no painel.`, 'success');
    onReload();
  };
  const renew = (r: Row, months: number) => {
    const base = Math.max(Date.now(), new Date(r.sub.expires_at).getTime());
    const d = new Date(base); d.setMonth(d.getMonth() + months);
    void act(r.sub.product_id, r.label, d.toISOString(), `renovado +${months} ${months === 1 ? 'mês' : 'meses'}`);
  };
  const endNow = async (r: Row) => {
    if (!window.confirm(`Encerrar o Pro de ${r.label} agora? O perfil volta ao plano grátis.`)) return;
    setBusy(r.sub.product_id);
    const res = await adminSetProExpiry(r.sub.product_id, new Date(Date.now() - 1000).toISOString());
    setBusy(null);
    if (!res.ok) { onToast(res.error, 'error'); return; }
    onToast('Pro encerrado.', 'success'); onReload();
  };
  const charge = (r: Row) => {
    const phone = r.phone || window.prompt('WhatsApp do cliente (com DDD):') || '';
    const url = proRenewalWhatsappUrl({ label: r.label, name: r.name, whatsapp: phone, expiresAt: r.sub.expires_at });
    if (!url) { onToast('Informe um WhatsApp válido com DDD.', 'warning'); return; }
    window.open(url, '_blank', 'noopener,noreferrer');
  };
  const sendReceipt = (r: Row) => {
    if (!r.req) { onToast('Sem pedido aprovado para gerar o comprovante.', 'warning'); return; }
    const phone = r.phone || window.prompt('WhatsApp do cliente (com DDD):') || '';
    const url = proReceiptWhatsappUrl({ id: r.req.id, label: r.label, months: r.req.granted_months || r.req.months, name: r.name, whatsapp: phone, expiresAt: r.sub.expires_at });
    if (!url) { onToast('Informe um WhatsApp válido com DDD.', 'warning'); return; }
    window.open(url, '_blank', 'noopener,noreferrer');
  };
  const receipt = (r: Row) => openProReceipt({
    id: r.req?.id || r.sub.product_id, label: r.label, slug: r.slug, months: r.req ? (r.req.granted_months || r.req.months) : null,
    name: r.name || null, whatsapp: r.phone || null, startedAt: r.sub.started_at, expiresAt: r.sub.expires_at, kind: r.req?.kind ?? 'manual',
  });
  const copyLink = async (r: Row) => {
    if (!r.slug) return;
    try { await navigator.clipboard.writeText(`${window.location.origin}/u/${r.slug}`); onToast('Link copiado.', 'success'); } catch { onToast('Não consegui copiar o link.', 'error'); }
  };
  const exportCsv = () => {
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const head = ['Perfil', 'Link', 'Cliente', 'WhatsApp', 'Início', 'Válido até', 'Dias restantes', 'Situação'];
    const body = list.map(r => [r.label, r.slug ? `${window.location.origin}/u/${r.slug}` : '', r.name, r.phone, fmtDate(r.sub.started_at), fmtDate(r.sub.expires_at), r.days, SIT_LABEL[r.sit]]);
    const csv = [head, ...body].map(l => l.map(esc).join(';')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `pro-${new Date().toISOString().slice(0, 10)}.csv`; a.click(); URL.revokeObjectURL(a.href);
  };

  const kpi = (label: string, value: string | number, tone: string, onClick?: () => void) => (
    <button type="button" onClick={onClick} disabled={!onClick} className={cn(`${card} p-3 text-left`, onClick && 'hover:border-zinc-600')}>
      <p className="text-[11px] uppercase tracking-wide text-zinc-500">{label}</p>
      <p className={cn('mt-1 text-2xl font-bold', tone)}>{value}</p>
    </button>
  );
  const chip = (f: Filtro, label: string, n: number) => (
    <button key={f} onClick={() => setFiltro(f)} className={cn('rounded-xl px-3 py-1.5 text-xs font-medium', filtro === f ? 'bg-neon-500 text-white' : 'border border-zinc-800 bg-zinc-900 text-zinc-400')}>{label} ({n})</button>
  );
  const alerts: { tone: string; text: string; go: () => void; cta: string }[] = [];
  if (pending.length) alerts.push({ tone: oldPending ? 'red' : 'amber', text: `${pending.length} pedido${pending.length > 1 ? 's' : ''} aguardando confirmação${oldPending ? ` (${oldPending} há mais de 24h)` : ''}`, go: () => onGoTab('pendentes'), cta: 'Ver pedidos' });
  if (vencendo) alerts.push({ tone: 'amber', text: `${vencendo} Pro vence${vencendo > 1 ? 'm' : ''} em até 7 dias`, go: () => setFiltro('vencendo'), cta: 'Ver quem' });
  if (vencidosRecentes) alerts.push({ tone: 'red', text: `${vencidosRecentes} Pro venceu${vencidosRecentes > 1 ? 'ram' : ''} nos últimos 30 dias`, go: () => setFiltro('vencido'), cta: 'Cobrar renovação' });
  if (legacy.length) alerts.push({ tone: 'blue', text: `${legacy.length} perfil${legacy.length > 1 ? 's' : ''} com Pro antigo sem validade`, go: () => setShowLegacy(true), cta: 'Definir validade' });

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {kpi('Pro ativos', ativos, 'text-emerald-300', () => setFiltro('ativo'))}
        {kpi('Vencem em 7 dias', vencendo, vencendo ? 'text-amber-300' : 'text-zinc-200', () => setFiltro('vencendo'))}
        {kpi('Vencem em 30 dias', vencendo30, 'text-zinc-200', () => setFiltro('vence30'))}
        {kpi('Vencidos', vencidosTodos, vencidosTodos ? 'text-red-300' : 'text-zinc-200', () => setFiltro('vencido'))}
        {kpi('Pedidos pendentes', pending.length, pending.length ? 'text-amber-300' : 'text-zinc-200', () => onGoTab('pendentes'))}
        {kpi('Aprovado no mês', money(mesAprovado), 'text-zinc-200', () => onGoTab('historico'))}
      </div>

      {alerts.length > 0 && (
        <ul className="space-y-2">{alerts.map((a, i) => (
          <li key={i} className={cn('flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-sm',
            a.tone === 'red' ? 'border-red-500/30 bg-red-500/10 text-red-200' : a.tone === 'blue' ? 'border-sky-500/30 bg-sky-500/10 text-sky-200' : 'border-amber-500/30 bg-amber-500/10 text-amber-200')}>
            <span className="flex items-center gap-2"><AlertTriangle className="h-4 w-4 shrink-0" />{a.text}</span>
            <button onClick={a.go} className="rounded-lg border border-current/30 px-2.5 py-1 text-xs font-semibold hover:bg-white/5">{a.cta}</button>
          </li>))}</ul>
      )}

      {showLegacy && legacy.length > 0 && (
        <div className={`${card} p-4`}>
          <p className="flex items-center gap-2 text-sm font-bold text-zinc-100"><Crown className="h-4 w-4 text-[#4DB5FF]" />Pro antigo, sem validade</p>
          <p className="mt-0.5 text-xs text-zinc-400">Estes perfis são Pro sem data de vencimento. Defina a validade para passar a controlá-los aqui.</p>
          <ul className="mt-3 space-y-2">{legacy.map(p => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-800 px-3 py-2">
              <span className="min-w-0 truncate text-sm text-zinc-100">{p.label}{p.slug ? <span className="ml-2 text-xs text-zinc-500">/u/{p.slug}</span> : null}</span>
              <span className="flex flex-wrap items-center gap-2">
                <input type="date" value={date[p.id] || ''} onChange={e => setDate(d => ({ ...d, [p.id]: e.target.value }))} className="min-h-[34px] rounded-lg border border-zinc-800 bg-zinc-950 px-2 text-xs text-zinc-200" />
                <button disabled={busy === p.id || !date[p.id]} onClick={() => void act(p.id, p.label, endOfDayISO(date[p.id]), 'validade definida')} className="min-h-[34px] rounded-lg bg-emerald-500 px-3 text-xs font-bold text-zinc-950 disabled:opacity-50">{busy === p.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Definir'}</button>
              </span>
            </li>))}</ul>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {chip('todos', 'Todos', rows.length)}{chip('ativo', 'Ativos', rows.filter(r => r.sit === 'ativo').length)}{chip('vencendo', 'Vencendo', vencendo)}{chip('vence30', '30 dias', vencendo30)}{chip('vencido', 'Vencidos', vencidosTodos)}
        <div className="relative ml-auto min-w-[180px] flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-zinc-500" />
          <input ref={searchRef} value={q} onChange={e => setQ(e.target.value)} placeholder="Buscar perfil, cliente ou WhatsApp  ( / )" className="min-h-[36px] w-full rounded-xl border border-zinc-800 bg-zinc-950 pl-8 pr-3 text-xs text-zinc-200 outline-none focus:border-zinc-600" />
        </div>
        <button onClick={() => setShowLegacy(v => !v)} disabled={!legacy.length} className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-zinc-800 px-3 text-xs text-zinc-400 hover:text-zinc-200 disabled:opacity-40"><Crown className="h-3.5 w-3.5" />Pro antigo ({legacy.length})</button>
        <button onClick={exportCsv} disabled={!list.length} className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-zinc-800 px-3 text-xs text-zinc-400 hover:text-zinc-200 disabled:opacity-40"><Download className="h-3.5 w-3.5" />CSV</button>
      </div>

      {list.length === 0 ? (
        <p className="rounded-xl border border-zinc-800 px-4 py-6 text-center text-sm text-zinc-500">Nenhum perfil nesse filtro. <button onClick={() => { setFiltro('todos'); setQ(''); }} className="ml-1 font-semibold text-zinc-300 underline">Limpar filtros</button></p>
      ) : (
        <ul className="space-y-2">{list.map(r => {
          const id = r.sub.product_id;
          return (
            <li key={id} className={`${card} p-3`}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-zinc-100">
                    <span className="truncate">{r.label}</span>
                    {r.slug && <span className="text-xs font-normal text-zinc-500">/u/{r.slug}</span>}
                    <span className={cn('rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase', SIT_CLS[r.sit])}>{SIT_LABEL[r.sit]}</span>
                  </p>
                  <p className="mt-0.5 text-xs text-zinc-400">{r.name || '—'}{r.phone ? ` · ${r.phone}` : ''}</p>
                  <p className={cn('mt-0.5 flex items-center gap-1 text-xs', r.sit === 'vencido' ? 'text-red-300' : r.sit === 'vencendo' ? 'text-amber-300' : 'text-zinc-400')}>
                    <CalendarClock className="h-3 w-3" />Início {fmtDate(r.sub.started_at)} · {r.days <= 0 ? `venceu em ${fmtDate(r.sub.expires_at)}` : `vence em ${fmtDate(r.sub.expires_at)} (${r.days} ${r.days === 1 ? 'dia' : 'dias'})`}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button onClick={() => charge(r)} className={cn('inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold', r.sit === 'ativo' ? 'border border-zinc-700 text-zinc-200 hover:bg-zinc-800' : 'bg-emerald-500 text-zinc-950 hover:bg-emerald-400')}><MessageCircle className="h-3.5 w-3.5" />Cobrar renovação</button>
                  <select disabled={busy === id} value="" onChange={e => { const m = Number(e.target.value); if (m) renew(r, m); }} className="min-h-[34px] rounded-lg border border-zinc-700 bg-zinc-950 px-2 text-xs font-semibold text-zinc-200 disabled:opacity-50">
                    <option value="">Renovar…</option>
                    {[1, 3, 6, 12].map(m => <option key={m} value={m}>+{m} {m === 1 ? 'mês' : 'meses'}</option>)}
                  </select>
                  {busy === id && <Loader2 className="h-4 w-4 animate-spin text-zinc-400" />}
                </div>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-zinc-800 pt-2">
                <input type="date" value={date[id] || ''} onChange={e => setDate(d => ({ ...d, [id]: e.target.value }))} className="min-h-[32px] rounded-lg border border-zinc-800 bg-zinc-950 px-2 text-xs text-zinc-200" />
                <button disabled={busy === id || !date[id]} onClick={() => void act(id, r.label, endOfDayISO(date[id]), 'validade ajustada')} className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-zinc-700 px-2.5 text-xs font-semibold text-zinc-200 hover:bg-zinc-800 disabled:opacity-50"><CheckCircle2 className="h-3.5 w-3.5" />Definir data</button>
                <button onClick={() => receipt(r)} className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-zinc-700 px-2.5 text-xs text-zinc-300 hover:bg-zinc-800"><FileText className="h-3.5 w-3.5" />Comprovante</button>
                <button onClick={() => sendReceipt(r)} disabled={!r.req} className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-zinc-700 px-2.5 text-xs text-zinc-300 hover:bg-zinc-800 disabled:opacity-40"><Send className="h-3.5 w-3.5" />Enviar</button>
                {r.slug && <a href={`/u/${r.slug}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-zinc-700 px-2.5 text-xs text-zinc-300 hover:bg-zinc-800"><ExternalLink className="h-3.5 w-3.5" />Abrir</a>}
                <button onClick={() => void copyLink(r)} disabled={!r.slug} className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-zinc-700 px-2.5 text-xs text-zinc-300 hover:bg-zinc-800 disabled:opacity-40"><Copy className="h-3.5 w-3.5" />Link</button>
                {r.days > 0 && <button disabled={busy === id} onClick={() => void endNow(r)} className="ml-auto inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-red-500/40 px-2.5 text-xs font-semibold text-red-300 hover:bg-red-500/10 disabled:opacity-50"><XCircle className="h-3.5 w-3.5" />Encerrar</button>}
              </div>
            </li>
          );
        })}</ul>
      )}
    </div>
  );
}
