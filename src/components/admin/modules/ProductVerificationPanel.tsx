import { useState } from 'react';
import { BadgeCheck, Loader2, ShieldOff } from 'lucide-react';
import { cn } from '@/lib/adminUtils';
import { VerifiedBadge } from '@/components/VerifiedBadge';
import { useProductVerificationAdmin } from '@/hooks/useVerification';
import { setManualVerification } from '@/lib/verification';
import { EventRow } from './VerificationsView';

/**
 * Painel “Selo de verificação” na página do produto/perfil (admin): conceder ou remover manualmente.
 * Toda ação passa pela RPC verification_set_manual, que grava no histórico quem a fez.
 */
export function ProductVerificationPanel({ productId, onToast, onChanged }: {
  productId: string;
  onToast: (message: string, type: 'success' | 'error' | 'info' | 'warning') => void;
  /** Ex.: avisar o dono. */
  onChanged?: (verified: boolean, reason: string) => void;
}) {
  const { verified, events, pendingId, loading, error, reload } = useProductVerificationAdmin(productId);
  const [mode, setMode] = useState<'grant' | 'remove' | null>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async () => {
    if (!mode) return;
    setBusy(true);
    const res = await setManualVerification(productId, mode === 'grant', reason);
    setBusy(false);
    if (!res.ok) { onToast(res.error || 'Não foi possível alterar o selo.', 'error'); return; }
    onToast(mode === 'grant' ? 'Selo concedido. O perfil já mostra o selo.' : 'Selo removido do perfil.', 'success');
    onChanged?.(mode === 'grant', reason);
    setMode(null); setReason('');
    await reload();
  };
  const needReason = mode === 'remove' && reason.trim().length < 5;

  return (
    <div className="space-y-4">
      {error ? (
        <p className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200">{error} Rode <code className="rounded bg-black/30 px-1">sql/34_verificacao_contas.sql</code>.</p>
      ) : loading ? (
        <p className="text-sm text-zinc-500">Carregando…</p>
      ) : (
        <>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              {verified ? <VerifiedBadge size={26} /> : <BadgeCheck className="h-6 w-6 text-zinc-600" />}
              <div>
                <p className="text-sm font-semibold text-zinc-100">{verified ? 'Perfil verificado' : 'Sem selo'}</p>
                <p className="text-xs text-zinc-500">{pendingId ? 'Há uma solicitação em análise para este perfil.' : verified ? 'O selo aparece no perfil público.' : 'Nenhum selo é concedido automaticamente.'}</p>
              </div>
            </div>
            {mode === null && (
              verified ? (
                <button onClick={() => setMode('remove')} className="inline-flex items-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 px-3.5 py-2 text-sm font-medium text-red-300 hover:bg-red-500/20"><ShieldOff className="h-4 w-4" /> Remover selo</button>
              ) : (
                <button onClick={() => setMode('grant')} className="inline-flex items-center gap-2 rounded-xl bg-neon-500 px-3.5 py-2 text-sm font-semibold text-white hover:bg-neon-600"><BadgeCheck className="h-4 w-4" /> Conceder selo</button>
              )
            )}
          </div>

          {mode && (
            <div className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-950/50 p-3">
              <label className="block text-xs font-medium text-zinc-400" htmlFor="manual-reason">
                {mode === 'grant' ? 'Justificativa (opcional)' : 'Justificativa (obrigatória)'}
              </label>
              <textarea id="manual-reason" value={reason} onChange={e => setReason(e.target.value)} rows={2} maxLength={600}
                placeholder={mode === 'grant' ? 'Ex.: Conta oficial confirmada por telefone.' : 'Ex.: Perfil passou a violar os termos de uso.'}
                className="w-full resize-y rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-neon-500 focus:outline-none" />
              <div className="flex gap-2">
                <button onClick={() => void run()} disabled={busy || needReason} className={cn('inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50', mode === 'grant' ? 'bg-neon-500 hover:bg-neon-600' : 'bg-red-500 hover:bg-red-600')}>
                  {busy && <Loader2 className="h-4 w-4 animate-spin" />} {mode === 'grant' ? 'Confirmar concessão' : 'Confirmar remoção'}
                </button>
                <button onClick={() => { setMode(null); setReason(''); }} disabled={busy} className="rounded-xl px-3 py-2 text-sm text-zinc-400 hover:text-zinc-200">Cancelar</button>
              </div>
            </div>
          )}

          {events.length > 0 && (
            <div>
              <p className="mb-1 text-[11px] uppercase tracking-wide text-zinc-500">Histórico</p>
              <div className="divide-y divide-zinc-800 rounded-xl border border-zinc-800">{events.slice(0, 8).map(e => <EventRow key={e.id} e={e} />)}</div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
