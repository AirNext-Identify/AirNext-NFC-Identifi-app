import { useEffect } from 'react';
import { CheckCircle2, Clock, Copy, Eye, FileText, MessageCircle, Send, X, XCircle, Ban } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../Toast';
import {
  REQUEST_STATUS_LABEL, buildProOrderLog, fmtDate, fmtDateTime, openReceiptForRequest, proCode, proRequestWhatsappUrl, proTotalLabel,
  type ProOrderEvent, type ProRequest,
} from '../../lib/proSubscription';

const STATUS_CLS: Record<ProRequest['status'], string> = {
  pending: 'bg-[#ffedd5] text-[#9a3412]', approved: 'bg-[#dcfce7] text-[#166534]', rejected: 'bg-[#fee2e2] text-[#b91c1c]', cancelled: 'bg-[#f4f4f5] text-[#52525b]',
};
const TONE: Record<ProOrderEvent['tone'], { dot: string; icon: typeof Send }> = {
  info: { dot: 'bg-[#0071e3] text-[#ffffff]', icon: Send },
  ok: { dot: 'bg-[#059669] text-[#ffffff]', icon: CheckCircle2 },
  bad: { dot: 'bg-[#dc2626] text-[#ffffff]', icon: XCircle },
  muted: { dot: 'bg-[#a1a1aa] text-[#ffffff]', icon: Eye },
  wait: { dot: 'bg-[#f59e0b] text-[#ffffff] animate-pulse', icon: Clock },
};

/** Detalhes de um pedido do Pro: descrição completa + histórico (log) com data e hora de cada etapa. */
export default function ProOrderDetails({ request: r, onClose, onCancel, fallbackUntil }: { request: ProRequest; onClose: () => void; onCancel?: () => void; fallbackUntil?: string | null }) {
  const { user } = useAuth();
  const toast = useToast();
  const log = buildProOrderLog(r);

  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', key);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', key); };
  }, [onClose]);

  const copy = async () => { try { await navigator.clipboard.writeText(`#${proCode(r.id)}`); toast.show('Código do pedido copiado.', 'success'); } catch { toast.show('Não consegui copiar.', 'error'); } };
  const wa = proRequestWhatsappUrl({ id: r.id, label: r.profile_label || 'Perfil', slug: r.product_slug, months: r.months, kind: r.kind, name: r.contact_name || undefined, email: user?.email });
  const rows: [string, string][] = [
    ['Perfil', r.profile_label || 'Perfil'],
    ...(r.product_slug ? [['Link', `/u/${r.product_slug}`] as [string, string]] : []),
    ['Tipo', r.kind === 'renewal' ? 'Renovação' : 'Novo Pro'],
    ['Período pedido', `${r.months} ${r.months === 1 ? 'mês' : 'meses'}`],
    ['Valor', proTotalLabel(r.months)],
    ['Nome informado', r.contact_name || '—'],
    ['WhatsApp informado', r.contact_whatsapp || '—'],
    ['Enviado em', fmtDateTime(r.created_at)],
    ...(r.status === 'approved' && (r.granted_until || fallbackUntil) ? [['Válido até', fmtDate((r.granted_until || fallbackUntil) as string)] as [string, string]] : []),
  ];

  return (
    <div className="fixed inset-0 z-[120] flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={`Pedido ${proCode(r.id)}`} onClick={e => e.stopPropagation()}
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-[#e4e4e7] bg-[#ffffff] p-5 text-[#18181b] shadow-2xl sm:rounded-3xl">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#71717a]">Pedido AirNext Pro</p>
            <h2 className="mt-0.5 flex flex-wrap items-center gap-2 text-lg font-extrabold text-[#18181b]">
              #{proCode(r.id)}
              <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${STATUS_CLS[r.status]}`}>{REQUEST_STATUS_LABEL[r.status]}</span>
            </h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Fechar" className="rounded-full bg-[#f4f4f5] p-2 text-[#3f3f46] hover:bg-[#e4e4e7]"><X className="h-4 w-4" /></button>
        </div>

        <section className="mt-5" aria-label="Descrição do pedido">
          <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-[#71717a]">Descrição do pedido</h3>
          <dl className="divide-y divide-[#e4e4e7] overflow-hidden rounded-2xl border border-[#e4e4e7] bg-[#fafafa]">
            {rows.map(([k, v]) => (
              <div key={k} className="flex items-start justify-between gap-4 px-4 py-2.5 text-sm">
                <dt className="shrink-0 text-[#71717a]">{k}</dt>
                <dd className="min-w-0 break-words text-right font-medium text-[#18181b]">{v}</dd>
              </div>
            ))}
          </dl>
          {r.note && <p className="mt-2 rounded-xl bg-[#f4f4f5] px-4 py-3 text-xs italic text-[#3f3f46]"><span className="not-italic font-semibold text-[#52525b]">Sua observação: </span>“{r.note}”</p>}
          {r.admin_note && <p className={`mt-2 rounded-xl px-4 py-3 text-xs ${r.status === 'rejected' ? 'bg-[#fef2f2] text-[#991b1b]' : 'bg-[#ecfdf5] text-[#065f46]'}`}><span className="font-semibold">Recado da AirNext: </span>{r.admin_note}</p>}
        </section>

        <section className="mt-5" aria-label="Histórico completo">
          <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-[#71717a]">Histórico completo</h3>
          <ol className="relative space-y-4 pl-1">
            {log.map((e, i) => {
              const T = TONE[e.tone]; const I = T.icon;
              return (
                <li key={i} className="relative flex gap-3">
                  {i < log.length - 1 && <span className="absolute left-[13px] top-7 h-[calc(100%-4px)] w-px bg-[#d4d4d8]" aria-hidden="true" />}
                  <span className={`z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${T.dot}`}><I className="h-3.5 w-3.5" aria-hidden="true" /></span>
                  <div className="min-w-0 pb-1">
                    <p className="text-sm font-semibold text-[#18181b]">{e.title}</p>
                    <p className="text-[11px] text-[#71717a]">{e.at ? fmtDateTime(e.at) : 'em andamento'}</p>
                    {e.detail && <p className="mt-1 text-xs leading-relaxed text-[#3f3f46]">{e.detail}</p>}
                  </div>
                </li>
              );
            })}
          </ol>
        </section>

        <div className="mt-6 flex flex-wrap gap-2">
          {r.status === 'approved' && (r.granted_until || fallbackUntil) && <button type="button" onClick={() => openReceiptForRequest(r, fallbackUntil)} className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#047857] px-4 text-sm font-bold text-[#ffffff] hover:bg-[#065f46]"><FileText className="h-4 w-4" />Ver comprovante</button>}
          <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#d4d4d8] px-4 text-sm font-semibold text-[#27272a] hover:bg-[#f4f4f5]"><MessageCircle className="h-4 w-4" />{r.status === 'pending' ? 'Abrir WhatsApp' : 'Falar com a AirNext'}</a>
          <button type="button" onClick={() => void copy()} className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#d4d4d8] px-4 text-sm font-semibold text-[#27272a] hover:bg-[#f4f4f5]"><Copy className="h-4 w-4" />Copiar código</button>
          {r.status === 'pending' && onCancel && <button type="button" onClick={onCancel} className="inline-flex min-h-[44px] items-center gap-2 rounded-xl px-3 text-sm font-semibold text-[#b91c1c] hover:bg-[#fef2f2]"><Ban className="h-4 w-4" />Cancelar pedido</button>}
        </div>
      </div>
    </div>
  );
}
