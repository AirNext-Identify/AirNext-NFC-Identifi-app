import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Loader2 } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';

import { DOCUMENT_META } from '../../config/legal';

/**
 * Balão de termos no centro da tela, no estilo dos avisos da Apple: título curto, texto rolável,
 * dois botões lado a lado (cancelar / concordar). Todo o texto é em minúsculas, de propósito.
 *
 * Usado no cadastro (e-mail e Google) e na primeira entrada de quem veio pelo Google, para que o aceite
 * dos termos e da política de privacidade seja sempre o mesmo gesto, claro e visível.
 */

interface Props {
  open: boolean;
  /** `marketing` = quis receber novidades (opcional). */
  onAccept: (opts: { marketing: boolean }) => void | Promise<void>;
  onCancel: () => void;
  busy?: boolean;
  error?: string;
  /** mostra a opção de novidades (padrão: sim) */
  showMarketing?: boolean;
}

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';

export default function AppleTermsDialog({ open, onAccept, onCancel, busy = false, error = '', showMarketing = true }: Props) {
  const [marketing, setMarketing] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const cancelRef = useRef(onCancel);
  cancelRef.current = onCancel;

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    cardRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); cancelRef.current(); return; }
      if (e.key !== 'Tab' || !cardRef.current) return;
      const items = Array.from(cardRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (items.length === 0) return;
      const first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      opener?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  const link = 'font-medium text-[#0a84ff] underline decoration-[#0a84ff]/40 underline-offset-2';

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-5 lowercase" role="presentation">
      <div aria-hidden="true" className="absolute inset-0 bg-black/45 backdrop-blur-[3px]" onClick={() => { if (!busy) onCancel(); }} />
      <motion.div
        ref={cardRef}
        initial={reduce ? false : { opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="terms-title"
        aria-describedby="terms-body"
        tabIndex={-1}
        className="relative w-full max-w-[340px] overflow-hidden rounded-[20px] bg-[#2c2c2e]/95 text-white shadow-[0_24px_70px_rgba(0,0,0,0.55)] outline-none ring-1 ring-white/10 backdrop-blur-2xl"
      >
        <div className="px-5 pb-4 pt-5">
          <h2 id="terms-title" className="text-center text-[17px] font-semibold leading-snug">termos e condições</h2>

          <div id="terms-body" className="mt-3 max-h-[42dvh] space-y-3 overflow-y-auto overscroll-contain pr-1 text-[13px] leading-[1.45] text-[#d1d1d6]">
            <p>para criar sua conta airnext, leia e concorde com os documentos abaixo.</p>
            <p>
              <a href={DOCUMENT_META.terms_of_use.path} target="_blank" rel="noopener noreferrer" className={link}>termos de uso</a>
              {': as regras para usar perfis, produtos e conexões da airnext.'}
            </p>
            <p>
              <a href={DOCUMENT_META.privacy_policy.path} target="_blank" rel="noopener noreferrer" className={link}>política de privacidade</a>
              {': como seus dados são coletados, usados e protegidos, de acordo com a lgpd.'}
            </p>
            <p>ao tocar em concordar, você confirma que tem 18 anos ou mais, ou que um responsável legal autoriza o uso da conta.</p>

            {showMarketing && (
              <button
                type="button" role="checkbox" aria-checked={marketing} onClick={() => setMarketing(v => !v)}
                className="flex w-full items-start gap-2.5 rounded-xl bg-white/[0.06] p-3 text-left active:bg-white/10"
              >
                <span aria-hidden="true" className={`mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border text-[11px] font-bold ${marketing ? 'border-transparent bg-[#0a84ff] text-white' : 'border-white/30'}`}>{marketing ? '✓' : ''}</span>
                <span>quero receber novidades e dicas da airnext (opcional)</span>
              </button>
            )}

            {error && <p role="alert" className="font-medium text-[#ff453a]">{error}</p>}
          </div>
        </div>

        <div className="grid grid-cols-2 border-t border-white/15">
          <button
            type="button" onClick={onCancel} disabled={busy}
            className="min-h-[50px] border-r border-white/15 text-[17px] text-[#0a84ff] transition active:bg-white/10 disabled:opacity-40"
          >cancelar</button>
          <button
            type="button" onClick={() => void onAccept({ marketing })} disabled={busy}
            className="flex min-h-[50px] items-center justify-center gap-2 text-[17px] font-semibold text-[#0a84ff] transition active:bg-white/10 disabled:opacity-60"
          >
            {busy ? <><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />salvando</> : 'concordar'}
          </button>
        </div>
      </motion.div>
    </div>,
    document.body,
  );
}
