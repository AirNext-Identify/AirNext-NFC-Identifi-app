import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, Check, ChevronRight, Flag, Loader2, X } from 'lucide-react';
import {
  REASON_BY_ID, REPORT_DETAILS_MAX, REPORT_OTHER_MIN, REPORT_REASONS, submitProfileReport,
  type ReportReason,
} from '@/lib/profileReports';

interface Props {
  open: boolean;
  onClose: () => void;
  productId: string;
  slug?: string | null;
  profileName?: string | null;
  category?: string | null;
}

type Phase = 'form' | 'sending' | 'sent' | 'duplicate';

const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

/**
 * Mini aba “Denunciar perfil” (visual neutro e fixo, não herda o tema do perfil).
 * Passo 1: motivo. Passo 2: descrição guiada pelo motivo. Depois: confirmação animada.
 */
export function ReportProfileSheet({ open, onClose, productId, slug, profileName, category }: Props) {
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState('');
  const [phase, setPhase] = useState<Phase>('form');
  const [failed, setFailed] = useState(false);
  const honeypot = useRef<HTMLInputElement>(null);

  // Zera tudo a cada abertura.
  useEffect(() => {
    if (open) { setReason(null); setDetails(''); setPhase('form'); setFailed(false); }
  }, [open]);

  // Esc fecha; a página de trás não rola enquanto a aba está aberta.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [open, onClose]);

  const opt = reason ? REASON_BY_ID[reason] : null;
  const trimmed = details.trim();
  const needsText = reason === 'outro';
  const tooShort = needsText && trimmed.length < REPORT_OTHER_MIN;
  const left = REPORT_DETAILS_MAX - details.length;

  const addQuick = (phrase: string) => {
    setDetails(d => {
      if (d.includes(phrase)) return d;
      const next = d.trim() ? `${d.trim()}. ${phrase}` : phrase;
      return next.slice(0, REPORT_DETAILS_MAX);
    });
  };

  const send = async () => {
    if (!reason || tooShort || phase === 'sending') return;
    // Campo-armadilha: robôs preenchem, pessoas não veem. Finge sucesso e não envia.
    if (honeypot.current?.value) { setPhase('sent'); return; }
    setFailed(false);
    setPhase('sending');
    const [res] = await Promise.all([
      submitProfileReport({ productId, slug, profileName, category, reason, details }),
      new Promise(r => setTimeout(r, 700)), // dá tempo de ver o “enviando”
    ]);
    if (res === 'ok') setPhase('sent');
    else if (res === 'duplicate') setPhase('duplicate');
    else { setFailed(true); setPhase('form'); }
  };

  const done = phase === 'sent' || phase === 'duplicate';
  const step = done ? 3 : reason ? 2 : 1;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[220] flex items-end justify-center sm:items-center sm:p-4"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}
        >
          <button type="button" aria-label="Fechar" onClick={onClose} className="absolute inset-0 cursor-default bg-black/60 backdrop-blur-[3px]" />

          <motion.div
            role="dialog" aria-modal="true" aria-labelledby="report-title"
            initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 32, stiffness: 340 }}
            className="relative flex max-h-[90dvh] w-full max-w-[460px] flex-col overflow-hidden rounded-t-3xl bg-white text-neutral-900 shadow-[0_-12px_48px_rgba(0,0,0,0.35)] sm:rounded-3xl"
            style={{ fontFamily: FONT, paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
          >
            {/* alça + cabeçalho */}
            <div className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-neutral-300 sm:hidden" aria-hidden />
            <div className="flex shrink-0 items-start gap-3 px-5 pb-2 pt-4">
              {step === 2 && !done ? (
                <button type="button" onClick={() => { setReason(null); setFailed(false); }} aria-label="Voltar" className="-ml-1 mt-0.5 flex h-8 w-8 items-center justify-center rounded-full text-neutral-700 transition hover:bg-neutral-100 active:scale-95">
                  <ArrowLeft className="h-[18px] w-[18px]" />
                </button>
              ) : (
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600"><Flag className="h-4 w-4" /></span>
              )}
              <div className="min-w-0 flex-1">
                <h2 id="report-title" className="text-[17px] font-bold leading-tight tracking-tight">
                  {done ? 'Denúncia enviada' : 'Denunciar perfil'}
                </h2>
                {!done && (
                  <p className="mt-0.5 truncate text-[13px] text-neutral-500">
                    {step === 1 ? 'Qual é o problema com este perfil?' : profileName || 'Perfil AirNext'}
                  </p>
                )}
              </div>
              <button type="button" onClick={onClose} aria-label="Fechar" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-neutral-500 transition hover:bg-neutral-100 active:scale-95">
                <X className="h-[18px] w-[18px]" />
              </button>
            </div>

            {/* progresso */}
            {!done && (
              <div className="flex gap-1.5 px-5 pb-3" aria-hidden>
                {[1, 2].map(n => (
                  <span key={n} className="h-1 flex-1 overflow-hidden rounded-full bg-neutral-200">
                    <motion.span className="block h-full rounded-full bg-neutral-900" initial={false} animate={{ width: step >= n ? '100%' : '0%' }} transition={{ duration: 0.35 }} />
                  </span>
                ))}
              </div>
            )}

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-2">
              <AnimatePresence mode="wait" initial={false}>
                {/* ── PASSO 1: motivo ── */}
                {step === 1 && (
                  <motion.ul key="reasons" initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.18 }} className="divide-y divide-neutral-100">
                    {REPORT_REASONS.map(r => (
                      <li key={r.id}>
                        <button type="button" onClick={() => setReason(r.id)} className="group flex w-full items-center gap-3 py-3 text-left transition active:bg-neutral-50">
                          <span className="min-w-0 flex-1">
                            <span className="block text-[14px] font-semibold leading-snug">{r.label}</span>
                            <span className="block text-[12px] leading-snug text-neutral-500">{r.hint}</span>
                          </span>
                          <ChevronRight className="h-4 w-4 shrink-0 text-neutral-400 transition group-hover:translate-x-0.5 group-hover:text-neutral-700" />
                        </button>
                      </li>
                    ))}
                  </motion.ul>
                )}

                {/* ── PASSO 2: descrição ── */}
                {step === 2 && opt && (
                  <motion.div key="details" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 16 }} transition={{ duration: 0.18 }}>
                    <div className="mb-3 flex items-center justify-between gap-2 rounded-2xl bg-neutral-100 px-3.5 py-2.5">
                      <span className="text-[13px] font-semibold leading-snug">{opt.label}</span>
                      <button type="button" onClick={() => setReason(null)} className="shrink-0 text-[12px] font-semibold text-neutral-600 underline underline-offset-2 hover:text-neutral-900">Alterar</button>
                    </div>

                    {opt.quick.length > 0 && (
                      <div className="mb-3">
                        <p className="mb-1.5 text-[12px] font-medium text-neutral-500">Toque para adicionar à descrição</p>
                        <div className="flex flex-wrap gap-1.5">
                          {opt.quick.map(q => {
                            const on = details.includes(q);
                            return (
                              <button key={q} type="button" onClick={() => addQuick(q)} aria-pressed={on}
                                className={`rounded-full border px-3 py-1.5 text-[12px] font-semibold transition active:scale-95 ${on ? 'border-neutral-900 bg-neutral-900 text-[#ffffff]' : 'border-neutral-300 bg-white text-neutral-800 hover:border-neutral-900'}`}>
                                {q}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <label htmlFor="report-details" className="mb-1.5 flex items-center justify-between text-[13px] font-semibold">
                      <span>Descreva o problema {!needsText && <span className="font-normal text-neutral-400">(opcional)</span>}</span>
                      <span className={`text-[11px] font-medium tabular-nums ${left < 40 ? 'text-red-600' : 'text-neutral-400'}`}>{left}</span>
                    </label>
                    <textarea
                      id="report-details" rows={4} maxLength={REPORT_DETAILS_MAX} value={details}
                      onChange={e => setDetails(e.target.value)} placeholder={opt.placeholder}
                      className="w-full resize-none rounded-2xl border border-neutral-300 bg-white px-3.5 py-3 text-[14px] leading-snug text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-neutral-900 focus:ring-2 focus:ring-neutral-900/10"
                    />
                    {needsText && tooShort && (
                      <p className="mt-1 text-[12px] text-neutral-500">Escreva pelo menos {REPORT_OTHER_MIN} caracteres para explicarmos o caso à equipe.</p>
                    )}
                    {/* campo-armadilha anti-robô */}
                    <input ref={honeypot} type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="pointer-events-none absolute -left-[9999px] h-0 w-0 opacity-0" />

                    {failed && (
                      <p role="alert" className="mt-2 rounded-xl bg-red-50 px-3 py-2 text-[12.5px] font-medium text-red-700">
                        Não foi possível enviar agora. Confira sua internet e tente de novo.
                      </p>
                    )}
                    <p className="mt-3 text-[11.5px] leading-snug text-neutral-500">
                      A denúncia é anônima. Não pedimos seus dados e o dono do perfil não é avisado.
                    </p>
                  </motion.div>
                )}

                {/* ── CONFIRMAÇÃO ── */}
                {done && (
                  <motion.div key="done" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.25 }} className="flex flex-col items-center px-2 pb-3 pt-4 text-center" aria-live="polite">
                    <div className="relative flex h-20 w-20 items-center justify-center">
                      <motion.span className="absolute inset-0 rounded-full bg-emerald-400/30" initial={{ scale: 0.6, opacity: 0.9 }} animate={{ scale: 1.7, opacity: 0 }} transition={{ duration: 1.1, ease: 'easeOut' }} />
                      <motion.span className="absolute inset-0 rounded-full bg-emerald-400/20" initial={{ scale: 0.6, opacity: 0.9 }} animate={{ scale: 1.35, opacity: 0 }} transition={{ duration: 0.9, delay: 0.15, ease: 'easeOut' }} />
                      <svg viewBox="0 0 52 52" className="relative h-20 w-20" fill="none" aria-hidden>
                        <motion.circle cx="26" cy="26" r="24" stroke="#16a34a" strokeWidth="3" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.55, ease: 'easeOut' }} />
                        <motion.path d="M15 27.5l7.5 7.5L37.5 19" stroke="#16a34a" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.4, delay: 0.5, ease: 'easeOut' }} />
                      </svg>
                    </div>
                    <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 }} className="mt-4 text-[17px] font-bold tracking-tight">
                      {phase === 'duplicate' ? 'Já recebemos sua denúncia' : 'Obrigado por avisar'}
                    </motion.p>
                    <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }} className="mt-1.5 max-w-[320px] text-[13.5px] leading-snug text-neutral-600">
                      {phase === 'duplicate'
                        ? 'Você já denunciou este perfil hoje. Nossa equipe já está analisando.'
                        : 'Sua denúncia foi enviada e será analisada pela equipe AirNext. Agradecemos por ajudar a manter a plataforma segura.'}
                    </motion.p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* rodapé de ações */}
            <div className="shrink-0 px-5 pt-2">
              {step === 2 && !done && (
                <button
                  type="button" onClick={send} disabled={tooShort || phase === 'sending'}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-neutral-900 text-[14.5px] font-bold text-[#ffffff] transition active:scale-[0.98] hover:bg-neutral-700 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {phase === 'sending' ? (<><Loader2 className="h-[18px] w-[18px] animate-spin" /> Enviando…</>) : 'Enviar denúncia'}
                </button>
              )}
              {done && (
                <button type="button" onClick={onClose} className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-neutral-900 text-[14.5px] font-bold text-[#ffffff] transition active:scale-[0.98] hover:bg-neutral-700">
                  <Check className="h-[18px] w-[18px]" /> Concluir
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
