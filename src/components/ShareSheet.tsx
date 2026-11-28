import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import { Check, Link2, Mail, MoreHorizontal, Send, User, X } from 'lucide-react';

import { BRAND_PATHS } from '../lib/brandGlyphs';

export interface ShareSheetProps {
  /** Link público do perfil. */
  url: string;
  /** Título curto (nome do perfil). */
  title: string;
  /** Linha abaixo do título no banner (cargo, categoria…). */
  subtitle?: string;
  /** Mensagem enviada junto com o link. */
  text?: string;
  /** Foto do perfil para o banner. */
  photo?: string;
  /** Cor de destaque do banner (a cor do perfil). */
  accent?: string;
  /** Convite opcional exibido no rodapé do sheet (ex.: "Crie o seu grátis"). */
  cta?: { label: string; href: string; hint?: string };
  /** Chamado a cada ação, para as estatísticas do perfil. */
  onAction?: (action: string) => void;
  /** Desativa o botão (prévia dentro do editor). */
  disabled?: boolean;
  /** Estilo do botão flutuante: sobre foto/capa (vidro escuro) ou sobre fundo claro. */
  tone?: 'glass' | 'light';
  className?: string;
}

const hostLabel = (url: string) => {
  try { const u = new URL(url); return `${u.host}${u.pathname.replace(/\/$/, '')}`; } catch { return url; }
};

function Brand({ id, size = 22 }: { id: string; size?: number }) {
  const d = BRAND_PATHS[id];
  if (!d) return null;
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true" focusable="false">
      <path d={d} />
    </svg>
  );
}

/** Ícone "avião de papel" no traço do Instagram — botão de compartilhar. */
function PaperPlane({ size = 20 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21.5 3.2 10.4 13.6" />
      <path d="M21.5 3.2 14.6 20.8l-4.2-7.2-7.2-4.2z" />
    </svg>
  );
}

/**
 * Botão de compartilhar (estilo Instagram) + sheet com banner de prévia.
 * Serve a todos os perfis: Studio (Pro/Business/Pet…), Link na bio grátis e Pro.
 */
export default function ShareSheet({ url, title, subtitle, text, photo, accent = '#0071e3', cta, onAction, disabled, tone = 'glass', className = '' }: ShareSheetProps) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const reduce = useReducedMotion();
  const closeRef = useRef<HTMLButtonElement>(null);
  const canNative = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  const message = text || `Veja o perfil de ${title}:`;

  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', onKey);
    closeRef.current?.focus();
    return () => { document.body.style.overflow = prevOverflow; window.removeEventListener('keydown', onKey); };
  }, [open, close]);

  const copy = async () => {
    onAction?.('share-copy');
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = url; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch { /* sem suporte */ }
      ta.remove();
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const nativeShare = async () => {
    onAction?.('share-native');
    try { await navigator.share({ title, text: message, url }); close(); } catch { /* cancelado */ }
  };

  const enc = encodeURIComponent;
  const full = `${message} ${url}`;
  const targets: { id: string; label: string; href: string; bg: string; fg?: string; icon: React.ReactNode }[] = [
    { id: 'whatsapp', label: 'WhatsApp', href: `https://wa.me/?text=${enc(full)}`, bg: '#25D366', icon: <Brand id="whatsapp" /> },
    { id: 'telegram', label: 'Telegram', href: `https://t.me/share/url?url=${enc(url)}&text=${enc(message)}`, bg: '#229ED9', icon: <Brand id="telegram" /> },
    { id: 'x', label: 'X', href: `https://twitter.com/intent/tweet?text=${enc(message)}&url=${enc(url)}`, bg: '#000000', icon: <Brand id="twitter" /> },
    { id: 'facebook', label: 'Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${enc(url)}`, bg: '#1877F2', icon: <Brand id="facebook" /> },
    { id: 'linkedin', label: 'LinkedIn', href: `https://www.linkedin.com/sharing/share-offsite/?url=${enc(url)}`, bg: '#0A66C2', icon: <Brand id="linkedin" /> },
    { id: 'email', label: 'E-mail', href: `mailto:?subject=${enc(title)}&body=${enc(full)}`, bg: '#6e6e73', icon: <Mail size={22} /> },
  ];

  const triggerCls = tone === 'glass'
    ? 'border-white/15 bg-black/35 text-white hover:bg-black/55'
    : 'border-black/10 bg-white/90 text-[#1d1d1f] hover:bg-white';

  return (
    <>
      <button
        type="button"
        disabled={disabled}
        onClick={() => { if (disabled) return; onAction?.('share-open'); setOpen(true); }}
        aria-label="Compartilhar perfil"
        aria-haspopup="dialog"
        className={`group inline-flex h-11 w-11 items-center justify-center rounded-full border shadow-lg backdrop-blur-xl transition duration-200 hover:scale-105 active:scale-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${triggerCls} ${className}`}
      >
        <span className="transition-transform duration-200 group-hover:-translate-y-px group-hover:translate-x-px"><PaperPlane /></span>
      </button>

      {typeof document !== 'undefined' && createPortal(
        <AnimatePresence>
          {open && (
            <div className="fixed inset-0 z-[9998] flex items-end justify-center sm:items-center" role="presentation">
              <motion.div
                className="absolute inset-0 bg-black/55 backdrop-blur-[3px]"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                onClick={close}
              />
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-label="Compartilhar"
                className="relative flex max-h-[92dvh] w-full max-w-[480px] flex-col overflow-hidden rounded-t-[28px] bg-white text-[#1d1d1f] shadow-2xl sm:rounded-[28px]"
                initial={reduce ? { opacity: 0 } : { y: '100%' }}
                animate={reduce ? { opacity: 1 } : { y: 0 }}
                exit={reduce ? { opacity: 0 } : { y: '100%' }}
                transition={{ type: 'spring', stiffness: 380, damping: 38 }}
                drag={reduce ? false : 'y'}
                dragConstraints={{ top: 0, bottom: 0 }}
                dragElastic={{ top: 0, bottom: 0.5 }}
                onDragEnd={(_, info) => { if (info.offset.y > 110 || info.velocity.y > 600) close(); }}
              >
                {/* alça + cabeçalho */}
                <div className="relative shrink-0 px-5 pb-2 pt-3">
                  <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-black/15 sm:hidden" aria-hidden="true" />
                  <h2 className="text-center text-[17px] font-bold tracking-tight">Compartilhar</h2>
                  <button
                    ref={closeRef}
                    type="button"
                    onClick={close}
                    aria-label="Fechar"
                    className="absolute right-4 top-3 flex h-9 w-9 items-center justify-center rounded-full text-[#1d1d1f] transition hover:bg-black/5 active:scale-90 sm:top-3.5"
                  >
                    <X size={20} />
                  </button>
                </div>

                <div className="overflow-y-auto overscroll-contain pb-[max(1.25rem,env(safe-area-inset-bottom))]">
                  {/* banner de prévia */}
                  <div className="px-5 pt-2">
                    <div
                      className="relative overflow-hidden rounded-[24px] p-5 text-white shadow-[0_18px_40px_-20px_rgba(0,0,0,0.55)]"
                      style={{ background: `linear-gradient(145deg, ${accent} 0%, #0b0b0f 115%)` }}
                    >
                      <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full bg-white/15 blur-3xl" />
                      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_80%_at_0%_0%,rgba(255,255,255,0.16),transparent_55%)]" />
                      <div className="relative flex items-center gap-4">
                        <div className="flex h-[72px] w-[72px] shrink-0 items-center justify-center overflow-hidden rounded-full border-[3px] border-white/85 bg-white/15 shadow-lg">
                          {photo ? <img src={photo} alt="" className="h-full w-full object-cover" decoding="async" /> : <User size={30} className="text-white/80" aria-hidden="true" />}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[19px] font-extrabold leading-tight tracking-tight">{title}</p>
                          {subtitle && <p className="mt-0.5 truncate text-[13px] font-medium text-white/80">{subtitle}</p>}
                          <p className="mt-2 inline-flex max-w-full items-center gap-1.5 rounded-full bg-black/25 px-2.5 py-1 text-[12px] font-semibold text-white/95 backdrop-blur">
                            <Link2 size={12} aria-hidden="true" className="shrink-0" />
                            <span className="truncate">{hostLabel(url)}</span>
                          </p>
                        </div>
                        <div className="hidden shrink-0 rounded-xl bg-white p-1.5 shadow-md min-[380px]:block" aria-hidden="true">
                          <QRCodeSVG value={url} size={64} level="M" />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* opções */}
                  <div className="mt-5 flex gap-4 overflow-x-auto px-5 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="list">
                    <button type="button" role="listitem" onClick={copy} className="flex w-[68px] shrink-0 flex-col items-center gap-2 active:scale-95">
                      <span className={`flex h-14 w-14 items-center justify-center rounded-full transition ${copied ? 'bg-emerald-500 text-white' : 'bg-[#ececea] text-[#1d1d1f]'}`}>
                        {copied ? <Check size={22} strokeWidth={2.6} /> : <Link2 size={22} />}
                      </span>
                      <span className="text-[12px] font-medium leading-tight">{copied ? 'Copiado!' : 'Copiar link'}</span>
                    </button>
                    {targets.map(t => (
                      <a
                        key={t.id}
                        role="listitem"
                        href={t.href}
                        target={t.id === 'email' ? undefined : '_blank'}
                        rel="noopener noreferrer"
                        onClick={() => onAction?.(`share-${t.id}`)}
                        className="flex w-[68px] shrink-0 flex-col items-center gap-2 active:scale-95"
                      >
                        <span className="flex h-14 w-14 items-center justify-center rounded-full text-white" style={{ background: t.bg }}>{t.icon}</span>
                        <span className="text-[12px] font-medium leading-tight">{t.label}</span>
                      </a>
                    ))}
                    {canNative && (
                      <button type="button" role="listitem" onClick={nativeShare} className="flex w-[68px] shrink-0 flex-col items-center gap-2 active:scale-95">
                        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#ececea] text-[#1d1d1f]"><MoreHorizontal size={22} /></span>
                        <span className="text-[12px] font-medium leading-tight">Mais</span>
                      </button>
                    )}
                  </div>

                  {/* convite (só quando o perfil permite citar a marca) */}
                  {cta && (
                    <div className="mx-5 mt-5 border-t border-black/10 pt-5">
                      <p className="text-[17px] font-bold leading-tight tracking-tight">{cta.label}</p>
                      {cta.hint && <p className="mt-1 text-[14px] leading-snug text-[#6e6e73]">{cta.hint}</p>}
                      <a
                        href={cta.href}
                        target="_blank"
                        rel="noopener"
                        onClick={() => onAction?.('share-cta')}
                        className="mt-3 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#1d1d1f] px-6 text-[15px] font-semibold text-white transition hover:bg-black active:scale-[0.98]"
                      >
                        <Send size={15} aria-hidden="true" /> Criar meu link grátis
                      </a>
                    </div>
                  )}
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  );
}
