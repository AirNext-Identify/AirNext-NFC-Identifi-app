import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, Crown, Loader2, Nfc, Sparkles, X } from 'lucide-react';

import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { SLUG_ERRORS, PRO_PRICE_LABEL, isLinkBio, isValidSlug, sanitizeSlug } from '../lib/freeBio';
import { getWantedSlug, setWantedSlug } from '../lib/wantedSlug';

type SlugCheck = 'idle' | 'checking' | 'ok' | 'bad';

const slugify = (v: string) =>
  v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30);

/**
 * Assistente inicial ("Estúdio AirNext"): 1) escolher o endereço, 2) escolher como usar.
 * O endereço escolhido acompanha o cliente em qualquer caminho, sem alterar o fluxo de ativação NFC.
 */
export default function StartPage() {
  const { user, products, loadProducts } = useAuth();
  const nav = useNavigate();
  const [step, setStep] = useState<1 | 2>(1);
  const [slug, setSlug] = useState(() => getWantedSlug());
  const [check, setCheck] = useState<SlugCheck>('idle');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState<'' | 'free' | 'pro'>('');
  const [error, setError] = useState('');
  const seq = useRef(0);

  const suggestions = useMemo(() => {
    const parts = (user?.name || '').trim().split(/\s+/).filter(Boolean);
    const first = slugify(parts[0] || '');
    const last = slugify(parts[parts.length - 1] || '');
    const out = [first, first && last && last !== first ? `${first}-${last}` : '', first ? `${first}${new Date().getFullYear() % 100}` : ''];
    return out.filter(s => isValidSlug(s));
  }, [user?.name]);

  // Verifica a disponibilidade enquanto digita (com pequena espera).
  useEffect(() => {
    if (!slug) { setCheck('idle'); setReason(''); return; }
    if (!isValidSlug(slug)) { setCheck('bad'); setReason(slug.length < 3 ? '' : SLUG_ERRORS.INVALID_SLUG); return; }
    setCheck('checking');
    const my = ++seq.current;
    const t = setTimeout(async () => {
      const { data, error: e } = await supabase.rpc('check_slug_available', { p_slug: slug });
      if (my !== seq.current) return;
      if (e) { setCheck('idle'); setReason(''); return; } // sem a função no banco: valida na hora de criar
      if (data?.available) { setCheck('ok'); setReason(''); }
      else { setCheck('bad'); setReason(SLUG_ERRORS[data?.reason as string] || SLUG_ERRORS.SLUG_TAKEN); }
    }, 400);
    return () => clearTimeout(t);
  }, [slug]);

  if (products.some(p => isLinkBio(p))) return <Navigate to="/dashboard/link-bio" replace />;

  const canContinue = isValidSlug(slug) && check !== 'bad' && check !== 'checking';

  const goNext = () => { if (!canContinue) return; setWantedSlug(slug); setError(''); setStep(2); };

  const createBio = async (plan: 'free' | 'pro') => {
    if (!user) return;
    setBusy(plan); setError('');
    const { data, error: e } = await supabase.rpc('create_free_link_bio', { p_slug: slug, p_name: user.name || '' });
    if (e || !data?.ok) {
      setBusy('');
      setError(e ? (/function .*create_free_link_bio/i.test(e.message) ? 'Recurso ainda não ativado no banco (rode supabase/planos_pro.sql).' : e.message)
                  : SLUG_ERRORS[data?.reason as string] || 'Não foi possível criar o link.');
      if (data?.reason === 'SLUG_TAKEN' || data?.reason === 'INVALID_SLUG' || data?.reason === 'RESERVED_SLUG') setStep(1);
      return;
    }
    await loadProducts(user.id);
    nav(plan === 'pro' ? '/dashboard/pro?assinar=1' : '/dashboard/link-bio', { replace: true });
  };

  const useNfc = () => { setWantedSlug(slug); nav(`/ativar?slug=${encodeURIComponent(slug)}`); };

  return (
    <div className="ap-dark relative min-h-screen overflow-hidden bg-zinc-950 px-5 py-10 text-white">
      <div aria-hidden="true" className="pointer-events-none absolute -top-40 left-1/2 h-[420px] w-[620px] -translate-x-1/2 rounded-full bg-brand-600/25 blur-[120px]" />
      <div className="relative mx-auto flex max-w-xl flex-col">
        <div className="mb-8 flex items-center justify-between">
          <div className="flex items-center gap-2" aria-label={`Passo ${step} de 2`}>
            {[1, 2].map(n => <span key={n} className={`h-1.5 w-12 rounded-full ${n <= step ? 'bg-brand-500' : 'bg-white/15'}`} />)}
          </div>
          <Link to="/dashboard" onClick={() => setWantedSlug(slug)} className="text-sm text-zinc-500 hover:text-white">Ir para o painel</Link>
        </div>

        <AnimatePresence mode="wait">
          {step === 1 ? (
            <motion.section key="s1" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.3 }}>
              <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">Escolha o nome do seu AirNext</h1>
              <p className="mt-3 text-zinc-400">É o endereço que você vai colocar na bio, no cartão e onde quiser. Curto e fácil de lembrar.</p>

              <div className="mt-8">
                <label htmlFor="st-slug" className="sr-only">Endereço</label>
                <div className={`flex items-center gap-1 rounded-2xl border bg-white/5 px-4 transition ${check === 'ok' ? 'border-emerald-500/60' : check === 'bad' ? 'border-red-500/60' : 'border-white/10 focus-within:border-white/30'}`}>
                  <span className="max-w-[45%] shrink-0 truncate text-sm text-zinc-500">{window.location.host}/u/</span>
                  <input
                    id="st-slug" autoFocus value={slug} onChange={e => setSlug(sanitizeSlug(e.target.value))}
                    onKeyDown={e => { if (e.key === 'Enter') goNext(); }}
                    placeholder="seu-nome" autoCapitalize="none" autoCorrect="off" spellCheck={false}
                    className="min-w-0 flex-1 bg-transparent py-4 text-lg font-semibold text-white placeholder:text-zinc-700 focus:outline-none"
                  />
                  <span className="flex h-6 w-6 items-center justify-center" aria-live="polite">
                    {check === 'checking' && <Loader2 className="h-4 w-4 animate-spin text-zinc-500" />}
                    {check === 'ok' && <Check className="h-5 w-5 text-emerald-400" />}
                    {check === 'bad' && <X className="h-5 w-5 text-red-400" />}
                  </span>
                </div>
                <p className={`mt-2 min-h-[20px] text-sm ${check === 'ok' ? 'text-emerald-400' : 'text-red-400'}`}>
                  {check === 'ok' ? 'Disponível! Esse endereço é seu.' : reason}
                </p>

                {suggestions.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <span className="self-center text-xs text-zinc-600">Sugestões:</span>
                    {suggestions.map(s => (
                      <button key={s} onClick={() => setSlug(s)} className="rounded-full border border-white/10 px-3 py-1.5 text-sm text-zinc-300 hover:bg-white/10">{s}</button>
                    ))}
                  </div>
                )}
              </div>

              <button onClick={goNext} disabled={!canContinue}
                className="mt-8 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-brand-600 font-semibold text-white transition hover:bg-brand-700 disabled:opacity-40">
                Continuar <ArrowRight className="h-4 w-4" />
              </button>
            </motion.section>
          ) : (
            <motion.section key="s2" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.3 }}>
              <button onClick={() => setStep(1)} className="mb-5 inline-flex items-center gap-1.5 text-sm text-zinc-500 hover:text-white"><ArrowLeft className="h-4 w-4" /> Trocar endereço</button>
              <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">Como você quer usar o <span className="break-all text-brand-400">/{slug}</span>?</h1>
              <p className="mt-3 text-zinc-400">Dá para começar de graça e evoluir quando quiser.</p>

              {error && <div className="mt-5 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">{error}</div>}

              <div className="mt-7 space-y-3">
                <Option icon={<Sparkles className="h-5 w-5" />} title="Começar grátis" desc="Link na bio com foto, capa, cores e até 6 apps e links de qualquer tipo. Produto NFC é opcional, à parte." cta="Criar grátis" busy={busy === 'free'} disabled={!!busy} onClick={() => createBio('free')} />
                <Option highlight icon={<Crown className="h-5 w-5" />} title="AirNext Pro" badge={`${PRO_PRICE_LABEL}/mês`} desc="Links ilimitados, cardápio, catálogo e agendamento inteligentes, leads, modo SOS Pet e Sênior, sem marca AirNext." cta="Quero o Pro" busy={busy === 'pro'} disabled={!!busy} onClick={() => createBio('pro')} />
                <Option icon={<Nfc className="h-5 w-5" />} title="Tenho um produto AirNext" desc="Cartão, plaquinha, pulseira ou chaveiro com NFC. Ative com o código e ganhe o 1º mês do Pro grátis." cta="Ativar produto" disabled={!!busy} onClick={useNfc} />
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function Option({ icon, title, desc, cta, onClick, busy, disabled, badge, highlight }: {
  icon: React.ReactNode; title: string; desc: string; cta: string; onClick: () => void;
  busy?: boolean; disabled?: boolean; badge?: string; highlight?: boolean;
}) {
  return (
    <button onClick={onClick} disabled={disabled}
      className={`group flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition active:scale-[0.99] disabled:opacity-60 ${highlight ? 'border-[#4DB5FF]/40 bg-gradient-to-r from-[#4DB5FF]/10 to-transparent hover:border-[#7CC8FF]/70' : 'border-white/10 bg-white/[0.04] hover:border-white/30'}`}>
      <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${highlight ? 'bg-[#4DB5FF] text-zinc-900' : 'bg-white/10 text-white'}`}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2">
          <span className="font-bold">{title}</span>
          {badge && <span className="rounded-full bg-[#4DB5FF]/20 px-2 py-0.5 text-[11px] font-bold text-[#7CC8FF]">{badge}</span>}
        </span>
        <span className="mt-0.5 block text-sm text-zinc-400">{desc}</span>
      </span>
      <span className="flex shrink-0 items-center gap-1 text-sm font-semibold text-brand-400">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <><span className="max-[400px]:hidden">{cta}</span> <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" /></>}
      </span>
    </button>
  );
}
