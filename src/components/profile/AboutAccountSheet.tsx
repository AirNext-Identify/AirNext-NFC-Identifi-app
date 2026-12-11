import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Briefcase, Building2, CalendarDays, Flag, Hash, Link2, MapPin, Radio, ShieldCheck, ShieldQuestion, Tag, User, X } from 'lucide-react';
import { VerifiedBadge } from '../VerifiedBadge';
import { buildAboutInfo, fetchMemberSince, monthYear, timeAgo, type AboutRow } from '../../lib/accountAbout';

interface Props {
  open: boolean;
  onClose: () => void;
  /** Produto público (o mesmo objeto da página). */
  product: any;
  /** Abre a aba de denúncia, quando a página tiver uma. */
  onReport?: () => void;
}

const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const ROW_ICON: Record<string, React.ElementType> = {
  type: Tag, product: Briefcase, razao: Building2, cnpj: Hash, founded: CalendarDays, address: MapPin, cargo: User, links: Link2,
};

function Row({ icon: Icon, label, children, hint, tone }: { icon: React.ElementType; label: string; children: React.ReactNode; hint?: string; tone?: 'muted' }) {
  return (
    <div className="flex items-start gap-3.5 py-3">
      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-neutral-100 text-neutral-600"><Icon className="h-[18px] w-[18px]" strokeWidth={1.9} /></span>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-neutral-400">{label}</p>
        <div className={`mt-0.5 break-words text-[15px] font-semibold leading-snug ${tone === 'muted' ? 'text-neutral-500' : 'text-neutral-900'}`}>{children}</div>
        {hint && <p className="mt-0.5 text-[13px] leading-snug text-neutral-500">{hint}</p>}
      </div>
    </div>
  );
}

/**
 * Aba “Sobre esta conta” (estilo Linktree): transparência discreta sobre quem está por trás do perfil.
 * Visual neutro e fixo (não herda o tema do perfil), mesmo padrão da aba “Denunciar perfil”.
 */
export function AboutAccountSheet({ open, onClose, product, onReport }: Props) {
  const [memberSince, setMemberSince] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let alive = true;
    void fetchMemberSince(product?.slug).then(v => { if (alive) setMemberSince(v); });
    return () => { alive = false; };
  }, [open, product?.slug]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [open, onClose]);

  const info = useMemo(() => buildAboutInfo(product, memberSince), [product, memberSince]);
  const joined = monthYear(info.memberSince);
  const ago = timeAgo(info.memberSince);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[220] flex items-end justify-center sm:items-center sm:p-4"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}
        >
          <button type="button" aria-label="Fechar" onClick={onClose} className="absolute inset-0 cursor-default bg-black/60 backdrop-blur-[3px]" />
          <motion.div
            role="dialog" aria-modal="true" aria-labelledby="about-title"
            initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 32, stiffness: 340 }}
            className="relative flex max-h-[90dvh] w-full max-w-[460px] flex-col overflow-hidden rounded-t-3xl bg-white text-neutral-900 shadow-[0_-12px_48px_rgba(0,0,0,0.35)] sm:rounded-3xl"
            style={{ fontFamily: FONT, paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
          >
            <div className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-neutral-300 sm:hidden" aria-hidden />
            <div className="relative flex shrink-0 items-center justify-center px-12 pb-3 pt-4">
              <h2 id="about-title" className="text-[17px] font-bold tracking-tight">Sobre esta conta</h2>
              <button type="button" onClick={onClose} aria-label="Fechar" className="absolute right-3 top-3.5 flex h-8 w-8 items-center justify-center rounded-full text-neutral-500 transition hover:bg-neutral-100 active:scale-95">
                <X className="h-[18px] w-[18px]" />
              </button>
            </div>

            <div className="overflow-y-auto overscroll-contain px-5 pb-2 [scrollbar-width:thin]">
              {/* Identidade */}
              <div className="flex flex-col items-center pb-4 pt-1 text-center">
                <span className="flex h-[76px] w-[76px] items-center justify-center overflow-hidden rounded-full bg-neutral-100 ring-1 ring-black/5">
                  {info.photo
                    ? <img src={info.photo} alt="" className={`h-full w-full ${info.photoIsLogo ? 'object-contain p-2' : 'object-cover'}`} decoding="async" />
                    : <User className="h-8 w-8 text-neutral-400" strokeWidth={1.6} />}
                </span>
                <p className="mt-3 flex max-w-full items-center justify-center gap-1.5 text-[18px] font-bold leading-tight tracking-tight">
                  <span className="min-w-0 truncate">{info.name}</span>
                  {info.verified && <VerifiedBadge size={20} />}
                </p>
                <p className="mt-0.5 text-[13px] text-neutral-500">{info.subtitle}</p>
                <p className="mt-3 max-w-[340px] text-[12.5px] leading-relaxed text-neutral-400">
                  Para ajudar a manter a autenticidade da nossa comunidade, mostramos informações públicas sobre esta conta.
                </p>
              </div>

              <div className="divide-y divide-neutral-100 border-t border-neutral-100">
                {joined && (
                  <Row icon={CalendarDays} label="Juntou-se" hint={ago ? `Na AirNext ${ago}` : undefined}>{cap(joined)}</Row>
                )}
                {info.verified ? (
                  <Row icon={ShieldCheck} label="Verificação" hint={`Identidade confirmada pela equipe AirNext${info.verifiedAt ? ` em ${monthYear(info.verifiedAt)}` : ''}.`}>
                    <span className="inline-flex items-center gap-1.5 text-[#0071e3]">Verificada</span>
                  </Row>
                ) : (
                  <Row icon={ShieldQuestion} label="Verificação" tone="muted" hint="Conta ainda não verificada. A verificação é opcional e só acontece após análise da AirNext.">Não verificada</Row>
                )}
                {info.rows.map((r: AboutRow) => (
                  <Row key={r.id} icon={ROW_ICON[r.id] || Tag} label={r.label} hint={r.hint}>{r.value}</Row>
                ))}
                {info.channels.length > 0 && (
                  <div className="flex items-start gap-3.5 py-3">
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-neutral-100 text-neutral-600"><Radio className="h-[18px] w-[18px]" strokeWidth={1.9} /></span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-neutral-400">Canais vinculados</p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {info.channels.map(c => (
                          <span key={c} className="rounded-full bg-neutral-100 px-2.5 py-1 text-[12.5px] font-medium text-neutral-700">{c}</span>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <p className="pb-3 pt-4 text-center text-[11.5px] leading-relaxed text-neutral-400">
                Documentos e dados pessoais enviados para verificação são privados e nunca aparecem aqui.
              </p>
            </div>

            {onReport && (
              <div className="shrink-0 border-t border-neutral-100 px-5 pt-3">
                <button type="button" onClick={() => { onClose(); onReport(); }} className="mx-auto flex items-center gap-1.5 rounded-full px-3 py-2 text-[13px] font-medium text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-800 active:scale-95">
                  <Flag className="h-3.5 w-3.5" /> Denunciar perfil
                </button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

const cap = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

export default AboutAccountSheet;
