import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertTriangle, Check, ChevronRight, Clock, Crown, MessageCircle, Minus, RefreshCw } from 'lucide-react';

import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../components/Toast';
import { PRO_PRICE_LABEL } from '../../lib/freeBio';
import { profileLabels } from '../../lib/profileLabel';
import { FREE_FEATURES, NFC_OPTIONAL_TEXT, PRO_FEATURES, PRO_MODULES, PRO_NFC_OFFER_TEXT, PRO_NFC_OFFER_TITLE } from '../../lib/proPlan';
import { REQUEST_STATUS_LABEL, cancelProRequest, fmtDate, proCode, proRequestWhatsappUrl, proTotalLabel, type ProRequest } from '../../lib/proSubscription';
import { useProPlans } from '../../hooks/useProPlans';
import ProRequestModal from '../../components/dashboard/ProRequestModal';
import ProOrderDetails from '../../components/dashboard/ProOrderDetails';

/** AirNext Pro POR PERFIL: cada perfil tem o próprio plano, pedido, validade e renovação. */
export default function ProPage() {
  const { user, products } = useAuth();
  const toast = useToast();
  const [params] = useSearchParams();
  const highlight = params.get('assinar') === '1';
  const profiles = useMemo(() => (products || []).filter(p => p.status === 'ATIVO' && p.productLine !== 'GOOGLE'), [products]);
  const labels = useMemo(() => profileLabels(profiles), [profiles]);
  const { plans, requests, loading, missing, reload, markSeen } = useProPlans(user?.id, profiles.length);
  const [asking, setAsking] = useState<string | null>(null);
  const [openOrderId, setOpenOrderId] = useState<string | null>(null);
  const [showAllOrders, setShowAllOrders] = useState(false);
  const openOrder = requests.find(r => r.id === openOrderId) || null;
  const cancelOrder = async (id: string) => { if (!window.confirm('Cancelar este pedido?')) return; const r = await cancelProRequest(id); if (!r.ok) { toast.show(r.error || 'Erro', 'error'); return; } setOpenOrderId(null); void reload(); };

  const unseen = requests.filter(r => (r.status === 'approved' || r.status === 'rejected') && !r.user_seen_at);
  useEffect(() => { if (unseen.length) void markSeen(); }, [unseen.length, markSeen]);

  const pendingOf = (id: string): ProRequest | undefined => requests.find(r => r.product_id === id && r.status === 'pending');
  const rejectedOf = (id: string): ProRequest | undefined => unseen.find(r => r.product_id === id && r.status === 'rejected');
  const target = profiles.find(p => p.id === asking);

  if (!profiles.length) {
    return (
      <div className="mx-auto max-w-lg glass rounded-2xl p-8 text-center">
        <Crown className="mx-auto mb-3 h-10 w-10 text-[#7CC8FF]" />
        <h1 className="text-xl font-bold text-white">Primeiro, crie um perfil</h1>
        <p className="mt-2 text-sm text-zinc-500">O Pro é assinado por perfil. Crie o seu link e depois peça o Pro.</p>
        <Link to="/comecar" className="mt-5 inline-flex min-h-[48px] items-center rounded-xl bg-brand-600 px-6 font-semibold text-white hover:bg-brand-700">Começar</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-white">AirNext Pro</h1>
        <p className="mt-1 text-sm text-zinc-500">O Pro é por perfil: {PRO_PRICE_LABEL} ao mês para cada perfil que você quiser turbinar.</p>
      </div>

      <ol className={`grid gap-3 rounded-2xl border p-4 text-sm sm:grid-cols-3 ${highlight ? 'border-[#4DB5FF]/40 bg-[#4DB5FF]/5' : 'border-white/10 bg-white/[0.03]'}`}>
        {['Escolha o perfil e envie o pedido', 'Combine o pagamento com a gente no WhatsApp', 'A AirNext confirma e você recebe um aviso'].map((t, i) => (
          <li key={t} className="flex items-start gap-3 text-zinc-300">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#4DB5FF] text-xs font-bold text-zinc-900">{i + 1}</span>{t}
          </li>
        ))}
      </ol>

      {missing && <p role="alert" className="rounded-xl bg-amber-500/10 px-4 py-3 text-sm text-amber-300">Recurso ainda não ativado no banco (rode sql/07_pro_por_perfil.sql).</p>}

      <section aria-label="Seus perfis" className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-500">Seus perfis</h2>
        {profiles.map(p => {
          const l = labels[p.id];
          const plan = plans[p.id];
          const pend = pendingOf(p.id);
          const rej = rejectedOf(p.id);
          const pro = !!plan?.isPro;
          const kind: 'new' | 'renewal' = plan && (plan.expiresAt || plan.expired) ? 'renewal' : 'new';
          const total = 30;
          const pct = plan?.daysLeft != null ? Math.max(4, Math.min(100, (plan.daysLeft / total) * 100)) : 100;
          return (
            <article key={p.id} className={`rounded-2xl border p-4 ${plan?.expiringSoon ? 'border-amber-400/40 bg-amber-400/5' : pro ? 'border-[#4DB5FF]/30 bg-[#4DB5FF]/5' : 'border-white/10 bg-white/[0.03]'}`}>
              <div className="flex flex-wrap items-center gap-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-white">{l?.title}</p>
                  <p className="truncate text-xs text-zinc-500">{l?.subtitle}{p.slug ? ` · /u/${p.slug}` : ''}</p>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${pro ? 'bg-[#4DB5FF]/20 text-[#9fd2ff]' : 'bg-white/10 text-zinc-300'}`}>
                  {loading && !plan ? '…' : pro ? 'Pro' : 'Grátis'}
                </span>
              </div>

              {pro && !plan?.legacy && plan?.expiresAt && (
                <div className="mt-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className={plan.expiringSoon ? 'font-semibold text-amber-300' : 'text-zinc-400'}>
                      {plan.expiringSoon && <AlertTriangle className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />}Ativo até {fmtDate(plan.expiresAt)}
                    </span>
                    <span className="text-zinc-500">{plan.daysLeft} {plan.daysLeft === 1 ? 'dia' : 'dias'}</span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10"><div className={`h-full rounded-full ${plan.expiringSoon ? 'bg-amber-400' : 'bg-[#4DB5FF]'}`} style={{ width: `${pct}%` }} /></div>
                </div>
              )}
              {pro && plan?.legacy && <p className="mt-2 text-xs text-zinc-400">Pro de cortesia, sem vencimento.</p>}
              {!pro && plan?.expired && <p className="mt-2 text-xs text-amber-300">O Pro venceu em {fmtDate(plan.expiresAt)} e o perfil voltou ao plano grátis. Renove para reativar os recursos Pro.</p>}
              {rej && <p className="mt-2 rounded-lg bg-red-500/10 px-3 py-2 text-xs text-red-300">Pedido não aprovado{rej.admin_note ? `: ${rej.admin_note}` : '.'}</p>}

              <div className="mt-3 flex flex-wrap items-center gap-2">
                {pend ? (
                  <>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-500/15 px-3 py-1.5 text-xs font-semibold text-orange-300"><Clock className="h-3.5 w-3.5" aria-hidden="true" />{REQUEST_STATUS_LABEL.pending} · #{proCode(pend.id)}</span>
                    <a href={proRequestWhatsappUrl({ id: pend.id, label: pend.profile_label || l?.title || 'Perfil', slug: pend.product_slug, months: pend.months, kind: pend.kind, name: pend.contact_name || undefined, email: user?.email })} target="_blank" rel="noopener noreferrer"
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/10 px-3 text-xs font-semibold text-zinc-200 hover:bg-white/5"><MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />Abrir WhatsApp</a>
                    <button type="button" onClick={async () => { if (!window.confirm('Cancelar este pedido?')) return; const r = await cancelProRequest(pend.id); if (!r.ok) toast.show(r.error || 'Erro', 'error'); void reload(); }}
                      className="min-h-[40px] rounded-xl px-3 text-xs font-semibold text-zinc-400 hover:text-white">Cancelar pedido</button>
                  </>
                ) : (
                  <button type="button" onClick={() => setAsking(p.id)} disabled={missing}
                    className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-sm font-bold transition disabled:opacity-50 ${pro && !plan?.expiringSoon ? 'border border-white/10 text-zinc-200 hover:bg-white/5' : 'bg-[#4DB5FF] text-zinc-900 hover:bg-[#7CC8FF]'}`}>
                    {kind === 'renewal' ? <RefreshCw className="h-4 w-4" aria-hidden="true" /> : <Crown className="h-4 w-4" aria-hidden="true" />}
                    {kind === 'renewal' ? 'Renovar Pro' : 'Pedir Pro'}
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </section>

      {requests.length > 0 && (
        <section aria-label="Histórico de pedidos">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-500">Meus pedidos</h2>
            <span className="text-xs text-zinc-600">Toque para ver a descrição e o histórico completo</span>
          </div>
          <ul className="divide-y divide-white/8 overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]">
            {(showAllOrders ? requests : requests.slice(0, 5)).map(r => (
              <li key={r.id}>
                <button type="button" onClick={() => setOpenOrderId(r.id)} className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-white/[0.04]">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-zinc-100">{r.profile_label || 'Perfil'} <span className="font-normal text-zinc-500">#{proCode(r.id)}</span></span>
                    <span className="block truncate text-xs text-zinc-500">{r.kind === 'renewal' ? 'Renovação' : 'Novo Pro'} · {r.months} {r.months === 1 ? 'mês' : 'meses'} · {proTotalLabel(r.months)} · {fmtDate(r.created_at)}</span>
                  </span>
                  <b className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] ${r.status === 'approved' ? 'bg-emerald-500/15 text-emerald-300' : r.status === 'pending' ? 'bg-orange-500/15 text-orange-300' : r.status === 'rejected' ? 'bg-red-500/15 text-red-300' : 'bg-white/10 text-zinc-300'}`}>{REQUEST_STATUS_LABEL[r.status]}</b>
                  <ChevronRight className="h-4 w-4 shrink-0 text-zinc-600" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
          {requests.length > 5 && <button type="button" onClick={() => setShowAllOrders(v => !v)} className="mt-2 text-xs font-semibold text-[#7CC8FF] hover:underline">{showAllOrders ? 'Mostrar menos' : `Ver todos os ${requests.length} pedidos`}</button>}
        </section>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <Plan name="Grátis" price="R$ 0" features={FREE_FEATURES} />
        <Plan name="Pro" price={`${PRO_PRICE_LABEL}/mês`} features={PRO_FEATURES} highlight />
      </div>

      <div>
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-zinc-500">O que o Pro inclui</h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {PRO_MODULES.map(m => (
            <li key={m.key} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <p className="text-sm font-bold text-white">{m.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-zinc-400">{m.text}</p>
            </li>
          ))}
        </ul>
      </div>

      <div className="rounded-2xl border border-[#4DB5FF]/30 bg-[#4DB5FF]/10 p-4">
        <p className="text-sm font-bold text-white">{PRO_NFC_OFFER_TITLE}</p>
        <p className="mt-1 text-xs leading-relaxed text-zinc-300">{PRO_NFC_OFFER_TEXT}</p>
        <p className="mt-2 text-xs leading-relaxed text-zinc-400">{NFC_OPTIONAL_TEXT} <Link to="/loja" className="text-brand-400 hover:underline">Ver produtos NFC</Link>.</p>
      </div>

      {openOrder && <ProOrderDetails request={openOrder} fallbackUntil={plans[openOrder.product_id]?.expiresAt || null} onClose={() => setOpenOrderId(null)} onCancel={() => void cancelOrder(openOrder.id)} />}

      {target && (
        <ProRequestModal
          productId={target.id}
          label={labels[target.id]?.title || 'Perfil'}
          subtitle={labels[target.id]?.subtitle || ''}
          slug={target.slug}
          kind={plans[target.id] && (plans[target.id].expiresAt || plans[target.id].expired) ? 'renewal' : 'new'}
          onClose={() => setAsking(null)}
          onDone={() => void reload()}
        />
      )}
    </div>
  );
}

function Plan({ name, price, features, highlight, current, children }: {
  name: string; price: string; features: [string, boolean][]; highlight?: boolean; current?: boolean; children?: React.ReactNode;
}) {
  return (
    <div className={`flex flex-col rounded-3xl border p-6 ${highlight ? 'border-[#4DB5FF]/40 bg-gradient-to-b from-[#4DB5FF]/10 to-transparent' : 'border-white/10 bg-white/[0.03]'} ${current ? 'ring-1 ring-white/20' : ''}`}>
      <div className="flex items-baseline justify-between">
        <h2 className="flex items-center gap-2 text-lg font-bold text-white">{highlight && <Crown className="h-4 w-4 text-[#7CC8FF]" />}{name}</h2>
        <span className="text-xl font-extrabold text-white">{price}</span>
      </div>
      <ul className="my-5 flex-1 space-y-2.5">
        {features.map(([t, on]) => (
          <li key={t} className={`flex items-start gap-2 text-sm ${on ? 'text-zinc-200' : 'text-zinc-600'}`}>
            {on ? <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" /> : <Minus className="mt-0.5 h-4 w-4 shrink-0" />}{t}
          </li>
        ))}
      </ul>
      {children}
    </div>
  );
}
