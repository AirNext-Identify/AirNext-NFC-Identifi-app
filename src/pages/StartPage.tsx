import { useMemo, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, Copy, Crown, Loader2, Nfc, Sparkles, X } from 'lucide-react';

import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { SLUG_ERRORS, PRO_PRICE_LABEL, isLinkBio, isValidSlug, sanitizeSlug } from '../lib/freeBio';
import { getWantedSlug, setWantedSlug } from '../lib/wantedSlug';
import { useSlugCheck } from '../lib/useSlugCheck';

const slugify = (v: string) =>
  v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30);

type Phase = 'link' | 'how' | 'done';

/**
 * Primeiros passos, um assunto por tela (como no Linktree):
 *  1) escolher o link da página  2) escolher como usar  3) página criada → editor.
 * O link escolhido acompanha o cliente em qualquer caminho, inclusive na ativação do produto NFC.
 */
export default function StartPage() {
  const { user, products, loadProducts } = useAuth();
  const nav = useNavigate();
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState<Phase>('link');
  const [slug, setSlug] = useState(() => getWantedSlug());
  const { check, reason } = useSlugCheck(slug);
  const [busy, setBusy] = useState<'' | 'free' | 'pro'>('');
  const [error, setError] = useState('');
  const [plan, setPlan] = useState<'free' | 'pro'>('free');
  const [copied, setCopied] = useState(false);

  const firstName = (user?.name || '').trim().split(/\s+/)[0] || '';
  const host = typeof window !== 'undefined' ? window.location.host : 'airnext.com.br';

  // Sugestões: a partir do nome; e, se o link pedido estiver ocupado, variações dele.
  const suggestions = useMemo(() => {
    const parts = (user?.name || '').trim().split(/\s+/).filter(Boolean);
    const first = slugify(parts[0] || '');
    const last = slugify(parts[parts.length - 1] || '');
    const yy = String(new Date().getFullYear() % 100);
    const fromName = [first, first && last && last !== first ? `${first}-${last}` : '', first ? `${first}${yy}` : ''];
    const fromTaken = check === 'bad' && isValidSlug(slug) ? [`${slug}-oficial`, `${slug}${yy}`, `meu-${slug}`] : [];
    return [...new Set([...fromTaken, ...fromName])].filter(s => isValidSlug(s) && s !== slug).slice(0, 4);
  }, [user?.name, slug, check]);

  // Quem já tem o link grátis vai direto ao painel; na tela final isso não pode acontecer.
  const existingBio = products.find(p => isLinkBio(p));
  if (existingBio && phase !== 'done') return <Navigate to={`/dashboard/perfil/${existingBio.id}`} replace />;

  const canContinue = isValidSlug(slug) && check !== 'bad' && check !== 'checking';
  const goNext = () => { if (!canContinue) return; setWantedSlug(slug); setError(''); setPhase('how'); };

  const createBio = async (p: 'free' | 'pro') => {
    if (!user) return;
    setBusy(p); setError('');
    const { data, error: e } = await supabase.rpc('create_free_link_bio', { p_slug: slug, p_name: user.name || '' });
    if (e || !data?.ok) {
      setBusy('');
      setError(e ? (/function .*create_free_link_bio/i.test(e.message) ? 'Recurso ainda não ativado no banco (rode supabase/planos_pro.sql).' : e.message)
                  : SLUG_ERRORS[data?.reason as string] || 'Não foi possível criar o link.');
      if (data?.reason === 'SLUG_TAKEN' || data?.reason === 'INVALID_SLUG' || data?.reason === 'RESERVED_SLUG') setPhase('link');
      return;
    }
    await loadProducts(user.id);
    setBusy('');
    setPlan(p);
    setPhase('done');
  };

  const useNfc = () => { setWantedSlug(slug); nav(`/ativar?slug=${encodeURIComponent(slug)}`); };
  const fullLink = `${host}/u/${slug}`;
  const copy = async () => {
    try { await navigator.clipboard.writeText(`https://${fullLink}`); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* sem permissão */ }
  };

  const step = phase === 'link' ? 1 : phase === 'how' ? 2 : 3;
  const enter = reduce ? {} : { initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -10 }, transition: { duration: 0.25 } };

  return (
    <div className="ap-dark relative min-h-[100dvh] overflow-hidden bg-zinc-950 px-5 pb-10 pt-6 text-white">
      <div aria-hidden="true" className="pointer-events-none absolute -top-40 left-1/2 h-[420px] w-[620px] -translate-x-1/2 rounded-full bg-brand-600/20 blur-[120px]" />
      <div className="relative mx-auto flex min-h-[calc(100dvh-3.5rem)] max-w-md flex-col">
        <div className="mb-8 flex items-center gap-3">
          {phase === 'how' ? (
            <button onClick={() => setPhase('link')} aria-label="Voltar" className="-ml-2 flex h-11 w-11 items-center justify-center rounded-full text-zinc-400 hover:bg-white/10 hover:text-white">
              <ArrowLeft className="h-5 w-5" />
            </button>
          ) : <span className="h-11 w-0" />}
          <div className="flex flex-1 items-center gap-1.5" role="progressbar" aria-valuemin={1} aria-valuemax={3} aria-valuenow={step} aria-label={`Passo ${step} de 3`}>
            {[1, 2, 3].map(n => <span key={n} className={`h-1 flex-1 rounded-full transition-colors ${n <= step ? 'bg-white' : 'bg-white/15'}`} />)}
          </div>
          {phase !== 'done' && <Link to="/dashboard" onClick={() => setWantedSlug(slug)} className="flex min-h-[44px] items-center px-1 text-sm text-zinc-500 hover:text-white">Agora não</Link>}
        </div>

        <AnimatePresence mode="wait">
          {phase === 'link' && (
            <motion.section key="link" {...enter} className="flex flex-1 flex-col">
              <h1 className="text-[32px] font-extrabold leading-[1.1] tracking-tight">
                {firstName ? `Que bom ter você aqui, ${firstName}.` : 'Que bom ter você aqui.'}
              </h1>
              <p className="mt-3 text-lg text-zinc-300">Primeiro, escolha o link da sua página.</p>
              <p className="mt-1 text-sm text-zinc-500">É o endereço que você coloca na bio, no cartão e onde quiser.</p>

              <div className="mt-8">
                <label htmlFor="st-slug" className="sr-only">Link da sua página</label>
                <div className={`flex items-center gap-1 rounded-2xl border bg-white/5 px-4 transition ${check === 'ok' ? 'border-emerald-500/60' : check === 'bad' ? 'border-red-500/60' : 'border-white/10 focus-within:border-white/40'}`}>
                  <span className="max-w-[48%] shrink-0 truncate text-sm text-zinc-500">{host}/u/</span>
                  <input
                    id="st-slug" autoFocus value={slug} onChange={e => setSlug(sanitizeSlug(e.target.value))}
                    onKeyDown={e => { if (e.key === 'Enter') goNext(); }}
                    placeholder="seunegocio" autoCapitalize="none" autoCorrect="off" spellCheck={false} inputMode="url"
                    aria-describedby="st-slug-status" aria-invalid={check === 'bad'}
                    className="min-w-0 flex-1 bg-transparent py-4 text-lg font-semibold text-white placeholder:text-zinc-700 focus:outline-none"
                  />
                  <span className="flex h-6 w-6 items-center justify-center" aria-hidden="true">
                    {check === 'checking' && <Loader2 className="h-4 w-4 animate-spin text-zinc-500" />}
                    {check === 'ok' && <Check className="h-5 w-5 text-emerald-400" />}
                    {check === 'bad' && <X className="h-5 w-5 text-red-400" />}
                  </span>
                </div>
                <p id="st-slug-status" role="status" className={`mt-2 min-h-[20px] text-sm ${check === 'ok' ? 'text-emerald-400' : 'text-red-400'}`}>
                  {check === 'ok' ? 'Disponível. Esse link é seu.' : check === 'checking' ? 'Verificando…' : reason}
                </p>

                {suggestions.length > 0 && (
                  <div className="mt-3">
                    <p className="mb-2 text-xs text-zinc-500">{check === 'bad' ? 'Tente um destes:' : 'Sugestões para você:'}</p>
                    <div className="flex flex-wrap gap-2">
                      {suggestions.map(s => (
                        <button key={s} onClick={() => setSlug(s)} className="min-h-[40px] rounded-full border border-white/10 px-4 text-sm text-zinc-200 hover:bg-white/10">{s}</button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-auto pt-8">
                <button onClick={goNext} disabled={!canContinue}
                  className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-full bg-white text-base font-bold text-zinc-900 transition active:scale-[0.99] disabled:opacity-35">
                  Continuar <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </motion.section>
          )}

          {phase === 'how' && (
            <motion.section key="how" {...enter} className="flex flex-1 flex-col">
              <h1 className="text-[32px] font-extrabold leading-[1.1] tracking-tight">Como você quer usar o <span className="break-all">/{slug}</span>?</h1>
              <p className="mt-3 text-zinc-400">Dá para começar de graça e mudar quando quiser.</p>

              {error && <div role="alert" className="mt-5 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300">{error}</div>}

              <div className="mt-7 space-y-3">
                <Option icon={<Sparkles className="h-5 w-5" />} title="Começar grátis" desc="Link na bio com foto, capa, cores e até 6 apps e links. O produto NFC é opcional e vendido à parte." cta="Criar grátis" busy={busy === 'free'} disabled={!!busy} onClick={() => createBio('free')} />
                <Option highlight icon={<Crown className="h-5 w-5" />} title="AirNext Pro" badge={`${PRO_PRICE_LABEL}/mês`} desc="Links ilimitados, cardápio, catálogo e agendamento, leads, modo SOS e sem a marca AirNext." cta="Quero o Pro" busy={busy === 'pro'} disabled={!!busy} onClick={() => createBio('pro')} />
                <Option icon={<Nfc className="h-5 w-5" />} title="Tenho um produto AirNext" desc="Cartão, plaquinha, pulseira ou chaveiro com NFC. Ative com o código e ganhe o 1º mês do Pro." cta="Ativar produto" disabled={!!busy} onClick={useNfc} />
              </div>
            </motion.section>
          )}

          {phase === 'done' && (
            <motion.section key="done" {...enter} className="flex flex-1 flex-col">
              <h1 className="text-[32px] font-extrabold leading-[1.1] tracking-tight">Parabéns! Sua página foi criada. 🎉</h1>
              <p className="mt-3 text-lg text-zinc-300">Agora é só personalizar do seu jeito, adicionar suas informações e deixar tudo com a identidade do seu negócio.</p>

              <div className="mt-8 flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 p-2 pl-4">
                <span className="min-w-0 flex-1 truncate text-sm font-semibold text-white">{fullLink}</span>
                <button onClick={copy} className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-white/10 px-3 text-sm font-semibold hover:bg-white/20" aria-live="polite">
                  {copied ? <><Check className="h-4 w-4 text-emerald-400" />Copiado</> : <><Copy className="h-4 w-4" />Copiar</>}
                </button>
              </div>

              <div className="mt-auto pt-8">
                <button onClick={() => nav(plan === 'pro' ? '/dashboard/pro?assinar=1' : '/dashboard/link-bio', { replace: true })}
                  className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-full bg-white text-base font-bold text-zinc-900 transition active:scale-[0.99]">
                  {plan === 'pro' ? 'Escolher meu plano Pro' : 'Personalizar minha página'} <ArrowRight className="h-4 w-4" />
                </button>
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
      <span className="flex shrink-0 items-center gap-1 text-sm font-semibold text-brand-400" aria-hidden={busy ? undefined : true}>
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />}
      </span>
      <span className="sr-only">{cta}</span>
    </button>
  );
}
