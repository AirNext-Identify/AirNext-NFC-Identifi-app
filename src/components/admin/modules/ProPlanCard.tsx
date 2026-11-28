import { useCallback, useEffect, useState } from 'react';
import { Crown, Loader2 } from 'lucide-react';

import { supabase } from '@/lib/supabase';

interface Status { status: string; provider?: string; until?: string | null }

/** Liberar / renovar / remover o AirNext Pro de um cliente (pagamento combinado pelo WhatsApp). */
export function ProPlanCard({ email }: { email: string }) {
  const [st, setSt] = useState<Status | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    if (!email) return;
    const { data, error } = await supabase.rpc('admin_pro_status', { p_email: email });
    if (error) { setMsg('Rode supabase/pro_manual.sql no banco para ativar este recurso.'); return; }
    setSt(data?.ok ? { status: data.status, provider: data.provider, until: data.until } : null);
  }, [email]);

  useEffect(() => { void load(); }, [load]);

  const run = async (fn: 'admin_grant_pro' | 'admin_revoke_pro', args: Record<string, unknown>, ok: string) => {
    setBusy(true); setMsg('');
    const { data, error } = await supabase.rpc(fn, args);
    setBusy(false);
    if (error || !data?.ok) { setMsg(data?.reason === 'USER_NOT_FOUND' ? 'Cliente não encontrado por esse e-mail.' : data?.reason === 'FORBIDDEN' ? 'Só admin pode fazer isso.' : (error?.message || 'Não foi possível concluir.')); return; }
    setMsg(ok); void load();
  };

  const active = st?.status === 'active';
  const until = st?.until ? new Date(st.until).toLocaleDateString('pt-BR') : null;
  const btn = 'rounded-xl px-3 py-2 text-sm font-semibold disabled:opacity-50';

  return (
    <div className="rounded-2xl border border-[#4DB5FF]/30 bg-[#4DB5FF]/5 p-5">
      <div className="mb-3 flex items-center gap-2">
        <Crown className="h-4 w-4 text-[#4DB5FF]" />
        <h3 className="font-semibold text-zinc-100">AirNext Pro (link na bio)</h3>
        {busy && <Loader2 className="h-4 w-4 animate-spin text-zinc-500" />}
      </div>
      <p className="text-sm text-zinc-400">
        {st === null ? 'Carregando…' : active
          ? `Ativo${st.provider === 'legacy' ? ' (produto já pago)' : ''}${until ? ` até ${until}` : ' sem vencimento'}.`
          : 'Plano grátis.'}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button disabled={busy} onClick={() => run('admin_grant_pro', { p_email: email, p_days: 31 }, 'Pro liberado por +31 dias.')} className={`${btn} bg-[#4DB5FF] text-zinc-900 hover:bg-[#7CC8FF]`}>{active ? 'Renovar +31 dias' : 'Liberar Pro (31 dias)'}</button>
        <button disabled={busy} onClick={() => run('admin_grant_pro', { p_email: email, p_days: null }, 'Pro liberado sem vencimento.')} className={`${btn} border border-zinc-700 text-zinc-300 hover:bg-zinc-800`}>Sem vencimento</button>
        {active && <button disabled={busy} onClick={() => window.confirm('Remover o Pro deste cliente?') && run('admin_revoke_pro', { p_email: email }, 'Pro removido.')} className={`${btn} border border-red-500/40 text-red-400 hover:bg-red-500/10`}>Remover Pro</button>}
      </div>
      {msg && <p className="mt-3 text-sm text-zinc-300">{msg}</p>}
    </div>
  );
}
