import { ReactNode, useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  /** Classe extra no contêiner (ex.: "dash-light" para o modal acompanhar o tema claro do painel). */
  className?: string;
}

/**
 * Modal renderizado num portal em <body>.
 * Antes ele ficava dentro do card que o abria: quando o pai tem `backdrop-filter`/`transform` (ex.: .glass),
 * `position: fixed` passa a se referir ao card e o modal ficava preso, cortado ou fora da tela.
 */
export function Modal({ isOpen, onClose, title, children, className = '' }: ModalProps) {
  const titleId = useId();
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onCloseRef.current(); };
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey); };
  }, [isOpen]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div className={`${className} fixed inset-0 z-[100] flex items-end justify-center sm:items-center sm:p-4`} role="dialog" aria-modal="true" aria-labelledby={title ? titleId : undefined}>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ type: 'spring', bounce: 0, duration: 0.35 }}
            className="relative flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[1.75rem] border border-white/10 bg-zinc-900 shadow-2xl sm:max-h-[90dvh] sm:rounded-[2rem]"
          >
            <div className="flex shrink-0 items-center justify-between border-b border-white/5 bg-white/[0.02] px-5 py-3.5 sm:px-6 sm:py-4">
              <h2 id={titleId} className="text-lg font-bold tracking-tight text-white">{title}</h2>
              <button type="button" onClick={onClose} aria-label="Fechar" className="flex h-10 w-10 items-center justify-center rounded-full bg-white/5 text-zinc-400 transition hover:bg-white/10 hover:text-white active:scale-90">
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="hide-scrollbar overflow-y-auto overscroll-contain p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] sm:p-6">
              {children}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
