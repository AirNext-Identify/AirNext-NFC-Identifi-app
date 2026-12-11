import { Link } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Clock, Crown } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { profileLabels } from '../../lib/profileLabel';
import { fmtDate } from '../../lib/proSubscription';
import { useProPlans } from '../../hooks/useProPlans';

/** Avisos do Pro por perfil na home: vencendo, vencido, pedido aguardando e pedido decidido. */
export default function ProAlerts() {
  const { user, products } = useAuth();
  const profiles = (products || []).filter(p => p.status === 'ATIVO' && p.productLine !== 'GOOGLE');
  const { plans, requests } = useProPlans(user?.id, profiles.length);
  const labels = profileLabels(profiles);

  const items: { key: string; tone: 'warn' | 'info' | 'ok' | 'bad'; text: string }[] = [];
  for (const p of profiles) {
    const pl = plans[p.id];
    const name = labels[p.id]?.title || 'Perfil';
    if (pl?.expiringSoon) items.push({ key: `e${p.id}`, tone: 'warn', text: `${name}: o Pro vence em ${fmtDate(pl.expiresAt)} (${pl.daysLeft} ${pl.daysLeft === 1 ? 'dia' : 'dias'}). Renove para não perder os recursos.` });
    else if (pl?.expired) items.push({ key: `x${p.id}`, tone: 'bad', text: `${name}: o Pro venceu em ${fmtDate(pl.expiresAt)} e o perfil voltou ao plano grátis.` });
  }
  for (const r of requests) {
    if (r.status === 'pending') items.push({ key: `p${r.id}`, tone: 'info', text: `${r.profile_label || 'Perfil'}: pedido do Pro aguardando confirmação da AirNext.` });
    else if (r.status === 'approved' && !r.user_seen_at) items.push({ key: `a${r.id}`, tone: 'ok', text: `${r.profile_label || 'Perfil'}: Pro liberado!` });
  }
  if (!items.length) return null;

  const style = { warn: 'border-amber-400/40 bg-amber-400/10 text-amber-200', bad: 'border-red-400/40 bg-red-400/10 text-red-200', info: 'border-orange-400/30 bg-orange-400/10 text-orange-200', ok: 'border-emerald-400/40 bg-emerald-400/10 text-emerald-200' } as const;
  const Icon = { warn: AlertTriangle, bad: AlertTriangle, info: Clock, ok: CheckCircle2 } as const;
  return (
    <section aria-label="Avisos do Pro" className="space-y-2">
      {items.slice(0, 4).map(i => {
        const I = Icon[i.tone];
        return (
          <Link key={i.key} to="/dashboard/pro" className={`flex items-start gap-3 rounded-2xl border px-4 py-3 text-sm transition hover:brightness-110 ${style[i.tone]}`}>
            <I className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="min-w-0 flex-1">{i.text}</span>
            <Crown className="mt-0.5 h-4 w-4 shrink-0 opacity-70" aria-hidden="true" />
          </Link>
        );
      })}
    </section>
  );
}
