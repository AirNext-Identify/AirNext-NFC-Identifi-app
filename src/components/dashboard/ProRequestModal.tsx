import { useState } from 'react';
import { Crown, Loader2, MessageCircle, X, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { PRO_PRICE_LABEL } from '../../lib/freeBio';
import { createProRequest, proCode, proRequestWhatsappUrl, proTotalLabel } from '../../lib/proSubscription';

const MONTHS = [1, 3, 6, 12];

/** Pedido do Pro de UM perfil (novo ou renovação). Fica "aguardando confirmação" até o admin aprovar. */
export default function ProRequestModal({ productId, label, subtitle, slug, kind, onClose, onDone }: {
  productId: string; label: string; subtitle: string; slug?: string | null; kind: 'new' | 'renewal'; onClose: () => void; onDone: () => void;
}) {
  const { user } = useAuth();
  const [months, setMonths] = useState(1);
  const [name, setName] = useState(user?.name || '');
  const [whatsapp, setWhatsapp] = useState((user as any)?.phone || '');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState<{ id: string } | null>(null);

  const submit = async () => {
    setBusy(true); setError('');
    const r = await createProRequest({ productId, months, label, name, whatsapp, note });
    setBusy(false);
    if (!r.ok) { setError(r.error); return; }
    setSent({ id: r.id }); onDone();
  };
  const wa = sent ? proRequestWhatsappUrl({ id: sent.id, label, slug, months, kind, name, email: user?.email }) : '';
  const input = 'min-h-[46px] w-full rounded-xl border border-white/10 bg-white/[0.05] px-3 text-sm text-white outline-none focus:border-[#4DB5FF]/60';

  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center p-3 sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label="Pedir AirNext Pro">
      <div className="absolute inset-0 bg-black/75 backdrop-blur-md" onClick={onClose} />
      <div className="scale-in relative flex max-h-[90vh] w-full max-w-md flex-col overflow-y-auto rounded-[28px] border border-white/10 bg-[#1c1c1e] p-5">
        <button type="button" onClick={onClose} aria-label="Fechar" className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-zinc-300 hover:text-white"><X className="h-4 w-4" /></button>
        <div className="mb-4 flex items-center gap-3 pr-10">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#4DB5FF]/15 ring-1 ring-[#4DB5FF]/30"><Crown className="h-5 w-5 text-[#7CC8FF]" aria-hidden="true" /></span>
          <div className="min-w-0">
            <p className="text-sm font-bold text-white">{kind === 'renewal' ? 'Renovar o Pro' : 'Pedir o AirNext Pro'}</p>
            <p className="truncate text-xs text-zinc-400">{label} · {subtitle}</p>
          </div>
        </div>

        {sent ? (
          <div className="space-y-4 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" aria-hidden="true" />
            <div>
              <p className="text-base font-bold text-white">Pedido #{proCode(sent.id)} enviado</p>
              <p className="mt-1 text-sm text-zinc-400">Agora é só combinar o pagamento pelo WhatsApp. Quando a AirNext confirmar, você recebe um aviso aqui e o Pro deste perfil é liberado.</p>
            </div>
            <a href={wa} target="_blank" rel="noopener noreferrer" className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-[#4DB5FF] font-bold text-zinc-900 hover:bg-[#7CC8FF]">
              <MessageCircle className="h-4 w-4" aria-hidden="true" /> Falar no WhatsApp
            </a>
            <button type="button" onClick={onClose} className="min-h-[44px] text-sm font-semibold text-zinc-400 hover:text-white">Fechar</button>
          </div>
        ) : (
          <div className="space-y-4">
            <fieldset>
              <legend className="mb-2 text-xs font-bold uppercase tracking-wider text-zinc-500">Período · {PRO_PRICE_LABEL}/mês</legend>
              <div className="grid grid-cols-4 gap-2">
                {MONTHS.map(m => (
                  <button key={m} type="button" onClick={() => setMonths(m)} aria-pressed={months === m}
                    className={`min-h-[48px] rounded-xl border text-sm font-bold transition ${months === m ? 'border-[#4DB5FF] bg-[#4DB5FF]/15 text-white' : 'border-white/10 text-zinc-400 hover:text-white'}`}>
                    {m} {m === 1 ? 'mês' : 'meses'}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-zinc-400">Total: <b className="text-white">{proTotalLabel(months)}</b></p>
            </fieldset>
            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500">Seu nome
              <input value={name} onChange={e => setName(e.target.value)} className={`${input} mt-1.5 normal-case tracking-normal`} autoComplete="name" />
            </label>
            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500">WhatsApp para contato
              <input value={whatsapp} onChange={e => setWhatsapp(e.target.value)} inputMode="tel" placeholder="(47) 99999-9999" className={`${input} mt-1.5 normal-case tracking-normal`} autoComplete="tel" />
            </label>
            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500">Observação (opcional)
              <textarea value={note} onChange={e => setNote(e.target.value)} rows={2} maxLength={500} className={`${input} mt-1.5 py-2 normal-case tracking-normal`} />
            </label>
            {error && <p role="alert" className="rounded-xl bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}
            <button type="button" onClick={submit} disabled={busy || !name.trim() || whatsapp.replace(/\D/g, '').length < 10}
              className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-[#4DB5FF] font-bold text-zinc-900 transition hover:bg-[#7CC8FF] disabled:opacity-50">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Crown className="h-4 w-4" aria-hidden="true" />} Enviar pedido
            </button>
            <p className="text-center text-[11px] text-zinc-500">O Pro só é liberado depois que a AirNext confirmar o pedido.</p>
          </div>
        )}
      </div>
    </div>
  );
}
