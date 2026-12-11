import { useMemo, useState } from 'react';
import { BadgeCheck, CheckCircle2, ChevronDown, Clock, ExternalLink, FileText, History, Loader2, Search, ShieldCheck, XCircle } from 'lucide-react';
import { cn } from '@/lib/adminUtils';
import { VerifiedBadge } from '@/components/VerifiedBadge';
import {
  ACTION_LABEL, CATEGORY_LABEL, REQUEST_STATUS_LABEL, decideVerification, showDocument, signedDocUrl,
  type RequestStatus, type VerificationDoc, type VerificationEvent, type VerificationRequest,
} from '@/lib/verification';
import type { Customer, Product } from '@/types/admin';

interface Props {
  requests: VerificationRequest[];
  events: VerificationEvent[];
  /** product_id → data em que recebeu o selo. */
  verifiedIds: Record<string, string | null>;
  loading: boolean;
  error: string | null;
  products: Product[];
  customers: Customer[];
  onReload: () => void | Promise<void>;
  onOpenProduct: (productId: string) => void;
  /** Avisa o cliente no painel dele (central de notificações). */
  onNotify: (userId: string, title: string, message: string) => void;
  onToast: (message: string, type: 'success' | 'error' | 'info' | 'warning') => void;
}

type Tab = 'analise' | 'decididas' | 'selos' | 'registro';

const STATUS_BADGE: Record<RequestStatus, string> = {
  pending: 'bg-orange-500/15 text-orange-300 ring-orange-500/30',
  approved: 'bg-sky-500/15 text-sky-300 ring-sky-500/30',
  rejected: 'bg-red-500/15 text-red-300 ring-red-500/30',
  cancelled: 'bg-zinc-500/15 text-zinc-400 ring-zinc-500/30',
  revoked: 'bg-zinc-500/15 text-zinc-400 ring-zinc-500/30',
};
const ACTION_TONE: Record<string, string> = {
  requested: 'text-orange-300', approved: 'text-sky-300', granted_manual: 'text-sky-300',
  rejected: 'text-red-300', removed_manual: 'text-red-300', removed_on_transfer: 'text-red-300', cancelled: 'text-zinc-400',
};
const fmt = (iso?: string | null) => (iso ? new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '—');
const card = 'rounded-2xl border border-zinc-800 bg-zinc-900/60';
const safeHref = (v?: string | null) => {
  const t = (v || '').trim();
  if (!t) return null;
  const u = /^https?:\/\//i.test(t) ? t : `https://${t}`;
  try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : null; } catch { return null; }
};

export function VerificationsView({ requests, events, verifiedIds, loading, error, products, customers, onReload, onOpenProduct, onNotify, onToast }: Props) {
  const [tab, setTab] = useState<Tab>('analise');
  const [q, setQ] = useState('');
  const [expanded, setExpanded] = useState<string | null>(null);

  const slugByProduct = useMemo(() => {
    const m = new Map<string, string>();
    [...events].reverse().forEach(e => { if (e.product_slug) m.set(e.product_id, e.product_slug); });
    return m;
  }, [events]);
  const nameByProduct = useMemo(() => {
    const m = new Map<string, string>();
    [...events].reverse().forEach(e => { if (e.profile_name) m.set(e.product_id, e.profile_name); });
    return m;
  }, [events]);
  const productInfo = (id: string) => products.find(p => p.id === id);
  const ownerName = (uid: string) => { const c = customers.find(x => x.id === uid); return c ? (c.company || c.name) : ''; };

  const pending = useMemo(() => requests.filter(r => r.status === 'pending').sort((a, b) => a.created_at.localeCompare(b.created_at)), [requests]);
  const decided = useMemo(() => requests.filter(r => r.status !== 'pending'), [requests]);
  const verifiedList = Object.entries(verifiedIds).sort((a, b) => (b[1] || '').localeCompare(a[1] || ''));

  const s = q.trim().toLowerCase();
  const matchReq = (r: VerificationRequest) => {
    if (!s) return true;
    const p = productInfo(r.product_id);
    return [r.legal_name, r.document_number, p?.internalCode, slugByProduct.get(r.product_id), nameByProduct.get(r.product_id), ownerName(r.user_id)]
      .some(v => (v || '').toLowerCase().includes(s));
  };
  const matchEvent = (e: VerificationEvent) => !s || [e.profile_name, e.product_slug, e.actor_name, e.reason].some(v => (v || '').toLowerCase().includes(s));

  const tabs: { id: Tab; label: string; count?: number }[] = [
    { id: 'analise', label: 'Em análise', count: pending.length },
    { id: 'decididas', label: 'Decididas', count: decided.length },
    { id: 'selos', label: 'Selos ativos', count: verifiedList.length },
    { id: 'registro', label: 'Registro' },
  ];

  const renderDetails = (r: VerificationRequest) => (
    <RequestDetails
      r={r} slug={slugByProduct.get(r.product_id)} internalCode={productInfo(r.product_id)?.internalCode} owner={ownerName(r.user_id)}
      history={requests.filter(x => x.product_id === r.product_id && x.id !== r.id)}
      onOpenProduct={onOpenProduct} onToast={onToast}
      onDecide={async (approve, reason) => {
        const res = await decideVerification(r.id, approve, reason);
        if (!res.ok) { onToast(res.error || 'Não foi possível salvar a decisão.', 'error'); return false; }
        onToast(approve ? 'Verificação aprovada: o selo já está no perfil.' : 'Solicitação recusada.', 'success');
        onNotify(
          r.user_id,
          approve ? 'Seu perfil foi verificado ✓' : 'Solicitação de verificação recusada',
          approve
            ? 'Sua solicitação foi aprovada. O selo azul já aparece no seu perfil público.'
            : `Sua solicitação não foi aprovada. Motivo: ${reason.trim()}\nVocê pode enviar uma nova solicitação no editor do perfil.`,
        );
        await onReload();
        return true;
      }}
    />
  );

  return (
    <div className="mx-auto w-full max-w-5xl space-y-5 p-4 sm:p-6">
      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-200">
          {error} Se for a primeira vez, rode <code className="rounded bg-black/30 px-1">sql/34_verificacao_contas.sql</code> no SQL Editor do Supabase.
        </div>
      )}

      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Aguardando análise', value: pending.length, tone: pending.length ? 'text-orange-300' : 'text-zinc-300', icon: Clock },
          { label: 'Perfis verificados', value: verifiedList.length, tone: 'text-sky-300', icon: BadgeCheck },
          { label: 'Decididas', value: decided.length, tone: 'text-zinc-300', icon: ShieldCheck },
        ].map(x => (
          <div key={x.label} className={cn(card, 'p-3.5 sm:p-4')}>
            <x.icon className={cn('mb-1.5 h-4 w-4', x.tone)} />
            <p className={cn('text-2xl font-bold tabular-nums', x.tone)}>{x.value}</p>
            <p className="text-[11px] text-zinc-500 sm:text-xs">{x.label}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex gap-1 overflow-x-auto rounded-xl bg-zinc-900 p-1 [scrollbar-width:none]">
          {tabs.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)} className={cn('flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-medium transition', tab === t.id ? 'bg-zinc-800 text-zinc-100' : 'text-zinc-500 hover:text-zinc-300')}>
              {t.label}
              {t.count !== undefined && t.count > 0 && <span className={cn('rounded-full px-1.5 text-[11px] font-bold tabular-nums', t.id === 'analise' ? 'bg-neon-500 text-white' : 'bg-zinc-700 text-zinc-300')}>{t.count}</span>}
            </button>
          ))}
        </div>
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-600" />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Buscar nome, CPF/CNPJ, link ou administrador" className="w-full rounded-xl border border-zinc-800 bg-zinc-900 py-2 pl-9 pr-3 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-neon-500 focus:outline-none" />
        </div>
      </div>

      {loading ? (
        <p className="py-10 text-center text-sm text-zinc-500">Carregando solicitações…</p>
      ) : tab === 'analise' ? (
        pending.filter(matchReq).length === 0 ? (
          <Empty icon={ShieldCheck} title="Nenhuma solicitação em análise" text="Quando um cliente pedir a verificação, ela aparece aqui na hora." />
        ) : pending.filter(matchReq).map(r => (
          <div key={r.id} className={cn(card, 'p-4 sm:p-5')}>{renderDetails(r)}</div>
        ))
      ) : tab === 'decididas' ? (
        decided.filter(matchReq).length === 0 ? <Empty icon={History} title="Nada por aqui" text="As solicitações já decididas ficam guardadas neste histórico." /> : (
          <div className="space-y-2">
            {decided.filter(matchReq).map(r => (
              <div key={r.id} className={card}>
                <button onClick={() => setExpanded(expanded === r.id ? null : r.id)} className="flex w-full items-center gap-3 p-3.5 text-left sm:p-4" aria-expanded={expanded === r.id}>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-zinc-100">{r.legal_name}</p>
                    <p className="truncate text-xs text-zinc-500">
                      {nameByProduct.get(r.product_id) || productInfo(r.product_id)?.internalCode || 'Perfil'} · enviada {fmt(r.created_at)}
                      {r.decided_by_name ? ` · por ${r.decided_by_name}` : ''}
                    </p>
                  </div>
                  <span className={cn('shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1', STATUS_BADGE[r.status])}>{REQUEST_STATUS_LABEL[r.status]}</span>
                  <ChevronDown className={cn('h-4 w-4 shrink-0 text-zinc-500 transition', expanded === r.id && 'rotate-180')} />
                </button>
                {expanded === r.id && <div className="border-t border-zinc-800 p-4 sm:p-5">{renderDetails(r)}</div>}
              </div>
            ))}
          </div>
        )
      ) : tab === 'selos' ? (
        verifiedList.length === 0 ? <Empty icon={BadgeCheck} title="Nenhum perfil verificado ainda" text="Aprove uma solicitação ou conceda o selo manualmente pela página do produto." /> : (
          <div className="space-y-2">
            {verifiedList.filter(([id]) => !s || [productInfo(id)?.internalCode, slugByProduct.get(id), nameByProduct.get(id)].some(v => (v || '').toLowerCase().includes(s))).map(([id, at]) => {
              const last = events.find(e => e.product_id === id && (e.action === 'approved' || e.action === 'granted_manual'));
              return (
                <div key={id} className={cn(card, 'flex items-center gap-3 p-3.5 sm:p-4')}>
                  <VerifiedBadge size={26} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-zinc-100">{nameByProduct.get(id) || slugByProduct.get(id) || productInfo(id)?.internalCode || id.slice(0, 8)}</p>
                    <p className="truncate text-xs text-zinc-500">Desde {fmt(at)}{last ? ` · ${last.action === 'approved' ? 'aprovado' : 'concedido'} por ${last.actor_name || '—'}` : ''}</p>
                  </div>
                  {slugByProduct.get(id) && <a href={`/u/${slugByProduct.get(id)}`} target="_blank" rel="noopener noreferrer" className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200" aria-label="Abrir perfil público"><ExternalLink className="h-4 w-4" /></a>}
                  <button onClick={() => onOpenProduct(id)} className="shrink-0 rounded-xl border border-zinc-700 px-3 py-1.5 text-xs font-medium text-zinc-300 hover:bg-zinc-800">Gerenciar</button>
                </div>
              );
            })}
          </div>
        )
      ) : (
        events.filter(matchEvent).length === 0 ? <Empty icon={History} title="Sem registros" text="Toda ação de verificação fica registrada aqui, com o nome de quem a fez." /> : (
          <div className={cn(card, 'divide-y divide-zinc-800')}>
            {events.filter(matchEvent).slice(0, 200).map(e => <EventRow key={e.id} e={e} />)}
          </div>
        )
      )}
    </div>
  );
}

/* ─── Linha do registro (também usada no painel do produto) ─ */
export function EventRow({ e }: { e: VerificationEvent }) {
  return (
    <div className="flex items-start gap-3 p-3.5">
      <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full bg-current', ACTION_TONE[e.action] || 'text-zinc-400')} />
      <div className="min-w-0 flex-1">
        <p className="text-sm text-zinc-200"><span className={cn('font-semibold', ACTION_TONE[e.action])}>{ACTION_LABEL[e.action]}</span>{e.profile_name || e.product_slug ? <span className="text-zinc-500"> · {e.profile_name || e.product_slug}</span> : null}</p>
        <p className="text-xs text-zinc-500">
          {e.actor_role === 'user' ? 'Cliente' : e.actor_role === 'system' ? 'Sistema' : 'Admin'}: {e.actor_name || '—'} · {fmt(e.created_at)}
        </p>
        {e.reason && <p className="mt-1 whitespace-pre-line text-xs text-zinc-400">“{e.reason}”</p>}
      </div>
    </div>
  );
}

function Empty({ icon: Icon, title, text }: { icon: React.ElementType; title: string; text: string }) {
  return (
    <div className={cn(card, 'flex flex-col items-center gap-2 px-6 py-12 text-center')}>
      <Icon className="h-8 w-8 text-zinc-700" />
      <p className="text-sm font-medium text-zinc-300">{title}</p>
      <p className="max-w-sm text-xs text-zinc-500">{text}</p>
    </div>
  );
}

/* ─── Detalhes + decisão ─────────────────────────────────── */
function RequestDetails({ r, slug, internalCode, owner, history, onOpenProduct, onToast, onDecide }: {
  r: VerificationRequest; slug?: string; internalCode?: string; owner: string; history: VerificationRequest[];
  onOpenProduct: (id: string) => void;
  onToast: Props['onToast'];
  onDecide: (approve: boolean, reason: string) => Promise<boolean>;
}) {
  const [reason, setReason] = useState('');
  const [confirm, setConfirm] = useState<'approve' | 'reject' | null>(null);
  const [busy, setBusy] = useState(false);
  const [opening, setOpening] = useState<string | null>(null);
  const isPending = r.status === 'pending';
  const site = safeHref(r.website);

  const openDoc = async (d: VerificationDoc) => {
    setOpening(d.path);
    // A aba abre antes do await para o navegador não bloquear o pop-up.
    const w = window.open('about:blank', '_blank');
    const url = await signedDocUrl(d.path);
    setOpening(null);
    if (url && w) { w.opener = null; w.location.href = url; } else { w?.close(); onToast('Não foi possível abrir o documento.', 'error'); }
  };

  const decide = async (approve: boolean) => {
    setBusy(true);
    const ok = await onDecide(approve, reason);
    setBusy(false);
    if (ok) setConfirm(null);
  };
  const rejectBlocked = reason.trim().length < 5;

  const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
    <div className="min-w-0"><dt className="text-[11px] uppercase tracking-wide text-zinc-500">{label}</dt><dd className="mt-0.5 break-words text-sm text-zinc-200">{children}</dd></div>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-base font-semibold text-zinc-100">{r.legal_name}</p>
          <p className="text-xs text-zinc-500">
            {owner ? `${owner} · ` : ''}{internalCode ? `Produto ${internalCode} · ` : ''}enviada {fmt(r.created_at)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className={cn('rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1', STATUS_BADGE[r.status])}>{REQUEST_STATUS_LABEL[r.status]}</span>
          {slug && <a href={`/u/${slug}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 px-2.5 py-1 text-xs text-zinc-300 hover:bg-zinc-800"><ExternalLink className="h-3.5 w-3.5" /> Perfil</a>}
          <button onClick={() => onOpenProduct(r.product_id)} className="rounded-lg border border-zinc-700 px-2.5 py-1 text-xs text-zinc-300 hover:bg-zinc-800">Produto</button>
        </div>
      </div>

      <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-3">
        <Field label={r.document_type}><span className="font-mono">{showDocument(r.document_type, r.document_number)}</span></Field>
        <Field label="Categoria">{CATEGORY_LABEL[r.account_category] || r.account_category}</Field>
        <Field label="Site">{site ? <a href={site} target="_blank" rel="noopener noreferrer nofollow" className="text-neon-300 hover:underline">{r.website}</a> : (r.website || '—')}</Field>
        <div className="sm:col-span-3"><Field label="Redes sociais"><span className="whitespace-pre-line">{r.social_links || '—'}</span></Field></div>
        {r.message && <div className="sm:col-span-3"><Field label="Mensagem do cliente"><span className="whitespace-pre-line">{r.message}</span></Field></div>}
      </dl>

      <div>
        <p className="mb-1.5 text-[11px] uppercase tracking-wide text-zinc-500">Documentos ({r.documents.length})</p>
        <div className="flex flex-wrap gap-2">
          {r.documents.map(d => (
            <button key={d.path} onClick={() => void openDoc(d)} disabled={opening === d.path} className="inline-flex max-w-full items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-800/60 px-3 py-2 text-xs text-zinc-200 hover:bg-zinc-800 disabled:opacity-60">
              {opening === d.path ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileText className="h-3.5 w-3.5 text-zinc-400" />}
              <span className="truncate">{d.name}</span>
            </button>
          ))}
        </div>
        <p className="mt-1.5 text-[11px] text-zinc-600">Links temporários (2 min). Os arquivos são privados e nunca ficam públicos.</p>
      </div>

      {history.length > 0 && (
        <div className="rounded-xl border border-zinc-800 bg-zinc-950/50 p-3">
          <p className="mb-1.5 text-[11px] uppercase tracking-wide text-zinc-500">Outras solicitações deste perfil</p>
          <ul className="space-y-1">
            {history.slice(0, 5).map(h => (
              <li key={h.id} className="flex flex-wrap items-center gap-x-2 text-xs text-zinc-400">
                <span className={cn('rounded-full px-2 py-px text-[10px] font-semibold ring-1', STATUS_BADGE[h.status])}>{REQUEST_STATUS_LABEL[h.status]}</span>
                {fmt(h.created_at)}{h.decision_reason ? <span className="truncate text-zinc-500">— {h.decision_reason}</span> : null}
              </li>
            ))}
          </ul>
        </div>
      )}

      {!isPending && (r.decided_at || r.decision_reason) && (
        <div className="rounded-xl border border-zinc-800 bg-zinc-950/50 p-3 text-sm">
          <p className="text-xs text-zinc-500">{REQUEST_STATUS_LABEL[r.status]} por {r.decided_by_name || '—'} em {fmt(r.decided_at)}</p>
          {r.decision_reason && <p className="mt-1 whitespace-pre-line text-zinc-300">{r.decision_reason}</p>}
        </div>
      )}

      {isPending && (
        <div className="space-y-3 border-t border-zinc-800 pt-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-400" htmlFor={`reason-${r.id}`}>Justificativa <span className="text-zinc-600">(obrigatória para recusar; o cliente vê o texto)</span></label>
            <textarea id={`reason-${r.id}`} value={reason} onChange={e => setReason(e.target.value)} maxLength={600} rows={2}
              placeholder="Ex.: Documento ilegível. Envie uma foto nítida do RG." className="w-full resize-y rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-neon-500 focus:outline-none" />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {confirm === null ? (
              <>
                <button onClick={() => setConfirm('approve')} className="inline-flex items-center gap-2 rounded-xl bg-neon-500 px-4 py-2 text-sm font-semibold text-white hover:bg-neon-600"><CheckCircle2 className="h-4 w-4" /> Aprovar</button>
                <button onClick={() => setConfirm('reject')} disabled={rejectBlocked} title={rejectBlocked ? 'Escreva a justificativa para recusar' : undefined} className="inline-flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2 text-sm font-semibold text-red-300 hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-40"><XCircle className="h-4 w-4" /> Recusar</button>
              </>
            ) : (
              <>
                <span className="text-sm text-zinc-300">{confirm === 'approve' ? 'O selo aparecerá no perfil agora. Confirmar?' : 'Recusar e avisar o cliente?'}</span>
                <button onClick={() => void decide(confirm === 'approve')} disabled={busy} className={cn('inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white disabled:opacity-60', confirm === 'approve' ? 'bg-neon-500 hover:bg-neon-600' : 'bg-red-500 hover:bg-red-600')}>
                  {busy && <Loader2 className="h-4 w-4 animate-spin" />} Confirmar
                </button>
                <button onClick={() => setConfirm(null)} disabled={busy} className="rounded-xl px-3 py-2 text-sm text-zinc-400 hover:text-zinc-200">Voltar</button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
