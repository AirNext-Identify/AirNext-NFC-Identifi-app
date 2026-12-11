import { useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';

/**
 * Botão "Redefinir aparência" com confirmação.
 * Volta cores, fundo, botões, layout e fontes ao padrão. Nome, bio, fotos, links e demais conteúdos não são apagados.
 * A mudança só vale de verdade depois de salvar (ou do salvamento automático).
 */
export default function ResetDesignButton({ onConfirm, compact = false }: { onConfirm: () => void; compact?: boolean }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title="Redefinir aparência ao padrão"
        aria-label="Redefinir aparência ao padrão"
        className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full border border-white/10 text-sm font-semibold text-zinc-300 transition hover:bg-white/5 active:scale-95 ${compact ? 'w-10' : 'px-3.5'}`}
      >
        <RotateCcw className="h-4 w-4" aria-hidden="true" />
        {!compact && <span className="hidden md:inline">Redefinir</span>}
      </button>

      {open && (
        <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/50 p-4 backdrop-blur-sm sm:items-center" role="presentation" onClick={() => setOpen(false)}>
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="reset-title"
            aria-describedby="reset-desc"
            onClick={e => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl border border-white/10 bg-zinc-900 p-6 shadow-2xl"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-400"><RotateCcw className="h-5 w-5" aria-hidden="true" /></span>
            <h2 id="reset-title" className="mt-4 text-lg font-extrabold text-white">Redefinir aparência ao padrão?</h2>
            <p id="reset-desc" className="mt-1.5 text-sm leading-relaxed text-zinc-400">
              Cores, fundo, botões, layout e fontes voltam ao visual original. Seu nome, bio, fotos e links continuam como estão.
            </p>
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" autoFocus onClick={() => setOpen(false)} className="min-h-[46px] rounded-xl border border-white/10 px-5 text-sm font-semibold text-zinc-300 hover:bg-white/5">
                Cancelar
              </button>
              <button type="button" onClick={() => { onConfirm(); setOpen(false); }} className="min-h-[46px] rounded-xl bg-brand-600 px-5 text-sm font-bold text-white hover:bg-brand-700">
                Redefinir aparência
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
