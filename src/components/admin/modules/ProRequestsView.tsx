import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, BellOff, BellRing, CalendarClock, CalendarPlus, CheckCircle2, Crown, FileText, History, Inbox, Loader2, MessageCircle, RefreshCw, Search, Send, UserPlus, Users, Volume2, VolumeX, XCircle, type LucideIcon } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { cn } from '@/lib/adminUtils';
import { EmptyState } from '@/components/admin/ui/EmptyState';
import { ProControlPanel, type Filtro } from './ProControlPanel';
import { notifySystem, playAlert } from '@/lib/alertSound';
import { useAlertPrefs } from '@/lib/useAlertPrefs';
import {
  REQUEST_STATUS_LABEL, addMonthsISO, adminActivateProManual, adminResendProNotice, adminSetProExpiry, proReceiptWhatsappUrl, openProReceipt, decideProRequest, fetchAllProRequests, fetchAllProSubs, fetchJwtRole, fetchLinkBioProProducts, fetchProductsByIds, searchProProducts, fmtDate, proCode, proTotalLabel,
  type ProProduct, type ProRequest, type ProSubRow,
} from '@/lib/proSubscription';

type Tab = 'controle' | 'pendentes' | 'ativos' | 'historico' | 'manual';
const endOfDayISO = (d: string) => new Date(`${d}T23:59:59`).toISOString();
const card = 'rounded-2xl border border-zinc-800 bg-zinc-900/60';
const waLink = (n?: string | null) => { const d = (n || '').replace(/\D/g, ''); return d ? `https://wa.me/${d.length <= 11 ? `55${d}` : d}` : null; };

/* ─── Aviso sonoro de pedido novo (compartilhado entre o menu e a tela, sem tocar duas vezes) ─── */
let knownPending: Set<string> | null = null;
const newPendingListeners = new Set<(n: number) => void>();
function announcePending(rows: { id: string; profile_label?: string | null; kind?: string | null }[]) {
  const ids = rows.map(r => r.id);
  if (!knownPending) { knownPending = new Set(ids); return; }          // 1ª carga: só memoriza
  const fresh = rows.filter(r => !knownPending!.has(r.id));
  ids.forEach(id => knownPending!.add(id));
  if (!fresh.length) return;
  playAlert();
  notifySystem('Novo pedido Pro', fresh.length === 1 ? `${fresh[0].profile_label || 'Perfil'} · ${fresh[0].kind === 'renewal' ? 'renovação' : 'novo Pro'}` : `${fresh.length} pedidos aguardando`, 'pro-new');
  newPendingListeners.forEach(fn => fn(fresh.length));
}

/** Contador do menu: pedidos Pro aguardando + Pro vencendo. Toca o som quando chega pedido novo (tempo real + a cada 30 s). */
export function useProPending(enabled: boolean) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    const load = async () => {
      const soon = new Date(Date.now() + 7 * 86400000).toISOString();
      const past = new Date(Date.now() - 30 * 86400000).toISOString();
      const [a, b] = await Promise.all([
        supabase.from('pro_requests').select('id, profile_label, kind').eq('status', 'pending'),
        supabase.from('pro_subscriptions').select('product_id', { count: 'exact', head: true }).lte('expires_at', soon).gte('expires_at', past),
      ]);
      const rows = (a.data ?? []) as { id: string; profile_label: string | null; kind: string }[];
      if (!a.error) announcePending(rows);
      setN(rows.length + (b.count ?? 0));
    };
    void load();
    const ch = supabase.channel('pro-pending-admin').on('postgres_changes', { event: '*', schema: 'public', table: 'pro_requests' }, () => { void load(); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pro_subscriptions' }, () => { void load(); }).subscribe();
    const t = window.setInterval(() => { void load(); }, 30000);
    return () => { window.clearInterval(t); void supabase.removeChannel(ch); };
  }, [enabled]);
  return n;
}

/** Cartão de atalho do topo do painel. */
function Shortcut({ icon: Icon, label, value, hint, tone, active, pulse, onClick }: { icon: LucideIcon; label: string; value?: number | string; hint: string; tone: string; active?: boolean; pulse?: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={cn('group relative flex min-h-[72px] flex-col justify-between rounded-2xl border p-3 text-left transition', active ? 'border-neon-500 bg-neon-500/10' : 'border-zinc-800 bg-zinc-900/60 hover:border-zinc-600 hover:bg-zinc-900')}>
      <span className="flex items-center justify-between">
        <Icon className={cn('h-4 w-4', tone)} />
        <kbd className="hidden rounded border border-zinc-700 px-1.5 text-[10px] text-zinc-500 sm:inline">{hint}</kbd>
      </span>
      <span>
        <span className={cn('block text-xl font-bold leading-none', tone)}>{value ?? '→'}</span>
        <span className="mt-1 block text-[11px] text-zinc-400">{label}</span>
      </span>
      {pulse && <span className="absolute right-2 top-2 h-2 w-2 animate-ping rounded-full bg-amber-400" />}
    </button>
  );
}
const ageLabel = (iso: string) => { const h = Math.floor((Date.now() - new Date(iso).getTime()) / 3600000); return h < 1 ? 'agora' : h < 24 ? `há ${h}h` : `há ${Math.floor(h / 24)}d`; };

export function ProRequestsView({ onToast }: { onToast: (m: string, t: 'success' | 'error' | 'info' | 'warning') => void }) {
  const [tab, setTab] = useState<Tab>('controle');
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const searchRef = useRef<HTMLInputElement>(null);
  const prefs = useAlertPrefs();
  const [reqs, setReqs] = useState<ProRequest[]>([]);
  const [subs, setSubs] = useState<ProSubRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [until, setUntil] = useState<Record<string, string>>({});
  const [loadError, setLoadError] = useState<string | null>(null);
  const [role, setRole] = useState<string | null | undefined>(undefined);
  const [prods, setProds] = useState<Record<string, ProProduct>>({});
  const [proProds, setProProds] = useState<ProProduct[]>([]);
  const [q, setQ] = useState('');
  const [found, setFound] = useState<ProProduct[]>([]);
  const [searching, setSearching] = useState(false);
  const [manualUntil, setManualUntil] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    const [r, s] = await Promise.all([fetchAllProRequests(), fetchAllProSubs()]);
    announcePending(r.rows.filter(x => x.status === 'pending'));
    setReqs(r.rows); setSubs(s.rows); setLoadError(r.error || s.error); setLoading(false);
    setRole(await fetchJwtRole());
    const ids = Array.from(new Set([...s.rows.map(x => x.product_id), ...r.rows.map(x => x.product_id)]));
    const [byIds, proList] = await Promise.all([fetchProductsByIds(ids), fetchLinkBioProProducts()]);
    setProProds(proList);
    setProds({ ...byIds, ...Object.fromEntries(proList.map(p => [p.id, p])) });
  }, []);
  useEffect(() => {
    void load();
    const ch = supabase.channel('pro-admin-view')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pro_requests' }, () => { void load(); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pro_subscriptions' }, () => { void load(); })
      .subscribe();
    const t = window.setInterval(() => { void load(); }, 30000);
    return () => { window.clearInterval(t); void supabase.removeChannel(ch); };
  }, [load]);

  useEffect(() => {
    const fn = (n: number) => onToast(n === 1 ? 'Novo pedido Pro chegou!' : `${n} novos pedidos Pro chegaram!`, 'info');
    newPendingListeners.add(fn);
    return () => { newPendingListeners.delete(fn); };
  }, [onToast]);

  const alertCount = useMemo(() => subs.filter(x => { const d = Math.ceil((new Date(x.expires_at).getTime() - Date.now()) / 86400000); return d <= 7 && d > -30; }).length, [subs]);
  const legacy = useMemo(() => { const ids = new Set(subs.map(x => x.product_id)); return proProds.filter(p => !ids.has(p.id)); }, [subs, proProds]);
  const pending = useMemo(() => reqs.filter(r => r.status === 'pending').reverse(), [reqs]);
  const history = useMemo(() => reqs.filter(r => r.status !== 'pending'), [reqs]);
  const labelByProduct = useMemo(() => { const m = new Map<string, ProRequest>(); const asc = [...reqs].reverse(); asc.forEach(r => m.set(r.product_id, r)); asc.filter(r => r.status === 'approved').forEach(r => m.set(r.product_id, r)); return m; }, [reqs]);

  const vencendoN = useMemo(() => subs.filter(x => { const d = Math.ceil((new Date(x.expires_at).getTime() - Date.now()) / 86400000); return d > 0 && d <= 7; }).length, [subs]);
  const vencidosN = useMemo(() => subs.filter(x => new Date(x.expires_at).getTime() <= Date.now()).length, [subs]);
  const goControle = useCallback((f: Filtro) => { setFiltro(f); setTab('controle'); }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.ctrlKey || e.metaKey || e.altKey || (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable))) return;
      const k = e.key.toLowerCase();
      if (k === '1') setTab('pendentes');
      else if (k === '2') goControle('vencendo');
      else if (k === '3') goControle('vencido');
      else if (k === '4') setTab('ativos');
      else if (k === '5') setTab('manual');
      else if (k === '6') setTab('historico');
      else if (k === 'c') goControle('todos');
      else if (k === 'r') { setLoading(true); void load(); }
      else if (k === '/') { e.preventDefault(); goControle(filtro); window.setTimeout(() => searchRef.current?.focus(), 60); }
      else return;
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [goControle, load, filtro]);

  const decide = async (r: ProRequest, approve: boolean) => {
    if (!approve && !(notes[r.id] || '').trim() && !window.confirm('Recusar sem informar o motivo?')) return;
    setBusy(r.id);
    const exp = approve && until[r.id] ? endOfDayISO(until[r.id]) : null;
    if (exp && new Date(exp).getTime() <= Date.now()) { setBusy(null); onToast('A validade precisa ser uma data futura.', 'error'); return; }
    const res = await decideProRequest(r.id, approve, notes[r.id] || '', exp);
    if (!res.ok) { setBusy(null); onToast(res.error, 'error'); return; }
    setBusy(null);
    onToast(approve ? 'Pro liberado e cliente avisado.' : 'Pedido recusado e cliente avisado.', 'success');
    void load();
  };
  const runSearch = async () => { setSearching(true); setFound(await searchProProducts(q)); setSearching(false); };
  const activate = async (p: ProProduct, iso: string, label: string) => {
    if (new Date(iso).getTime() <= Date.now()) { onToast('A validade precisa ser uma data futura.', 'error'); return; }
    setBusy(p.id);
    const res = await adminActivateProManual(p.id, iso, p.label);
    setBusy(null);
    if (!res.ok) { onToast(res.error, 'error'); return; }
    onToast(`Pro de ${p.label} ativo até ${fmtDate(iso)} (${label}). O cliente foi avisado no painel.`, 'success');
    openProReceipt({ id: res.id, label: p.label, slug: p.slug, months: null, name: null, startedAt: new Date().toISOString(), expiresAt: iso, kind: 'manual' });
    void load();
  };
  const sendReceipt = (o: { id: string; label: string; months?: number | null; name?: string | null; whatsapp?: string | null; expiresAt: string }) => {
    const phone = o.whatsapp || window.prompt('WhatsApp do cliente (com DDD):') || '';
    const url = proReceiptWhatsappUrl({ ...o, whatsapp: phone });
    if (!url) { onToast('Informe um WhatsApp válido com DDD.', 'warning'); return; }
    window.open(url, '_blank', 'noopener,noreferrer');
  };
  const resend = async (id: string) => {
    setBusy(id);
    const r = await adminResendProNotice(id);
    setBusy(null);
    onToast(r.ok ? 'Aviso enviado de novo ao painel do cliente.' : (r.error || 'Não consegui reenviar.'), r.ok ? 'success' : 'error');
  };
  const addMonth = async (s: ProSubRow, months: number) => {
    const base = Math.max(Date.now(), new Date(s.expires_at).getTime());
    const d = new Date(base); d.setMonth(d.getMonth() + months);
    setBusy(s.product_id);
    const res = await adminSetProExpiry(s.product_id, d.toISOString());
    setBusy(null);
    if (!res.ok) { onToast(res.error, 'error'); return; }
    onToast(`Validade ajustada para ${fmtDate(d.toISOString())}.`, 'success'); void load();
  };
  const endNow = async (s: ProSubRow) => {
    if (!window.confirm('Encerrar o Pro deste perfil agora? Ele volta ao plano grátis.')) return;
    setBusy(s.product_id);
    const res = await adminSetProExpiry(s.product_id, new Date(Date.now() - 1000).toISOString());
    setBusy(null);
    if (!res.ok) { onToast(res.error, 'error'); return; }
    onToast('Pro encerrado.', 'success'); void load();
  };

  const tabBtn = (t: Tab, label: string, n?: number) => (
    <button key={t} role="tab" id={`pro-tab-${t}`} aria-selected={tab === t} tabIndex={tab === t ? 0 : -1} onClick={() => setTab(t)} className={cn('min-h-[36px] rounded-xl px-3 py-1.5 text-xs font-semibold', tab === t ? 'bg-neon-500 text-white' : 'border border-zinc-700 bg-zinc-900 text-zinc-200 hover:bg-zinc-800')}>
      {label}{n ? ` (${n})` : ''}
    </button>
  );

  return (
    <div className="space-y-4 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-zinc-100"><Crown className="h-5 w-5 text-[#4DB5FF]" />Central Pro</h2>
          <p className="text-xs text-zinc-500">Pedidos, validade e renovações em um lugar só.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(!prefs.unlocked || prefs.permission === 'default') && (
            <button onClick={() => void prefs.enable().then(p => onToast(p === 'denied' ? 'Aviso do sistema bloqueado no navegador. O som continua funcionando.' : 'Som e avisos ativados.', p === 'denied' ? 'warning' : 'success'))} className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-neon-500 px-3 text-xs font-semibold text-white"><BellRing className="h-3.5 w-3.5" />Ativar som e avisos</button>
          )}
          <button onClick={() => prefs.setSoundOn(!prefs.soundOn)} aria-pressed={prefs.soundOn} className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-zinc-800 px-3 text-xs text-zinc-300 hover:bg-zinc-900">{prefs.soundOn ? <Volume2 className="h-3.5 w-3.5 text-emerald-400" /> : <VolumeX className="h-3.5 w-3.5 text-red-300" />}Som {prefs.soundOn ? 'ligado' : 'desligado'}</button>
          <button onClick={prefs.test} className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-zinc-800 px-3 text-xs text-zinc-300 hover:bg-zinc-900"><BellRing className="h-3.5 w-3.5" />Testar som</button>
          {prefs.permission === 'denied' && <span className="inline-flex items-center gap-1 text-[11px] text-amber-300"><BellOff className="h-3.5 w-3.5" />Aviso do sistema bloqueado</span>}
          <button onClick={() => { setLoading(true); void load(); }} className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-zinc-800 px-3 text-xs text-zinc-400 hover:text-zinc-200"><RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} />Atualizar <kbd className="hidden rounded border border-zinc-700 px-1 text-[10px] sm:inline">R</kbd></button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6" aria-label="Atalhos">
        <Shortcut icon={Inbox} label="Pedidos pendentes" value={pending.length} hint="1" tone={pending.length ? 'text-amber-300' : 'text-zinc-300'} pulse={pending.length > 0} active={tab === 'pendentes'} onClick={() => setTab('pendentes')} />
        <Shortcut icon={CalendarClock} label="Vencem em 7 dias" value={vencendoN} hint="2" tone={vencendoN ? 'text-amber-300' : 'text-zinc-300'} active={tab === 'controle' && filtro === 'vencendo'} onClick={() => goControle('vencendo')} />
        <Shortcut icon={AlertTriangle} label="Vencidos (cobrar)" value={vencidosN} hint="3" tone={vencidosN ? 'text-red-300' : 'text-zinc-300'} active={tab === 'controle' && filtro === 'vencido'} onClick={() => goControle('vencido')} />
        <Shortcut icon={Users} label="Pro ativos" value={subs.length} hint="4" tone="text-emerald-300" active={tab === 'ativos'} onClick={() => setTab('ativos')} />
        <Shortcut icon={UserPlus} label="Ativar manual" hint="5" tone="text-[#4DB5FF]" active={tab === 'manual'} onClick={() => setTab('manual')} />
        <Shortcut icon={History} label="Histórico" hint="6" tone="text-zinc-300" active={tab === 'historico'} onClick={() => setTab('historico')} />
      </div>

      <div role="tablist" aria-label="Seções da Central Pro" onKeyDown={e => {
        const order: Tab[] = ['controle', 'pendentes', 'ativos', 'historico', 'manual'];
        const i = order.indexOf(tab);
        if (e.key === 'ArrowRight') { e.preventDefault(); const n = order[(i + 1) % order.length]; setTab(n); document.getElementById(`pro-tab-${n}`)?.focus(); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); const n = order[(i - 1 + order.length) % order.length]; setTab(n); document.getElementById(`pro-tab-${n}`)?.focus(); }
        else if (e.key === 'Home') { e.preventDefault(); setTab(order[0]); document.getElementById(`pro-tab-${order[0]}`)?.focus(); }
        else if (e.key === 'End') { e.preventDefault(); setTab(order[4]); document.getElementById(`pro-tab-${order[4]}`)?.focus(); }
      }} className="flex flex-wrap items-center gap-2">{tabBtn('controle', 'Controle Pro', alertCount)}{tabBtn('pendentes', 'Pendentes', pending.length)}{tabBtn('ativos', 'Pro ativos', subs.length)}{tabBtn('historico', 'Histórico')}{tabBtn('manual', 'Ativar manual')}
        <span className="ml-auto hidden text-[11px] text-zinc-600 lg:inline">Teclas: 1–6 abas · C controle · / buscar · R atualizar</span>
      </div>
      {role !== undefined && role !== 'ADMIN' && <p role="alert" className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">Seu login não traz o papel ADMIN no token, por isso o banco esconde os pedidos. Rode o SQL de admin no Supabase e depois saia e entre de novo.</p>}
      {loading && <p className="flex items-center gap-2 text-sm text-zinc-500"><Loader2 className="h-4 w-4 animate-spin" />Carregando…</p>}
      {loadError && <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">Não consegui carregar os pedidos: {loadError}</p>}

      {tab === 'controle' && !loading && <ProControlPanel reqs={reqs} subs={subs} prods={prods} legacy={legacy} onToast={onToast} onReload={() => { void load(); }} onGoTab={setTab} filtro={filtro} onFiltro={setFiltro} searchRef={searchRef} />}

      {tab === 'pendentes' && (pending.length === 0 && !loading
        ? <EmptyState title="Nenhum pedido aguardando" description="Quando um cliente pedir o Pro de um perfil, ele aparece aqui." />
        : <ul className="space-y-3">{pending.map(r => {
          const wa = waLink(r.contact_whatsapp);
          return (
            <li key={r.id} className={`${card} p-4`}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="flex items-center gap-2 text-sm font-bold text-zinc-100"><Crown className="h-4 w-4 text-[#4DB5FF]" />{r.profile_label || 'Perfil'} <span className="text-xs font-normal text-zinc-500">#{proCode(r.id)}</span><span className={cn('rounded-full border px-2 py-0.5 text-[10px] font-bold', Date.now() - new Date(r.created_at).getTime() > 86400000 ? 'border-red-500/30 bg-red-500/10 text-red-300' : 'border-amber-500/30 bg-amber-500/10 text-amber-300')}>{ageLabel(r.created_at)}</span></p>
                  <p className="mt-0.5 text-xs text-zinc-400">{r.kind === 'renewal' ? 'Renovação' : 'Novo Pro'} · {r.months} {r.months === 1 ? 'mês' : 'meses'} · {proTotalLabel(r.months)} · {new Date(r.created_at).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</p>
                  <p className="mt-1 text-xs text-zinc-300">{r.contact_name || '—'}{r.contact_whatsapp ? ` · ${r.contact_whatsapp}` : ''}{r.product_slug ? ` · /u/${r.product_slug}` : ''}</p>
                  {r.note && <p className="mt-1 text-xs italic text-zinc-500">“{r.note}”</p>}
                </div>
                {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:bg-zinc-800"><MessageCircle className="h-3.5 w-3.5" />WhatsApp</a>}
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <input value={notes[r.id] || ''} onChange={e => setNotes(n => ({ ...n, [r.id]: e.target.value }))} placeholder="Recado ao cliente (opcional; motivo se recusar)" className="min-h-[40px] min-w-[200px] flex-1 rounded-xl border border-zinc-800 bg-zinc-950 px-3 text-xs text-zinc-200 outline-none focus:border-zinc-600" />
                <label className="flex items-center gap-1.5 text-xs text-zinc-400">Válido até
                  <input type="date" value={until[r.id] || ''} onChange={e => setUntil(u => ({ ...u, [r.id]: e.target.value }))} title={`Se vazio, vale ${r.months} ${r.months === 1 ? 'mês' : 'meses'} (${fmtDate(addMonthsISO(new Date(), r.months))})`} className="min-h-[40px] rounded-xl border border-zinc-800 bg-zinc-950 px-2 text-xs text-zinc-200" />
                </label>
                <button disabled={busy === r.id} onClick={() => decide(r, true)} className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-emerald-500 px-4 text-sm font-bold text-zinc-950 hover:bg-emerald-400 disabled:opacity-50">{busy === r.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}Aprovar e liberar</button>
                <button disabled={busy === r.id} onClick={() => decide(r, false)} className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-red-500/40 px-3 text-sm font-semibold text-red-300 hover:bg-red-500/10 disabled:opacity-50"><XCircle className="h-4 w-4" />Recusar</button>
              </div>
            </li>
          );
        })}</ul>)}

      {tab === 'ativos' && (subs.length === 0 && !loading
        ? <EmptyState title="Nenhum Pro por assinatura" description="Os perfis aprovados aparecem aqui com a validade." />
        : <ul className="space-y-2">{subs.map(s => {
          const days = Math.ceil((new Date(s.expires_at).getTime() - Date.now()) / 86400000);
          const info = labelByProduct.get(s.product_id); const prod = prods[s.product_id]; const pLabel = info?.profile_label || prod?.label || 'Perfil'; const pSlug = info?.product_slug || prod?.slug || null;
          return (
            <li key={s.product_id} className={`${card} flex flex-wrap items-center justify-between gap-3 p-3`}>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-zinc-100">{pLabel}{pSlug ? <span className="ml-2 text-xs font-normal text-zinc-500">/u/{pSlug}</span> : null}</p>
                <p className={cn('text-xs', days <= 0 ? 'text-red-300' : days <= 7 ? 'text-amber-300' : 'text-zinc-400')}>{days <= 0 ? `Venceu em ${fmtDate(s.expires_at)}` : `Vence em ${fmtDate(s.expires_at)} · ${days} ${days === 1 ? 'dia' : 'dias'}`}{info?.contact_name ? ` · ${info.contact_name}` : ''}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button onClick={() => openProReceipt({ id: info?.id || s.product_id, label: pLabel, slug: pSlug, months: info ? (info.granted_months || info.months) : null, name: info?.contact_name, whatsapp: info?.contact_whatsapp, startedAt: s.started_at, expiresAt: s.expires_at, kind: info?.kind ?? 'manual' })} className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-zinc-700 px-3 text-xs font-semibold text-zinc-200 hover:bg-zinc-800"><FileText className="h-3.5 w-3.5" />Comprovante</button>
                {info?.status === 'approved' && <button onClick={() => sendReceipt({ id: info.id, label: pLabel, months: info.granted_months || info.months, name: info.contact_name, whatsapp: info.contact_whatsapp, expiresAt: s.expires_at })} className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-zinc-700 px-3 text-xs font-semibold text-zinc-200 hover:bg-zinc-800"><Send className="h-3.5 w-3.5" />Enviar</button>}
                {info?.status === 'approved' && <button disabled={busy === info.id} onClick={() => void resend(info.id)} className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-zinc-700 px-3 text-xs font-semibold text-zinc-200 hover:bg-zinc-800 disabled:opacity-50"><BellRing className="h-3.5 w-3.5" />Avisar no painel</button>}
                <button disabled={busy === s.product_id} onClick={() => addMonth(s, 1)} className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-zinc-700 px-3 text-xs font-semibold text-zinc-200 hover:bg-zinc-800 disabled:opacity-50"><CalendarPlus className="h-3.5 w-3.5" />+1 mês</button>
                {days > 0 && <button disabled={busy === s.product_id} onClick={() => endNow(s)} className="min-h-[36px] rounded-xl border border-red-500/40 px-3 text-xs font-semibold text-red-300 hover:bg-red-500/10 disabled:opacity-50">Encerrar</button>}
              </div>
            </li>
          );
        })}</ul>)}

      {tab === 'historico' && (history.length === 0 && !loading
        ? <EmptyState title="Sem histórico ainda" description="Pedidos aprovados, recusados e cancelados ficam aqui." />
        : <ul className={`${card} divide-y divide-zinc-800`}>{history.slice(0, 200).map(r => (
          <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs">
            <span className="min-w-0 truncate text-zinc-200">#{proCode(r.id)} · {r.profile_label || 'Perfil'} · {r.months}m · {r.contact_name || '—'}</span>
            <span className="flex items-center gap-2 text-zinc-500">{r.status === 'approved' && (() => { const sub = subs.find(x => x.product_id === r.product_id); return sub ? <button onClick={() => openProReceipt({ id: r.id, label: r.profile_label || 'Perfil', slug: r.product_slug, months: r.granted_months || r.months, name: r.contact_name, whatsapp: r.contact_whatsapp, startedAt: r.decided_at, expiresAt: r.granted_until || sub.expires_at, kind: r.kind })} className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 px-2 py-0.5 text-zinc-300 hover:bg-zinc-800"><FileText className="h-3 w-3" />Comprovante</button> : null; })()}{r.status === 'approved' && (() => { const sub = subs.find(x => x.product_id === r.product_id); const until = r.granted_until || sub?.expires_at; return until ? <button onClick={() => sendReceipt({ id: r.id, label: r.profile_label || 'Perfil', months: r.granted_months || r.months, name: r.contact_name, whatsapp: r.contact_whatsapp, expiresAt: until })} className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 px-2 py-0.5 text-zinc-300 hover:bg-zinc-800"><Send className="h-3 w-3" />Enviar</button> : null; })()}{fmtDate(r.decided_at || r.created_at)} · <b className={r.status === 'approved' ? 'text-emerald-400' : r.status === 'rejected' ? 'text-red-300' : 'text-zinc-400'}>{REQUEST_STATUS_LABEL[r.status]}</b></span>
          </li>
        ))}</ul>)}
      {tab === 'manual' && (
        <div className="space-y-3">
          <div className={`${card} p-4`}>
            <p className="text-sm font-bold text-zinc-100">Ativar Pro sem pedido</p>
            <p className="mt-0.5 text-xs text-zinc-400">Busque o perfil por link, código, nome ou e-mail, escolha a validade e ative. O comprovante abre em seguida.</p>
            <div className="mt-3 flex gap-2">
              <input value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') void runSearch(); }} placeholder="Ex.: meu-perfil, nome ou e-mail" className="min-h-[40px] flex-1 rounded-xl border border-zinc-800 bg-zinc-950 px-3 text-xs text-zinc-200 outline-none focus:border-zinc-600" />
              <button onClick={() => void runSearch()} disabled={searching || q.trim().length < 2} className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-zinc-700 px-3 text-xs font-semibold text-zinc-200 hover:bg-zinc-800 disabled:opacity-50">{searching ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />}Buscar</button>
            </div>
          </div>
          <ul className="space-y-2">{found.map(p => {
            const sub = subs.find(x => x.product_id === p.id);
            const custom = manualUntil[p.id];
            return (
              <li key={p.id} className={`${card} p-3`}>
                <p className="text-sm font-semibold text-zinc-100">{p.label}{p.slug ? <span className="ml-2 text-xs font-normal text-zinc-500">/u/{p.slug}</span> : null}</p>
                <p className="text-xs text-zinc-400">{sub ? `Pro até ${fmtDate(sub.expires_at)}` : 'Sem Pro ativo'}</p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {[1, 3, 6, 12].map(m => (
                    <button key={m} disabled={busy === p.id} onClick={() => { const base = Math.max(Date.now(), sub ? new Date(sub.expires_at).getTime() : 0); const d = new Date(base); d.setMonth(d.getMonth() + m); void activate(p, d.toISOString(), `+${m} ${m === 1 ? 'mês' : 'meses'}`); }} className="min-h-[36px] rounded-xl border border-zinc-700 px-3 text-xs font-semibold text-zinc-200 hover:bg-zinc-800 disabled:opacity-50">+{m} {m === 1 ? 'mês' : 'meses'}</button>
                  ))}
                  <input type="date" value={custom || ''} onChange={e => setManualUntil(u => ({ ...u, [p.id]: e.target.value }))} className="min-h-[36px] rounded-xl border border-zinc-800 bg-zinc-950 px-2 text-xs text-zinc-200" />
                  <button disabled={busy === p.id || !custom} onClick={() => void activate(p, endOfDayISO(custom!), 'data escolhida')} className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-emerald-500 px-3 text-xs font-bold text-zinc-950 hover:bg-emerald-400 disabled:opacity-50">{busy === p.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}Ativar até a data</button>
                </div>
              </li>
            );
          })}</ul>
        </div>
      )}
    </div>
  );
}
